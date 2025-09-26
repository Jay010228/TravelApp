import { GoogleGenerativeAI } from "@google/generative-ai";
import { parseMarkdownToJson } from "~/lib/utils";
import { data, type ActionFunctionArgs } from "react-router";
import { parseTripData } from "~/lib/utils";
import connectToDatabase from "~/lib/database/connection";
import Trip from "~/lib/database/models/Trip";
import { verifyToken, extractTokenFromHeader } from "~/lib/auth/jwt";

export async function action({ request }: ActionFunctionArgs) {
  try {
    // Extract and verify token
    const authHeader = request.headers.get("Authorization");
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return new Response(
        JSON.stringify({ error: "Authorization token required" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    const payload = verifyToken(token);

    const {
      country,
      numberOfDays,
      travelStyle,
      interests,
      budget,
      groupType,
      userId,
    } = await request.json();

    // Validate that the userId matches the authenticated user
    if (userId !== payload.userId) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: User ID mismatch" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const unsplashApiKey = process.env.UNSPLASH_ACCESS_KEY!;

    try {
      const prompt = `Generate a ${numberOfDays}-day travel itinerary for ${country} based on the following user information:
      Budget: '${budget}'
      Interests: '${interests}'
      TravelStyle: '${travelStyle}'
      GroupType: '${groupType}'
      Return the itinerary and lowest estimated price in a clean, non-markdown JSON format with the following structure:
      {
      "name": "A descriptive title for the trip",
      "description": "A brief description of the trip and its highlights not exceeding 100 words",
      "estimatedPrice": "Lowest average price for the trip in USD, e.g.$price",
      "duration": ${numberOfDays},
      "budget": "${budget}",
      "travelStyle": "${travelStyle}",
      "country": "${country}",
      "interests": ${interests},
      "groupType": "${groupType}",
      "bestTimeToVisit": [
        '🌸 Season (from month to month): reason to visit',
        '☀️ Season (from month to month): reason to visit',
        '🍁 Season (from month to month): reason to visit',
        '❄️ Season (from month to month): reason to visit'
      ],
      "weatherInfo": [
        '☀️ Season: temperature range in Celsius (temperature range in Fahrenheit)',
        '🌦️ Season: temperature range in Celsius (temperature range in Fahrenheit)',
        '🌧️ Season: temperature range in Celsius (temperature range in Fahrenheit)',
        '❄️ Season: temperature range in Celsius (temperature range in Fahrenheit)'
      ],
      "location": {
        "city": "name of the city or region",
        "coordinates": [latitude, longitude],
        "openStreetMap": "link to open street map"
      },
      "itinerary": [
      {
        "day": 1,
        "location": "City/Region Name",
        "activities": [
          {"time": "Morning", "description": "🏰 Visit the local historic castle and enjoy a scenic walk"},
          {"time": "Afternoon", "description": "🖼️ Explore a famous art museum with a guided tour"},
          {"time": "Evening", "description": "🍷 Dine at a rooftop restaurant with local wine"}
        ]
      },
      ...
      ]
      }`;

      const textResult = await genAI
        .getGenerativeModel({ model: "gemini-2.0-flash" })
        .generateContent([prompt]);

      const itineraryText = textResult.response.text();
      const itinerary: any = parseMarkdownToJson(itineraryText);

      const imageResponse = await fetch(
        `https://api.unsplash.com/search/photos?query=${country} ${interests} ${travelStyle}&client_id=${unsplashApiKey}`
      );

      const imageData = await imageResponse.json();
      const imageUrls = imageData.results
        .slice(0, 3)
        .map((result: any) => result.urls?.regular || null);

      // Connect to database
      await connectToDatabase();

      // Create trip in MongoDB
      const trip = new Trip({
        userId: payload.userId,
        title: itinerary.name || "Travel Itinerary",
        destination: country,
        startDate: new Date(),
        endDate: new Date(Date.now() + numberOfDays * 24 * 60 * 60 * 1000),
        budget: parseInt(budget.replace(/[^0-9]/g, "")) || 0,
        description: itinerary.description || "",
        itinerary: Array.isArray(itinerary.itinerary) 
          ? itinerary.itinerary.map((day: any) => ({
              day: day.day,
              activities: Array.isArray(day.activities) 
                ? day.activities.map((activity: any) => activity.description || "")
                : [],
              location: day.location || "",
            }))
          : [],
        images: Array.isArray(imageUrls) ? imageUrls : [],
        status: "published",
      });

      await trip.save();

      return data({ id: trip._id.toString() });
    } catch (error) {
      console.error("Error generating travel plan:", error);
      return new Response(JSON.stringify({ error: "Internal server error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  } catch (error) {
    console.error("Authentication error:", error);
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
}
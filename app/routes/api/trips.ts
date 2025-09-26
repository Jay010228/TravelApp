import connectToDatabase from "~/lib/database/connection";
import Trip from "~/lib/database/models/Trip";
import { verifyToken, extractTokenFromHeader } from "~/lib/auth/jwt";
import { type LoaderFunctionArgs, type ActionFunctionArgs } from "react-router";

// GET - Fetch all trips with pagination
export async function loader({ request }: LoaderFunctionArgs) {
  try {
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get("limit") || "10");
    const offset = parseInt(url.searchParams.get("offset") || "0");
    const userId = url.searchParams.get("userId");

    // Connect to database
    await connectToDatabase();

    let query = {};
    if (userId) {
      query = { userId };
    }

    const trips = await Trip.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(offset)
      .select("-__v");

    const total = await Trip.countDocuments(query);

    return new Response(
      JSON.stringify({
        trips,
        total,
        hasMore: offset + limit < total,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Trips fetch error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// POST - Create new trip
export async function action({ request }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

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
      title,
      destination,
      startDate,
      endDate,
      budget,
      description,
      itinerary,
    } = await request.json();

    // Validate required fields
    if (!title || !destination || !startDate || !endDate) {
      return new Response(
        JSON.stringify({
          error: "Title, destination, start date, and end date are required",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start >= end) {
      return new Response(
        JSON.stringify({ error: "End date must be after start date" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Connect to database
    await connectToDatabase();

    // Create trip
    const trip = new Trip({
      userId: payload.userId,
      title: title.trim(),
      destination: destination.trim(),
      startDate: start,
      endDate: end,
      budget: budget || undefined,
      description: description?.trim() || undefined,
      itinerary: itinerary || [],
      status: "draft",
    });

    await trip.save();

    return new Response(
      JSON.stringify({
        success: true,
        trip: {
          id: trip._id.toString(),
          userId: trip.userId,
          title: trip.title,
          destination: trip.destination,
          startDate: trip.startDate,
          endDate: trip.endDate,
          budget: trip.budget,
          description: trip.description,
          itinerary: trip.itinerary,
          status: trip.status,
          createdAt: trip.createdAt,
          updatedAt: trip.updatedAt,
        },
      }),
      { status: 201, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Trip creation error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

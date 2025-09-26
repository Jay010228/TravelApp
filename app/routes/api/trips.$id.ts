import connectToDatabase from "~/lib/database/connection";
import Trip from "~/lib/database/models/Trip";
import { verifyToken, extractTokenFromHeader } from "~/lib/auth/jwt";

// GET - Fetch trip by ID
export async function loader({
  request,
  params,
}: {
  request: Request;
  params: { id: string };
}) {
  try {
    const { id } = params;

    if (!id) {
      return new Response(JSON.stringify({ error: "Trip ID is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Connect to database
    await connectToDatabase();

    const trip = await Trip.findById(id).select("-__v");

    if (!trip) {
      return new Response(JSON.stringify({ error: "Trip not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ trip }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Trip fetch error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// PUT - Update trip
export async function action({
  request,
  params,
}: {
  request: Request;
  params: { id: string };
}) {
  if (request.method !== "PUT") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const { id } = params;

    if (!id) {
      return new Response(JSON.stringify({ error: "Trip ID is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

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

    const updateData = await request.json();

    // Connect to database
    await connectToDatabase();

    // Find trip and verify ownership
    const trip = await Trip.findById(id);

    if (!trip) {
      return new Response(JSON.stringify({ error: "Trip not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (trip.userId !== payload.userId) {
      return new Response(
        JSON.stringify({ error: "Unauthorized to update this trip" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }

    // Validate dates if provided
    if (updateData.startDate && updateData.endDate) {
      const start = new Date(updateData.startDate);
      const end = new Date(updateData.endDate);

      if (start >= end) {
        return new Response(
          JSON.stringify({ error: "End date must be after start date" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    // Update trip
    const updatedTrip = await Trip.findByIdAndUpdate(
      id,
      {
        ...updateData,
        updatedAt: new Date(),
      },
      { new: true, runValidators: true }
    ).select("-__v");

    return new Response(
      JSON.stringify({
        success: true,
        trip: updatedTrip,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Trip update error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

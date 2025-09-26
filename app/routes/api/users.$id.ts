import connectToDatabase from "~/lib/database/connection";
import User from "~/lib/database/models/User";
import { verifyToken, extractTokenFromHeader } from "~/lib/auth/jwt";

// GET - Fetch user by ID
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
      return new Response(JSON.stringify({ error: "User ID is required" }), {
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

    // Connect to database
    await connectToDatabase();

    // Only allow admins to fetch user details
    const currentUser = await User.findById(payload.userId);
    if (!currentUser || currentUser.role !== "admin") {
      return new Response(
        JSON.stringify({ error: "Unauthorized to access user details" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }

    const user = await User.findById(id).select("-password");

    if (!user) {
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        user: {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          imageUrl: user.imageUrl,
          joinedAt: user.joinedAt,
          role: user.role,
        },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("User fetch error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// PUT - Update user role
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
      return new Response(JSON.stringify({ error: "User ID is required" }), {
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
    const { role } = await request.json();

    // Validate role
    if (!role || !["user", "admin"].includes(role)) {
      return new Response(
        JSON.stringify({ error: "Valid role (user or admin) is required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Connect to database
    await connectToDatabase();

    // Only allow admins to update user roles
    const currentUser = await User.findById(payload.userId);
    if (!currentUser || currentUser.role !== "admin") {
      return new Response(
        JSON.stringify({ error: "Unauthorized to update user roles" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }

    // Prevent users from changing their own role
    if (payload.userId === id) {
      return new Response(
        JSON.stringify({ error: "Cannot change your own role" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Update user role
    const updatedUser = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedUser) {
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        user: {
          id: updatedUser._id.toString(),
          email: updatedUser.email,
          name: updatedUser.name,
          imageUrl: updatedUser.imageUrl,
          joinedAt: updatedUser.joinedAt,
          role: updatedUser.role,
        },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("User update error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
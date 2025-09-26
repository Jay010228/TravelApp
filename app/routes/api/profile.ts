import connectToDatabase from "~/lib/database/connection";
import User from "~/lib/database/models/User";
import { verifyToken, extractTokenFromHeader } from "~/lib/auth/jwt";
import { type LoaderFunctionArgs } from "react-router";

export async function loader({ request }: LoaderFunctionArgs) {
  try {
    // Extract token from Authorization header
    const authHeader = request.headers.get("Authorization");
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return new Response(
        JSON.stringify({ error: "Authorization token required" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    // Verify token
    const payload = verifyToken(token);

    // Connect to database
    await connectToDatabase();

    // Find user by ID
    const user = await User.findById(payload.userId).select("-password");
    if (!user) {
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Return user profile
    return new Response(
      JSON.stringify({
        user: {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          imageUrl: user.imageUrl,
          joinedAt: user.joinedAt,
          status: user.role, // Return role instead of status for navigation checks
        },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Profile fetch error:", error);
    return new Response(JSON.stringify({ error: "Invalid or expired token" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
}
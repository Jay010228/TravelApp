import connectToDatabase from "~/lib/database/connection";
import User from "~/lib/database/models/User";
import { verifyToken, extractTokenFromHeader, hashPassword } from "~/lib/auth/jwt";
import { type ActionFunctionArgs, type LoaderFunctionArgs } from "react-router";

// GET - Fetch all users with pagination (admin only)
export async function loader({ request }: LoaderFunctionArgs) {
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

    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get("limit") || "10");
    const offset = parseInt(url.searchParams.get("offset") || "0");

    // Connect to database
    await connectToDatabase();

    // Get users with pagination
    const users = await User.find({})
      .select("-password")
      .sort({ joinedAt: -1 })
      .limit(limit)
      .skip(offset);

    const total = await User.countDocuments();

    // Get trip counts for each user
    const usersWithItineraryCount = await Promise.all(
      users.map(async (user) => {
        return {
          accountId: user._id.toString(),
          name: user.name,
          email: user.email,
          imageUrl: user.imageUrl,
          joinedAt: user.joinedAt,
          status: user.role,
        };
      })
    );

    return new Response(
      JSON.stringify({
        users: usersWithItineraryCount,
        total,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Users fetch error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// POST - Create a new user (admin only)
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

    // Connect to database
    await connectToDatabase();

    // Only allow admins to create users
    const currentUser = await User.findById(payload.userId);
    if (!currentUser || currentUser.role !== "admin") {
      return new Response(
        JSON.stringify({ error: "Unauthorized to create users" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }

    const { email, name, role = "user", password } = await request.json();

    // Validate input
    if (!email || !name) {
      return new Response(
        JSON.stringify({ error: "Email and name are required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(
        JSON.stringify({ error: "Invalid email format" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Validate role
    if (!["user", "admin"].includes(role)) {
      return new Response(
        JSON.stringify({ error: "Role must be either 'user' or 'admin'" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return new Response(
        JSON.stringify({ error: "User with this email already exists" }),
        { status: 409, headers: { "Content-Type": "application/json" } }
      );
    }

    // Generate a random password if not provided
    const userPassword = password || Math.random().toString(36).slice(-8);
    const hashedPassword = await hashPassword(userPassword);

    // Create user
    const user = new User({
      email: email.toLowerCase(),
      password: hashedPassword,
      name: name.trim(),
      role: role,
    });

    await user.save();

    return new Response(
      JSON.stringify({
        success: true,
        user: {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          imageUrl: user.imageUrl,
          joinedAt: user.joinedAt,
          role: user.role,
        },
      }),
      { status: 201, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("User creation error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
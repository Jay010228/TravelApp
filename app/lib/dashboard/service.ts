// Dashboard service using MongoDB API instead of Appwrite
import { getToken } from "~/lib/auth/service";

interface Document {
  [key: string]: any;
}

type FilterByDate = (
  items: Document[],
  key: string,
  start: string,
  end?: string
) => number;

// API call helper for dashboard
const dashboardApiCall = async (
  endpoint: string,
  options: RequestInit = {}
) => {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Network error" }));
    throw new Error(error.error || "Request failed");
  }

  return await response.json();
};

export const getUsersAndTripsStats = async (): Promise<DashboardStats> => {
  try {
    const now = new Date(),
      [currentMonth, currentYear] = [now.getMonth(), now.getFullYear()],
      [prevMonth, prevYear] =
        currentMonth === 0
          ? [11, currentYear - 1]
          : [currentMonth - 1, currentYear],
      [startCurr, startPrev, endPrev] = [
        new Date(currentYear, currentMonth, 1),
        new Date(prevYear, prevMonth, 1),
        new Date(currentYear, currentMonth, 0),
      ].map((d) => d.toISOString());

    // Fetch users and trips from our API
    const [usersResponse, tripsResponse] = await Promise.all([
      dashboardApiCall("/users?limit=1000&offset=0"),
      dashboardApiCall("/trips?limit=1000&offset=0"),
    ]);

    const users = usersResponse.users || [];
    const trips = tripsResponse.trips || [];

    const filterByDate: FilterByDate = (items, key, start, end) =>
      items.filter((item: Document) => {
        const itemDate = new Date(item[key]).toISOString();
        return itemDate >= start && (!end || itemDate <= end);
      }).length;

    const filterUsersByRole = (role: string) =>
      users.filter((u: Document) => u.role === role);

    return {
      totalUsers: users.length,
      usersJoined: {
        currentMonth: filterByDate(users, "joinedAt", startCurr, undefined),
        lastMonth: filterByDate(users, "joinedAt", startPrev, endPrev),
      },
      userRole: {
        total: filterUsersByRole("user").length,
        currentMonth: filterByDate(
          filterUsersByRole("user"),
          "joinedAt",
          startCurr,
          undefined
        ),
        lastMonth: filterByDate(
          filterUsersByRole("user"),
          "joinedAt",
          startPrev,
          endPrev
        ),
      },
      totalTrips: trips.length,
      tripsCreated: {
        currentMonth: filterByDate(trips, "createdAt", startCurr, undefined),
        lastMonth: filterByDate(trips, "createdAt", startPrev, endPrev),
      },
    };
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    // Return default stats if API fails
    return {
      totalUsers: 0,
      usersJoined: { currentMonth: 0, lastMonth: 0 },
      userRole: { total: 0, currentMonth: 0, lastMonth: 0 },
      totalTrips: 0,
      tripsCreated: { currentMonth: 0, lastMonth: 0 },
    };
  }
};

export const getUserGrowthPerDay = async () => {
  try {
    const usersResponse = await dashboardApiCall("/users?limit=1000&offset=0");
    const users = usersResponse.users || [];

    const userGrowth = users.reduce(
      (acc: { [key: string]: number }, user: Document) => {
        const date = new Date(user.joinedAt);
        const day = date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        acc[day] = (acc[day] || 0) + 1;
        return acc;
      },
      {}
    );

    return Object.entries(userGrowth).map(([day, count]) => ({
      count: Number(count),
      day,
    }));
  } catch (error) {
    console.error("Error fetching user growth:", error);
    return [];
  }
};

export const getTripsCreatedPerDay = async () => {
  try {
    const tripsResponse = await dashboardApiCall("/trips?limit=1000&offset=0");
    const trips = tripsResponse.trips || [];

    const tripsGrowth = trips.reduce(
      (acc: { [key: string]: number }, trip: Document) => {
        const date = new Date(trip.createdAt);
        const day = date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        acc[day] = (acc[day] || 0) + 1;
        return acc;
      },
      {}
    );

    return Object.entries(tripsGrowth).map(([day, count]) => ({
      count: Number(count),
      day,
    }));
  } catch (error) {
    console.error("Error fetching trips growth:", error);
    return [];
  }
};

export const getTripsByTravelStyle = async () => {
  try {
    const tripsResponse = await dashboardApiCall("/trips?limit=1000&offset=0");
    const trips = tripsResponse.trips || [];

    // Since we don't have travelStyle in our MongoDB model, we'll use default categories
    const travelStyleCounts = trips.reduce(
      (acc: { [key: string]: number }, trip: Document) => {
        // Use destination to create travel style categories (simplified)
        const destination = trip.destination || "Unknown";
        let travelStyle = "Adventure"; // Default

        // Simple categorization based on destination
        if (
          destination.toLowerCase().includes("beach") ||
          destination.toLowerCase().includes("island")
        ) {
          travelStyle = "Beach";
        } else if (
          destination.toLowerCase().includes("mountain") ||
          destination.toLowerCase().includes("hiking")
        ) {
          travelStyle = "Mountain";
        } else if (
          destination.toLowerCase().includes("city") ||
          destination.toLowerCase().includes("urban")
        ) {
          travelStyle = "City";
        } else if (
          destination.toLowerCase().includes("culture") ||
          destination.toLowerCase().includes("history")
        ) {
          travelStyle = "Cultural";
        }

        acc[travelStyle] = (acc[travelStyle] || 0) + 1;
        return acc;
      },
      {}
    );

    return Object.entries(travelStyleCounts).map(([travelStyle, count]) => ({
      count: Number(count),
      travelStyle,
    }));
  } catch (error) {
    console.error("Error fetching trips by travel style:", error);
    return [];
  }
};
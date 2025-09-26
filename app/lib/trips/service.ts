import { getToken } from "../auth/service";
import { API_CONFIG } from "../config/api";

// API call helper for trips
const tripsApiCall = async (endpoint: string, options: RequestInit = {}) => {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(API_CONFIG.buildUrl(endpoint), {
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

export interface GetAllTripsResponse {
  allTrips: any[];
  total: number;
}

export const getAllTrips = async (
  limit: number,
  offset: number
): Promise<GetAllTripsResponse> => {
  try {
    const response = await tripsApiCall(
      `/trips?limit=${limit}&offset=${offset}`
    );
    return {
      allTrips: response.trips || [],
      total: response.total || 0,
    };
  } catch (error) {
    console.error("Error fetching trips:", error);
    return { allTrips: [], total: 0 };
  }
};

export const getTripById = async (tripId: string) => {
  try {
    const response = await tripsApiCall(`/trips/${tripId}`);
    return response.trip;
  } catch (error) {
    console.error("Error fetching trip:", error);
    return null;
  }
};

export const createTrip = async (tripData: {
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  budget?: number;
  description?: string;
  itinerary?: any[];
}) => {
  try {
    const response = await tripsApiCall("/trips", {
      method: "POST",
      body: JSON.stringify(tripData),
    });

    if (response.success) {
      return response.trip;
    }
    throw new Error(response.error || "Trip creation failed");
  } catch (error) {
    console.error("Error creating trip:", error);
    throw error;
  }
};

export const updateTrip = async (tripId: string, updateData: any) => {
  try {
    const response = await tripsApiCall(`/trips/${tripId}`, {
      method: "PUT",
      body: JSON.stringify(updateData),
    });

    if (response.success) {
      return response.trip;
    }
    throw new Error(response.error || "Trip update failed");
  } catch (error) {
    console.error("Error updating trip:", error);
    throw error;
  }
};

export const getUserTrips = async (
  userId: string,
  limit: number = 10,
  offset: number = 0
) => {
  try {
    const response = await tripsApiCall(
      `/trips?userId=${userId}&limit=${limit}&offset=${offset}`
    );
    return {
      allTrips: response.trips || [],
      total: response.total || 0,
    };
  } catch (error) {
    console.error("Error fetching user trips:", error);
    return { allTrips: [], total: 0 };
  }
};

import { redirect } from "react-router";
import { API_CONFIG } from "../config/api";

// Token management utilities
const TOKEN_KEY = "travel_app_token";
const USER_KEY = "travel_app_user";

export const setToken = (token: string) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_KEY, token);
  }
};

export const getToken = (): string | null => {
  if (typeof window !== "undefined") {
    return localStorage.getItem(TOKEN_KEY);
  }
  return null;
};

export const removeToken = () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
};

export const setUser = (user: any) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
};

export const getStoredUser = () => {
  if (typeof window !== "undefined") {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  }
  return null;
};

// API call helper
const apiCall = async (endpoint: string, options: RequestInit = {}) => {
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

export const createAccount = async (
  email: string,
  password: string,
  name: string,
  role?: string // Add role parameter
) => {
  try {
    const requestData: any = { email, password, name };
    if (role) {
      requestData.role = role;
    }
    
    const response = await apiCall("/register", {
      method: "POST",
      body: JSON.stringify(requestData),
    });

    if (response.success) {
      setToken(response.token);
      setUser(response.user);
      return response.user;
    }
    throw new Error(response.error || "Registration failed");
  } catch (error) {
    console.error("Error creating account:", error);
    throw error;
  }
};

export const loginWithEmail = async (email: string, password: string) => {
  try {
    const response = await apiCall("/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    if (response.success) {
      setToken(response.token);
      setUser(response.user);
      return response.user;
    }
    throw new Error(response.error || "Login failed");
  } catch (error) {
    console.error("Error logging in:", error);
    throw error;
  }
};

export const getUser = async () => {
  try {
    const token = getToken();
    if (!token) return redirect("/sign-in");

    const response = await apiCall("/profile");
    return response.user;
  } catch (error) {
    console.error("Error fetching user:", error);
    removeToken();
    return redirect("/sign-in");
  }
};

export const getCurrentUser = async () => {
  try {
    const token = getToken();
    if (!token) return null;

    // First try to get from localStorage
    const storedUser = getStoredUser();
    if (storedUser) return storedUser;

    // If not in localStorage, fetch from API
    const response = await apiCall("/profile");
    if (response.user) {
      setUser(response.user);
      return response.user;
    }
    return null;
  } catch (error) {
    console.error("Error fetching current user:", error);
    removeToken();
    return null;
  }
};

export const logoutUser = async () => {
  try {
    removeToken();
  } catch (error) {
    console.error("Error during logout:", error);
  }
};

export const getAllUsers = async (limit: number, offset: number) => {
  try {
    // Make sure we have a token before making the request
    const token = getToken();
    if (!token) {
      throw new Error("Authorization token required");
    }
    
    const response = await apiCall(`/users?limit=${limit}&offset=${offset}`);
    return { users: response.users || [], total: response.total || 0 };
  } catch (error) {
    console.error("Error fetching users:", error);
    return { users: [], total: 0 };
  }
};

// Add function to update user role
// This function has been moved to use the apiCall helper which automatically includes the token
export const updateUserRole = async (userId: string, role: string) => {
  try {
    const response = await apiCall(`/users/${userId}`, {
      method: "PUT",
      body: JSON.stringify({ role })
    });
    
    if (response.success) {
      return response.user;
    }
    throw new Error(response.error || "Failed to update user role");
  } catch (error) {
    console.error("Error updating user role:", error);
    throw error;
  }
};

// Add function to create user by admin
export const createUserByAdmin = async (email: string, name: string, role: string = "user", password?: string) => {
  try {
    const response = await apiCall(`/users`, {
      method: "POST",
      body: JSON.stringify({ email, name, role, password })
    });
    
    if (response.success) {
      return response.user;
    }
    throw new Error(response.error || "Failed to create user");
  } catch (error) {
    console.error("Error creating user:", error);
    throw error;
  }
};

export const getExistingUser = async (id: string) => {
  try {
    const response = await apiCall(`/users/${id}`);
    return response.user;
  } catch (error) {
    console.error("Error fetching user:", error);
    return null;
  }
};

export const storeUserData = async () => {
  // This function is no longer needed as user data is stored during registration
  try {
    const user = getStoredUser();
    if (!user) redirect("/sign-in");
  } catch (error) {
    console.error("Error checking user data:", error);
  }
};
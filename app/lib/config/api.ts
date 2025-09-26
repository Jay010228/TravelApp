// API configuration for client and server environments
export const API_CONFIG = {
  // Base URL for API calls
  getBaseUrl: () => {
    // For server-side rendering (loaders), use absolute URL
    if (typeof window === "undefined") {
      return "http://localhost:5173/api";
    }
    // For client-side, use relative URL
    return "/api";
  },
  
  // Helper to build full API URL
  buildUrl: (endpoint: string) => {
    const baseUrl = API_CONFIG.getBaseUrl();
    return `${baseUrl}${endpoint}`;
  }
};
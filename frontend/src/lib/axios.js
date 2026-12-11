import axios from "axios";

export const axiosInstance = axios.create({
  // In production, call the API through the Vercel same-origin rewrite.
  // This allows the browser to store and send the httpOnly JWT cookie
  // as a first-party cookie instead of a cross-site Render cookie.
  baseURL:
    import.meta.env.MODE === "development"
      ? "http://localhost:5001/api"
      : "/api",
  withCredentials: true,
});

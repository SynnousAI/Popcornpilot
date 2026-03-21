import { mockMovies, mockRecommendations } from "./mockData";

const API_BASE = "/api";

/**
 * Get the auth token from localStorage.
 */
function getAuthHeaders() {
  const token = localStorage.getItem("pp_token");
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

/**
 * Attempt a fetch; if the Flask server is unreachable, return null
 * so callers can fall back to mock data.
 */
async function safeFetch(url, options = {}) {
  try {
    const res = await fetch(url, {
      ...options,
      headers: { ...getAuthHeaders(), ...options.headers },
    });
    const data = await res.json();
    if (!res.ok) {
      // Return error body so UI can display the message
      return { _error: true, status: res.status, ...data };
    }
    return data;
  } catch {
    console.warn(`[PopcornPilot] Flask unreachable for ${url} — using mock data`);
    return null;
  }
}

export const api = {
  /* ── Auth ── */

  register: async (name, email, password, dob, favoriteGenres) => {
    const res = await safeFetch(`${API_BASE}/auth/register`, {
      method: "POST",
      body: JSON.stringify({ name, email, password, dob, favoriteGenres }),
    });
    if (!res) return { error: "Server unreachable" };
    if (res._error) return { error: res.error || "Registration failed" };
    return res;
  },

  login: async (email, password) => {
    const res = await safeFetch(`${API_BASE}/auth/login`, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (!res) return { error: "Server unreachable" };
    if (res._error) return { error: res.error || "Login failed" };
    return res;
  },

  logout: () => {
    localStorage.removeItem("pp_token");
    localStorage.removeItem("pp_user");
  },

  getUser: () => {
    try {
      return JSON.parse(localStorage.getItem("pp_user"));
    } catch {
      return null;
    }
  },

  isLoggedIn: () => !!localStorage.getItem("pp_token"),

  /* ── Onboarding ── */

  getOnboardingMovies: async () => {
    const data = await safeFetch(`${API_BASE}/movies/onboarding`);
    if (data && !data._error) return data.movies;
    return mockMovies;
  },

  submitRating: async (movieId, rating) => {
    const data = await safeFetch(`${API_BASE}/ratings`, {
      method: "POST",
      body: JSON.stringify({ movieId, rating }),
    });
    return data || { success: true };
  },

  skipMovie: async (movieId) => {
    const data = await safeFetch(`${API_BASE}/ratings/skip`, {
      method: "POST",
      body: JSON.stringify({ movieId }),
    });
    return data || { success: true };
  },

  /* ── Recommendations ── */

  getRecommendations: async () => {
    const data = await safeFetch(`${API_BASE}/recommendations`);
    if (data && !data._error) return data.recommendations;
    return mockRecommendations;
  },

  submitAction: async (movieId, action) => {
    const data = await safeFetch(`${API_BASE}/movies/action`, {
      method: "POST",
      body: JSON.stringify({ movieId, action }),
    });
    return data || { success: true };
  },

  submitFeedback: async (movieId, rating, comment) => {
    const data = await safeFetch(`${API_BASE}/movies/feedback`, {
      method: "POST",
      body: JSON.stringify({ movieId, rating, comment }),
    });
    return data || { success: true };
  },

  /* ── Library ── */

  getLibrary: async () => {
    const data = await safeFetch(`${API_BASE}/library`);
    if (data && !data._error) return data.movies;
    return [];
  },
};

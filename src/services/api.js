import { mockMovies, mockRecommendations } from "./mockData";

const API_BASE = "/api";

/**
 * Attempt a fetch; if the Flask server is unreachable, return null
 * so callers can fall back to mock data.
 */
async function safeFetch(url, options) {
  try {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    console.warn(`[PopcornPilot] Flask unreachable for ${url} — using mock data`);
    return null;
  }
}

export const api = {
  /** Fetch movies for the onboarding rating screen */
  getOnboardingMovies: async () => {
    const data = await safeFetch(`${API_BASE}/movies/onboarding`);
    if (data) return data.movies;
    return mockMovies;
  },

  /** Submit a single movie rating */
  submitRating: async (movieId, rating) => {
    const data = await safeFetch(`${API_BASE}/ratings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ movieId, rating }),
    });
    return data || { success: true };
  },

  /** Skip a movie the user hasn't seen */
  skipMovie: async (movieId) => {
    const data = await safeFetch(`${API_BASE}/ratings/skip`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ movieId }),
    });
    return data || { success: true };
  },

  /** Fetch 5 personalized recommendations */
  getRecommendations: async () => {
    const data = await safeFetch(`${API_BASE}/recommendations`);
    if (data) return data.recommendations;
    return mockRecommendations;
  },

  /** Submit user action on a recommendation */
  submitAction: async (movieId, action) => {
    const data = await safeFetch(`${API_BASE}/movies/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ movieId, action }),
    });
    return data || { success: true };
  },

  /** Submit feedback after watching a movie */
  submitFeedback: async (movieId, rating, comment) => {
    const data = await safeFetch(`${API_BASE}/movies/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ movieId, rating, comment }),
    });
    return data || { success: true };
  },
};

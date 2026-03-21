import { useState, useCallback } from "react";
import { api } from "../services/api";

/**
 * Custom hook managing the state for the onboarding movie rating flow.
 */
export default function useMovieRatings() {
  const [movies, setMovies] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [ratings, setRatings] = useState({}); // { movieId: rating | "skipped" }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /** Load onboarding movies from the API */
  const loadMovies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getOnboardingMovies();
      setMovies(data);
    } catch (err) {
      setError("Failed to load movies. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  /** Submit a rating for the current movie */
  const rateMovie = useCallback(
    async (movieId, rating) => {
      setRatings((prev) => ({ ...prev, [movieId]: rating }));
      await api.submitRating(movieId, rating);
    },
    []
  );

  /** Skip the current movie */
  const skipMovie = useCallback(
    async (movieId) => {
      setRatings((prev) => ({ ...prev, [movieId]: "skipped" }));
      await api.skipMovie(movieId);
    },
    []
  );

  /** Advance to the next movie */
  const nextMovie = useCallback(() => {
    setCurrentIndex((prev) => Math.min(prev + 1, movies.length - 1));
  }, [movies.length]);

  const currentMovie = movies[currentIndex] || null;
  const isLast = currentIndex === movies.length - 1;
  const hasRatedCurrent = currentMovie ? ratings[currentMovie.id] !== undefined : false;

  // Count actual ratings (not skips)
  const ratedCount = Object.values(ratings).filter((v) => v !== "skipped").length;
  const canFinish = ratedCount >= 5;

  return {
    movies,
    currentMovie,
    currentIndex,
    ratings,
    loading,
    error,
    isLast,
    hasRatedCurrent,
    ratedCount,
    canFinish,
    loadMovies,
    rateMovie,
    skipMovie,
    nextMovie,
  };
}

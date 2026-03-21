import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import MovieCard from "../components/MovieCard";
import ActionButtons from "../components/ActionButtons";
import FeedbackModal from "../components/FeedbackModal";
import { api } from "../services/api";

/* ── Card removal animation ── */
const cardVariants = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, x: -300, transition: { duration: 0.3 } },
};

export default function Recommendations() {
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState([]);
  const [handled, setHandled] = useState({}); // { movieId: action }
  const [feedbackMovie, setFeedbackMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allDone, setAllDone] = useState(false);

  const loadRecs = useCallback(async () => {
    setLoading(true);
    setAllDone(false);
    setHandled({});
    try {
      const data = await api.getRecommendations();
      setRecommendations(data);
    } catch {
      console.error("Failed to fetch recommendations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecs();
  }, [loadRecs]);

  // Check if all recommendations have been handled
  useEffect(() => {
    if (
      recommendations.length > 0 &&
      recommendations.every((r) => handled[r.id])
    ) {
      setAllDone(true);
    }
  }, [handled, recommendations]);

  const handleAction = useCallback(
    async (movieId, action) => {
      setHandled((prev) => ({ ...prev, [movieId]: action }));
      await api.submitAction(movieId, action);

      if (action === "watch_now") {
        const movie = recommendations.find((r) => r.id === movieId);
        if (movie) setFeedbackMovie(movie);
      }
    },
    [recommendations]
  );

  const handleFeedback = useCallback(async (movieId, rating, comment) => {
    await api.submitFeedback(movieId, rating, comment);
  }, []);

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="min-h-screen bg-pp-bg flex items-center justify-center">
        <div className="popcorn-pop text-5xl">🍿</div>
      </div>
    );
  }

  /* ── All done ── */
  if (allDone) {
    return (
      <div className="min-h-screen bg-pp-bg flex flex-col items-center justify-center gap-6 px-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", damping: 12 }}
          className="text-6xl"
        >
          🎬
        </motion.div>
        <h2 className="font-display text-3xl text-white text-center tracking-wide">
          You've gone through all your picks!
        </h2>
        <p className="text-pp-muted text-center text-sm max-w-xs">
          We're already working on new suggestions for you.
        </p>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={loadRecs}
            className="w-full bg-white text-pp-bg font-semibold px-8 py-3 rounded-xl hover:bg-pp-silver-light transition-colors shadow-lg shadow-white/10"
          >
            🎬 Load New Recommendations
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate("/library")}
            className="w-full border border-pp-silver/30 text-pp-silver font-medium px-8 py-3 rounded-xl hover:border-pp-silver hover:text-white transition-colors"
          >
            📚 Browse My Library
          </motion.button>
        </div>
      </div>
    );
  }

  /* ── Main ── */
  return (
    <div className="min-h-screen bg-pp-bg">
      <div className="max-w-md mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="space-y-2 text-center">
          <h1 className="font-display text-4xl text-white tracking-wider">
            Your Top 5 Picks
          </h1>
          <p className="text-pp-muted text-sm">
            Based on your ratings, we've handpicked these movies just for you:
          </p>
        </div>

        {/* Cards */}
        <div className="space-y-5">
          <AnimatePresence>
            {recommendations
              .filter((r) => handled[r.id] !== "never_suggest")
              .map((movie, i) => (
                <motion.div
                  key={movie.id}
                  variants={cardVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ delay: i * 0.08 }}
                >
                  <MovieCard movie={movie} showMatchScore>
                    {handled[movie.id] ? (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-3 py-2"
                      >
                        <span className="text-pp-blue text-sm font-medium">
                          {handled[movie.id] === "watch_now" && "✓ Watching"}
                          {handled[movie.id] === "add_playlist" && "✓ Added to playlist"}
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={loadRecs}
                            className="flex-1 text-xs font-medium py-2 rounded-lg bg-pp-card hover:bg-pp-card-hover text-pp-silver-light transition-colors"
                          >
                            🎬 More Recommendations
                          </button>
                          <button
                            onClick={() => navigate("/library")}
                            className="flex-1 text-xs font-medium py-2 rounded-lg bg-pp-card hover:bg-pp-card-hover text-pp-silver-light transition-colors"
                          >
                            📚 My Library
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <ActionButtons
                        onWatch={() => handleAction(movie.id, "watch_now")}
                        onPlaylist={() => handleAction(movie.id, "add_playlist")}
                        onNever={() => handleAction(movie.id, "never_suggest")}
                      />
                    )}
                  </MovieCard>
                </motion.div>
              ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Feedback Modal */}
      <AnimatePresence>
        {feedbackMovie && (
          <FeedbackModal
            movie={feedbackMovie}
            onSubmit={handleFeedback}
            onClose={() => setFeedbackMovie(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

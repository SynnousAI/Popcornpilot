import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import MovieCard from "../components/MovieCard";
import { api } from "../services/api";

const tabs = [
  { key: "all", label: "All" },
  { key: "add_playlist", label: "Playlist" },
  { key: "watch_now", label: "Watched" },
];

const cardVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

export default function Library() {
  const navigate = useNavigate();
  const [movies, setMovies] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getLibrary();
      setMovies(data);
    } catch {
      console.error("Failed to load library");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const filtered =
    activeTab === "all"
      ? movies
      : movies.filter((m) => m.action === activeTab);

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="min-h-screen bg-pp-bg flex items-center justify-center">
        <div className="popcorn-pop text-5xl">🍿</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-pp-bg">
      <div className="max-w-md mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="space-y-2 text-center">
          <h1 className="font-display text-4xl text-white tracking-wider">
            My Library
          </h1>
          <p className="text-pp-muted text-sm">
            Your saved and watched movies
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 justify-center">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                activeTab === tab.key
                  ? "bg-white text-pp-bg shadow-lg shadow-white/10"
                  : "bg-pp-card text-pp-muted hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Movies */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 space-y-4">
            <div className="text-5xl">📚</div>
            <p className="text-pp-muted text-sm">
              {activeTab === "all"
                ? "Your library is empty. Go explore some recommendations!"
                : activeTab === "add_playlist"
                ? "No movies in your playlist yet."
                : "No watched movies yet."}
            </p>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate("/recommendations")}
              className="bg-white text-pp-bg font-semibold px-6 py-3 rounded-xl hover:bg-pp-silver-light transition-colors"
            >
              Get Recommendations
            </motion.button>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {filtered.map((movie, i) => (
                <motion.div
                  key={movie.id + movie.action}
                  variants={cardVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ delay: i * 0.05 }}
                >
                  <MovieCard movie={movie}>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-medium px-3 py-1 rounded-full ${
                          movie.action === "watch_now"
                            ? "bg-pp-blue/20 text-pp-blue"
                            : "bg-pp-silver/10 text-pp-silver"
                        }`}
                      >
                        {movie.action === "watch_now" ? "✓ Watched" : "📑 Playlist"}
                      </span>
                    </div>
                  </MovieCard>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Bottom nav */}
        <div className="pt-4">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate("/recommendations")}
            className="w-full border border-pp-silver/30 text-pp-silver font-medium py-3 rounded-xl hover:border-pp-silver hover:text-white transition-colors"
          >
            ← Back to Recommendations
          </motion.button>
        </div>
      </div>
    </div>
  );
}

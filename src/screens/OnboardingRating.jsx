import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import MovieCard from "../components/MovieCard";
import StarRating from "../components/StarRating";
import ProgressBar from "../components/ProgressBar";
import useMovieRatings from "../hooks/useMovieRatings";
import { api } from "../services/api";

/* ── Slide animation variants ── */
const slideVariants = {
  enter: (dir) => ({ x: dir > 0 ? 300 : -300, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir > 0 ? -300 : 300, opacity: 0 }),
};

/* ── Confetti on finish ── */
function Confetti() {
  const pieces = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    delay: Math.random() * 0.8,
    color: ["#3B82F6", "#C0C0C0", "#E8E8E8", "#FFFFFF"][i % 4],
    size: 6 + Math.random() * 6,
  }));

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="confetti-piece absolute rounded-sm"
          style={{
            left: p.left,
            top: -10,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

/* ── Loading screen ── */
function AnalyzingLoader() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center h-[60vh] gap-6"
    >
      <div className="popcorn-pop text-6xl">🍿</div>
      <p className="font-display text-2xl text-white tracking-wide">
        Analyzing your movie taste...
      </p>
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-2 h-2 rounded-full bg-pp-blue"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
          />
        ))}
      </div>
    </motion.div>
  );
}

/* Auto-advance delay in ms */
const ADVANCE_DELAY = 600;
const MIN_RATINGS = 5;
const MAX_RATINGS = 10;

/* ── Main Screen ── */
export default function OnboardingRating() {
  const navigate = useNavigate();
  const {
    movies,
    currentMovie,
    currentIndex,
    loading,
    error,
    isLast,
    ratedCount,
    canFinish,
    loadMovies,
    rateMovie,
    skipMovie,
    nextMovie,
  } = useMovieRatings();

  const [direction, setDirection] = useState(1);
  const [localRating, setLocalRating] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const advanceTimer = useRef(null);
  const finishRef = useRef(null);

  useEffect(() => {
    loadMovies();
  }, [loadMovies]);

  // Reset local rating when movie changes
  useEffect(() => {
    setLocalRating(0);
    setTransitioning(false);
  }, [currentIndex]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    };
  }, []);

  const handleFinish = useCallback(async () => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 2500);
    setAnalyzing(true);
    await api.getRecommendations();
    setTimeout(() => navigate("/recommendations"), 2500);
  }, [navigate]);

  // Keep ref in sync so autoAdvance can call it without circular deps
  finishRef.current = handleFinish;

  /** Auto-advance to next movie, or auto-finish if max ratings reached */
  const autoAdvance = useCallback(
    (newRatedCount) => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      setTransitioning(true);

      advanceTimer.current = setTimeout(() => {
        if (newRatedCount >= MAX_RATINGS) {
          finishRef.current();
        } else if (isLast) {
          if (newRatedCount >= MIN_RATINGS) {
            finishRef.current();
          } else {
            setTransitioning(false);
          }
        } else {
          setDirection(1);
          nextMovie();
        }
      }, ADVANCE_DELAY);
    },
    [isLast, nextMovie]
  );

  const handleRate = useCallback(
    (star) => {
      if (transitioning) return;
      setLocalRating(star);
      if (currentMovie) {
        rateMovie(currentMovie.id, star);
        autoAdvance(ratedCount + 1);
      }
    },
    [currentMovie, rateMovie, autoAdvance, transitioning, ratedCount]
  );

  const handleSkip = useCallback(() => {
    if (transitioning) return;
    if (currentMovie) {
      skipMovie(currentMovie.id);
      autoAdvance(ratedCount);
    }
  }, [currentMovie, skipMovie, autoAdvance, transitioning, ratedCount]);

  /* ── Render ── */
  if (loading) {
    return (
      <div className="min-h-screen bg-pp-bg flex items-center justify-center">
        <div className="popcorn-pop text-5xl">🍿</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-pp-bg flex flex-col items-center justify-center gap-4 px-6">
        <p className="text-red-400">{error}</p>
        <button
          onClick={loadMovies}
          className="bg-pp-blue text-white px-6 py-2 rounded-xl"
        >
          Retry
        </button>
      </div>
    );
  }

  if (analyzing) {
    return (
      <div className="min-h-screen bg-pp-bg">
        {showConfetti && <Confetti />}
        <AnalyzingLoader />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-pp-bg">
      {showConfetti && <Confetti />}

      <div className="max-w-md mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="space-y-4">
          <h1 className="font-display text-3xl text-white tracking-wider text-center">
            PopcornPilot
          </h1>
          <ProgressBar current={currentIndex + 1} total={movies.length} />
          <p className="text-pp-muted text-sm text-center">
            Rate a few movies so we can get to know your taste!
          </p>
          {ratedCount < MIN_RATINGS && (
            <p className="text-pp-blue text-xs text-center font-medium">
              Rate at least {MIN_RATINGS - ratedCount} more movie{MIN_RATINGS - ratedCount !== 1 ? "s" : ""} to continue
            </p>
          )}
          {ratedCount >= MIN_RATINGS && ratedCount < MAX_RATINGS && (
            <p className="text-pp-silver text-xs text-center font-medium">
              {ratedCount}/{MAX_RATINGS} rated — you can finish now or keep going!
            </p>
          )}
        </div>

        {/* Movie Card with slide animation */}
        <AnimatePresence mode="wait" custom={direction}>
          {currentMovie && (
            <motion.div
              key={currentMovie.id}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              <MovieCard movie={currentMovie}>
                {/* Star Rating */}
                <div className="flex flex-col items-center gap-4 pt-2">
                  <StarRating rating={localRating} onRate={handleRate} />

                  {/* Haven't seen it */}
                  <button
                    onClick={handleSkip}
                    disabled={transitioning}
                    className="text-pp-muted text-sm hover:text-pp-silver transition-colors underline underline-offset-2 disabled:opacity-40"
                  >
                    Haven't seen it
                  </button>
                </div>
              </MovieCard>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Finish button — shown between 5–9 ratings (at 10 it auto-finishes) */}
        {canFinish && ratedCount < MAX_RATINGS && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleFinish}
            className="w-full py-4 rounded-xl font-semibold text-base bg-white text-pp-bg hover:bg-pp-silver-light shadow-lg shadow-white/10 transition-all"
          >
            Get My Recommendations →
          </motion.button>
        )}
      </div>
    </div>
  );
}

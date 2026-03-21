import React from "react";
import { motion } from "framer-motion";
import GenreTags from "./GenreTags";

/** Poster placeholder SVG icon */
function PosterPlaceholder() {
  return (
    <div className="w-full aspect-[2/3] rounded-xl bg-pp-bg-sec flex items-center justify-center">
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        className="opacity-30"
      >
        {/* Popcorn bucket icon */}
        <rect x="16" y="24" width="32" height="28" rx="4" stroke="#C0C0C0" strokeWidth="2" />
        <path d="M20 24V20a12 12 0 0124 0v4" stroke="#C0C0C0" strokeWidth="2" />
        <circle cx="26" cy="34" r="3" fill="#C0C0C0" opacity="0.5" />
        <circle cx="38" cy="32" r="3" fill="#C0C0C0" opacity="0.5" />
        <circle cx="32" cy="38" r="3" fill="#C0C0C0" opacity="0.5" />
      </svg>
    </div>
  );
}

export default function MovieCard({
  movie,
  children,
  showMatchScore = false,
  className = "",
}) {
  return (
    <motion.div
      className={`bg-pp-card rounded-2xl overflow-hidden shadow-xl border border-white/5 ${className}`}
      whileHover={{ backgroundColor: "var(--bg-card-hover)" }}
      transition={{ duration: 0.2 }}
    >
      {/* Poster */}
      <div className="relative">
        {movie.posterUrl ? (
          <img
            src={movie.posterUrl}
            alt={movie.title}
            className="w-full aspect-[2/3] object-cover"
          />
        ) : (
          <PosterPlaceholder />
        )}
        {showMatchScore && movie.matchScore && (
          <div className="absolute top-3 right-3 bg-pp-blue/90 backdrop-blur-sm text-white text-sm font-mono font-bold px-3 py-1 rounded-full shadow-lg">
            {movie.matchScore}% Match
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 space-y-3">
        <div className="flex items-baseline gap-2">
          <h2 className="font-display text-2xl text-white tracking-wide leading-tight">
            {movie.title}
          </h2>
          <span className="text-pp-muted text-sm flex-shrink-0">
            ({movie.year})
          </span>
        </div>

        <GenreTags genres={movie.genres} />

        <div className="max-h-24 overflow-y-auto pr-1 scrollbar-thin">
          <p className="text-pp-muted text-sm leading-relaxed">
            {movie.description}
          </p>
        </div>

        {/* Slot for rating / action buttons */}
        {children && <div className="pt-2">{children}</div>}
      </div>
    </motion.div>
  );
}

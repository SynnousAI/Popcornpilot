import React from "react";
import { motion } from "framer-motion";

function PlayIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function BookmarkIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
    </svg>
  );
}

function BlockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export default function ActionButtons({ onWatch, onPlaylist, onNever, disabled = false }) {
  return (
    <div className="flex gap-2">
      {/* Watch Now — primary */}
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={onWatch}
        disabled={disabled}
        className="btn-ripple flex-1 flex items-center justify-center gap-2 bg-white text-pp-bg font-semibold text-sm py-3 rounded-xl hover:bg-pp-silver-light transition-colors disabled:opacity-40"
      >
        <PlayIcon />
        Watch Now
      </motion.button>

      {/* Add to Playlist — secondary */}
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={onPlaylist}
        disabled={disabled}
        className="btn-ripple flex-1 flex items-center justify-center gap-2 border border-pp-silver/30 text-pp-silver font-medium text-sm py-3 rounded-xl hover:border-pp-silver hover:text-white transition-colors disabled:opacity-40"
      >
        <BookmarkIcon />
        Playlist
      </motion.button>

      {/* Never Suggest — tertiary */}
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={onNever}
        disabled={disabled}
        className="btn-ripple flex items-center justify-center gap-1 text-pp-danger hover:text-pp-muted text-sm py-3 px-3 rounded-xl transition-colors disabled:opacity-40"
      >
        <BlockIcon />
      </motion.button>
    </div>
  );
}

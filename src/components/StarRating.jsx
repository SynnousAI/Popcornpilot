import React, { useState } from "react";
import { motion } from "framer-motion";

const labels = {
  1: "Bad",
  2: "Meh",
  3: "Okay",
  4: "Great",
  5: "Masterpiece!",
};

export default function StarRating({ rating, onRate, size = 36 }) {
  const [hovered, setHovered] = useState(0);

  const display = hovered || rating || 0;

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="flex gap-1"
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <motion.button
            key={star}
            type="button"
            className="focus:outline-none cursor-pointer"
            onMouseEnter={() => setHovered(star)}
            onClick={() => onRate(star)}
            whileTap={{ scale: 1.3 }}
            animate={
              star <= display
                ? { scale: [1, 1.2, 1], transition: { duration: 0.2 } }
                : { scale: 1 }
            }
          >
            <svg
              width={size}
              height={size}
              viewBox="0 0 24 24"
              fill={star <= display ? "var(--star-filled)" : "none"}
              stroke={star <= display ? "var(--star-filled)" : "var(--star-empty)"}
              strokeWidth="1.5"
              className={star <= display ? "star-glow" : ""}
              style={{ transition: "fill 0.15s, stroke 0.15s" }}
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z" />
            </svg>
          </motion.button>
        ))}
      </div>
      {display > 0 && (
        <motion.span
          key={display}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm font-medium text-pp-silver-light"
        >
          {labels[display]}
        </motion.span>
      )}
    </div>
  );
}

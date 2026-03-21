import React, { useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";

const labels = {
  0.5: "Terrible",
  1: "Bad",
  1.5: "Poor",
  2: "Meh",
  2.5: "Below Avg",
  3: "Okay",
  3.5: "Decent",
  4: "Great",
  4.5: "Amazing",
  5: "Masterpiece!",
};

/**
 * A single star that supports full and half fills.
 * Click on the left half → half star, right half → full star.
 */
function Star({ starIndex, displayValue, size, onHover, onClick }) {
  const ref = useRef(null);
  const full = displayValue >= starIndex;
  const half = !full && displayValue >= starIndex - 0.5;
  const empty = !full && !half;

  const handleMouse = useCallback(
    (e) => {
      if (!ref.current) return;
      const { left, width } = ref.current.getBoundingClientRect();
      const isLeftHalf = e.clientX - left < width / 2;
      onHover(isLeftHalf ? starIndex - 0.5 : starIndex);
    },
    [starIndex, onHover]
  );

  const handleClick = useCallback(
    (e) => {
      if (!ref.current) return;
      const { left, width } = ref.current.getBoundingClientRect();
      const isLeftHalf = e.clientX - left < width / 2;
      onClick(isLeftHalf ? starIndex - 0.5 : starIndex);
    },
    [starIndex, onClick]
  );

  // Unique gradient ID per star so multiple instances don't collide
  const gradId = `half-grad-${starIndex}`;

  return (
    <motion.button
      ref={ref}
      type="button"
      className="focus:outline-none cursor-pointer"
      onMouseMove={handleMouse}
      onClick={handleClick}
      whileTap={{ scale: 1.3 }}
      animate={
        !empty
          ? { scale: [1, 1.15, 1], transition: { duration: 0.2 } }
          : { scale: 1 }
      }
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        strokeWidth="1.5"
        className={!empty ? "star-glow" : ""}
        style={{ transition: "filter 0.15s" }}
      >
        <defs>
          <linearGradient id={gradId}>
            <stop offset="50%" stopColor="var(--star-filled)" />
            <stop offset="50%" stopColor="transparent" />
          </linearGradient>
        </defs>
        <path
          d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"
          fill={
            full
              ? "var(--star-filled)"
              : half
              ? `url(#${gradId})`
              : "none"
          }
          stroke={empty ? "var(--star-empty)" : "var(--star-filled)"}
        />
      </svg>
    </motion.button>
  );
}

export default function StarRating({ rating, onRate, size = 36 }) {
  const [hovered, setHovered] = useState(0);

  const display = hovered || rating || 0;

  // Find the matching label (exact match or round down to nearest .5)
  const labelKey = display > 0 ? Math.round(display * 2) / 2 : 0;

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="flex gap-1"
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            starIndex={star}
            displayValue={display}
            size={size}
            onHover={setHovered}
            onClick={onRate}
          />
        ))}
      </div>
      {display > 0 && (
        <motion.span
          key={labelKey}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm font-medium text-pp-silver-light"
        >
          {labels[labelKey] || `${labelKey}`}
        </motion.span>
      )}
    </div>
  );
}

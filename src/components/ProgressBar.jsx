import React from "react";
import { motion } from "framer-motion";

export default function ProgressBar({ current, total }) {
  const pct = Math.round((current / total) * 100);

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm text-pp-muted font-medium">
          Movie {current} of {total}
        </span>
        <span className="text-sm text-pp-silver font-mono">{pct}%</span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-pp-star-empty overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{
            background: "linear-gradient(90deg, var(--accent-blue), var(--accent-silver-light))",
          }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

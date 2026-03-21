import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import StarRating from "./StarRating";

const backdrop = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const modal = {
  hidden: { opacity: 0, y: 40, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", damping: 25, stiffness: 300 } },
  exit: { opacity: 0, y: 40, scale: 0.95 },
};

export default function FeedbackModal({ movie, onSubmit, onClose }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    if (rating === 0) return;
    onSubmit(movie.id, rating, comment);
    setSubmitted(true);
    setTimeout(onClose, 1500);
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        variants={backdrop}
        initial="hidden"
        animate="visible"
        exit="hidden"
      >
        {/* Overlay */}
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

        {/* Modal */}
        <motion.div
          className="relative bg-pp-bg-sec rounded-2xl border border-white/10 shadow-2xl w-full max-w-md p-6 space-y-5"
          variants={modal}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          {submitted ? (
            <div className="text-center py-8 space-y-3">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", damping: 12 }}
                className="text-5xl"
              >
                🎬
              </motion.div>
              <p className="font-display text-2xl text-white">Thanks for your feedback!</p>
            </div>
          ) : (
            <>
              <div className="text-center space-y-2">
                <p className="text-pp-muted text-sm">Enjoy watching</p>
                <h3 className="font-display text-3xl text-white tracking-wide">
                  {movie.title}
                </h3>
                <p className="text-pp-muted text-sm">
                  Once you've seen the movie, we'd love to hear your feedback!
                </p>
              </div>

              {/* Star Rating */}
              <div className="flex justify-center">
                <StarRating rating={rating} onRate={setRating} size={40} />
              </div>

              {/* Comment */}
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Tell us what you thought... (optional)"
                rows={3}
                className="w-full bg-pp-card border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-pp-muted resize-none focus:outline-none focus:ring-2 focus:ring-pp-blue/50"
              />

              {/* Buttons */}
              <div className="flex gap-3">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={handleSubmit}
                  disabled={rating === 0}
                  className="flex-1 bg-white text-pp-bg font-semibold py-3 rounded-xl hover:bg-pp-silver-light transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Rate Now
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={onClose}
                  className="flex-1 border border-pp-silver/30 text-pp-silver font-medium py-3 rounded-xl hover:border-pp-silver hover:text-white transition-colors"
                >
                  Rate Later
                </motion.button>
              </div>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

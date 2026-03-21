import React from "react";

export default function GenreTags({ genres = [] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {genres.map((genre) => (
        <span
          key={genre}
          className="glass px-3 py-1 rounded-full text-xs font-medium tracking-wide"
          style={{
            background: "var(--genre-chip-bg)",
            color: "var(--genre-chip-text)",
          }}
        >
          {genre}
        </span>
      ))}
    </div>
  );
}

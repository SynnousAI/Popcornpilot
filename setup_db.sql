-- PopcornPilot — Full Database Schema
-- Run: psql -U popcornpilot -d popcornpilot -f setup_db.sql

-- ══════════════════════════════════════════════
-- MOVIES (populated by create_database.py)
-- ══════════════════════════════════════════════
DROP TABLE IF EXISTS user_feedback CASCADE;
DROP TABLE IF EXISTS user_actions CASCADE;
DROP TABLE IF EXISTS ratings CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS movies CASCADE;

CREATE TABLE movies (
    code        TEXT PRIMARY KEY,
    title       TEXT NOT NULL,
    date        TEXT,
    revenue     FLOAT,
    duration    FLOAT,
    languages   TEXT,
    genres      TEXT[],
    summary     TEXT,
    summary_embedding FLOAT[]
);

-- ══════════════════════════════════════════════
-- USERS
-- ══════════════════════════════════════════════
CREATE TABLE users (
    id              SERIAL PRIMARY KEY,
    name            TEXT NOT NULL,
    email           TEXT UNIQUE NOT NULL,
    password_hash   TEXT NOT NULL,
    dob             DATE,
    favorite_genres TEXT[],
    created_at      TIMESTAMP DEFAULT NOW()
);

-- ══════════════════════════════════════════════
-- RATINGS  (onboarding + ongoing)
-- ══════════════════════════════════════════════
CREATE TABLE ratings (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    movie_code  TEXT NOT NULL REFERENCES movies(code) ON DELETE CASCADE,
    rating      FLOAT CHECK (rating BETWEEN 0.5 AND 5),
    skipped     BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMP DEFAULT NOW(),
    UNIQUE (user_id, movie_code)
);

-- ══════════════════════════════════════════════
-- USER PROFILES  (weighted embedding vector)
-- ══════════════════════════════════════════════
CREATE TABLE user_profiles (
    user_id         INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    profile_vector  FLOAT[] NOT NULL,
    updated_at      TIMESTAMP DEFAULT NOW()
);

-- ══════════════════════════════════════════════
-- USER ACTIONS  (watch_now / add_playlist / never_suggest)
-- ══════════════════════════════════════════════
CREATE TABLE user_actions (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    movie_code  TEXT NOT NULL REFERENCES movies(code) ON DELETE CASCADE,
    action      TEXT NOT NULL CHECK (action IN ('watch_now', 'add_playlist', 'never_suggest')),
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ══════════════════════════════════════════════
-- USER FEEDBACK  (post-watch rating + comment)
-- ══════════════════════════════════════════════
CREATE TABLE user_feedback (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    movie_code  TEXT NOT NULL REFERENCES movies(code) ON DELETE CASCADE,
    rating      FLOAT CHECK (rating BETWEEN 0.5 AND 5),
    comment     TEXT,
    created_at  TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_ratings_user ON ratings(user_id);
CREATE INDEX idx_actions_user ON user_actions(user_id);
CREATE INDEX idx_feedback_user ON user_feedback(user_id);

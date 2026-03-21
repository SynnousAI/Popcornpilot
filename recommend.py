"""
PopcornPilot — Recommendation Engine

Provides cosine-similarity-based movie recommendations using
user profile vectors (weighted average of rated movie embeddings).

Used by app.py — can also be run standalone for CLI testing.
"""

import numpy as np
from db_config import get_db_connection


def cosine_similarity(a, b):
    norm_a = np.linalg.norm(a)
    norm_b = np.linalg.norm(b)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return float(np.dot(a, b) / (norm_a * norm_b))


def update_user_profile(user_id, movie_code, rating):
    """Rate a movie and recompute the user's profile vector."""
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        INSERT INTO ratings (user_id, movie_code, rating)
        VALUES (%s, %s, %s)
        ON CONFLICT (user_id, movie_code)
        DO UPDATE SET rating = EXCLUDED.rating, skipped = FALSE;
    """, (user_id, movie_code, rating))

    # Recompute profile as weighted average of all rated movie embeddings
    cur.execute("""
        SELECT m.summary_embedding, r.rating
        FROM ratings r
        JOIN movies m ON r.movie_code = m.code
        WHERE r.user_id = %s AND r.skipped = FALSE AND r.rating IS NOT NULL;
    """, (user_id,))

    results = cur.fetchall()

    if results:
        embeddings = [np.array(row[0]) for row in results]
        weights = [row[1] for row in results]
        new_profile = np.average(embeddings, axis=0, weights=weights).tolist()

        cur.execute("""
            INSERT INTO user_profiles (user_id, profile_vector)
            VALUES (%s, %s)
            ON CONFLICT (user_id)
            DO UPDATE SET profile_vector = EXCLUDED.profile_vector,
                          updated_at = NOW();
        """, (user_id, new_profile))

    conn.commit()
    cur.close()
    conn.close()


def skip_movie(user_id, movie_code):
    """Mark a movie as skipped (haven't seen it)."""
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        INSERT INTO ratings (user_id, movie_code, skipped)
        VALUES (%s, %s, TRUE)
        ON CONFLICT (user_id, movie_code)
        DO UPDATE SET skipped = TRUE, rating = NULL;
    """, (user_id, movie_code))

    conn.commit()
    cur.close()
    conn.close()


def get_onboarding_movies(limit=10):
    """Return random movies from the top 150 highest-revenue films for onboarding."""
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        SELECT code, title, date, genres, summary
        FROM (
            SELECT code, title, date, genres, summary
            FROM movies
            WHERE summary IS NOT NULL
              AND array_length(genres, 1) > 0
              AND title != ''
              AND revenue IS NOT NULL
            ORDER BY revenue DESC
            LIMIT 150
        ) top_movies
        ORDER BY RANDOM()
        LIMIT %s;
    """, (limit,))

    movies = []
    for code, title, date_str, genres, summary in cur.fetchall():
        # Extract year from date string
        year = date_str[:4] if date_str and len(date_str) >= 4 else ""
        # Truncate summary for display
        short_summary = summary[:250] + "..." if len(summary) > 250 else summary
        movies.append({
            "id": code,
            "title": title,
            "description": short_summary,
            "genres": genres or [],
            "posterUrl": None,
            "year": year,
        })

    cur.close()
    conn.close()
    return movies


def get_recommendations(user_id, limit=5):
    """Return top-N movie recommendations based on user profile."""
    conn = get_db_connection()
    cur = conn.cursor()

    # Get user profile
    cur.execute(
        "SELECT profile_vector FROM user_profiles WHERE user_id = %s",
        (user_id,)
    )
    row = cur.fetchone()
    if not row:
        cur.close()
        conn.close()
        return []

    user_profile = np.array(row[0])

    # Get all movies not yet rated/actioned by this user
    cur.execute("""
        SELECT m.code, m.title, m.date, m.genres, m.summary, m.summary_embedding
        FROM movies m
        WHERE m.code NOT IN (
            SELECT movie_code FROM ratings WHERE user_id = %s
        )
        AND m.code NOT IN (
            SELECT movie_code FROM user_actions WHERE user_id = %s AND action = 'never_suggest'
        )
        AND m.summary IS NOT NULL
        AND m.summary_embedding IS NOT NULL;
    """, (user_id, user_id))

    recommendations = []
    for code, title, date_str, genres, summary, emb in cur.fetchall():
        sim = cosine_similarity(user_profile, np.array(emb))
        year = date_str[:4] if date_str and len(date_str) >= 4 else ""
        short_summary = summary[:250] + "..." if len(summary) > 250 else summary
        recommendations.append({
            "id": code,
            "title": title,
            "description": short_summary,
            "genres": genres or [],
            "posterUrl": None,
            "year": year,
            "matchScore": round(sim * 100),
        })

    recommendations.sort(key=lambda x: x["matchScore"], reverse=True)

    cur.close()
    conn.close()
    return recommendations[:limit]


# --- CLI MODE (for testing) ---
if __name__ == "__main__":
    np.set_printoptions(precision=3, suppress=True)

    user_id_input = input("Enter User ID (integer): ").strip()
    user_id = int(user_id_input)

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT profile_vector FROM user_profiles WHERE user_id = %s", (user_id,))
    row = cur.fetchone()
    cur.close()
    conn.close()

    if row:
        print(f"Welcome back, user {user_id}.")
        recs = get_recommendations(user_id)
        print(f"\nTop {len(recs)} recommendations:")
        for i, r in enumerate(recs, 1):
            print(f"  {i}. {r['title']} ({r['year']}) — {r['matchScore']}% match")
    else:
        print("No profile found. Please use the web app to complete onboarding first.")

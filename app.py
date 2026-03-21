"""
PopcornPilot — Flask REST API

Serves the React frontend and provides all API endpoints
for authentication, onboarding, ratings, and recommendations.
"""

import os
import datetime
import bcrypt
import jwt
from functools import wraps
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from db_config import get_db_connection
from recommend import (
    get_onboarding_movies,
    get_recommendations,
    update_user_profile,
    skip_movie,
)

# ── App Setup ──────────────────────────────────────────────
app = Flask(
    __name__,
    static_folder="build",       # React production build
    static_url_path=""
)
CORS(app)

JWT_SECRET = os.environ.get("JWT_SECRET", "popcornpilot-dev-secret-change-in-prod")
JWT_EXPIRY_HOURS = 72


# ══════════════════════════════════════════════════════════
# AUTH HELPERS
# ══════════════════════════════════════════════════════════

def hash_password(password):
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def check_password(password, hashed):
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))


def create_token(user_id, name, email):
    payload = {
        "user_id": user_id,
        "name": name,
        "email": email,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=JWT_EXPIRY_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def token_required(f):
    """Decorator — extracts user_id from JWT Bearer token."""
    @wraps(f)
    def decorated(*args, **kwargs):
        auth = request.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return jsonify({"error": "Missing or invalid token"}), 401
        try:
            token = auth.split(" ", 1)[1]
            data = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
            request.user_id = data["user_id"]
            request.user_name = data.get("name", "")
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token"}), 401
        return f(*args, **kwargs)
    return decorated


# ══════════════════════════════════════════════════════════
# AUTH ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.get_json()
    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    dob = data.get("dob")
    favorite_genres = data.get("favoriteGenres", [])

    if not name or not email or not password:
        return jsonify({"error": "Name, email, and password are required"}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400

    conn = get_db_connection()
    cur = conn.cursor()

    # Check if email already exists
    cur.execute("SELECT id FROM users WHERE email = %s", (email,))
    if cur.fetchone():
        cur.close()
        conn.close()
        return jsonify({"error": "Email already registered"}), 409

    pw_hash = hash_password(password)

    cur.execute("""
        INSERT INTO users (name, email, password_hash, dob, favorite_genres)
        VALUES (%s, %s, %s, %s, %s)
        RETURNING id;
    """, (name, email, pw_hash, dob, favorite_genres))

    user_id = cur.fetchone()[0]
    conn.commit()
    cur.close()
    conn.close()

    token = create_token(user_id, name, email)
    return jsonify({
        "success": True,
        "token": token,
        "user": {"id": user_id, "name": name, "email": email},
    }), 201


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute(
        "SELECT id, name, email, password_hash FROM users WHERE email = %s",
        (email,)
    )
    row = cur.fetchone()
    cur.close()
    conn.close()

    if not row or not check_password(password, row[3]):
        return jsonify({"error": "Invalid email or password"}), 401

    user_id, name, email_db = row[0], row[1], row[2]
    token = create_token(user_id, name, email_db)

    # Check if user has a profile already (completed onboarding)
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT 1 FROM user_profiles WHERE user_id = %s", (user_id,))
    has_profile = cur.fetchone() is not None
    cur.close()
    conn.close()

    return jsonify({
        "success": True,
        "token": token,
        "user": {"id": user_id, "name": name, "email": email_db},
        "hasCompletedOnboarding": has_profile,
    })


# ══════════════════════════════════════════════════════════
# ONBOARDING ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.route("/api/movies/onboarding", methods=["GET"])
@token_required
def onboarding_movies():
    movies = get_onboarding_movies(user_id=request.user_id, limit=10)
    return jsonify({"movies": movies})


@app.route("/api/ratings", methods=["POST"])
@token_required
def submit_rating():
    data = request.get_json()
    movie_id = str(data.get("movieId", ""))
    rating = data.get("rating")

    if not movie_id or rating is None:
        return jsonify({"error": "movieId and rating are required"}), 400

    update_user_profile(request.user_id, movie_id, float(rating))
    return jsonify({"success": True})


@app.route("/api/ratings/skip", methods=["POST"])
@token_required
def skip_rating():
    data = request.get_json()
    movie_id = str(data.get("movieId", ""))

    if not movie_id:
        return jsonify({"error": "movieId is required"}), 400

    skip_movie(request.user_id, movie_id)
    return jsonify({"success": True})


# ══════════════════════════════════════════════════════════
# RECOMMENDATION ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.route("/api/recommendations", methods=["GET"])
@token_required
def recommendations():
    recs = get_recommendations(request.user_id, limit=5)
    return jsonify({"recommendations": recs})


@app.route("/api/movies/action", methods=["POST"])
@token_required
def movie_action():
    data = request.get_json()
    movie_id = str(data.get("movieId", ""))
    action = data.get("action", "")

    if not movie_id or action not in ("watch_now", "add_playlist", "never_suggest"):
        return jsonify({"error": "Valid movieId and action are required"}), 400

    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO user_actions (user_id, movie_code, action)
        VALUES (%s, %s, %s);
    """, (request.user_id, movie_id, action))
    conn.commit()
    cur.close()
    conn.close()

    return jsonify({"success": True})


@app.route("/api/movies/feedback", methods=["POST"])
@token_required
def movie_feedback():
    data = request.get_json()
    movie_id = str(data.get("movieId", ""))
    rating = data.get("rating")
    comment = data.get("comment", "")

    if not movie_id or rating is None:
        return jsonify({"error": "movieId and rating are required"}), 400

    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO user_feedback (user_id, movie_code, rating, comment)
        VALUES (%s, %s, %s, %s);
    """, (request.user_id, movie_id, float(rating), comment))
    conn.commit()

    # Also update the user profile with this new rating
    update_user_profile(request.user_id, movie_id, float(rating))

    cur.close()
    conn.close()

    return jsonify({"success": True})


# ══════════════════════════════════════════════════════════
# LIBRARY  (playlist + watched movies)
# ══════════════════════════════════════════════════════════

@app.route("/api/library", methods=["GET"])
@token_required
def library():
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        SELECT m.code, m.title, m.date, m.genres, m.summary,
               ua.action, ua.created_at
        FROM user_actions ua
        JOIN movies m ON m.code = ua.movie_code
        WHERE ua.user_id = %s
          AND ua.action IN ('watch_now', 'add_playlist')
        ORDER BY ua.created_at DESC;
    """, (request.user_id,))

    movies = []
    for code, title, date_str, genres, summary, action, created_at in cur.fetchall():
        year = date_str[:4] if date_str and len(date_str) >= 4 else ""
        movies.append({
            "id": code,
            "title": title,
            "description": summary,
            "genres": genres or [],
            "posterUrl": None,
            "year": year,
            "action": action,
            "addedAt": created_at.isoformat() if created_at else None,
        })

    cur.close()
    conn.close()
    return jsonify({"movies": movies})


# ══════════════════════════════════════════════════════════
# SERVE REACT (production build)
# ══════════════════════════════════════════════════════════

@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_react(path):
    if path and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, "index.html")


# ══════════════════════════════════════════════════════════
# RUN
# ══════════════════════════════════════════════════════════

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)

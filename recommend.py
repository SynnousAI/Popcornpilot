import psycopg2
import numpy as np


# --- DATABASE CONNECTION ---
def get_db_connection():
    return psycopg2.connect(
        dbname="movierec",
        user="ioannisdrossas",
        host="localhost",
        port="5432"
    )


# --- COSINE SIMILARITY ---
def cosine_similarity(a, b):
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))


# --- PROFILE UPDATE LOGIC ---
def update_user_profile(user_id, movie_code, rating):
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        INSERT INTO ratings (user_id, movie_code, rating)
        VALUES (%s, %s, %s)
        ON CONFLICT (user_id, movie_code) DO UPDATE SET rating = EXCLUDED.rating;
    """, (user_id, movie_code, rating))

    cur.execute("""
        SELECT m.summary_embedding, r.rating
        FROM ratings r
        JOIN movies m ON r.movie_code = m.code
        WHERE r.user_id = %s;
    """, (user_id,))

    results = cur.fetchall()
    embeddings = [np.array(row[0]) for row in results]
    weights = [row[1] for row in results]

    new_profile = np.average(embeddings, axis=0, weights=weights).tolist()

    cur.execute("""
        INSERT INTO user_profiles (user_id, profile_vector)
        VALUES (%s, %s)
        ON CONFLICT (user_id) DO UPDATE SET profile_vector = EXCLUDED.profile_vector;
    """, (user_id, new_profile))

    conn.commit()
    cur.close()
    conn.close()
    return new_profile


# --- ONBOARDING ---
def initial_setup(user_id):
    conn = get_db_connection()
    cur = conn.cursor()

    print(f"\nWelcome {user_id}! Please rate 10 movies.")

    cur.execute("SELECT code, title, summary FROM movies ORDER BY RANDOM() LIMIT 10;")
    random_movies = cur.fetchall()

    for code, title, summary in random_movies:
        print(f"\nTitle: {title}\nSummary: {summary}")
        while True:
            try:
                rating = float(input("Rating (0-5): "))
                if 0 <= rating <= 5:
                    update_user_profile(user_id, code, rating)
                    break
                else:
                    print("Enter a number between 0 and 5.")
            except ValueError:
                print("Invalid input.")

    cur.execute("SELECT profile_vector FROM user_profiles WHERE user_id = %s", (user_id,))
    profile = cur.fetchone()[0]

    cur.close()
    conn.close()
    return profile


# --- MAIN ---
def main():
    np.set_printoptions(precision=3, suppress=True)

    user_id = input("Enter User ID: ").strip()

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT profile_vector FROM user_profiles WHERE user_id = %s", (user_id,))
    row = cur.fetchone()

    cur.close()
    conn.close()

    if row:
        print(f"Welcome back, {user_id}.")
        user_profile = row[0]
    else:
        user_profile = initial_setup(user_id)

    # --- RECOMMENDATIONS ---
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        SELECT code, title, summary, summary_embedding 
        FROM movies 
        WHERE code NOT IN (
            SELECT movie_code FROM ratings WHERE user_id = %s
        );
    """, (user_id,))

    recommendations = []
    for code, title, summary, emb in cur.fetchall():
        sim = cosine_similarity(user_profile, np.array(emb))
        recommendations.append((sim, code, title, summary))

    recommendations.sort(reverse=True)
    top_10 = recommendations[:10]

    print("\nTop 10 recommended movies for you:")
    for i, (sim, code, title, summary) in enumerate(top_10, 1):
        print(f"{i}. {title} (Sim: {sim:.3f}) - Code: {code}")

    # --- UPDATE FLOW ---
    choice = input("\nRate a movie by number (1-10) to update your profile, or 'q' to quit: ")

    if choice.isdigit() and 1 <= int(choice) <= 10:
        idx = int(choice) - 1
        rating = float(input(f"Rate '{top_10[idx][2]}' (0-5): "))

        # store original before update
        original_profile = np.array(user_profile)

        updated_profile = update_user_profile(user_id, top_10[idx][1], rating)
        updated_profile = np.array(updated_profile)

        # ✅ PRINT DIFFERENCE
        delta = updated_profile - original_profile

        print("Profile updated successfully!")


if __name__ == "__main__":
    main()
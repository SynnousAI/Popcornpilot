import csv
import json
import os
from sentence_transformers import SentenceTransformer
from tqdm import tqdm
from db_config import get_db_connection

# --- FILE PATHS (relative to project root) ---
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
metadata_file = os.path.join(SCRIPT_DIR, "MovieSummaries", "MovieSummaries", "movie.metadata.tsv")
summaries_file = os.path.join(SCRIPT_DIR, "MovieSummaries", "MovieSummaries", "plot_summaries.txt")

# --- LOAD MODEL ---
print("Loading sentence-transformer model...")
model = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')

# --- READ SUMMARIES ---
summaries = {}
with open(summaries_file, "r", encoding="utf-8") as f:
    for line in f:
        parts = line.strip().split("\t", 1)
        if len(parts) == 2:
            movie_id, summary = parts
            summaries[movie_id] = summary

print(f"Loaded {len(summaries)} summaries.")

# --- CONNECT TO POSTGRES ---
conn = get_db_connection()
cur = conn.cursor()

# --- RUN SCHEMA (creates all tables) ---
print("Creating database schema...")
with open(os.path.join(SCRIPT_DIR, "setup_db.sql"), "r") as f:
    cur.execute(f.read())
conn.commit()
print("All tables created successfully.")

# --- EMBEDDING FUNCTION ---
def get_embedding(text):
    return model.encode(text).tolist()

# --- COUNT ROWS ---
with open(metadata_file, "r", encoding="utf-8") as f:
    total_rows = sum(1 for _ in f)

# --- PROCESS DATA ---
with open(metadata_file, "r", encoding="utf-8") as f:
    reader = csv.reader(f, delimiter="\t")

    inserted_count = 0

    for row in tqdm(reader, total=total_rows, desc="Inserting movies"):
        try:
            movie_id = row[0].strip()
            summary = summaries.get(movie_id)

            if not summary:
                continue

            title = row[2].strip()
            date = row[3].strip()
            revenue = float(row[4]) if row[4].strip() else None
            duration = float(row[5]) if row[5] else None
            languages = row[6].strip()

            # --- PARSE GENRES ---
            raw_genres = row[8].strip()

            genres_list = []
            if raw_genres:
                genre_dict = json.loads(raw_genres)
                genres_list = list(genre_dict.values())

            # --- EMBEDDING ---
            embedding = get_embedding(summary)

            # --- INSERT ---
            cur.execute("""
                INSERT INTO movies (
                    code, title, date, revenue, duration, languages,
                    genres, summary, summary_embedding
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (code) DO NOTHING;
            """, (
                movie_id, title, date, revenue, duration, languages,
                genres_list, summary, embedding
            ))

            inserted_count += 1

        except Exception as e:
            print(f"Skipping row due to error: {e}")
            continue

conn.commit()
cur.close()
conn.close()

print(f"\nDone! Inserted {inserted_count} movies with summaries, genres, and embeddings.")

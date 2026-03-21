import csv
import json
import psycopg2
from sentence_transformers import SentenceTransformer
from tqdm import tqdm

# --- FILE PATHS ---
metadata_file = "MovieSummaries/movie.metadata.tsv"
summaries_file = "MovieSummaries/plot_summaries.txt"

# --- LOAD MODEL ---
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
conn = psycopg2.connect(
    dbname="movierec",
    user="ioannisdrossas",
    host="localhost",
    port="5432"
)
cur = conn.cursor()

# --- RESET TABLE ---
cur.execute("DROP TABLE IF EXISTS movies;")
conn.commit()

# --- CREATE TABLE ---
cur.execute("""
CREATE TABLE movies (
    code TEXT PRIMARY KEY,
    title TEXT,
    date TEXT,
    duration FLOAT,
    languages TEXT,
    genres TEXT[],              -- ✅ NEW COLUMN
    summary TEXT,
    summary_embedding FLOAT[]
);
""")
conn.commit()

print("Table created successfully with genres + embeddings.")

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
            duration = float(row[5]) if row[5] else None
            languages = row[6].strip()

            # --- PARSE GENRES ---
            raw_genres = row[8].strip()

            genres_list = []
            if raw_genres:
                genre_dict = json.loads(raw_genres)
                genres_list = list(genre_dict.values())  # keep only names

            # --- EMBEDDING ---
            embedding = get_embedding(summary)

            # --- INSERT ---
            cur.execute("""
                INSERT INTO movies (
                    code, title, date, duration, languages,
                    genres, summary, summary_embedding
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s);
            """, (
                movie_id, title, date, duration, languages,
                genres_list, summary, embedding
            ))

            inserted_count += 1

        except Exception as e:
            print(f"Skipping row due to error: {e}")
            continue

conn.commit()
cur.close()
conn.close()

print(f"Inserted {inserted_count} movies with summaries + genres.")
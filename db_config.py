"""
PopcornPilot — Centralized DB Configuration

All database connection parameters are read from environment variables
with sensible defaults. Override via .env or export before running.
"""

import os

DB_NAME = os.environ.get("PP_DB_NAME", "popcornpilot")
DB_USER = os.environ.get("PP_DB_USER", "popcornpilot")
DB_PASS = os.environ.get("PP_DB_PASS", "popcornpilot")
DB_HOST = os.environ.get("PP_DB_HOST", "localhost")
DB_PORT = os.environ.get("PP_DB_PORT", "5432")


def get_db_connection():
    import psycopg2
    return psycopg2.connect(
        dbname=DB_NAME,
        user=DB_USER,
        password=DB_PASS,
        host=DB_HOST,
        port=DB_PORT,
    )

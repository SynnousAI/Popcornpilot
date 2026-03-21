# PopcornPilot 🍿

AI-powered movie recommendation app with a premium dark cinema aesthetic.

**Stack:** React + Tailwind CSS frontend, Flask REST API backend, PostgreSQL + sentence-transformer embeddings for recommendations.

## Quick Start

```bash
git clone <repo-url> && cd Popcornpilot
chmod +x setup.sh
./setup.sh
```

The setup script automatically:
1. Checks prerequisites (Python 3, Node.js, npm)
2. Installs PostgreSQL if missing (macOS/Linux)
3. Creates the database and user
4. Sets up a Python virtual environment + installs dependencies
5. Downloads the CMU MovieSummaries dataset (~46 MB)
6. Generates embeddings and populates the movie database
7. Installs Node.js dependencies

### After setup, start the app:

**Terminal 1 — Backend:**
```bash
source venv/bin/activate
python app.py
```

**Terminal 2 — Frontend:**
```bash
npm start
```

Open **http://localhost:3000** in your browser.

## Environment Variables

Override database config via environment variables before running `setup.sh`:

| Variable | Default | Description |
|---|---|---|
| `PP_DB_NAME` | `popcornpilot` | PostgreSQL database name |
| `PP_DB_USER` | `popcornpilot` | PostgreSQL user |
| `PP_DB_PASS` | `popcornpilot` | PostgreSQL password |
| `PP_DB_HOST` | `localhost` | Database host |
| `PP_DB_PORT` | `5432` | Database port |
| `JWT_SECRET` | (dev default) | Secret for JWT tokens |

## Prerequisites

- **Python 3.8+**
- **Node.js 18+**
- **PostgreSQL 14+**

All are auto-installed by `setup.sh` on macOS (Homebrew) and Linux (apt/dnf/pacman).

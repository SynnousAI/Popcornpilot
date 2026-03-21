#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════
# PopcornPilot — Automated Setup Script
# Works on macOS and Linux. No hardcoded system parameters.
# ══════════════════════════════════════════════════════════════
set -euo pipefail

# ── Colors ────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color
BOLD='\033[1m'

info()  { echo -e "${BLUE}[INFO]${NC}  $*"; }
ok()    { echo -e "${GREEN}[OK]${NC}    $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC}  $*"; }
fail()  { echo -e "${RED}[FAIL]${NC}  $*"; exit 1; }
step()  { echo -e "\n${CYAN}${BOLD}── $* ──${NC}"; }

# ── Project root = wherever this script lives ─────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"
info "Project root: $SCRIPT_DIR"

# ── DB config (override via environment if desired) ───────────
PP_DB_NAME="${PP_DB_NAME:-popcornpilot}"
PP_DB_USER="${PP_DB_USER:-popcornpilot}"
PP_DB_PASS="${PP_DB_PASS:-popcornpilot}"
PP_DB_HOST="${PP_DB_HOST:-localhost}"
PP_DB_PORT="${PP_DB_PORT:-5432}"

export PP_DB_NAME PP_DB_USER PP_DB_PASS PP_DB_HOST PP_DB_PORT

# ── Detect OS ─────────────────────────────────────────────────
OS="$(uname -s)"
case "$OS" in
  Linux*)  PLATFORM="linux"  ;;
  Darwin*) PLATFORM="macos"  ;;
  *)       fail "Unsupported OS: $OS (this script supports Linux and macOS)" ;;
esac
info "Detected platform: $PLATFORM"

# ══════════════════════════════════════════════════════════════
# 1. CHECK PREREQUISITES
# ══════════════════════════════════════════════════════════════
step "Checking prerequisites"

# ── Python 3 ──
if command -v python3 &>/dev/null; then
  PYTHON="python3"
elif command -v python &>/dev/null && python --version 2>&1 | grep -q "Python 3"; then
  PYTHON="python"
else
  fail "Python 3 is required but not found. Install it first:\n  macOS:  brew install python\n  Linux:  sudo apt install python3 python3-venv python3-pip"
fi
PY_VERSION="$($PYTHON --version 2>&1)"
ok "Python: $PY_VERSION ($PYTHON)"

# ── pip ──
if ! $PYTHON -m pip --version &>/dev/null; then
  fail "pip not found. Install it:\n  $PYTHON -m ensurepip --upgrade"
fi
ok "pip available"

# ── venv module ──
if ! $PYTHON -c "import venv" &>/dev/null; then
  warn "venv module missing. Attempting to install..."
  if [ "$PLATFORM" = "linux" ]; then
    sudo apt-get install -y python3-venv || fail "Could not install python3-venv"
  else
    fail "venv module not available. Reinstall Python with: brew install python"
  fi
fi
ok "venv module available"

# ── Node.js / npm ──
if command -v node &>/dev/null; then
  NODE_VERSION="$(node --version)"
  ok "Node.js: $NODE_VERSION"
else
  fail "Node.js is required but not found. Install it first:\n  macOS:  brew install node\n  Linux:  sudo apt install nodejs npm\n  Or:     https://nodejs.org"
fi

if command -v npm &>/dev/null; then
  NPM_VERSION="$(npm --version)"
  ok "npm: $NPM_VERSION"
else
  fail "npm not found."
fi

# ══════════════════════════════════════════════════════════════
# 2. INSTALL / CHECK POSTGRESQL
# ══════════════════════════════════════════════════════════════
step "Setting up PostgreSQL"

if command -v psql &>/dev/null; then
  PSQL_VERSION="$(psql --version)"
  ok "PostgreSQL client: $PSQL_VERSION"
else
  info "PostgreSQL not found — installing..."
  if [ "$PLATFORM" = "macos" ]; then
    if command -v brew &>/dev/null; then
      brew install postgresql@16 || brew install postgresql
      brew services start postgresql@16 2>/dev/null || brew services start postgresql 2>/dev/null || true
    else
      fail "Homebrew not found. Install PostgreSQL manually:\n  https://www.postgresql.org/download/macosx/"
    fi
  elif [ "$PLATFORM" = "linux" ]; then
    if command -v apt-get &>/dev/null; then
      sudo apt-get update -qq
      sudo apt-get install -y postgresql postgresql-contrib
      sudo systemctl start postgresql 2>/dev/null || sudo service postgresql start 2>/dev/null || true
      sudo systemctl enable postgresql 2>/dev/null || true
    elif command -v dnf &>/dev/null; then
      sudo dnf install -y postgresql-server postgresql-contrib
      sudo postgresql-setup --initdb 2>/dev/null || true
      sudo systemctl start postgresql
      sudo systemctl enable postgresql
    elif command -v pacman &>/dev/null; then
      sudo pacman -Sy --noconfirm postgresql
      sudo -u postgres initdb -D /var/lib/postgres/data 2>/dev/null || true
      sudo systemctl start postgresql
      sudo systemctl enable postgresql
    else
      fail "Unsupported package manager. Install PostgreSQL manually."
    fi
  fi
  ok "PostgreSQL installed"
fi

# ── Ensure PostgreSQL is running ──
info "Checking if PostgreSQL is running..."
MAX_RETRIES=5
RETRY=0
until pg_isready -h "$PP_DB_HOST" -p "$PP_DB_PORT" -q 2>/dev/null; do
  RETRY=$((RETRY + 1))
  if [ $RETRY -ge $MAX_RETRIES ]; then
    fail "PostgreSQL is not running on ${PP_DB_HOST}:${PP_DB_PORT}. Start it manually:\n  macOS:  brew services start postgresql\n  Linux:  sudo systemctl start postgresql"
  fi
  warn "PostgreSQL not ready yet — retrying ($RETRY/$MAX_RETRIES)..."
  sleep 2
done
ok "PostgreSQL is running on ${PP_DB_HOST}:${PP_DB_PORT}"

# ── Determine which superuser can create roles/databases ──
# Try common superuser names; on macOS Homebrew it's the current user,
# on Linux it's usually 'postgres'.
PG_SUPER=""
for candidate in "$(whoami)" "postgres"; do
  if psql -U "$candidate" -d postgres -c "SELECT 1;" &>/dev/null 2>&1; then
    PG_SUPER="$candidate"
    break
  fi
  # On Linux, try via sudo -u postgres
  if [ "$candidate" = "postgres" ] && sudo -u postgres psql -d postgres -c "SELECT 1;" &>/dev/null 2>&1; then
    PG_SUPER="sudo_postgres"
    break
  fi
done

if [ -z "$PG_SUPER" ]; then
  fail "Cannot connect to PostgreSQL as a superuser.\n  Try running: sudo -u postgres psql\n  Then create the role manually:\n    CREATE USER ${PP_DB_USER} WITH PASSWORD '${PP_DB_PASS}' CREATEDB;\n    CREATE DATABASE ${PP_DB_NAME} OWNER ${PP_DB_USER};"
fi
ok "PostgreSQL superuser access via: $PG_SUPER"

# Helper to run SQL as the superuser
run_psql_super() {
  if [ "$PG_SUPER" = "sudo_postgres" ]; then
    sudo -u postgres psql -d postgres -tAc "$1" 2>/dev/null
  else
    psql -U "$PG_SUPER" -d postgres -tAc "$1" 2>/dev/null
  fi
}

# ── Create role if it doesn't exist ──
ROLE_EXISTS=$(run_psql_super "SELECT 1 FROM pg_roles WHERE rolname='${PP_DB_USER}';" || echo "")
if [ "$ROLE_EXISTS" != "1" ]; then
  info "Creating PostgreSQL role: ${PP_DB_USER}"
  run_psql_super "CREATE USER ${PP_DB_USER} WITH PASSWORD '${PP_DB_PASS}' CREATEDB;" || true
  ok "Role '${PP_DB_USER}' created"
else
  ok "Role '${PP_DB_USER}' already exists"
  # Ensure password is set (in case it was created without one)
  run_psql_super "ALTER USER ${PP_DB_USER} WITH PASSWORD '${PP_DB_PASS}';" || true
fi

# ── Create database if it doesn't exist ──
DB_EXISTS=$(run_psql_super "SELECT 1 FROM pg_database WHERE datname='${PP_DB_NAME}';" || echo "")
if [ "$DB_EXISTS" != "1" ]; then
  info "Creating database: ${PP_DB_NAME}"
  run_psql_super "CREATE DATABASE ${PP_DB_NAME} OWNER ${PP_DB_USER};" || true
  ok "Database '${PP_DB_NAME}' created"
else
  ok "Database '${PP_DB_NAME}' already exists"
fi

# ── Verify connection as the app user ──
if PGPASSWORD="$PP_DB_PASS" psql -U "$PP_DB_USER" -h "$PP_DB_HOST" -p "$PP_DB_PORT" -d "$PP_DB_NAME" -c "SELECT 1;" &>/dev/null; then
  ok "Successfully connected to '${PP_DB_NAME}' as '${PP_DB_USER}'"
else
  warn "Password auth may not be configured. Checking pg_hba.conf..."
  warn "If connection fails, edit pg_hba.conf to allow md5/scram-sha-256 auth for local connections."
  warn "Then restart PostgreSQL:  sudo systemctl restart postgresql"
fi

# ══════════════════════════════════════════════════════════════
# 3. PYTHON VIRTUAL ENVIRONMENT + DEPENDENCIES
# ══════════════════════════════════════════════════════════════
step "Setting up Python virtual environment"

VENV_DIR="$SCRIPT_DIR/venv"
if [ ! -d "$VENV_DIR" ]; then
  info "Creating virtual environment at: $VENV_DIR"
  $PYTHON -m venv "$VENV_DIR"
  ok "Virtual environment created"
else
  ok "Virtual environment already exists"
fi

# Activate
# shellcheck disable=SC1091
source "$VENV_DIR/bin/activate"
ok "Virtual environment activated"

info "Upgrading pip..."
pip install --upgrade pip --quiet

info "Installing Python dependencies..."
pip install -r "$SCRIPT_DIR/requirements.txt" --quiet
ok "All Python dependencies installed"

# ══════════════════════════════════════════════════════════════
# 4. POPULATE MOVIE DATABASE
# ══════════════════════════════════════════════════════════════
step "Populating movie database"

# Check if movies table already has data
MOVIE_COUNT=$(PGPASSWORD="$PP_DB_PASS" psql -U "$PP_DB_USER" -h "$PP_DB_HOST" -p "$PP_DB_PORT" -d "$PP_DB_NAME" -tAc "SELECT COUNT(*) FROM movies;" 2>/dev/null || echo "0")

if [ "$MOVIE_COUNT" -gt 0 ] 2>/dev/null; then
  ok "Movie database already populated ($MOVIE_COUNT movies). Skipping."
  info "To re-populate, drop the movies table first and re-run this script."
else
  # Check that the dataset files exist
  if [ ! -f "$SCRIPT_DIR/MovieSummaries/MovieSummaries/movie.metadata.tsv" ]; then
    # Try extracting from tar.gz
    if [ -f "$SCRIPT_DIR/MovieSummaries.tar.gz" ]; then
      info "Extracting MovieSummaries.tar.gz..."
      tar -xzf "$SCRIPT_DIR/MovieSummaries.tar.gz" -C "$SCRIPT_DIR"
      ok "Dataset extracted"
    else
      # Download from CMU source
      DATASET_URL="http://www.cs.cmu.edu/~ark/personas/data/MovieSummaries.tar.gz"
      info "Downloading CMU MovieSummaries dataset (~46 MB)..."
      if command -v curl &>/dev/null; then
        curl -L -o "$SCRIPT_DIR/MovieSummaries.tar.gz" "$DATASET_URL"
      elif command -v wget &>/dev/null; then
        wget -O "$SCRIPT_DIR/MovieSummaries.tar.gz" "$DATASET_URL"
      else
        fail "Neither curl nor wget found. Download manually:\n  $DATASET_URL\n  Place MovieSummaries.tar.gz in the project root."
      fi
      ok "Dataset downloaded"
      info "Extracting MovieSummaries.tar.gz..."
      tar -xzf "$SCRIPT_DIR/MovieSummaries.tar.gz" -C "$SCRIPT_DIR"
      ok "Dataset extracted"
    fi
  fi

  info "Running create_database.py (this generates embeddings — may take 10-30 minutes)..."
  $PYTHON "$SCRIPT_DIR/create_database.py"
  ok "Movie database populated!"
fi

# ══════════════════════════════════════════════════════════════
# 5. INSTALL NODE DEPENDENCIES
# ══════════════════════════════════════════════════════════════
step "Installing Node.js dependencies"

if [ -d "$SCRIPT_DIR/node_modules" ]; then
  ok "node_modules already exists. Skipping npm install."
  info "Run 'npm install' manually to update dependencies."
else
  info "Running npm install..."
  npm install --prefix "$SCRIPT_DIR"
  ok "Node dependencies installed"
fi

# ══════════════════════════════════════════════════════════════
# 6. DONE — PRINT INSTRUCTIONS
# ══════════════════════════════════════════════════════════════
step "Setup complete!"

echo ""
echo -e "${GREEN}${BOLD}  🍿  PopcornPilot is ready to go!${NC}"
echo ""
echo -e "  To start the app, open ${BOLD}two terminal windows${NC} in this directory:"
echo ""
echo -e "  ${CYAN}Terminal 1 — Flask backend:${NC}"
echo -e "    cd $(printf '%q' "$SCRIPT_DIR")"
echo -e "    source venv/bin/activate"
echo -e "    python app.py"
echo ""
echo -e "  ${CYAN}Terminal 2 — React frontend:${NC}"
echo -e "    cd $(printf '%q' "$SCRIPT_DIR")"
echo -e "    npm start"
echo ""
echo -e "  Then open ${BOLD}http://localhost:3000${NC} in your browser."
echo ""
echo -e "  ${YELLOW}Environment variables (current):${NC}"
echo -e "    PP_DB_NAME=$PP_DB_NAME  PP_DB_USER=$PP_DB_USER  PP_DB_HOST=$PP_DB_HOST  PP_DB_PORT=$PP_DB_PORT"
echo ""

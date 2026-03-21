import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../services/api";

/* ── Password Strength ── */
function getStrength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const strengthColors = ["", "#EF4444", "#F97316", "#EAB308", "#22C55E"];
const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];

/* ── Genre Chips ── */
const ALL_GENRES = [
  "Action", "Adventure", "Animation", "Comedy", "Crime",
  "Documentary", "Drama", "Family", "Fantasy", "History",
  "Horror", "Mystery", "Romance", "Sci-Fi", "Sport",
  "Thriller", "War", "Western", "Music / Musical",
];

/* ── Google Icon ── */
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

/* ── Age Calculator ── */
function calcAge(dobStr) {
  if (!dobStr) return null;
  const dob = new Date(dobStr);
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  if (
    now.getMonth() < dob.getMonth() ||
    (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate())
  )
    age--;
  return age;
}

/* ══════════════════════════════════════════
   MAIN COMPONENT
   ══════════════════════════════════════════ */
export default function Login() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("register"); // "register" | "login"
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Register fields
  const [rName, setRName] = useState("");
  const [rEmail, setREmail] = useState("");
  const [rDob, setRDob] = useState("");
  const [rPw, setRPw] = useState("");
  const [selectedGenres, setSelectedGenres] = useState(["Action", "Adventure", "Drama"]);

  // Login fields
  const [lEmail, setLEmail] = useState("");
  const [lPw, setLPw] = useState("");

  const age = calcAge(rDob);
  const strength = getStrength(rPw);

  const toggleGenre = (g) => {
    setSelectedGenres((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
    );
  };

  const handleRegister = useCallback(async () => {
    setError("");
    if (!rName || !rEmail || !rDob || !rPw) {
      setError("Please fill in all fields.");
      return;
    }
    if (!rEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (rPw.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (age !== null && age < 13) {
      setError("You must be at least 13 years old to register.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.register(rName, rEmail, rPw, rDob, selectedGenres);
      if (res.error) {
        setError(res.error);
      } else {
        localStorage.setItem("pp_token", res.token);
        localStorage.setItem("pp_user", JSON.stringify(res.user));
        navigate("/onboarding");
      }
    } catch {
      setError("Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [rName, rEmail, rDob, rPw, age, selectedGenres, navigate]);

  const handleLogin = useCallback(async () => {
    setError("");
    if (!lEmail || !lPw) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.login(lEmail, lPw);
      if (res.error) {
        setError(res.error);
      } else {
        localStorage.setItem("pp_token", res.token);
        localStorage.setItem("pp_user", JSON.stringify(res.user));
        navigate(res.hasCompletedOnboarding ? "/recommendations" : "/onboarding");
      }
    } catch {
      setError("Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [lEmail, lPw, navigate]);

  const todayStr = new Date().toISOString().split("T")[0];

  return (
    <div className="min-h-screen bg-pp-bg flex items-start justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-pp-bg-sec rounded-2xl border border-white/5 shadow-2xl p-7 space-y-6"
      >
        {/* Logo */}
        <div>
          <h1 className="font-display text-4xl tracking-wider text-white">
            Popcorn<span className="text-pp-blue">Pilot</span>
          </h1>
          <p className="text-pp-muted text-sm mt-1">Your personal cinema guide.</p>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 rounded-xl overflow-hidden border border-white/10">
          <button
            onClick={() => { setTab("register"); setError(""); }}
            className={`py-3 text-sm font-medium transition-all ${
              tab === "register"
                ? "bg-white text-pp-bg"
                : "text-pp-muted hover:bg-white/5"
            }`}
          >
            Create Account
          </button>
          <button
            onClick={() => { setTab("login"); setError(""); }}
            className={`py-3 text-sm font-medium transition-all ${
              tab === "login"
                ? "bg-white text-pp-bg"
                : "text-pp-muted hover:bg-white/5"
            }`}
          >
            Sign In
          </button>
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── REGISTER FORM ── */}
        {tab === "register" && (
          <motion.div
            key="register"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            {/* Full Name */}
            <div>
              <label className="block text-[10.5px] font-medium uppercase tracking-widest text-pp-muted mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={rName}
                onChange={(e) => setRName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full bg-pp-card border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-pp-muted focus:outline-none focus:ring-2 focus:ring-pp-blue/50 transition"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-[10.5px] font-medium uppercase tracking-widest text-pp-muted mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={rEmail}
                onChange={(e) => setREmail(e.target.value)}
                placeholder="jane@example.com"
                className="w-full bg-pp-card border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-pp-muted focus:outline-none focus:ring-2 focus:ring-pp-blue/50 transition"
              />
            </div>

            {/* Date of Birth */}
            <div>
              <label className="block text-[10.5px] font-medium uppercase tracking-widest text-pp-muted mb-1.5">
                Date of Birth
              </label>
              <input
                type="date"
                value={rDob}
                onChange={(e) => setRDob(e.target.value)}
                max={todayStr}
                className="w-full bg-pp-card border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-pp-blue/50 transition [color-scheme:dark]"
              />
              {age !== null && (
                <p
                  className="text-xs mt-1.5"
                  style={{
                    color:
                      age < 13
                        ? "#EF4444"
                        : age < 18
                        ? "#F97316"
                        : "#22C55E",
                  }}
                >
                  {age < 13
                    ? "⚠ You must be at least 13 years old."
                    : age < 18
                    ? `✓ Age: ${age} — Some content may be restricted.`
                    : `✓ Age: ${age} — Full access unlocked.`}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-[10.5px] font-medium uppercase tracking-widest text-pp-muted mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={rPw}
                onChange={(e) => setRPw(e.target.value)}
                placeholder="Min. 8 characters"
                className="w-full bg-pp-card border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-pp-muted focus:outline-none focus:ring-2 focus:ring-pp-blue/50 transition"
              />
              {/* Strength bar */}
              <div className="h-1 rounded-full bg-pp-star-empty mt-2 overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  animate={{
                    width: `${strength * 25}%`,
                    backgroundColor: strengthColors[strength] || "transparent",
                  }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              {strength > 0 && (
                <p className="text-xs mt-1" style={{ color: strengthColors[strength] }}>
                  {strengthLabels[strength]}
                </p>
              )}
            </div>

            {/* Genre Chips */}
            <div>
              <label className="block text-[10.5px] font-medium uppercase tracking-widest text-pp-muted mb-2.5">
                Favourite Genres
              </label>
              <div className="flex flex-wrap gap-2">
                {ALL_GENRES.map((g) => {
                  const active = selectedGenres.includes(g);
                  return (
                    <button
                      key={g}
                      onClick={() => toggleGenre(g)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                        active
                          ? "border-pp-blue text-pp-blue bg-pp-blue/10"
                          : "border-white/10 text-pp-muted hover:border-pp-silver/30 hover:text-pp-silver"
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit */}
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleRegister}
              disabled={loading}
              className="w-full bg-white text-pp-bg font-display text-lg tracking-wide py-3.5 rounded-xl hover:bg-pp-silver-light transition-colors disabled:opacity-50 shadow-lg shadow-white/10"
            >
              {loading ? "Creating..." : "Create My Account"}
            </motion.button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-pp-muted text-xs">or</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            {/* Google */}
            <button className="w-full flex items-center justify-center gap-3 border border-white/10 rounded-xl py-3 text-sm text-pp-muted hover:text-white hover:border-white/20 transition-colors">
              <GoogleIcon />
              Continue with Google
            </button>

            <p className="text-center text-pp-muted text-xs">
              Already have an account?{" "}
              <button
                onClick={() => { setTab("login"); setError(""); }}
                className="text-pp-blue hover:underline"
              >
                Sign in
              </button>
            </p>
          </motion.div>
        )}

        {/* ── LOGIN FORM ── */}
        {tab === "login" && (
          <motion.div
            key="login"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div>
              <label className="block text-[10.5px] font-medium uppercase tracking-widest text-pp-muted mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={lEmail}
                onChange={(e) => setLEmail(e.target.value)}
                placeholder="jane@example.com"
                className="w-full bg-pp-card border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-pp-muted focus:outline-none focus:ring-2 focus:ring-pp-blue/50 transition"
              />
            </div>

            <div>
              <label className="block text-[10.5px] font-medium uppercase tracking-widest text-pp-muted mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={lPw}
                onChange={(e) => setLPw(e.target.value)}
                placeholder="Your password"
                className="w-full bg-pp-card border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-pp-muted focus:outline-none focus:ring-2 focus:ring-pp-blue/50 transition"
              />
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleLogin}
              disabled={loading}
              className="w-full bg-white text-pp-bg font-display text-lg tracking-wide py-3.5 rounded-xl hover:bg-pp-silver-light transition-colors disabled:opacity-50 shadow-lg shadow-white/10"
            >
              {loading ? "Signing in..." : "Sign In"}
            </motion.button>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-pp-muted text-xs">or</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <button className="w-full flex items-center justify-center gap-3 border border-white/10 rounded-xl py-3 text-sm text-pp-muted hover:text-white hover:border-white/20 transition-colors">
              <GoogleIcon />
              Continue with Google
            </button>

            <p className="text-center text-pp-muted text-xs">
              No account yet?{" "}
              <button
                onClick={() => { setTab("register"); setError(""); }}
                className="text-pp-blue hover:underline"
              >
                Register
              </button>
            </p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

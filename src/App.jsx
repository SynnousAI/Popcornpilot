import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./screens/Login";
import OnboardingRating from "./screens/OnboardingRating";
import Recommendations from "./screens/Recommendations";
import Library from "./screens/Library";
import { api } from "./services/api";

/** Simple auth guard — redirects to login if no token */
function ProtectedRoute({ children }) {
  if (!api.isLoggedIn()) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Screen 1 — Login / Register */}
        <Route path="/" element={<Login />} />

        {/* Screen 2 — Onboarding (protected) */}
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <OnboardingRating />
            </ProtectedRoute>
          }
        />

        {/* Screen 3 — Recommendations (protected) */}
        <Route
          path="/recommendations"
          element={
            <ProtectedRoute>
              <Recommendations />
            </ProtectedRoute>
          }
        />

        {/* Screen 4 — Library (protected) */}
        <Route
          path="/library"
          element={
            <ProtectedRoute>
              <Library />
            </ProtectedRoute>
          }
        />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

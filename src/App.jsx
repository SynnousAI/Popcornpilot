import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import OnboardingRating from "./screens/OnboardingRating";
import Recommendations from "./screens/Recommendations";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Screen 1 (login/signup) would live here — e.g. path="/" */}
        <Route path="/onboarding" element={<OnboardingRating />} />
        <Route path="/recommendations" element={<Recommendations />} />

        {/* Default redirect — change to "/" once Screen 1 exists */}
        <Route path="*" element={<Navigate to="/onboarding" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

"use client";

import { create } from "zustand";

type FinancePreferencesState = {
  dashboardDensity: "comfortable" | "compact";
  showForecasts: boolean;
  setDashboardDensity: (density: "comfortable" | "compact") => void;
  setShowForecasts: (showForecasts: boolean) => void;
};

export const useFinancePreferences = create<FinancePreferencesState>((set) => ({
  dashboardDensity: "comfortable",
  showForecasts: true,
  setDashboardDensity: (dashboardDensity) => set({ dashboardDensity }),
  setShowForecasts: (showForecasts) => set({ showForecasts })
}));

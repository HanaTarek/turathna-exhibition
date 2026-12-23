"use client";
import { createContext, useContext } from "react";

const RoundContext = createContext(null);
export const useRound = () => useContext(RoundContext);

export function RoundProvider({ value, children }) {
  return <RoundContext.Provider value={value}>{children}</RoundContext.Provider>;
}

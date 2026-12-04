import { useContext } from "react";
import { WniDataContext } from "./WniDataContextValue.js";

export function useWniData() {
  const context = useContext(WniDataContext);
  if (!context)
    throw new Error("useWniData harus digunakan di dalam WniDataProvider.");
  return context;
}

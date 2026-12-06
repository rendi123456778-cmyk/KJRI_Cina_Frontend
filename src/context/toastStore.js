import { createContext, useContext } from "react";

// context ini membagi fungsi toast ke semua halaman tanpa oper-oper props.
export const ToastContext = createContext(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider.");
  }
  return context;
}

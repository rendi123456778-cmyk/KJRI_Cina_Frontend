import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ToastContext } from "./toastStore.js";

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});

  const clearTimer = useCallback((id) => {
    if (timersRef.current[id]) {
      window.clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
  }, []);

  const dismiss = useCallback(
    (id) => {
      clearTimer(id);
      setToasts((current) => current.filter((item) => item.id !== id));
    },
    [clearTimer],
  );

  const scheduleDismiss = useCallback(
    (id, duration) => {
      clearTimer(id);
      if (duration > 0) {
        timersRef.current[id] = window.setTimeout(() => {
          dismiss(id);
        }, duration);
      }
    },
    [clearTimer, dismiss],
  );

  const pushToast = useCallback(
    ({ type = "info", message, duration, loading = false }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const resolvedDuration =
        duration !== undefined
          ? duration
          : loading
            ? 0
            : type === "error"
              ? 6000
              : 4000;

      setToasts((current) => [
        ...current.slice(-4),
        { id, type, message, loading },
      ]);
      scheduleDismiss(id, resolvedDuration);
      return id;
    },
    [scheduleDismiss],
  );

  const updateToast = useCallback(
    (id, { type = "info", message, duration, loading = false }) => {
      const resolvedDuration =
        duration !== undefined
          ? duration
          : loading
            ? 0
            : type === "error"
              ? 6000
              : 4000;

      setToasts((current) =>
        current.map((item) =>
          item.id === id ? { ...item, type, message, loading } : item,
        ),
      );
      scheduleDismiss(id, resolvedDuration);
    },
    [scheduleDismiss],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  const api = useMemo(
    () => ({
      toasts,
      dismiss,
      update: updateToast,
      success: (message, duration) =>
        pushToast({ type: "success", message, duration }),
      error: (message, duration) =>
        pushToast({ type: "error", message, duration }),
      info: (message, duration) =>
        pushToast({ type: "info", message, duration }),
      loading: (message) =>
        pushToast({ type: "info", message, loading: true, duration: 0 }),
    }),
    [dismiss, pushToast, toasts, updateToast],
  );

  return <ToastContext.Provider value={api}>{children}</ToastContext.Provider>;
}

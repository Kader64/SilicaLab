import { useEffect, useRef, useState } from "react";
import { useNavigationGuard } from "./useNavigationGuard";

interface UseExamGuardOptions {
  active: boolean;
  initialWarnings: number;
  limit: number;
  onFocusLoss: () => Promise<{ focusLossCount: number; isCancelled: boolean } | void>;
  onLimitReached: () => void;
  onAbandon: () => Promise<void>;
}

export function useExamGuard({
  active,
  initialWarnings,
  limit,
  onFocusLoss,
  onLimitReached,
  onAbandon,
}: UseExamGuardOptions) {
  const [warnings, setWarnings] = useState(initialWarnings);
  const [warningOpen, setWarningOpen] = useState(false);

  const countRef = useRef(initialWarnings);
  const onLimitRef = useRef(onLimitReached);
  const onFocusLossRef = useRef(onFocusLoss);
  const navigation = useNavigationGuard(active);

  useEffect(() => {
    countRef.current = initialWarnings;
    setWarnings(initialWarnings);
  }, [initialWarnings]);

  useEffect(() => {
    onLimitRef.current = onLimitReached;
    onFocusLossRef.current = onFocusLoss;
  });

  useEffect(() => {
    if (!active) return;
    let away = false;

    const handleLeave = async () => {
      if (away) return;
      away = true;

      const optimisticNext = countRef.current + 1;
      countRef.current = optimisticNext;
      setWarnings(optimisticNext);

      if (optimisticNext >= limit) {
        onLimitRef.current();
      } else {
        setWarningOpen(true);
      }

      try {
        const res = await onFocusLossRef.current();
        if (res) {
          countRef.current = res.focusLossCount;
          setWarnings(res.focusLossCount);
          if (res.isCancelled || res.focusLossCount >= limit) {
            onLimitRef.current();
          }
        }
      } catch {}
    };

    const handleBack = () => {
      away = false;
    };

    const handleVisibility = () => {
      if (document.hidden) {
        void handleLeave();
      } else {
        handleBack();
      }
    };

    window.addEventListener("blur", handleLeave);
    window.addEventListener("focus", handleBack);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("blur", handleLeave);
      window.removeEventListener("focus", handleBack);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [active, limit]);

  async function leaveAnyway() {
    try {
      await onAbandon();
    } finally {
      navigation.leave();
    }
  }

  return {
    warnings,
    warningOpen: warningOpen && warnings < limit,
    dismissWarning: () => setWarningOpen(false),
    leaveDialogOpen: navigation.blocked,
    stay: navigation.stay,
    allowLeaving: navigation.allowLeaving,
    leaveAnyway,
  };
}
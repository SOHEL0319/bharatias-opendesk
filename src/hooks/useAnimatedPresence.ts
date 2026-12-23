import { useCallback, useEffect, useRef, useState } from 'react';

function isReducedMotionPreferred(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useAnimatedPresence(isOpen: boolean, durationMs = 190) {
  const [shouldRender, setShouldRender] = useState<boolean>(isOpen);
  const [isClosing, setIsClosing] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
      return;
    }

    if (shouldRender) {
      if (isReducedMotionPreferred() || durationMs <= 0) {
        setIsClosing(false);
        setShouldRender(false);
        return;
      }
      setIsClosing(true);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setIsClosing(false);
        setShouldRender(false);
      }, durationMs);
    }

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isOpen, durationMs, shouldRender]);

  const requestClose = useCallback(
    (onComplete?: () => void) => {
      if (isReducedMotionPreferred() || durationMs <= 0) {
        onComplete?.();
        return;
      }
      if (isClosing) return;
      setIsClosing(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setIsClosing(false);
        onComplete?.();
      }, durationMs);
    },
    [durationMs, isClosing],
  );

  return { shouldRender, isClosing, requestClose };
}

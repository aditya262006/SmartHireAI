import { useEffect, useRef, useState } from 'react';

/**
 * Tracks browser tab switches (visibilitychange) during an interview.
 */
export function useMovementDetector() {
  const [tabSwitches, setTabSwitches] = useState(0);
  const metricsRef = useRef({ tabSwitches: 0 });

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        metricsRef.current.tabSwitches += 1;
        setTabSwitches(metricsRef.current.tabSwitches);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const getMetricsAndReset = () => {
    const currentMetrics = { tabSwitches: metricsRef.current.tabSwitches };
    metricsRef.current = { tabSwitches: 0 };
    setTabSwitches(0);
    return currentMetrics;
  };

  return { getMetricsAndReset, tabSwitches };
}

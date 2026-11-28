import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

/**
 * Handles Android's back button while mounted. `handler` returns true when it dealt with the
 * press (e.g. closed a sheet); false lets it through to the next listener and finally to the
 * system (navigate back / leave the app).
 *
 * Listeners run newest first, so a sheet opened on top of another closes before the one below.
 */
export function useHardwareBack(handler: () => boolean) {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => latest.current());
    return () => sub.remove();
  }, []);
}

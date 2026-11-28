import { useCallback, useState } from 'react';

/**
 * What a persistent sheet shows, and whether it's open. Setting an item opens the sheet with it;
 * setting null only closes it, keeping the item so the sheet slides away with its content (and
 * stays mounted, so the next open is instant).
 */
export function useSheetItem<T>() {
  const [state, setState] = useState<{ item: T | null; open: boolean }>({
    item: null,
    open: false,
  });
  const set = useCallback(
    (item: T | null) =>
      setState((s) => (item === null ? { ...s, open: false } : { item, open: true })),
    []
  );
  return [state.item, state.open, set] as const;
}

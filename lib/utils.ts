/**
 * Converts the color palette into Tailwind-compatible CSS variable references.
 * foundations.primary[6] → { primary: { 6: 'var(--color-primary-6)' } }
 * These vars are injected at runtime via themes.brand.light / .dark in _layout.tsx.
 */
export function toTailwindVars(palette: Record<string, Record<string, string>>) {
  return Object.fromEntries(
    Object.entries(palette).map(([group, shades]) => [
      group,
      Object.fromEntries(
        Object.keys(shades).map((shade) => [shade, `var(--color-${group}-${shade})`])
      ),
    ])
  );
}

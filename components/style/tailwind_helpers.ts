// ./components/style/tailwind-helpers.ts

/**
 * Converts the color palette into Tailwind-compatible CSS variable references.
 * This file has ZERO imports so it can be safely used by build tools.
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

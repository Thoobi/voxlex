import { vars } from 'nativewind';
import { colors } from './color';

const toVars = (set: Record<string, Record<string | number, string>>) =>
  vars(
    Object.fromEntries(
      Object.entries(set).flatMap(([group, shades]) =>
        Object.entries(shades).map(([shade, hex]) => [`--color-${group}-${shade}`, hex])
      )
    )
  );

export const themes = {
  brand: {
    light: toVars(colors.foundations),
    dark: toVars(colors.foundationsDark),
  },
};

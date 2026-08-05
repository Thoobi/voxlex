/** @type {import('tailwindcss').Config} */
import { colors } from './components/style/color';
import { toTailwindVars } from './lib/utils';
import { fontvariants } from './components/style/fonts';
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],

  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: toTailwindVars(colors.foundations),
      fontFamily: {
        instrument: [fontvariants.instrumentRegular],
        'instrument-italic': [fontvariants.instrumentItalic],
      },
    },
  },
  plugins: [],
};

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
        promptThin: [fontvariants.promptThin],
        'prompt-thin-italic': [fontvariants.promptThinItalic],
        promptExtraLight: [fontvariants.promptExtraLight],
        'prompt-extra-light-italic': [fontvariants.promptExtraLightItalic],
        promptLight: [fontvariants.promptLight],
        'prompt-light-italic': [fontvariants.promptLightItalic],
        promptRegular: [fontvariants.promptRegular],
        'prompt-italic': [fontvariants.promptRegularItalic],
        promptMedium: [fontvariants.promptMedium],
        'prompt-medium-italic': [fontvariants.promptMediumItalic],
        promptBold: [fontvariants.promptBold],
        'prompt-bold-italic': [fontvariants.promptBoldItalic],
        promptExtraBold: [fontvariants.promptExtraBold],
        'prompt-extra-bold-italic': [fontvariants.promptExtraBoldItalic],
        promptBlack: [fontvariants.promptBlack],
        'prompt-black-italic': [fontvariants.promptBlackItalic],
      },
    },
  },
  plugins: [],
};

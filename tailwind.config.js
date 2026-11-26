/** @type {import('tailwindcss').Config} */
const jiti = require('jiti')(__dirname);
const { colors } = jiti('./components/style/color.ts');
const { toTailwindVars } = jiti('./components/style/tailwind_helpers.ts');
const { fontvariants } = jiti('./components/style/fonts.ts');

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

// @gorhom/bottom-sheet passes dependency arrays to Reanimated hooks (useAnimatedStyle,
// useDerivedValue, ...). Reanimated 4 ignores them on native and warns once per call site,
// which floods the console. The warning comes from library code and is harmless, so we drop
// only that exact message and let every other warning through.
const IGNORED_WARNINGS = ['Dependencies should only be used on the web'];

if (__DEV__) {
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    const first = args[0];
    if (typeof first === 'string' && IGNORED_WARNINGS.some((msg) => first.includes(msg))) {
      return;
    }
    originalWarn(...args);
  };
}

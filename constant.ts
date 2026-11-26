export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;

/** Height of the collapsed player sheet (mini player + the tab bar beneath it). */
export const PLAYER_COLLAPSED_HEIGHT = 140;

/**
 * Portal host for in-app overlays (+ menu, long-press menu, shelf editor/picker). It lives inside
 * @gorhom/bottom-sheet's own PortalProvider, so overlays and bottom-sheet modals share one provider.
 * Never add a second <PortalProvider>: it would capture the bottom-sheet modals and hide them.
 */
export const APP_PORTAL_HOST = 'voxlex-overlays';

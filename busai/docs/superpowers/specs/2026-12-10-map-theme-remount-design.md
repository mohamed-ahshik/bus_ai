# Map Theme Refresh on Android — Design Spec

**Status:** Draft for review
**Date:** 2026-12-10
**Platform:** Android (React Native + Expo). iOS and web behavior unchanged.
**Related:** PR #8 (`fix: reset map style when switching back to light theme`) is merged but is not sufficient for this case. PR #9 (navigation theme) is unrelated and still open.

---

## 1. Intent

Make the Nearby map follow the app's theme in both directions on Android.

Current behavior:

- App dark → map dark and correct. The map uses `DARK_MAP_STYLE` (`#202622` land color).
- App light → map stays dark and incorrect. The map shows Google's native night palette (`#1b2a3f`), not `LIGHT_MAP_STYLE`.

The map must return to a light map when the user selects light mode.

## 2. Evidence

- Screenshot pixels: the dark-mode map land is `#202622` (the app's `DARK_MAP_STYLE`). The light-mode map land is `#1b2a3f` (Google's native night palette).
- `react-native-maps` 1.27.2 Android/Fabric applies `userInterfaceStyle` only when the native map is created: `MapViewManager.java:124-132` maps it to `GoogleMapOptions.mapColorScheme`.
- The runtime setter is intentionally empty: `MapViewManager.java:478-480` (`// do nothing (initialProp)`).
- `customMapStyle` updates at runtime, but `LIGHT_MAP_STYLE` only simplifies POIs. It has no colors and cannot clear the native dark base.
- `Appearance.setColorScheme` changes the native app UI mode, but it cannot change an existing map's explicit `mapColorScheme`. Rejected.

## 3. Behavior

- On Android, recreate the native map when the app's resolved theme changes.
- Use a key on the native `MapView`:

```tsx
key={Platform.OS === "android" ? (dark ? "dark" : "light") : "map"}
```

- When the key changes, React unmounts the old map and creates a new one. The new map reads the current `userInterfaceStyle` and `customMapStyle` at creation.
- The `region` prop restores the camera position after remount. Markers and other overlays re-render.
- A brief tile reload during the theme change is acceptable. Theme changes are rare.
- iOS keeps its current behavior: `AIRMap` implements `setUserInterfaceStyle` at runtime, so it does not need a remount.
- Web keeps its current behavior: `GoogleMap.web.tsx` already reapplies styles through `setOptions`.
- No data, marker, or location behavior changes.

## 4. Scope

### In scope

- `components/GoogleMap.tsx`: import `Platform`; add the theme-based key to the native `MapView`.
- One file, no dependencies.

### Out of scope

- `Appearance.setColorScheme` (rejected above).
- Patching `react-native-maps` to implement the runtime setter (upstream work).
- Map palette or `mapStyle.ts` changes.
- iOS or web map changes.
- Theme hydration changes.
- Camera animation preservation across the remount.
- Automated component tests (the repo has no React Native component test harness).

## 5. Risks

- **Brief map reload.** The whole map reloads when the theme changes. The region prop should restore the camera, but the tiles can flash. Verify on Android.
- **Stale map state.** `mapReady`, `mapRef`, and marker rendering must remain correct after the native view is replaced. Verify the camera, markers, user dot, and zoom controls.
- **No automated visual test.** The final check must run on an Android device or emulator.

## 6. Verification

- `npm test` passes (6 suites, 29 tests).
- `npx tsc --noEmit` has the same 24 pre-existing errors as `main`; no new errors.
- Android manual checks:
  - Start in dark mode, switch to light: the map becomes light.
  - Start in light mode, switch to dark: the map becomes dark.
  - Switch between themes several times: no crash, and the map remains usable.
  - After each switch, confirm the camera region, bus-stop markers, user-location dot, and zoom controls.
- iOS smoke check: theme switching remains correct without a remount.
- Web smoke check: theme switching remains correct.

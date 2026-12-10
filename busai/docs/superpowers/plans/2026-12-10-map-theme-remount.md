# Map Theme Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Recreate the Android native map when the app theme changes so the map follows light and dark mode in both directions.

**Architecture:** `react-native-maps` applies `userInterfaceStyle` only when the native map is created. A stable key on the native `MapView`, derived from the resolved theme on Android, forces a remount on theme changes and reapplies `userInterfaceStyle` and `customMapStyle`.

**Tech Stack:** React Native 0.83, Expo 55, react-native-maps 1.27.2.

**Spec:** `docs/superpowers/specs/2026-12-10-map-theme-remount-design.md`

## Global Constraints

- Android only: use a theme-based key on Android; keep the key stable on iOS.
- Exact key: `Platform.OS === "android" ? (dark ? "dark" : "light") : "map"`.
- No new dependencies.
- Modify only `components/GoogleMap.tsx`.
- iOS keeps its runtime `userInterfaceStyle` update; web is unchanged.
- A brief map tile reload on theme change is accepted.
- `npx tsc --noEmit` has 24 known pre-existing errors on `main`; no new errors are allowed.
- `npm test` must stay at 29/29 passing.
- No React Native component test harness exists; visual checks are manual on Android.

## Review Focus

1. Dark → light and light → dark both show the correct map style. (Manual Android check.)
2. Camera region, bus-stop markers, user dot, and zoom controls remain correct after the remount. (Manual Android check.)
3. iOS and web behavior does not change. (Code inspection plus smoke check.)
4. The key does not change on unrelated re-renders, so the map does not reload unnecessarily. (Code inspection.)
5. Rapid theme toggles do not crash or leave an empty map. (Manual Android check.)

## File Structure

- Modify `components/GoogleMap.tsx` — import `Platform`; add the theme-based key to the native `MapView`.

---

### Task 1: Recreate the Android map on theme change

**Files:**
- Modify: `components/GoogleMap.tsx`
- Test: none (no component test harness)

**Interfaces:**
- Consumes: the existing `dark: boolean` prop.
- Produces: no API change. The component keeps the same props and imperative handle.

- [ ] **Step 1: Import `Platform`**

Add `Platform` to the existing `react-native` import in `components/GoogleMap.tsx` (currently it imports only the `ViewStyle` type).

- [ ] **Step 2: Add the key to `MapView`**

On the native `<MapView>` in `components/GoogleMap.tsx`, add:

```tsx
key={Platform.OS === "android" ? (dark ? "dark" : "light") : "map"}
```

Keep every other prop unchanged.

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: the same 24 pre-existing errors as `main`; no error in `components/GoogleMap.tsx`.

- [ ] **Step 4: Run tests**

Run: `npm test`
Expected: 6 suites, 29 tests passing.

- [ ] **Step 5: Commit**

```bash
git add components/GoogleMap.tsx
git commit -m "fix: recreate map when Android theme changes"
```

- [ ] **Step 6: Manual Android verification (device/emulator required)**

- Start in dark mode, switch to light: the map becomes light.
- Start in light mode, switch to dark: the map becomes dark.
- After each switch, confirm the camera region, bus-stop markers, user dot, and zoom controls.
- Toggle several times quickly: the app does not crash and the map stays usable.
- iOS smoke check: the map still follows the theme without a remount.
- Web smoke check: the map still follows the theme.

Record the result in the PR. If a device is not available, state that the visual check is still required before merge.

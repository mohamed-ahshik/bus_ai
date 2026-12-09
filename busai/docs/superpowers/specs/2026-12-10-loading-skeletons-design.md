# Loading Skeletons — Bus + Train Design Spec

**Status:** Draft for review
**Date:** 2026-12-10
**Platform:** React Native + Expo (iOS, Android, web), light + dark themes
**Chosen treatment:** Shimmer sweep (option B from the visual companion mockups)

---

## 1. Intent

Every first-load data state in the app currently shows a centered spinner (or a misleading half-rendered screen). Replace those with layout-matched skeleton placeholders using a slow shimmer sweep, so the app feels responsive, content does not jump when data arrives, and loading is visually consistent across Bus and Train.

The shimmer is a neutral block with a soft gradient highlight sweeping left to right, per the B mockup the user selected.

## 2. Goals

- Every first-load data state across Bus and Train has a skeleton that mirrors the geometry of the real content.
- One shared skeleton primitive and theme tokens; per-screen skeleton compositions.
- No layout shift when real data replaces the skeleton.
- Light and dark theme support.
- Respect OS Reduce Motion: static blocks instead of shimmer.
- Failed loads resolve to a compact retryable error — never a skeleton or a misleading empty state.
- No new dependencies.

## 3. Non-goals

- Changing data fetching, caching, or polling behavior.
- Skeletons during background refresh/polling when cached data is on screen.
- Redesigning the existing Train error cards or any empty states — they stay as they are.
- Map tile or marker loading placeholders (the map stays live).
- Image placeholders or app-launch splash changes.
- Automated UI/component tests; this repo's Jest setup only covers `lib/train` (see §10).

## 4. Anti-goals

- Fake content inside skeletons (no invented bus numbers, times, or station names). Skeletons are abstract blocks only.
- Brand-colored skeleton blocks; skeletons stay neutral so they never read as data.
- Replacing useful static chrome (headers, line names/badges, search fields) with skeletons.
- One animation timer per block.

## 5. Approaches considered

**A. Custom shared primitive + per-screen compositions (chosen).**
A small `Skeleton` block built on React Native's core `Animated` plus `expo-linear-gradient` (already in `package.json`, currently unused elsewhere). One shared animation value drives every mounted block. Per-screen files compose rows/cards that copy the real layout constants. Full control of theme tokens, reduce-motion, web, and accessibility; no dependency.

**B. Add a skeleton library (`react-native-skeleton-placeholder`, `moti/skeleton`).**
Faster to start, but adds a dependency, gives less control over theming and Reduce Motion, and introduces unverified web behavior. Rejected.

**C. Keep spinners but restyle them.**
Does not fix layout jump or perceived performance, and does not match the chosen design. Rejected.

## 6. Shared skeleton system

### 6.1 Files

- `components/skeletons/Skeleton.tsx` — the primitive block.
- `components/skeletons/NearbyStopsSkeleton.tsx`
- `components/skeletons/StopArrivalsSkeleton.tsx` (list + grid variants)
- `components/skeletons/RouteStopsSkeleton.tsx`
- `components/skeletons/BookmarksSkeleton.tsx`
- `components/skeletons/TrainStatusSkeleton.tsx`
- `components/skeletons/TrainTimingsSkeleton.tsx` (network-loading content, timing card, also-at row)

Per-screen compositions live together under `components/skeletons/` so screen files stay readable and each composition can import the same real-layout constants where practical.

### 6.2 `Skeleton` primitive

```ts
type SkeletonProps = {
  width: number | `${number}%`;
  height: number;
  radius?: number;          // default 6
  style?: StyleProp<ViewStyle>;
};
```

Behavior:

- Renders a neutral block (`overflow: "hidden"`, `borderRadius`) in `colors.skeletonBase`.
- Once measured with `onLayout`, renders a gradient band inside: transparent → `colors.skeletonHighlight` → transparent, width ≈ 60% of the block.
- Band translates from `-blockWidth` to `+blockWidth` over 1400ms, linear, looping.
- All mounted blocks share one module-level `Animated.Value` (ref-counted start/stop) so the sweep is in phase across the screen; native driver on.
- No band until width is known; the base block is already visible.
- Unmounting the last block stops the loop.
- Reduce Motion: check `AccessibilityInfo.isReduceMotionEnabled()` and subscribe to changes; when enabled, no band and static blocks at ~85% opacity.
- Accessibility: decorative. Set `accessible={false}`, `importantForAccessibility="no-hide-descendants"`, and `aria-hidden` on web.

### 6.3 Theme tokens

Add two tokens to `AppColors` in `lib/theme.ts` and both palettes:

| Token | Light | Dark |
|---|---|---|
| `skeletonBase` | `#e9e9e9` | `#2c2c2c` |
| `skeletonHighlight` | `rgba(255,255,255,0.75)` | `rgba(255,255,255,0.07)` |

No skeleton colors are hard-coded in screens.

### 6.4 Loading rule

Show a skeleton only when there is no data to display:

- Bus arrivals: `useBusArrivals().isLoading` (true only on first load; 30s polling and refetches keep cached rows). On Stop detail, also hold the skeleton while the static services query is loading, so the list cannot grow or reorder after live arrivals render. Do not gate on the destination-name map: names may update in place without shifting layout. If the static services query errors, show the live list.
- Nearby stops: `isLoading && nearestStops.length === 0` — the hook's `isLoading` also turns true while re-locating on pull-to-refresh, and the existing rows must stay.
- Train network: `networkQuery.isLoading`.
- Train timings: `timingsQuery.isLoading`.
- Bookmarks: `!loaded` for the list; the per-card services query uses its own `isLoading` for the inline bar.
- On query error the skeleton unmounts and the screen's error state renders (see §7.7). A skeleton must never be the terminal state for a failed query.

Skeletons must match final row/card heights and paddings so nothing shifts on arrival. Exact bar widths are approximate; vertical geometry is not.

## 7. Screen-by-screen

### 7.1 Nearby — `app/(tabs)/index.tsx`

**Loading:** header address area + stop list.

- Header: replace the address text with a 14px-high bar at ~60% width and a 9px-high bar at ~30% width below it. Keep the map-point icon and search icon. Keep the real map.
- List: 6 rows inside the existing rounded section, mirroring `BusStopRow`:
  - 80px road-label column; first row gets a 9px-high bar (~48px wide).
  - 40px circle.
  - Name line 13px (~70% width) and meta line 11px (~40%).
  - Row padding 16/14 and separators inset 80px, matching the loaded list.
- The map and its refresh button stay live; markers simply appear with data.

**Failure:** the stops query error is exposed by the hook; the list section shows `InlineError("Couldn't load nearby bus stops", refetch)`. The "No bus stops found nearby" empty state renders only when the query succeeded with zero stops.

**Do not** skeleton the list during pull-to-refresh once rows are shown (see §6.4).

### 7.2 Stop detail — `app/stop/[id].tsx`

**Loading:** arrivals body only; the sticky header, stop name, back button, bookmark star, timestamp row, and List/Grid toggle stay real. The toggle stays interactive, and the skeleton follows the selected mode.

- **List mode:** 6 rows matching `BusArrivalRow`:
  - 64×48 service badge (radius 12).
  - 76×36 bookmark pill below it.
  - Destination 13px line (~60%) and meta 11px line (~45%).
  - WAB column 18px, deck column 24px, arrival strip 104px: 44×28 ETA bar, 10×6 load pill, `Next: …` bar 64×10.
  - Trailing 20px arrow.
  - Row vertical padding 20, bottom border.
- **Grid mode:** 6 cards (2 columns, 12px gaps, 16px padding) matching `BusArrivalCard`:
  - 56×42 badge, compact bookmark 58×14, destination 10px (~70%), bus type 9px (~40%), WAB + timing bars.
  - Card padding 14, radius 16, 1px border.

The `Updated: —` timestamp is left as-is.

**Failure:** if live arrivals fail and `staticServices` is available, keep the known service rows (with `No Est.` values) and show a compact `InlineError("Live arrivals unavailable", refetch)` above the list. If static services are also unavailable, show the full `InlineError("Couldn't load bus arrivals", refetch)` in the body. The "No bus services available" empty state renders only when both queries succeeded.

### 7.3 Route detail — `app/route/[id].tsx`

**Loading:** header stats value + direction-1 stop list.

- Stats card: keep the label "Remaining Stops" but replace the value (`0 to Terminal`) with a 90×14 bar. This avoids showing a misleading zero.
- Nav-row subtitle: replace `To Terminal` (a fallback, not real data) with a 70×9 bar until the terminal is known.
- Body: 6 route rows with the real rhythm — 28px dot column, station name 15px (~55%), stop code 11px (~30%), 40px horizontal padding, 40px top padding, 48px row gaps.
- No green/grey route line during skeleton.
- Direction toggle stays hidden until route data exists (existing `hasOpposite` condition); no placeholder for it.

**Failure:** expose `isError` and `refetch` from `useRouteData`; on error the body shows `InlineError("Couldn't load this route", refetch)` and the stats value shows `—` instead of a skeleton.

### 7.4 Bookmarks — `app/(tabs)/bookmarks.tsx`

**Loading:** header + saved list while AsyncStorage hydrates (`!loaded`).

- Restructure so the real header (title, subtitle, Edit) renders during hydration instead of being replaced by the full-screen spinner.
- Body: 5 card skeletons matching `BookmarkCard`:
  - 48px tile (radius 12), name 13px (~65%), second line 10px (~45%), services line 11px (~55%; vary present/absent across cards).
  - Right side: "STOP" label bar 9px (~30%), code bar 18px (~40%), 20px arrow.
  - Card padding 16, radius 16, 1px border, 12px gaps, section label above.
- Empty state still renders only after `loaded` and when there are no bookmarks.

**Hydration failure:** `AsyncStorage.getItem` must always settle the provider — on rejection set bookmarks to `[]` and still set `loaded` to true, so a storage read failure shows the empty state instead of an endless skeleton.

**Inline services line:** in whole-stop cards, replace the small `ActivityIndicator` with a 90×10 skeleton bar in the same text row. If that query fails, show `—` as today; card navigation still works.

### 7.5 Train Status — `components/train/StatusView.tsx`

**Loading (`isPending && !data`):** banner + line cards.

- Banner: one 72px-high skeleton card (radius 16) in place of "Checking train network status…".
- 9 line cards: keep the real line badge and line name (static data), replace only the status area (7px dot, 64×12 status bar) with skeletons. Do not show the green "Normal" label before alerts have loaded — currently it renders misleadingly during the pending state.
- No alert box in skeletons.
- Error state stays exactly as today.

### 7.6 Train Timings — `components/train/TimingsView.tsx`

Remove both full-area spinners/early returns. Keep the real `StationSearch`, the "BROWSE BY LINE" label, and the real `LineBrowser` (it only needs static `TRAIN_LINES`) in every loading state.

**Network loading (`networkQuery.isLoading`)** — the skeleton mirrors what is actually about to appear:

- A query is typed → 4 skeleton station-result rows (instead of "No stations found.").
- A line is selected (tapped while loading) → skeleton line strip (rail + 5 dot/label groups, height measured from `LineStrip`) plus a short hint bar.
- Neither → skeleton of the "Choose a line or search" empty-state card, same footprint (padding, radius, icon circle, two text bars), so a false empty state never flashes.

No timing card is shown during network loading: no station is selected on cold open.

**Departures loading (`timingsQuery.isLoading`, station + line selected):** keep strip and direction toggle real; replace the bordered spinner box with a skeleton `TimingCard` (name 18px ~55%, code 10.5px ~35%, countdown 88×31 at right, divider plus 4 rows at 36px with time/ETA bars). Show the also-at row skeleton only when `station.lines.length > 1`; it is ~40px so it does not disappear for single-line stations.

Error states (network or timings) stay unchanged.

### 7.7 Failed loads — shared rule

A skeleton is never a terminal state. When a query errors, React Query sets `isLoading` false and the screen replaces the skeleton with a retryable error.

New shared component:

- `components/InlineError.tsx` — props `{ message: string; onRetry: () => void; compact?: boolean }`.
- Rounded 16 card, 1px border, 16px padding; message 13px in `colors.mutedFg`; retry text "Tap to retry" 12px/700 in `colors.primary`.
- `compact` renders a single-row banner for use above content that is still useful.
- Bus screens use this component. Train keeps its existing error cards (message + Tap to retry).

Per screen:

- **Nearby:** hook exposes the stops query's `isError`; see §7.1.
- **Stop detail:** partial-data behavior in §7.2.
- **Route detail:** body error card in §7.3.
- **Bookmarks:** hydration failure in §7.4.
- **Train Status / Timings:** existing error states are kept; skeletons unmount on `isError`.

No artificial skeleton timeout is introduced. If a fetch never settles, a skeleton can persist; request timeouts remain the transport's concern and are out of scope.

## 8. Accessibility and motion

- Shimmer loop is 1.4s, linear, low contrast, and never flashes more than three times per second.
- Reduce Motion on → static blocks (no gradient band).
- Skeleton containers are decorative and hidden from screen readers; once data loads, the real content is announced normally as today.
- No text or controls inside skeletons, so there is nothing focusable while loading except the real header/search/toggle chrome.

## 9. Performance

- One `Animated.Value` for all blocks on screen; ref-counted.
- Native driver transforms only.
- Per-block work limited to a single `onLayout` measurement.
- Max ~40 animated blocks per screen (6 grid cards × ~6 blocks); acceptable.
- Skeleton trees unmount immediately when real content renders.

## 10. Verification

- `npx tsc --noEmit` passes.
- `npm test` passes (existing `lib/train` suites unaffected).
- Manual checks on iOS simulator (light + dark) and web:
  - Cold start each screen: skeleton geometry matches loaded content; no jump when data lands.
  - Pull-to-refresh / 30s polling: content stays, no skeleton.
  - Reduce Motion enabled: blocks are static.
  - VoiceOver/TalkBack focus skips skeletons.
  - Failure: force errors (offline or bad endpoint) and cold-open each screen. Skeleton becomes a retryable error, retry recovers, and no bus screen shows a bare empty state on failure. Bookmarks shows its empty state when hydration fails.
- No new automated UI tests in this pass; the project has no React Native component test setup and Jest only matches `lib/train` tests.

## 11. Calls made during review

These were settled while the spec was checked; they are my calls, not user decisions. Flag any you disagree with.

1. **Timings network skeleton is state-aware.** A timing-card skeleton on cold open would be a lie: no station is selected, and the next real state is the empty-state card, the line strip, or search results. The skeleton mirrors those three states instead.
2. **Stop detail gates on static services too.** `mergedServices` grows/reorders when `staticServices` resolves after live arrivals; the skeleton waits for both, but not for destination names.
3. **Also-at skeleton is interchange-only.** It renders only when `station.lines.length > 1`, avoiding a row that vanishes on single-line stations.
4. **Route subtitle is skeletonized.** `To Terminal` is a fallback, not data, so it becomes a bar until the real terminal loads.
5. **Stop detail keeps partial data.** A live-arrivals failure with known static services shows the service rows plus a compact retry banner, not a full error takeover.
6. **Bookmarks treats a storage failure as empty.** Hydration always completes; the tab never hangs on a skeleton because AsyncStorage rejected.

## 12. Out of scope

- Offline detection, stale-data banners, and automatic retry scheduling; React Query's existing retry policy stays.
- Artificial skeleton timeouts (see §7.7).
- Empty-state redesigns and the existing Train error cards.
- Map tiles, map pins, and image loading.
- Skeleton for the bus stop search dropdown.
- Changes to React Query configuration or caching.
- Android-specific layout work beyond the shared components.

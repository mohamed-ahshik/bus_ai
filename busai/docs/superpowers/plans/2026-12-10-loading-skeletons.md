# Loading Skeletons Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace first-load spinners with layout-matched shimmer skeletons across bus and train screens, and make failed loads end in retryable errors instead of skeletons or false empty states.

**Architecture:** A shared `Skeleton` primitive renders themed blocks with one shared shimmer loop and its own Reduce Motion subscription. Per-screen composition files copy the real row/card geometry. Screens switch between skeleton, content, and error using the existing React Query states; bus failures use a shared `InlineError`, while Train keeps its existing error cards.

**Tech Stack:** React Native `Animated`, `expo-linear-gradient` (already installed, currently unused), React Query v5, the existing `useAppTheme()` colors.

**Spec:** `docs/superpowers/specs/2026-12-10-loading-skeletons-design.md`

## Global Constraints

- Theme tokens: light `skeletonBase #e9e9e9`, `skeletonHighlight rgba(255,255,255,0.75)`; dark `#2c2c2c`, `rgba(255,255,255,0.07)`.
- Shimmer: 1400ms, linear, looping; band ≈ 60% of block width; native driver on iOS/Android, JS on web.
- Reduce Motion: static blocks at ~85% opacity, no gradient band.
- Skeletons are decorative: `accessible={false}`, `importantForAccessibility="no-hide-descendants"`, `aria-hidden`.
- No new dependencies. Use `expo-linear-gradient` and core `Animated` only.
- Show skeletons only on first load, using the predicates in spec §6.4. Never during polling/refetch with cached data.
- A query error removes the skeleton; no skeleton is a terminal state. No artificial timeout.
- Match real row/card heights and paddings; approximate widths only.
- Do not gate Stop detail on the destination-name map.
- Train Status and Train Timings keep their existing error cards.
- This plan is independent of the tab-animation plan: the `Skeleton` primitive owns its own Reduce Motion listener and must not import `lib/hooks/useReducedMotion.ts`.

## Review Focus

1. A failed query never leaves a running skeleton — each screen shows content, an empty state, or a retryable error, and retry recovers. (Tasks 2, 3, 4, 5 manual checks; Train already has error + retry.)
2. Pull-to-refresh and the 30s bus polling keep existing content on screen — no skeleton flash. (Tasks 2 and 3 manual checks.)
3. Stop detail does not grow or reorder after live arrivals because it waits for the static service list, and still shows live data if that static query errors. (Task 3 manual check.)
4. Reduce Motion leaves static blocks with no shimmer. (Task 2 manual check.)
5. Bookmarks hydration rejection shows the empty state instead of an endless skeleton. (Task 5 manual check.)

## File Structure

- Modify `lib/theme.ts` — add `skeletonBase` and `skeletonHighlight` to `AppColors` and both palettes.
- Create `components/skeletons/Skeleton.tsx` — block primitive, shared shimmer, Reduce Motion, accessibility hiding.
- Create `components/InlineError.tsx` — shared retryable error card/banner for bus screens.
- Create `components/skeletons/NearbyStopsSkeleton.tsx`.
- Create `components/skeletons/StopArrivalsSkeleton.tsx` — list and grid variants.
- Create `components/skeletons/RouteStopsSkeleton.tsx`.
- Create `components/skeletons/BookmarksSkeleton.tsx`.
- Create `components/skeletons/TrainStatusSkeleton.tsx`.
- Create `components/skeletons/TrainTimingsSkeleton.tsx` — four variants plus the also-at row.
- Modify `lib/hooks/useNearestStops.ts` — expose `isError`.
- Modify `lib/hooks/useBookmarks.ts` — hydration always settles.
- Modify `app/(tabs)/index.tsx`, `app/stop/[id].tsx`, `app/route/[id].tsx`, `app/(tabs)/bookmarks.tsx`.
- Modify `components/train/StatusView.tsx`, `components/train/TimingsView.tsx`.

---

### Task 1: Theme tokens and the `Skeleton` primitive

**Files:**
- Modify: `lib/theme.ts`
- Create: `components/skeletons/Skeleton.tsx`

**Interfaces:**
- Consumes: `useAppTheme()`.
- Produces:

```ts
export type SkeletonProps = {
  width: number | `${number}%`;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

export function Skeleton(props: SkeletonProps): React.JSX.Element;
```

Default `radius` is `6`.

- [ ] **Step 1: Add the theme tokens**

In `lib/theme.ts`, add `skeletonBase: string` and `skeletonHighlight: string` to `AppColors`. Add the exact light/dark values from the spec to `lightColors` and `darkColors`. No other palette changes.

- [ ] **Step 2: Implement the primitive**

Create `components/skeletons/Skeleton.tsx`:

- A module-level `Animated.Value` plus `acquireShimmer()` / `releaseShimmer()` ref-count helpers; on the first mount start `Animated.loop(Animated.timing(value, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: Platform.OS !== "web" }))`; on the last unmount stop it.
- Each block renders a themed base `View` with `overflow: "hidden"` and `borderRadius`.
- `onLayout` captures the measured block width; render nothing animated until width > 0.
- Render an `Animated.View` band using `LinearGradient` from `expo-linear-gradient`, colors `["transparent", colors.skeletonHighlight, "transparent"]`, `start={{ x: 0, y: 0.5 }}`, `end={{ x: 1, y: 0.5 }}`, width ≈ 60% of the block. Translate it with `value.interpolate({ inputRange: [0, 1], outputRange: [-bandWidth, blockWidth] })`; `pointerEvents="none"`.
- Reduced motion: state initialized from `AccessibilityInfo.isReduceMotionEnabled()` and updated via `reduceMotionChanged`; when true, do not render the band and render the base at `opacity: 0.85`, and do not acquire the shimmer loop.
- Accessibility on the base view: `accessible={false}`, `importantForAccessibility="no-hide-descendants"`, `aria-hidden`.
- Accept `style` last in the style array so callers can adjust margin/position.

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add lib/theme.ts components/skeletons/Skeleton.tsx
git commit -m "feat: add themed shimmer skeleton primitive"
```

---

### Task 2: Nearby skeleton, retryable error, and `InlineError`

**Files:**
- Create: `components/InlineError.tsx`
- Create: `components/skeletons/NearbyStopsSkeleton.tsx`
- Modify: `lib/hooks/useNearestStops.ts`
- Modify: `app/(tabs)/index.tsx`

**Interfaces:**
- Consumes: `Skeleton` (Task 1).
- Produces:

```ts
export function InlineError(props: {
  message: string;
  onRetry: () => void;
  compact?: boolean;
}): React.JSX.Element;

export function NearbyStopsSkeleton(): React.JSX.Element;
```

`useNearestStops()` additionally returns `isError: boolean` from its stops query.

- [ ] **Step 1: Implement `InlineError`**

Create `components/InlineError.tsx` per spec §7.7: rounded 16 card, 1px `colors.border`, 16px padding, message 13px `colors.mutedFg`, retry text "Tap to retry" 12px/700 `colors.primary`. `compact` becomes a single-row banner (message left, retry right). The retry target is a `Pressable` with `accessibilityRole="button"`.

- [ ] **Step 2: Implement `NearbyStopsSkeleton`**

Create `components/skeletons/NearbyStopsSkeleton.tsx` per spec §7.1 list geometry: 6 rows with the 80px road-label column (first row only has a 9px bar ~48px wide), 40px circle, name bar 13px ~70%, meta bar 11px ~40%, row padding 16/14, and 1px separators inset 80px. Render inside a plain `View`; the parent supplies the rounded section.

- [ ] **Step 3: Expose `isError` from the hook**

In `lib/hooks/useNearestStops.ts`, destructure `isError` from the stops `useQuery` result and add it to the returned object. No other behavior changes.

- [ ] **Step 4: Wire the Nearby screen**

In `app/(tabs)/index.tsx`:

- Import `Skeleton`, `NearbyStopsSkeleton`, `InlineError`.
- Destructure `isError` from `useNearestStops()`.
- `const showSkeleton = isLoading && nearestStops.length === 0;`
- Normal header (not search mode): when `showSkeleton`, replace the address and country text with two `Skeleton` bars — 14px high at ~60% width and 9px high at ~30% width — keeping the map-point and search icons.
- Body order becomes: `showSkeleton` → `<NearbyStopsSkeleton />`; `isOutsideSingapore` → existing message; `isError` → `<InlineError message="Couldn't load nearby bus stops" onRetry={handleRefresh} />`; empty → existing message; otherwise the existing `FlatList`.
- Do not show the skeleton while rows exist (`nearestStops.length === 0` guard), so pull-to-refresh keeps content.

- [ ] **Step 5: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 6: Manual verification**

- Cold start Nearby: address bars + 6 shimmering rows, map stays live.
- Pull to refresh with rows visible: rows stay, only `RefreshControl` spins.
- Enable Reduce Motion: blocks are static.
- Force the stops query to fail (offline before first load): `InlineError` with a working retry; no false "No bus stops found nearby".
- Succeed with zero stops: existing empty state.

- [ ] **Step 7: Commit**

```bash
git add components/InlineError.tsx components/skeletons/NearbyStopsSkeleton.tsx lib/hooks/useNearestStops.ts "app/(tabs)/index.tsx"
git commit -m "feat: add nearby stop skeletons and retryable errors"
```

---

### Task 3: Stop detail skeleton, list/grid, and partial arrival errors

**Files:**
- Create: `components/skeletons/StopArrivalsSkeleton.tsx`
- Modify: `app/stop/[id].tsx`

**Interfaces:**
- Consumes: `Skeleton`, `InlineError`.
- Produces: `export function StopArrivalsSkeleton(props: { mode: "list" | "grid" }): React.JSX.Element;`

- [ ] **Step 1: Implement the list and grid skeletons**

Create `components/skeletons/StopArrivalsSkeleton.tsx` per spec §7.2. The list variant mirrors `BusArrivalRow` (64×48 badge, 76×36 bookmark pill, destination/meta bars, WAB 18 / deck 24 / arrival strip 104 geometry, 20px arrow, 20px vertical padding). The grid variant mirrors `BusArrivalCard` (2 columns, 6 cards, 12px gaps, 16px padding, 56×42 badge, compact bookmark, destination/type bars, timing bars). Render 6 rows/cards.

- [ ] **Step 2: Restructure the queries**

In `app/stop/[id].tsx`:

- Keep the existing arrivals query but capture the full result: `const arrivalsQuery = useBusArrivals(stopCode);` and keep `data`, `isLoading`, `dataUpdatedAt`, `refetch` available.
- Capture the full static services query: `const staticServicesQuery = useQuery({ ...existing options });` and derive `const staticServices = staticServicesQuery.data;`.
- `const showSkeleton = arrivalsQuery.isLoading || staticServicesQuery.isLoading;`
- `const liveArrivalsFailed = arrivalsQuery.isError;`
- `const hasStaticServices = Boolean(staticServices?.length);`

- [ ] **Step 3: Render skeleton, error, or content**

Inside the arrivals body (where the current `isLoading ? spinner` branch is):

- `showSkeleton` → `<StopArrivalsSkeleton mode={viewMode} />`.
- `liveArrivalsFailed && !hasStaticServices` → full `<InlineError message="Couldn't load bus arrivals" onRetry={() => { void refetch(); void staticServicesQuery.refetch(); }} />` in a centered container.
- `liveArrivalsFailed && hasStaticServices` → render the existing list/grid (static rows show `No Est.`) and pass a compact `InlineError message="Live arrivals unavailable" onRetry={() => void refetch()}` as the `ListHeaderComponent` for both modes.
- Otherwise keep the existing list/grid with their `No bus services available` empty components.
- The List/Grid toggle keeps working during loading and chooses the matching skeleton.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Manual verification**

- Cold open a stop: skeleton matches the selected list/grid mode; toggle during loading switches skeleton shapes.
- Let arrivals poll for 30s or tap the timestamp: rows stay, no skeleton.
- Fail arrivals only with static services cached: rows stay with a compact banner and retry.
- Fail both queries: full error card; retry refetches both and recovers.
- Success with no services: existing empty state.

- [ ] **Step 6: Commit**

```bash
git add components/skeletons/StopArrivalsSkeleton.tsx "app/stop/[id].tsx"
git commit -m "feat: add stop arrival skeletons and partial error handling"
```

---

### Task 4: Route detail skeleton and error state

**Files:**
- Create: `components/skeletons/RouteStopsSkeleton.tsx`
- Modify: `app/route/[id].tsx`

**Interfaces:**
- Consumes: `Skeleton`, `InlineError`.
- Produces: `export function RouteStopsSkeleton(): React.JSX.Element;`

- [ ] **Step 1: Implement the route skeleton**

Create `components/skeletons/RouteStopsSkeleton.tsx` per spec §7.3: 6 rows with the 28px dot column, name bar 15px ~55%, stop-code bar 11px ~30%, 40px horizontal padding, 40px top padding, 48px row gaps. No route line.

- [ ] **Step 2: Expose route query error and retry**

In `app/route/[id].tsx`, destructure `isError: routeError` and `refetch: refetchRoute` from `useRouteData`.

- [ ] **Step 3: Wire the header and body**

- When `isLoading`: replace the stats value with a `Skeleton` 90×14 bar and the nav-row subtitle `To {activeTerminal}` with a 70×9 bar.
- When `routeError`: show `—` in the stats value and the real subtitle.
- Body order: `routeError` → centered `<InlineError message="Couldn't load this route" onRetry={() => void refetchRoute()} />`; `isLoading` → `<RouteStopsSkeleton />`; otherwise the existing direction-1/direction-2 views.
- The direction toggle condition (`hasOpposite`) and scroll behavior stay unchanged.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Manual verification**

- Cold open a route: header bars and 6 route-row skeletons; no misleading `0 to Terminal`.
- Data arrives: same geometry, no jump; direction toggle appears as today.
- Fail the route query: error card with retry; stats show `—`; retry recovers.
- Existing scroll-to-boarding-stop behavior still works after data loads.

- [ ] **Step 6: Commit**

```bash
git add components/skeletons/RouteStopsSkeleton.tsx "app/route/[id].tsx"
git commit -m "feat: add route stop skeletons and retryable errors"
```

---

### Task 5: Bookmarks skeleton and hydration safety

**Files:**
- Create: `components/skeletons/BookmarksSkeleton.tsx`
- Modify: `lib/hooks/useBookmarks.ts`
- Modify: `app/(tabs)/bookmarks.tsx`

**Interfaces:**
- Consumes: `Skeleton`.
- Produces: `export function BookmarksSkeleton(): React.JSX.Element;`

- [ ] **Step 1: Make hydration always settle**

In `lib/hooks/useBookmarks.ts`, change the provider hydration effect so `loaded` is set in `.finally(...)` and a rejected read falls back to `[]`:

```ts
AsyncStorage.getItem(STORAGE_KEY)
  .then((raw) => {
    if (!raw) {
      setBookmarks([]);
      return;
    }
    try {
      setBookmarks(JSON.parse(raw));
    } catch {
      setBookmarks([]);
    }
  })
  .catch(() => setBookmarks([]))
  .finally(() => setLoaded(true));
```

- [ ] **Step 2: Implement the bookmarks skeleton**

Create `components/skeletons/BookmarksSkeleton.tsx` per spec §7.4: 5 card skeletons with a 48px tile, name/line/services bars of varying presence, right-side STOP/code bars and arrow, card padding 16, radius 16, 1px border, 12px gaps, and a section-label bar above.

- [ ] **Step 3: Render header during hydration**

In `app/(tabs)/bookmarks.tsx`:

- Remove the `if (!loaded) return <spinner>` early return.
- Keep the existing header markup always visible.
- Body becomes: `!loaded` → `<BookmarksSkeleton />`; else `bookmarks.length === 0` → existing empty state; else the existing `FlatList`.
- Keep the Edit button visible; it is harmless while hydration is pending.

- [ ] **Step 4: Replace the inline services spinner**

In `BookmarkCard`, replace the small `ActivityIndicator` shown for `fetchAllServicesLine && isLoading` with `<Skeleton width={90} height={10} />` in the same row. When the query is not loading, keep the existing `—` fallback on failure. Remove the now-unused `ActivityIndicator` import if nothing else uses it.

- [ ] **Step 5: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 6: Manual verification**

- Cold start Bookmarks: real header + 5 shimmering cards; then bookmarks or the empty state.
- With whole-stop cards: inline services line shimmers then resolves.
- Simulate a hydration rejection (temporarily throw in the read promise or mock AsyncStorage): the empty state appears, never an endless skeleton. Revert the simulation.
- Failure of the inline services query shows `—` and cards remain navigable.

- [ ] **Step 7: Commit**

```bash
git add components/skeletons/BookmarksSkeleton.tsx lib/hooks/useBookmarks.ts "app/(tabs)/bookmarks.tsx"
git commit -m "feat: add bookmarks skeletons and safe hydration"
```

---

### Task 6: Train Status skeleton

**Files:**
- Create: `components/skeletons/TrainStatusSkeleton.tsx`
- Modify: `components/train/StatusView.tsx`

**Interfaces:**
- Consumes: `Skeleton`, `TRAIN_LINES`, `useAppTheme`.
- Produces: `export function TrainStatusSkeleton(): React.JSX.Element;`

- [ ] **Step 1: Implement the status skeleton**

Create `components/skeletons/TrainStatusSkeleton.tsx` per spec §7.5:

- One 72px-high banner card (radius 16) with two text bars.
- 9 line cards in the same column/gap rhythm as `StatusView`, each showing the **real** line badge (code + line color) and line name, with the status area replaced by a 7px dot and a 64×12 bar.
- Mirror the current `lineCard`, `lineRow`, `lineLeft`, and `lineBadge` geometry in a local StyleSheet.

- [ ] **Step 2: Replace the pending state**

In `components/train/StatusView.tsx`:

- Import and render `<TrainStatusSkeleton />` when `isPending && !data`, instead of the "Checking train network status…" state card **and** the normal line-card list.
- The cleanest shape is an early return before the banner/line-card markup.
- Keep the error branch and all loaded rendering exactly as they are; the nine loaded cards must never show green "Normal" before alerts have resolved.

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Manual verification**

- Cold open Train → Status: banner + 9 line-card skeletons with real badges/names; no green "Normal" labels.
- Data arrives: existing normal/disrupted rendering unchanged.
- Fail the alerts query: existing error card with retry, no skeleton.

- [ ] **Step 5: Commit**

```bash
git add components/skeletons/TrainStatusSkeleton.tsx components/train/StatusView.tsx
git commit -m "feat: add train status skeletons"
```

---

### Task 7: Train Timings skeletons

**Files:**
- Create: `components/skeletons/TrainTimingsSkeleton.tsx`
- Modify: `components/train/TimingsView.tsx`

**Interfaces:**
- Consumes: `Skeleton`, `useAppTheme`.
- Produces:

```ts
export type TrainTimingsSkeletonVariant = "empty" | "results" | "strip" | "timing";

export function TrainTimingsSkeleton(props: {
  variant: TrainTimingsSkeletonVariant;
  showAlsoAt?: boolean;
}): React.JSX.Element;
```

- [ ] **Step 1: Implement the four variants**

Create `components/skeletons/TrainTimingsSkeleton.tsx` per spec §7.6:

- `empty`: skeleton of the "Choose a line or search" card — same padding, radius, icon circle, title bar, and two text bars.
- `results`: 4 station-result rows matching the search result cards (name/code bars plus two mini line badges).
- `strip`: horizontal rail with 5 station dot/label groups plus a short hint bar, matching `LineStrip` height.
- `timing`: timing card skeleton mirroring `TimingCard` (name 18px ~55%, code 10.5px ~35%, countdown 88×31, divider + 4 rows at 36px with time/ETA bars); when `showAlsoAt`, append a ~40px also-at row.

- [ ] **Step 2: Remove the network spinner and guard the error path**

In `components/train/TimingsView.tsx`:

- Delete the `if (networkQuery.isLoading)` spinner return.
- Change the network error guard from `if (networkQuery.isError || !network)` to `if (networkQuery.isError)`.
- While `network` is undefined, guard every access: `showStale` requires `network`, and `InterchangeSheet` renders only when `network` exists.
- Keep the network error card with retry unchanged.

- [ ] **Step 3: Render the network-loading variants**

Keep `StationSearch` and the "BROWSE BY LINE" label + `LineBrowser` real in every state. Then:

- Searching (`query.trim().length > 0`) and no network → `<TrainTimingsSkeleton variant="results" />`.
- Searching with network → existing results branch (including "No stations found.").
- Not searching and no network → `line` selected? `<TrainTimingsSkeleton variant="strip" />` : `<TrainTimingsSkeleton variant="empty" />`.
- Not searching with network → existing station/line browser/empty-state branches.

- [ ] **Step 4: Replace the departures spinner**

Where `timingsQuery.isLoading` currently renders the bordered `ActivityIndicator` (`styles.timingState`), render:

```tsx
<TrainTimingsSkeleton
  variant="timing"
  showAlsoAt={station.lines.length > 1}
/>
```

Keep the timings error branch and the loaded `TimingCard`/`AlsoAtRow` unchanged. Remove the now-unused `ActivityIndicator` import and `timingState` style if nothing else uses them.

- [ ] **Step 5: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 6: Manual verification**

Clear the app's query cache (cold start or a dev reload) to see the network-loading path:

- Cold open Timings: search + real line browser + empty-state skeleton; never a false "No stations found." or full-screen spinner.
- Type a query while the network loads: 4 result-row skeletons.
- Tap a line while the network loads: strip skeleton + hint bar.
- Select a station: timing-card skeleton; also-at row skeleton only for interchanges.
- Network and timings errors keep their existing message + retry cards.
- Clear the selection: the real empty state appears as before.

- [ ] **Step 7: Commit**

```bash
git add components/skeletons/TrainTimingsSkeleton.tsx components/train/TimingsView.tsx
git commit -m "feat: add train timing skeletons"
```

---

### Task 8: Full verification pass

**Files:** none planned; fixes may touch any file above.

- [ ] **Step 1: Run the checks**

```bash
npx tsc --noEmit
npm test
```

Expected: both PASS.

- [ ] **Step 2: Confirm no targeted spinners remain**

Run: `grep -rn "ActivityIndicator" app components`

Expected: no matches in `app/(tabs)/index.tsx`, `app/stop/[id].tsx`, `app/route/[id].tsx`, `app/(tabs)/bookmarks.tsx`, `components/train/StatusView.tsx`, or `components/train/TimingsView.tsx`. Other unrelated matches, if any, stay.

- [ ] **Step 3: Run the spec's manual checklist**

Spec §10, on iOS simulator (light + dark) and web:

- Cold start each screen: skeleton geometry matches loaded content and nothing jumps.
- Pull-to-refresh / 30s polling: content stays, no skeleton.
- Reduce Motion: blocks are static.
- VoiceOver/TalkBack skips skeletons.
- Force failures (offline or bad endpoint): each bus screen shows a retryable error and retry recovers; Bookmarks shows empty on hydration failure; Train error states are unchanged.

- [ ] **Step 4: Commit any fixes**

```bash
git add lib/theme.ts lib/hooks lib/tabs lib/__tests__ components app
git commit -m "fix: polish loading skeleton states"
```

Only make this commit if Step 1–3 required changes; otherwise skip it.

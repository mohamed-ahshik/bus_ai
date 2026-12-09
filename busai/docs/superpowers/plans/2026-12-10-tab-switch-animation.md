# Tab Switch Animation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tab switches inside `(tabs)` cross-fade their content and glide the floating green pill between tabs, with a Reduce Motion fallback.

**Architecture:** React Navigation 7's bottom tabs provides the scene fade through `animation: "fade"` plus a custom `transitionSpec`. The custom tab bar renders one measured `Animated.View` pill behind the four equal-width buttons and animates its translation from `state.index`. A small `useReducedMotion` hook disables both motions.

**Tech Stack:** React Native `Animated`/`Easing`, expo-router `Tabs`, `@react-navigation/bottom-tabs` 7.15.

**Spec:** `docs/superpowers/specs/2026-12-10-tab-switch-animation-design.md`

## Global Constraints

- Content fade: 220ms, `Easing.bezier(0.22, 1, 0.36, 1)`.
- Pill glide: 280ms, same easing; native driver on iOS/Android, JS driver on web.
- Reduce Motion on: `animation: "none"` and instant pill placement.
- No new dependencies.
- Only the four tab screens change; stack screens keep `slide_from_right`.
- Keep the existing tab order (`index`, `bookmarks`, `map`, `settings`), icons, and colors.
- Tab content, tab bar size/position, and data behavior do not change.

## Review Focus

1. Rapid taps while gliding — the pill retargets from its current position and never lands between tabs. (Task 3 manual check.)
2. App opens on a non-first tab — the pill sits under the correct tab on first paint, with no slide. (Task 3 manual check.)
3. Orientation change / web resize — measured width updates and the pill snaps into alignment. (Task 3 manual check.)
4. Reduce Motion enabled — no content fade and no pill glide. (Tasks 2 and 3 manual checks.)
5. Web — the pill still moves and there is no `useNativeDriver` warning. (Task 3 manual check.)

## File Structure

- Create `lib/tabs/tabBarMetrics.ts` — pure pill geometry, no React.
- Create `lib/tabs/__tests__/tabBarMetrics.test.ts` — unit coverage for the geometry.
- Create `lib/hooks/useReducedMotion.ts` — accessibility preference hook.
- Modify `package.json` — run Jest on every `__tests__` folder under the repo.
- Modify `app/(tabs)/_layout.tsx` — scene fade and transition spec.
- Modify `components/CustomTabBar.tsx` — animated pill, layout measurement, accessibility state.

---

### Task 1: Measured pill geometry

**Files:**
- Create: `lib/tabs/tabBarMetrics.ts`
- Test: `lib/tabs/__tests__/tabBarMetrics.test.ts`
- Modify: `package.json` (`jest.testMatch`)

**Interfaces:**
- Consumes: nothing.
- Produces:

```ts
export type TabPillMetrics = { width: number; left: number };

export function getTabPillMetrics(
  barWidth: number,
  index: number,
  tabCount?: number,
  paddingHorizontal?: number,
): TabPillMetrics;
```

`tabCount` defaults to `4`, `paddingHorizontal` to `8`. Inner width is `Math.max(0, barWidth - paddingHorizontal * 2)`. Width is `tabCount > 0 ? inner / tabCount : 0`; left is `paddingHorizontal + width * index`.

- [ ] **Step 1: Write the failing test**

```ts
// lib/tabs/__tests__/tabBarMetrics.test.ts
import { getTabPillMetrics } from "../tabBarMetrics";

describe("getTabPillMetrics", () => {
  it("splits the inner width across four tabs", () => {
    expect(getTabPillMetrics(360, 0)).toEqual({ width: 86, left: 8 });
    expect(getTabPillMetrics(360, 2)).toEqual({ width: 86, left: 180 });
  });

  it("clamps a not-yet-measured bar to a zero-width pill", () => {
    expect(getTabPillMetrics(0, 0)).toEqual({ width: 0, left: 8 });
  });

  it("supports custom counts and padding", () => {
    expect(getTabPillMetrics(208, 3, 4, 4)).toEqual({ width: 50, left: 154 });
  });
});
```

- [ ] **Step 2: Make Jest run every `__tests__` folder**

In `package.json`, change `"testMatch"` from `["**/lib/train/__tests__/**/*.test.ts"]` to:

```json
"testMatch": ["**/__tests__/**/*.test.ts"]
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npm test -- tabBarMetrics`
Expected: FAIL — cannot resolve `../tabBarMetrics`.

- [ ] **Step 4: Implement the helper**

Create `lib/tabs/tabBarMetrics.ts` with the signature above. Export the type and function; no React imports.

- [ ] **Step 5: Run the test to verify it passes**

Run: `npm test -- tabBarMetrics`
Expected: PASS, 3 tests.

- [ ] **Step 6: Typecheck and commit**

Run: `npx tsc --noEmit`

```bash
git add package.json lib/tabs/tabBarMetrics.ts lib/tabs/__tests__/tabBarMetrics.test.ts
git commit -m "feat: add tab pill geometry helper"
```

---

### Task 2: Reduced-motion hook and scene fade

**Files:**
- Create: `lib/hooks/useReducedMotion.ts`
- Modify: `app/(tabs)/_layout.tsx`

**Interfaces:**
- Consumes: nothing.
- Produces: `export function useReducedMotion(): boolean` — `false` until the first async read resolves; subscribes to `reduceMotionChanged` and removes the subscription on unmount.

- [ ] **Step 1: Create the hook**

Implement `lib/hooks/useReducedMotion.ts`:

```ts
import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (mounted) setReduced(value);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduced,
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
```

- [ ] **Step 2: Wire the scene fade**

In `app/(tabs)/_layout.tsx`, import `Easing` from `react-native` and `useReducedMotion` from `../../lib/hooks/useReducedMotion`. Inside the component, call `const reduceMotion = useReducedMotion();` and replace `screenOptions` with:

```tsx
screenOptions={{
  headerShown: false,
  animation: reduceMotion ? "none" : "fade",
  transitionSpec: {
    animation: "timing",
    config: {
      duration: 220,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    },
  },
}}
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Manual check**

Run the app (`npm run ios`, `npm run android`, or `npm run web`) and switch tabs. Content cross-fades in roughly 220ms. Enable Reduce Motion in the OS/simulator accessibility settings and confirm the switch is instant. Restore the setting.

- [ ] **Step 5: Commit**

```bash
git add lib/hooks/useReducedMotion.ts "app/(tabs)/_layout.tsx"
git commit -m "feat: fade tab screen transitions"
```

---

### Task 3: Gliding tab bar pill

**Files:**
- Modify: `components/CustomTabBar.tsx`
- Consumes: `getTabPillMetrics` (Task 1), `useReducedMotion` (Task 2).

**Interfaces:**
- Consumes: `getTabPillMetrics(barWidth, 0)` for width and base `left`; `useReducedMotion()`.
- Produces: no exported API change — `CustomTabBar` keeps its `BottomTabBarProps` signature.

- [ ] **Step 1: Add the animation state and effect**

In `components/CustomTabBar.tsx`:

- Import `useEffect, useRef, useState` from React; `Animated, Easing, Platform` from `react-native`.
- Import `getTabPillMetrics` and `useReducedMotion`.
- Inside the component add:

```tsx
const [barWidth, setBarWidth] = useState(0);
const reduceMotion = useReducedMotion();
const indexValue = useRef(new Animated.Value(state.index)).current;
const pill = getTabPillMetrics(barWidth, 0);
const tabWidth = pill.width;

useEffect(() => {
  if (barWidth <= 0) return;
  if (reduceMotion) {
    indexValue.stopAnimation();
    indexValue.setValue(state.index);
    return;
  }
  indexValue.stopAnimation();
  Animated.timing(indexValue, {
    toValue: state.index,
    duration: 280,
    easing: Easing.bezier(0.22, 1, 0.36, 1),
    useNativeDriver: Platform.OS !== "web",
  }).start();
}, [state.index, barWidth, reduceMotion, indexValue]);
```

- [ ] **Step 2: Measure the bar and render the pill**

- Add `onLayout` to the inner 85%-wide pill container:

```tsx
onLayout={(event) => {
  const next = event.nativeEvent.layout.width;
  setBarWidth((previous) => (previous === next ? previous : next));
}}
```

- Immediately inside that container, before the `TABS.map(...)`, render:

```tsx
{barWidth > 0 ? (
  <Animated.View
    pointerEvents="none"
    style={{
      position: "absolute",
      top: 4,
      bottom: 4,
      left: pill.left,
      width: pill.width,
      borderRadius: 999,
      backgroundColor: colors.primary,
      zIndex: 0,
      transform: [
        {
          translateX: indexValue.interpolate({
            inputRange: [0, 1, 2, 3],
            outputRange: [0, tabWidth, tabWidth * 2, tabWidth * 3],
            extrapolate: "clamp",
          }),
        },
      ],
    }}
  />
) : null}
```

- [ ] **Step 3: Remove the per-button focused background**

In each tab `Pressable`:

- Delete `backgroundColor: isFocused ? colors.primary : "transparent"`.
- Keep `flex: 1`, `height: "100%"`, `borderRadius: 999`, centering.
- Add `zIndex: 1` so buttons stay above the pill.
- Add accessibility state: `accessibilityRole="button"` and `accessibilityState={{ selected: isFocused }}`.

The icon color logic stays exactly as it is (`colors.onPrimary` when focused, `colors.primary` otherwise).

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Manual verification (all Review Focus items)**

Run the app on iOS simulator and web (`npm run web` as well), light and dark:

- Switch through all four tabs: content fades, pill glides in the same direction, icon colors are correct.
- Tap tabs rapidly: the pill retargets mid-flight and never stops between tabs.
- Reload directly on Bookmarks: the pill starts under Bookmarks without sliding from Nearby.
- Rotate the simulator / resize the browser: the pill stays aligned and does not animate on resize.
- Enable Reduce Motion: no fade and no pill glide.
- Confirm no `useNativeDriver` warning in the web console.
- Open a stop detail from a tab, then go back: stack animation is unchanged.

- [ ] **Step 6: Commit**

```bash
git add components/CustomTabBar.tsx
git commit -m "feat: glide the active tab pill"
```

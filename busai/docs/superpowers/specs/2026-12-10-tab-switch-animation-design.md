# Tab Switch Animation — Fade & Glide Design Spec

**Status:** Draft for review
**Date:** 2026-12-10
**Platform:** React Native + Expo (iOS, Android, web), light + dark themes
**Chosen motion:** A — Fade & Glide (from the interactive prototypes)
**Related spec:** `docs/superpowers/specs/2026-12-10-loading-skeletons-design.md` (approved, plan pending)

---

## 1. Intent

Switching between the four tabs (Nearby, Bookmarks, Trains, Settings) is currently instant. Add the chosen "Fade & Glide" motion so tab changes feel deliberate and polished:

- The outgoing screen cross-fades into the incoming screen.
- The solid green active pill glides horizontally from the old tab to the new one.

No bounce, no direction-based slide, no icon pop. Calm and native-feeling.

## 2. Behavior

### 2.1 Screen content

- Use React Navigation's built-in bottom-tab `animation: "fade"`.
- Override the transition timing to **220ms**, easing `cubic-bezier(0.22, 1, 0.36, 1)` (the library default is 150ms linear).
- Applies only to tab switches inside the `(tabs)` layout. Stack screens (`stop/[id]`, `route/[id]`) keep their existing `slide_from_right`.
- Tab screens stay mounted as they are today; no loading or data behavior changes.

### 2.2 Tab bar pill

- The four tab buttons are equal width inside the floating bar's 8px horizontal padding.
- A single absolutely positioned green pill sits behind the icons:
  - `top: 4`, `bottom: 4`, `left: 8`;
  - width = `(barWidth - 16) / 4`;
  - `borderRadius: 999`;
  - `pointerEvents: "none"`.
- On focus change, the pill translates by one tab width using an `Animated.Value` equal to the tab index:
  - duration **280ms**, easing `cubic-bezier(0.22, 1, 0.36, 1)`;
  - native driver on iOS/Android, JS driver on web (RN Web logs a warning for native driver);
  - rapidly tapping another tab stops the running animation and retargets from the current position.
- The focused tab's icon swaps to the bold variant and white instantly; the previous tab returns to the linear green icon. The pill catches up underneath.
- `state.index` drives the motion, so programmatic navigation and deep links animate too.

### 2.3 Initial position and layout changes

- On first layout the pill is placed under the current tab **without animating**, even if the app opens on a tab other than the first.
- On orientation change or web resize, recompute width/position from the measured bar and snap to the current tab without animating.
- No `onLayout` on individual buttons is needed; equal widths follow from the bar's measured inner width.

## 3. Accessibility and Reduce Motion

- New hook `useReducedMotion()`: reads `AccessibilityInfo.isReduceMotionEnabled()` and subscribes to `reduceMotionChanged`.
- When Reduce Motion is on:
  - scenes use `animation: "none"`;
  - the pill jumps to the selected tab with no timing animation.
- Haptics are not added.
- Existing accessibility labels on the tab buttons stay; add `accessibilityState={{ selected: isFocused }}` since the active state is no longer a static background color.

## 4. Scope

### In scope

- Fade transition for the four tabs.
- Gliding active pill in `CustomTabBar`.
- Reduced-motion fallback.
- Light and dark themes (pill uses `colors.primary`; no new tokens).

### Out of scope

- Directional shift, scale/pop content, icon bounce, or any other prototype.
- The stack push/pop animations.
- Tab bar layout, size, colors, icon set, or tab order.
- Tab press haptics.
- RTL-specific mirroring (the app is LTR today).
- Changes to `AppLoadingScreen`, ads, or other overlays.

## 5. Implementation outline

**Files:**

- Modify `app/(tabs)/_layout.tsx` — add `animation` and `transitionSpec` to `screenOptions`.
- Modify `components/CustomTabBar.tsx` — replace the per-button focused background with a measured `Animated.View` pill; animate on `state.index`.
- Create `lib/hooks/useReducedMotion.ts` — boolean with subscription, default `false` until the first async read resolves.

**Dependencies:** none.

**Notes:**

- `Easing.bezier(0.22, 1, 0.36, 1)` from `react-native`.
- The custom tab bar currently assumes `state.routes` order matches the static `TABS` array; keep that assumption and do not re-derive ordering.
- Remove the `backgroundColor: isFocused ? colors.primary : "transparent"` from `Pressable` so the pill is the only active background.
- Give the pill a higher `elevation`/`zIndex` context only if needed; buttons must remain above it and pressable.

## 6. Verification

- `npx tsc --noEmit` passes.
- `npm test` passes (existing `lib/train` suites unaffected).
- Manual checks, iOS simulator and web, light + dark:
  - Switching to each of the four tabs fades the content in ~220ms and glides the pill in the same direction.
  - Rapid taps do not jump or leave the pill between tabs.
  - Cold opening the app on Bookmarks (or navigating programmatically) places the pill correctly without a slide from Nearby.
  - Rotating the device / resizing the browser keeps the pill aligned.
  - Reduce Motion on: no fade, no glide.
  - Tab presses still navigate and the active icon is correct.
  - Stack screens still use their existing slide animation.

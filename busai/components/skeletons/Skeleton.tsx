import React, { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAppTheme } from "../../lib/ThemeContext";

const SHIMMER_DURATION_MS = 1400;
const SHIMMER_BAND_RATIO = 0.6;

/**
 * One shared animation clock so every mounted skeleton sweeps in phase.
 * Ref-counted so the loop runs only while at least one block is mounted.
 */
const shimmerValue = new Animated.Value(0);
let shimmerRefCount = 0;
let shimmerLoop: Animated.CompositeAnimation | null = null;

function acquireShimmer(): void {
  shimmerRefCount += 1;
  if (shimmerRefCount > 1) return;

  shimmerValue.setValue(0);
  shimmerLoop = Animated.loop(
    Animated.timing(shimmerValue, {
      toValue: 1,
      duration: SHIMMER_DURATION_MS,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== "web",
    }),
  );
  shimmerLoop.start();
}

function releaseShimmer(): void {
  shimmerRefCount = Math.max(0, shimmerRefCount - 1);
  if (shimmerRefCount > 0) return;

  if (shimmerLoop) {
    shimmerLoop.stop();
    shimmerLoop = null;
  }
}

export type SkeletonProps = {
  width: number | `${number}%`;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

export function Skeleton({
  width,
  height,
  radius = 6,
  style,
}: SkeletonProps): React.JSX.Element {
  const { colors } = useAppTheme();
  // null until the platform reports its Reduce Motion preference.
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const [blockWidth, setBlockWidth] = useState(0);

  useEffect(() => {
    let active = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {
        if (active) setReduceMotion(false);
      });

    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduceMotion,
    );

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion !== false) return;
    acquireShimmer();
    return releaseShimmer;
  }, [reduceMotion]);

  const handleLayout = (event: LayoutChangeEvent) => {
    setBlockWidth(event.nativeEvent.layout.width);
  };

  const bandWidth = blockWidth * SHIMMER_BAND_RATIO;
  const translateX = shimmerValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-bandWidth, blockWidth],
  });

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      aria-hidden={true}
      onLayout={handleLayout}
      style={[
        styles.base,
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: colors.skeletonBase,
          opacity: reduceMotion === true ? 0.85 : 1,
        },
        style,
      ]}
    >
      {reduceMotion === false && blockWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.band, { width: bandWidth, transform: [{ translateX }] }]}
        >
          <LinearGradient
            colors={["transparent", colors.skeletonHighlight, "transparent"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: "hidden",
  },
  band: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
  },
});

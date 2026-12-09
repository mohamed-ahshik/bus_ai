import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, View, Pressable } from "react-native";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Iconify } from "react-native-iconify";
import { useAppTheme } from "../lib/ThemeContext";
import { ROOT_BANNER_STRIP_RESERVE_PX } from "../lib/adMobConfig";
import { getTabPillMetrics } from "../lib/tabs/tabBarMetrics";
import { useReducedMotion } from "../lib/hooks/useReducedMotion";

const TABS = [
  {
    name: "index",
    activeIcon: "solar:compass-bold",
    inactiveIcon: "solar:compass-linear",
  },
  {
    name: "bookmarks",
    activeIcon: "solar:bookmark-bold",
    inactiveIcon: "solar:bookmark-linear",
  },
  {
    name: "map",
    activeIcon: "solar:tram-bold",
    inactiveIcon: "solar:tram-linear",
  },
  {
    name: "settings",
    activeIcon: "solar:settings-bold",
    inactiveIcon: "solar:settings-linear",
  },
];

export function CustomTabBar({
  state,
  navigation,
  descriptors,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();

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

  return (
    <View
      style={{
        position: "absolute",
        bottom: insets.bottom + 16 + ROOT_BANNER_STRIP_RESERVE_PX,
        left: 0,
        right: 0,
        alignItems: "center",
        pointerEvents: "box-none",
      }}
    >
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 999,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 8,
          paddingVertical: 4,
          height: 64,
          width: "85%",
          maxWidth: 360,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.12,
          shadowRadius: 16,
          elevation: 8,
          borderWidth: 1,
          borderColor: colors.border,
        }}
        onLayout={(event) => {
          const next = event.nativeEvent.layout.width;
          setBarWidth((previous) => (previous === next ? previous : next));
        }}
      >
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
        {TABS.map((tab, index) => {
          const isFocused = state.index === index;
          const route = state.routes[index];

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route?.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route?.name ?? tab.name);
            }
          };

          return (
            <Pressable
              key={tab.name}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={
                descriptors[route.key]?.options.title ?? tab.name
              }
              style={{
                flex: 1,
                height: "100%",
                borderRadius: 999,
                zIndex: 1,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Iconify
                icon={isFocused ? tab.activeIcon : tab.inactiveIcon}
                size={26}
                color={isFocused ? colors.onPrimary : colors.primary}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

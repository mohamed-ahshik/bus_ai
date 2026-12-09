import React from "react";
import { Easing } from "react-native";
import { Tabs } from "expo-router";
import { CustomTabBar } from "../../components/CustomTabBar";
import { useReducedMotion } from "../../lib/hooks/useReducedMotion";

export default function TabsLayout() {
  const reduceMotion = useReducedMotion();

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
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
    >
      <Tabs.Screen name="index" options={{ title: "Nearby" }} />
      <Tabs.Screen name="bookmarks" options={{ title: "Bookmarks" }} />
      <Tabs.Screen name="map" options={{ title: "Trains" }} />
      <Tabs.Screen name="settings" options={{ title: "Settings" }} />
    </Tabs>
  );
}

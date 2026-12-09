import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { ADMOB_TAB_SCROLL_EXTRA } from "../../lib/adMobConfig";
import { Skeleton } from "./Skeleton";

const ROW_COUNT = 6;

/**
 * Mirrors the route detail direction-1 stop list: 40px horizontal and top
 * padding, a 28px dot column, name/code bars, and 48px row gaps. The route
 * line itself is intentionally omitted while loading.
 */
export function RouteStopsSkeleton(): React.JSX.Element {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      {Array.from({ length: ROW_COUNT }, (_, index) => (
        <View
          key={index}
          style={[styles.row, index < ROW_COUNT - 1 ? styles.rowSpacing : null]}
        >
          <View style={styles.dotColumn}>
            <Skeleton width={28} height={28} radius={14} />
          </View>
          <View style={styles.textColumn}>
            <Skeleton width="55%" height={15} />
            <Skeleton width="30%" height={11} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 40,
    paddingTop: 40,
    paddingBottom: 120 + ADMOB_TAB_SCROLL_EXTRA,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 24,
  },
  rowSpacing: {
    marginBottom: 48,
  },
  dotColumn: {
    width: 28,
    alignItems: "center",
  },
  textColumn: {
    flex: 1,
    marginTop: -2,
    gap: 4,
  },
});

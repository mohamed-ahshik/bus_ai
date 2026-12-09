import React from "react";
import { StyleSheet, View } from "react-native";
import { useAppTheme } from "../../lib/ThemeContext";
import { Skeleton } from "./Skeleton";

const ROW_COUNT = 6;

/**
 * Mirrors the nearby stop list (`BusStopRow`): 80px road-label column,
 * 40px circle, name/meta bars, and the same row padding + separators.
 * Render inside the screen's existing rounded section.
 */
export function NearbyStopsSkeleton(): React.JSX.Element {
  const { colors } = useAppTheme();

  return (
    <View>
      {Array.from({ length: ROW_COUNT }, (_, index) => (
        <View key={index}>
          <View style={styles.row}>
            <View style={styles.roadColumn}>
              {index === 0 ? <Skeleton width={48} height={9} /> : null}
            </View>
            <View style={styles.stopColumn}>
              <Skeleton width={40} height={40} radius={20} />
              <View style={styles.textColumn}>
                <Skeleton width="70%" height={13} />
                <Skeleton width="40%" height={11} />
              </View>
            </View>
          </View>
          {index < ROW_COUNT - 1 ? (
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  roadColumn: {
    width: 80,
    paddingRight: 8,
  },
  stopColumn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  textColumn: {
    flex: 1,
    gap: 4,
  },
  separator: {
    height: 1,
    marginLeft: 80,
  },
});

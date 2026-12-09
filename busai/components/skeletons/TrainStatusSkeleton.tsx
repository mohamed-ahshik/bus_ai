import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "../../lib/ThemeContext";
import { TRAIN_LINES } from "../../lib/train/lines";
import { Skeleton } from "./Skeleton";

/**
 * Mirrors the train status body: a 72px service banner plus the nine line
 * cards. Line badges and names are static data, so they stay real; only the
 * status dot/label is replaced so a green "Normal" never flashes before the
 * alerts query resolves.
 */
export function TrainStatusSkeleton(): React.JSX.Element {
  const { colors } = useAppTheme();

  return (
    <View>
      <View
        style={[
          styles.banner,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.bannerText}>
          <Skeleton width="55%" height={14} />
          <Skeleton width="75%" height={12} />
        </View>
      </View>

      <View style={styles.lineList}>
        {TRAIN_LINES.map((line) => (
          <View
            key={line.code}
            style={[
              styles.lineCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.lineRow}>
              <View style={styles.lineLeft}>
                <View
                  style={[styles.lineBadge, { backgroundColor: line.color }]}
                >
                  <Text style={styles.lineBadgeText}>{line.code}</Text>
                </View>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: colors.fg,
                    flexShrink: 1,
                  }}
                  numberOfLines={1}
                >
                  {line.name}
                </Text>
              </View>
              <View style={styles.lineStatus}>
                <Skeleton width={7} height={7} radius={4} />
                <Skeleton width={64} height={12} />
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    height: 72,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    marginBottom: 16,
  },
  bannerText: {
    gap: 6,
  },
  lineList: {
    gap: 9,
  },
  lineCard: {
    padding: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  lineRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  lineLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexShrink: 1,
  },
  lineBadge: {
    minWidth: 44,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: "center",
  },
  lineBadgeText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 0.4,
  },
  lineStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
});

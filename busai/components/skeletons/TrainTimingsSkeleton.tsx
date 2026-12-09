import React from "react";
import { StyleSheet, View } from "react-native";
import { useAppTheme } from "../../lib/ThemeContext";
import { Skeleton } from "./Skeleton";

const RESULT_COUNT = 4;
const STRIP_STOP_COUNT = 5;
const TIMING_ROW_COUNT = 4;

export type TrainTimingsSkeletonVariant = "empty" | "results" | "strip" | "timing";

type Props = {
  variant: TrainTimingsSkeletonVariant;
  showAlsoAt?: boolean;
};

/**
 * Mirrors the train timings body while data resolves. `StationSearch` and
 * `LineBrowser` stay real; this covers the network-dependent states (empty
 * card, search result rows, line strip) and the departures `TimingCard`.
 */
export function TrainTimingsSkeleton({
  variant,
  showAlsoAt = false,
}: Props): React.JSX.Element {
  const { colors } = useAppTheme();

  if (variant === "empty") {
    return (
      <View
        style={[
          styles.empty,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Skeleton width={24} height={24} radius={12} />
        <Skeleton width="55%" height={15} style={styles.emptyTitle} />
        <Skeleton width="92%" height={11} />
        <Skeleton width="72%" height={11} />
      </View>
    );
  }

  if (variant === "results") {
    return (
      <View style={styles.results}>
        {Array.from({ length: RESULT_COUNT }, (_, index) => (
          <View
            key={index}
            style={[
              styles.result,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.resultText}>
              <Skeleton width="55%" height={13} />
              <Skeleton width="35%" height={10} style={styles.resultCode} />
            </View>
            <View style={styles.resultBadges}>
              <Skeleton width={38} height={15} radius={6} />
              <Skeleton width={38} height={15} radius={6} />
            </View>
          </View>
        ))}
      </View>
    );
  }

  if (variant === "strip") {
    return (
      <View>
        <View
          style={[
            styles.strip,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.stripTrack}>
            <View
              style={[styles.stripRail, { backgroundColor: colors.border }]}
              pointerEvents="none"
            />
            {Array.from({ length: STRIP_STOP_COUNT }, (_, index) => (
              <View key={index} style={styles.stripStop}>
                <Skeleton
                  width={10}
                  height={10}
                  radius={5}
                  style={styles.stripDot}
                />
                <Skeleton width={22} height={7} style={styles.stripCode} />
                <Skeleton width={44} height={7} />
              </View>
            ))}
          </View>
        </View>
        <Skeleton width={190} height={10} style={styles.hint} />
      </View>
    );
  }

  return (
    <>
      <View
        style={[
          styles.timingCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.timingHead}>
          <View style={styles.timingHeadText}>
            <Skeleton width="55%" height={18} />
            <Skeleton width="35%" height={10.5} style={styles.timingCode} />
          </View>
          <Skeleton width={88} height={31} radius={6} />
        </View>

        <View style={[styles.timingRows, { borderTopColor: colors.border }]}>
          {Array.from({ length: TIMING_ROW_COUNT }, (_, index) => (
            <View key={index} style={styles.timingRow}>
              <Skeleton width={58} height={14} />
              <Skeleton width={34} height={11} />
            </View>
          ))}
        </View>
      </View>

      {showAlsoAt ? (
        <View
          style={[
            styles.alsoAt,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Skeleton width={40} height={18} radius={8} />
          <View style={styles.alsoAtText}>
            <Skeleton width="70%" height={11} />
          </View>
          <Skeleton width={44} height={11} />
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  empty: {
    marginTop: 16,
    paddingVertical: 28,
    paddingHorizontal: 22,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 7,
  },
  emptyTitle: {
    marginTop: 2,
  },
  results: {
    gap: 8,
  },
  result: {
    minHeight: 56,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  resultText: {
    flex: 1,
    minWidth: 0,
  },
  resultCode: {
    marginTop: 2,
  },
  resultBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    justifyContent: "flex-end",
  },
  strip: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 8,
    overflow: "hidden",
  },
  stripTrack: {
    position: "relative",
    flexDirection: "row",
    alignItems: "flex-start",
    alignSelf: "flex-start",
    paddingHorizontal: 4,
  },
  stripRail: {
    position: "absolute",
    left: 20,
    right: 20,
    top: 7,
    height: 2,
    borderRadius: 1,
    opacity: 0.85,
  },
  stripStop: {
    width: 66,
    minHeight: 44,
    alignItems: "center",
    gap: 2,
    zIndex: 1,
  },
  stripDot: {
    marginTop: 1,
  },
  stripCode: {
    marginTop: 2,
  },
  hint: {
    marginTop: 10,
    alignSelf: "center",
  },
  timingCard: {
    marginTop: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    paddingHorizontal: 14,
  },
  timingHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  timingHeadText: {
    flex: 1,
    minWidth: 0,
  },
  timingCode: {
    marginTop: 2,
  },
  timingRows: {
    marginTop: 8,
    borderTopWidth: 1,
  },
  timingRow: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  alsoAt: {
    marginTop: 8,
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  alsoAtText: {
    flex: 1,
    minWidth: 0,
  },
});

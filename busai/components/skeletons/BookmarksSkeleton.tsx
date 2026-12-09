import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { ADMOB_TAB_SCROLL_EXTRA } from "../../lib/adMobConfig";
import { useAppTheme } from "../../lib/ThemeContext";
import { Skeleton } from "./Skeleton";

const CARD_COUNT = 5;

/** Services line is optional on real cards; vary its presence across rows. */
const SERVICES_LINE_WIDTHS: Array<`${number}%` | null> = [
  "55%",
  null,
  "48%",
  "62%",
  null,
];

/**
 * Mirrors the bookmarks list body (`BookmarkCard` + section label): 48px tile,
 * name/second-line/services bars, and the trailing STOP/code block plus arrow.
 * Render below the real screen header while bookmarks hydrate.
 */
export function BookmarksSkeleton(): React.JSX.Element {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.sectionLabel}>
        <Skeleton width={16} height={16} radius={4} />
        <Skeleton width={90} height={11} />
      </View>
      {Array.from({ length: CARD_COUNT }, (_, index) => (
        <BookmarkCardSkeleton
          key={index}
          servicesLineWidth={SERVICES_LINE_WIDTHS[index] ?? null}
        />
      ))}
    </ScrollView>
  );
}

function BookmarkCardSkeleton({
  servicesLineWidth,
}: {
  servicesLineWidth: `${number}%` | null;
}): React.JSX.Element {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.main}>
        <Skeleton width={48} height={48} radius={12} />
        <View style={styles.textColumn}>
          <Skeleton width="65%" height={13} />
          <Skeleton width="45%" height={10} style={styles.secondLine} />
          {servicesLineWidth ? (
            <Skeleton
              width={servicesLineWidth}
              height={11}
              style={styles.servicesLine}
            />
          ) : null}
        </View>
      </View>

      <View style={styles.trailing}>
        <View style={styles.stopColumn}>
          <Skeleton width={26} height={9} radius={3} />
          <Skeleton
            width={40}
            height={18}
            radius={4}
            style={styles.stopCode}
          />
        </View>
        <Skeleton width={20} height={20} radius={6} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 100 + ADMOB_TAB_SCROLL_EXTRA,
    gap: 12,
  },
  sectionLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  main: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  textColumn: {
    flex: 1,
    minWidth: 0,
  },
  secondLine: {
    marginTop: 2,
  },
  servicesLine: {
    marginTop: 4,
  },
  trailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  stopColumn: {
    alignItems: "flex-end",
  },
  stopCode: {
    marginTop: 2,
  },
});

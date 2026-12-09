import React from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { useAppTheme } from "../../lib/ThemeContext";
import { Skeleton } from "./Skeleton";

const ROW_COUNT = 6;

const ARRIVAL_STRIP_W = 104;
const BUS_COL_W = 24;
const BUS_ICON_GAP = 10;
const WAB_COL_W = 18;

/** Stable, content-free keys for the placeholder rows. */
const SKELETON_ITEMS = Array.from({ length: ROW_COUNT }, (_, index) => index);

type StopArrivalsSkeletonProps = {
  mode: "list" | "grid";
};

/**
 * Mirrors the stop detail arrivals body. The list variant copies
 * `BusArrivalRow`'s geometry and the grid variant copies `BusArrivalCard`'s
 * geometry, so revealing the real rows/cards does not shift the layout.
 */
export function StopArrivalsSkeleton({
  mode,
}: StopArrivalsSkeletonProps): React.JSX.Element {
  if (mode === "grid") {
    return (
      <FlatList
        key="grid"
        data={SKELETON_ITEMS}
        keyExtractor={(item) => `grid-skeleton-${item}`}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.gridContent}
        renderItem={() => <GridCardSkeleton />}
      />
    );
  }

  return (
    <FlatList
      key="list"
      data={SKELETON_ITEMS}
      keyExtractor={(item) => `list-skeleton-${item}`}
      contentContainerStyle={styles.listContent}
      renderItem={() => <ListRowSkeleton />}
    />
  );
}

function ListRowSkeleton(): React.JSX.Element {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.listRow, { borderBottomColor: `${colors.border}80` }]}>
      <View style={styles.listRowInner}>
        <View style={styles.listMain}>
          <View style={styles.listServiceColumn}>
            <Skeleton width={64} height={48} radius={12} />
            <Skeleton
              width={76}
              height={36}
              radius={6}
              style={styles.listBookmark}
            />
          </View>
          <View style={styles.listTextColumn}>
            <Skeleton width="60%" height={13} />
            <Skeleton width="45%" height={11} />
          </View>
        </View>

        <View style={styles.listTrailing}>
          {/* WAB is conditional in the real row, so its 18px column stays
              empty; the always-present deck icons get placeholder blocks. */}
          <View style={styles.wabColumn}>
            <View style={styles.listWabPrimarySlot} />
            <View style={styles.listWabSecondarySlot} />
          </View>
          <View style={styles.deckColumn}>
            <View style={styles.listDeckPrimarySlot}>
              <Skeleton width={20} height={14} radius={3} />
            </View>
            <View style={styles.listDeckSecondarySlot}>
              <Skeleton width={16} height={11} radius={3} />
            </View>
          </View>

          <View style={styles.arrivalStrip}>
            <View style={styles.arrivalPrimaryRow}>
              <Skeleton width={44} height={28} radius={6} />
              <Skeleton
                width={10}
                height={6}
                radius={3}
                style={styles.loadPill}
              />
            </View>
            <View style={styles.arrivalSecondaryRow}>
              <Skeleton
                width={64}
                height={10}
                radius={3}
                style={styles.nextBar}
              />
            </View>
          </View>

          <Skeleton width={20} height={20} radius={6} />
        </View>
      </View>
    </View>
  );
}

function GridCardSkeleton(): React.JSX.Element {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.gridCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.gridTop}>
        <Skeleton width={56} height={42} radius={12} />
        <Skeleton
          width={58}
          height={14}
          radius={4}
          style={styles.gridBookmark}
        />
      </View>

      <View style={styles.gridDestinationLine}>
        <Skeleton width="70%" height={10} />
      </View>
      <View style={styles.gridTypeLine}>
        <Skeleton width="40%" height={9} />
      </View>

      <View style={styles.gridTimingRow}>
        {/* WAB column is reserved so the timing block stays put. */}
        <View style={styles.gridWabColumn}>
          <View style={styles.gridWabPrimarySlot} />
          <View style={styles.gridWabSecondarySlot} />
        </View>

        <View style={styles.gridTimingColumn}>
          <View style={styles.gridEtaRow}>
            <Skeleton width={40} height={28} radius={6} />
            <Skeleton
              width={10}
              height={6}
              radius={3}
              style={styles.loadPill}
            />
          </View>
          <View style={styles.gridNextLine}>
            <Skeleton
              width={64}
              height={10}
              radius={3}
              style={styles.nextBar}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  listRow: {
    borderBottomWidth: 1,
  },
  listRowInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 20,
    paddingRight: 8,
  },
  listMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  listServiceColumn: {
    width: 64,
    alignItems: "center",
  },
  listBookmark: {
    marginTop: 14,
    marginBottom: 10,
  },
  listTextColumn: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  listTrailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  wabColumn: {
    width: WAB_COL_W,
    alignItems: "center",
    gap: BUS_ICON_GAP,
  },
  deckColumn: {
    width: BUS_COL_W,
    alignItems: "center",
    gap: BUS_ICON_GAP,
  },
  listWabPrimarySlot: {
    width: WAB_COL_W,
    height: 14,
  },
  listWabSecondarySlot: {
    width: WAB_COL_W,
    height: 11,
  },
  listDeckPrimarySlot: {
    width: BUS_COL_W,
    height: 14,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  listDeckSecondarySlot: {
    width: BUS_COL_W,
    height: 11,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  arrivalStrip: {
    width: ARRIVAL_STRIP_W,
    alignItems: "stretch",
    gap: 8,
  },
  arrivalPrimaryRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "flex-end",
    gap: 4,
  },
  arrivalSecondaryRow: {
    height: 18,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "flex-end",
    gap: 4,
  },
  loadPill: {
    marginBottom: 5,
  },
  nextBar: {
    marginBottom: 4,
  },
  gridRow: {
    gap: 12,
  },
  gridContent: {
    padding: 16,
    gap: 12,
  },
  gridCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    alignItems: "center",
    gap: 8,
  },
  gridTop: {
    width: "100%",
    alignItems: "center",
  },
  gridBookmark: {
    marginTop: 5,
  },
  gridDestinationLine: {
    alignSelf: "stretch",
    height: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  gridTypeLine: {
    alignSelf: "stretch",
    height: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  gridTimingRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 8,
    marginTop: 2,
  },
  gridWabColumn: {
    width: WAB_COL_W,
    alignItems: "center",
    gap: 6,
  },
  gridWabPrimarySlot: {
    width: WAB_COL_W,
    height: 30,
  },
  gridWabSecondarySlot: {
    width: WAB_COL_W,
    height: 14,
  },
  gridTimingColumn: {
    alignItems: "flex-end",
    gap: 6,
    minWidth: 80,
  },
  gridEtaRow: {
    height: 32,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "flex-end",
    gap: 3,
  },
  gridNextLine: {
    height: 18,
    alignItems: "flex-end",
    justifyContent: "flex-end",
  },
});

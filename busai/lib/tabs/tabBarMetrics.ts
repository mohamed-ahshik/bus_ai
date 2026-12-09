export type TabPillMetrics = { width: number; left: number };

export function getTabPillMetrics(
  barWidth: number,
  index: number,
  tabCount = 4,
  paddingHorizontal = 8,
): TabPillMetrics {
  const innerWidth = Math.max(0, barWidth - paddingHorizontal * 2);
  const width = tabCount > 0 ? innerWidth / tabCount : 0;
  const left = paddingHorizontal + width * index;

  return { width, left };
}

import { getTabPillMetrics } from "../tabBarMetrics";

describe("getTabPillMetrics", () => {
  it("splits the inner width across four tabs", () => {
    expect(getTabPillMetrics(360, 0)).toEqual({ width: 86, left: 8 });
    expect(getTabPillMetrics(360, 2)).toEqual({ width: 86, left: 180 });
  });

  it("clamps a not-yet-measured bar to a zero-width pill", () => {
    expect(getTabPillMetrics(0, 0)).toEqual({ width: 0, left: 8 });
  });

  it("supports custom counts and padding", () => {
    expect(getTabPillMetrics(208, 3, 4, 4)).toEqual({ width: 50, left: 154 });
  });
});

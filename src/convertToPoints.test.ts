import convertToPoints from './convertToPoints';
import { generateTicks } from './ticks';
import {
  xWithResets, ySame, yShifted, xWithNulls, yEmpty,
} from './convertToPoints.fixtures';

// Expected values were recorded from v0.3.1 (the flot version) and pin its
// behaviour. Point tuples: [label, value, time, isResetPoint, y].
// xSerie tuples: [label, value, time, isResetPoint].
const compact = ({ series, xSerie }: ReturnType<typeof convertToPoints>) => ({
  series: series.map((s) => s.data.map(([x, y]) => [x.label, x.value, x.time, x.isResetPoint ? 1 : 0, y])),
  xSerie: xSerie.map((x) => [x.label, x.value, x.time, x.isResetPoint ? 1 : 0]),
});

describe('convertToPoints (v0.3.1 baseline)', () => {
  it('accumulates x across resets, including a reset to 0', () => {
    expect(compact(convertToPoints(xWithResets, [ySame, yShifted], {}))).toEqual({
      series: [
        [[0, 0, 0, 0, 1], [10, 10, 100, 0, 2], [20, 20, 200, 0, 3], [30, 30, 300, 1, 4], [5, 35, 400, 0, 5],
          [15, 45, 500, 0, 6], [25, 55, 600, 1, 7], [0, 55, 700, 0, 8], [10, 65, 800, 0, 9], [20, 75, 900, 0, 10]],
        [[0, 0, 50, 0, 100], [10, 10, 50, 0, 100], [20, 20, 50, 0, 100], [30, 30, 250, 1, 200], [5, 35, 250, 0, 200],
          [15, 45, 450, 0, 300], [25, 55, 450, 1, 300], [0, 55, 650, 0, 400], [10, 65, 650, 0, 400], [20, 75, 850, 0, 500]],
      ],
      xSerie: [
        [0, 0, 0, 0], [0, 0, 0, 0], [10, 10, 100, 0], [10, 10, 100, 0], [20, 20, 200, 0], [20, 20, 200, 0],
        [30, 30, 300, 0], [30, 30, 300, 0], [5, 35, 400, 1], [5, 35, 400, 1], [15, 45, 500, 0], [15, 45, 500, 0],
        [25, 55, 600, 0], [0, 55, 700, 1], [25, 55, 600, 0], [0, 55, 700, 1], [10, 65, 800, 0], [10, 65, 800, 0],
        [20, 75, 900, 0], [20, 75, 900, 0],
      ],
    });
  });

  it('applies a string offset to one series across resets', () => {
    const { series } = compact(convertToPoints(xWithResets, [ySame, yShifted], { B: '7' }));
    expect(series[1]).toEqual([
      [3, 3, 50, 0, 100], [13, 13, 50, 0, 100], [23, 23, 250, 0, 200], [28, 28, 250, 1, 200], [8, 36, 450, 0, 300],
      [18, 46, 450, 0, 300], [18, 46, 650, 1, 400], [3, 49, 650, 0, 400], [13, 59, 850, 0, 500],
    ]);
  });

  it('applies a numeric offset and drops points it cannot place', () => {
    expect(compact(convertToPoints(xWithResets, [ySame], { A: 12 }))).toEqual({
      series: [[[8, 8, 200, 0, 3], [18, 18, 300, 0, 4], [23, 23, 400, 1, 5], [3, 26, 500, 0, 6], [13, 36, 600, 0, 7],
        [13, 36, 700, 0, 8], [23, 46, 800, 1, 9], [8, 54, 900, 0, 10]]],
      xSerie: [[8, 8, 200, 0], [18, 18, 300, 0], [23, 23, 400, 0], [3, 26, 500, 1], [13, 36, 600, 0],
        [13, 36, 700, 0], [23, 46, 800, 0], [8, 54, 900, 1]],
    });
  });

  it('skips null x values', () => {
    expect(compact(convertToPoints(xWithNulls, [ySame], {})).series).toEqual([
      [[0, 0, 0, 0, 1], [20, 20, 200, 0, 3], [30, 30, 300, 0, 4], [50, 50, 500, 0, 6]],
    ]);
  });

  it('drops empty y frames from the output', () => {
    const { series } = convertToPoints(xWithResets, [yEmpty, ySame], {});
    expect(series.length).toEqual(1);
  });

  it('returns nothing without x data or y frames', () => {
    expect(convertToPoints(undefined, [ySame], {})).toEqual({ series: [], xSerie: [] });
    expect(convertToPoints(xWithResets, [], {})).toEqual({ series: [], xSerie: [] });
  });
});

describe('generateTicks (v0.3.1 baseline)', () => {
  const { series, xSerie } = convertToPoints(xWithResets, [ySame, yShifted], {});

  it('places reset ticks and fills the rest by width', () => {
    expect(generateTicks(series, xSerie, 600)).toEqual([0, 10, 30, 45, 55, 65, 75]);
    expect(generateTicks(series, xSerie, 200)).toEqual([0, 30, 55]);
  });

  it('returns no ticks without data', () => {
    expect(generateTicks([], [], 600)).toEqual([]);
  });
});

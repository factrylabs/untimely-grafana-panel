import convertToPoints from './convertToPoints';
import {
  hoverAt, selectionToTimeRange, tickLabel, toAlignedData, RESET_MARKER,
} from './plot';
import {
  frame, xWithResets, ySame, yShifted,
} from './convertToPoints.fixtures';

type Column = Array<number | null | undefined>;

const { series, xSerie } = convertToPoints(xWithResets, [ySame, yShifted], {});
const offsetB = convertToPoints(xWithResets, [ySame, yShifted], { B: 7 });
const aligned = (s: typeof series) => toAlignedData(s) as Column[];

describe('tickLabel', () => {
  it('formats the raw x label with the accuracy', () => {
    expect(tickLabel(45, xSerie, 2)).toEqual('15.00');
  });

  it('marks a tick shared with the point after a reset', () => {
    // Reset to 0: the peak (25) and the next point share value 55.
    expect(tickLabel(55, xSerie, 1)).toEqual(`25.0${RESET_MARKER}`);
  });

  it('does not mark the peak of a reset to a non-zero value', () => {
    // v0.3.1 behaviour: the reset to 5 puts its point at 35, not at 30.
    expect(tickLabel(30, xSerie, 0)).toEqual('30');
  });

  it('returns ? for a value without a point', () => {
    expect(tickLabel(31, xSerie, 0)).toEqual('?');
  });
});

describe('hoverAt', () => {
  it('uses the first point at or after the cursor per series', () => {
    expect(hoverAt(33, series, xSerie, 1)).toEqual({
      x: '5.0', values: ['5.0', '200.0'], points: [{ x: 35, y: 5 }, { x: 35, y: 200 }],
    });
  });

  it('shows - for a series without a point past the cursor', () => {
    expect(hoverAt(70, offsetB.series, offsetB.xSerie, 0)).toEqual({
      x: '20', values: ['10', '-'], points: [{ x: 75, y: 10 }, undefined],
    });
  });

  it('shows nothing at or before 0 or past the data', () => {
    expect(hoverAt(0, series, xSerie, 0)).toBeUndefined();
    expect(hoverAt(-3, series, xSerie, 0)).toBeUndefined();
    expect(hoverAt(80, series, xSerie, 0)).toBeUndefined();
  });
});

describe('selectionToTimeRange', () => {
  it('maps the selected distance to the times of the bounding points', () => {
    expect(selectionToTimeRange(12.4, 40.2, xSerie)).toEqual({ from: 200, to: 500 });
  });

  it('returns nothing when the end is past the data', () => {
    expect(selectionToTimeRange(10, 76, xSerie)).toBeUndefined();
  });
});

describe('toAlignedData', () => {
  it('keeps each series on its own x values', () => {
    const [xs, a, b] = aligned(offsetB.series);
    expect(xs.length).toEqual(offsetB.series[0].data.length + offsetB.series[1].data.length);
    expect([...xs]).toEqual([...xs].sort((p, q) => (p as number) - (q as number)));
    expect(a.filter((v) => v !== undefined)).toEqual(offsetB.series[0].data.map((p) => p[1]));
    expect(b.filter((v) => v !== undefined)).toEqual(offsetB.series[1].data.map((p) => p[1]));
  });

  it('keeps both points of a reset to 0 as separate rows', () => {
    const [xs, a] = aligned([series[0]]);
    const at55 = xs.map((x, i) => (x === 55 ? a[i] : undefined)).filter((v) => v !== undefined);
    expect(at55).toEqual([7, 8]);
  });

  it('keeps a null y as a gap and leaves other series undefined', () => {
    const yNull = frame('N', [0, 100, 200, 300], [1, null, 3, 4]);
    const nulls = convertToPoints(xWithResets, [yNull, ySame], {});
    const [, n, a] = aligned(nulls.series);
    const values = (col: Column) => col.filter((v) => v !== undefined && v !== null);
    expect(values(n)).toEqual(nulls.series[0].data.map((p) => p[1]).filter((v) => v !== null));
    expect(n).toContain(null);
    expect(a.filter((v) => v === null)).toEqual([]);
  });

  it('starts a gap at the last point before it, not at a row of another series', () => {
    // uPlot clips a gap from the rows next to the null. Rows of other series
    // inside the gap must be null too, or the line runs past its last point.
    const yNull = frame('N', [0, 100, 200, 300, 400, 500, 600, 700, 800, 900], [1, 2, null, null, 5, 6, 7, 8, 9, 10]);
    const offset = convertToPoints(xWithResets, [yNull, ySame], { A: 3 });
    const [, n] = aligned(offset.series);
    const firstNull = n.indexOf(null);
    const lastNull = n.lastIndexOf(null);
    const before = n.slice(0, firstNull).map((v) => v !== undefined).lastIndexOf(true);
    const after = firstNull + n.slice(firstNull).findIndex((v) => v !== undefined && v !== null);
    expect(lastNull).toBeLessThan(after);
    expect(n.slice(before + 1, after).every((v) => v === null)).toBe(true);
  });
});

import type uPlot from 'uplot';
import { Serie, XValue } from './types';

// Marks a tick where the reference series resets.
export const RESET_MARKER = ' ↓';

// Label for an x-axis tick at accumulated distance `val`.
export function tickLabel(val: number, xSerie: XValue[], accuracy: number): string {
  const values = xSerie.filter((s) => s.value === val);
  if (!values.length) {
    return '?';
  }
  const label = values[0].label.toFixed(accuracy);
  return values.some((s) => s.isResetPoint) ? `${label}${RESET_MARKER}` : label;
}

export interface Hover {
  // Raw x label of the reference series, formatted with the accuracy.
  x: string;
  // Formatted y value per series, '-' when the series has no point there.
  values: string[];
  // Highlighted point per series, undefined when there is none.
  points: Array<{ x: number; y: number } | undefined>;
}

// What the tooltip and highlight show for cursor position `hovered`, in
// accumulated distance. Each series uses its first point at or after the
// cursor.
export function hoverAt(
  hovered: number | undefined,
  series: Serie[],
  xSerie: XValue[],
  accuracy: number,
): Hover | undefined {
  if (hovered === undefined || hovered <= 0 || !series.length) {
    return undefined;
  }
  const x = xSerie.find((s) => s.value >= hovered)?.label;
  if (!x) {
    return undefined;
  }
  const points = series.map((serie) => {
    const p = serie.data.find(([px]) => px.value >= hovered);
    return p && p[1] != null ? { x: p[0].value, y: p[1] } : undefined;
  });
  const values = points.map((p) => (p ? p.y.toFixed(accuracy) : '-'));
  return { x: x.toFixed(accuracy), values, points };
}

// Maps an x-axis selection back to the time range it covers.
export function selectionToTimeRange(
  from: number,
  to: number,
  xSerie: XValue[],
): { from: number; to: number } | undefined {
  const start = xSerie.find((d) => d.value >= Math.floor(from));
  const end = xSerie.find((d) => d.value >= Math.ceil(to));
  if (!start || !end) {
    return undefined;
  }
  return { from: start.time, to: end.time };
}

// One row per point of every series, sorted by x. A row holds the y of its
// own series and undefined for the others, so each series keeps its own x
// values and two points on the same x (a reset to 0) stay separate rows.
// uPlot draws through undefined but breaks the line at null, as flot did for
// a missing y value.
export function toAlignedData(series: Serie[]): uPlot.AlignedData {
  const rows: Array<{ x: number; serie: number; y: number | null }> = [];
  series.forEach((serie, i) => {
    serie.data.forEach(([x, y]) => rows.push({ x: x.value, serie: i, y }));
  });
  rows.sort((a, b) => a.x - b.x);

  return [
    rows.map((r) => r.x),
    ...series.map((_, i) => closeGaps(rows.map((r) => (r.serie === i ? r.y : undefined)))),
  ];
}

// uPlot clips a gap from the rows next to the null, whichever series they
// belong to. Turn the undefined rows inside a gap into null as well, so the
// gap runs from the series' own last point to its next one.
function closeGaps(column: Array<number | null | undefined>): Array<number | null> {
  let lastValue = -1;
  let inGap = false;
  column.forEach((v, i) => {
    if (v === null) {
      inGap = true;
    } else if (v !== undefined) {
      if (inGap) {
        for (let j = lastValue + 1; j < i; j += 1) {
          column[j] = null;
        }
      }
      inGap = false;
      lastValue = i;
    }
  });
  return column as Array<number | null>;
}

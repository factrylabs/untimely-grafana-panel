import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { css } from '@emotion/css';
import { GrafanaTheme2, PanelProps } from '@grafana/data';
import { LegendDisplayMode } from '@grafana/schema';
import {
  Portal, SeriesTable, useStyles2, useTheme2, VizLayout, VizLegend, VizLegendItem, VizTooltipContainer,
} from '@grafana/ui';
import { Options, Serie, XValue } from './types';
import convertToPoints from './convertToPoints';
import { generateTicks } from './ticks';
import {
  hoverAt, selectionToTimeRange, tickLabel, toAlignedData,
} from './plot';

// flot's default series colours, which v0.3.1 drew with.
const FLOT_COLORS = ['#edc240', '#afd8f8', '#cb4b4b', '#4da74d', '#9440ed'];

const getStyles = (theme: GrafanaTheme2) => ({
  noData: css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: theme.colors.text.secondary,
  }),
  marker: css({
    position: 'absolute',
    width: 8,
    height: 8,
    marginLeft: -4,
    marginTop: -4,
    borderRadius: '50%',
    borderWidth: 2,
    borderStyle: 'solid',
    pointerEvents: 'none',
  }),
});

interface Cursor {
  value: number;
  clientX: number;
  clientY: number;
}

export const Panel = ({
  data, options, width, height, onChangeTimeRange,
}: PanelProps<Options>) => {
  const theme = useTheme2();
  const styles = useStyles2(getStyles);
  const { xseries, offsets, accuracy } = options;

  const xFrame = data.series.find((s) => s.refId === xseries);
  // convertToPoints skips empty frames, so drop them here to keep labels,
  // colours and series in the same order.
  const yFrames = data.series.filter((s) => s.refId !== xseries && s.length > 0);

  const { series, xSerie } = useMemo(
    () => convertToPoints(xFrame, yFrames, offsets || {}),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, xseries, offsets],
  );

  const colors = useMemo(() => series.map((_, i) => (
    i < FLOT_COLORS.length
      ? FLOT_COLORS[i]
      : theme.visualization.getColorByName(theme.visualization.palette[i % theme.visualization.palette.length])
  )), [series, theme]);

  const labels = yFrames.map((frame) => frame.name || frame.refId || '');
  const legendItems: VizLegendItem[] = xFrame && series.length
    ? labels.map((label, i) => ({
      label, color: colors[i], yAxis: 1, disabled: false,
    }))
    : [];

  const legend = legendItems.length ? (
    <VizLayout.Legend placement="bottom" maxHeight="35%">
      <VizLegend placement="bottom" displayMode={LegendDisplayMode.List} items={legendItems} />
    </VizLayout.Legend>
  ) : null;

  return (
    <VizLayout width={width} height={height} legend={legend}>
      {(w, h) => (series.length
        ? (
          <Plot
            width={w}
            height={h}
            series={series}
            xSerie={xSerie}
            colors={colors}
            labels={labels}
            accuracy={accuracy}
            onChangeTimeRange={onChangeTimeRange}
          />
        )
        : <div className={styles.noData}>No data</div>)}
    </VizLayout>
  );
};

interface PlotProps {
  width: number;
  height: number;
  series: Serie[];
  xSerie: XValue[];
  colors: string[];
  labels: string[];
  accuracy: number;
  onChangeTimeRange: PanelProps['onChangeTimeRange'];
}

const Plot = ({
  width, height, series, xSerie, colors, labels, accuracy, onChangeTimeRange,
}: PlotProps) => {
  const theme = useTheme2();
  const styles = useStyles2(getStyles);
  const ref = useRef<HTMLDivElement>(null);
  // Resizing calls setSize instead of rebuilding the plot, so the build
  // reads the size at that moment from here. Declared before the build
  // effect so it runs first.
  const size = useRef({ width, height });
  useEffect(() => {
    size.current = { width, height };
  });
  const [plot, setPlot] = useState<uPlot>();
  const [cursor, setCursor] = useState<Cursor>();

  // The selection hook outlives renders, so read the latest callback here.
  const onChangeRef = useRef(onChangeTimeRange);
  useEffect(() => {
    onChangeRef.current = onChangeTimeRange;
  }, [onChangeTimeRange]);

  useEffect(() => {
    if (!ref.current) {
      return undefined;
    }
    const axis = {
      stroke: theme.colors.text.secondary,
      grid: { stroke: theme.colors.border.weak, width: 1 },
      ticks: { stroke: theme.colors.border.weak, width: 1 },
      font: `12px ${theme.typography.fontFamily}`,
    };
    const opts: uPlot.Options = {
      ...size.current,
      legend: { show: false },
      scales: { x: { time: false } },
      cursor: {
        y: false,
        points: { show: false },
        drag: { x: true, y: false, setScale: false },
      },
      series: [
        {},
        ...series.map((_, i) => ({
          stroke: colors[i],
          // flot's default line width.
          width: 2,
          points: { show: false },
        })),
      ],
      axes: [
        {
          ...axis,
          splits: (u: uPlot) => generateTicks(series, xSerie, u.width),
          values: (_u: uPlot, splits: number[]) => splits.map((v) => tickLabel(v, xSerie, accuracy)),
        },
        axis,
      ],
      hooks: {
        setCursor: [(u) => {
          const { left, top } = u.cursor;
          if (left === undefined || top === undefined || left < 0) {
            setCursor(undefined);
            return;
          }
          const rect = u.over.getBoundingClientRect();
          setCursor({ value: u.posToVal(left, 'x'), clientX: rect.left + left, clientY: rect.top + top });
        }],
        setSelect: [(u) => {
          const { left, width: selected } = u.select;
          if (selected <= 0) {
            return;
          }
          const range = selectionToTimeRange(u.posToVal(left, 'x'), u.posToVal(left + selected, 'x'), xSerie);
          if (range) {
            onChangeRef.current(range);
            u.setSelect({
              left: 0, top: 0, width: 0, height: 0,
            }, false);
          }
        }],
      },
    };
    const u = new uPlot(opts, toAlignedData(series), ref.current);
    setPlot(u);
    return () => {
      u.destroy();
      setPlot(undefined);
      setCursor(undefined);
    };
  }, [series, xSerie, colors, accuracy, theme]);

  useEffect(() => {
    plot?.setSize({ width, height });
  }, [plot, width, height]);

  const hover = hoverAt(cursor?.value, series, xSerie, accuracy);

  return (
    <>
      <div ref={ref} />
      {plot && hover && createPortal(
        hover.points.map((p, i) => p && (
          <div
            key={i}
            className={styles.marker}
            style={{ left: plot.valToPos(p.x, 'x'), top: plot.valToPos(p.y, 'y'), borderColor: colors[i] }}
          />
        )),
        plot.over,
      )}
      {cursor && hover && (
        <Portal>
          <VizTooltipContainer
            data-testid="untimely-tooltip"
            position={{ x: cursor.clientX, y: cursor.clientY }}
            offset={{ x: 25, y: 25 }}
          >
            <SeriesTable
              timestamp={hover.x}
              series={hover.values.map((value, i) => ({ color: colors[i], label: labels[i], value }))}
            />
          </VizTooltipContainer>
        </Portal>
      )}
    </>
  );
};

export default Panel;

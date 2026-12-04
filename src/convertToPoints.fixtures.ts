import { DataFrame, FieldType } from '@grafana/data';

// Plain arrays with a get(i) method, so the same frames work with
// Vector-based and array-based field values.
const values = <T>(items: T[]): any => {
  const arr: any = [...items];
  arr.get = (i: number) => arr[i];
  return arr;
};

// Frames in real layout: time field first, value field second.
export const frame = (
  refId: string,
  times: number[],
  vals: Array<number | null>,
): DataFrame => ({
  refId,
  fields: [
    {
      name: 'time', type: FieldType.time, config: {}, values: values(times),
    },
    {
      name: 'value', type: FieldType.number, config: {}, values: values(vals),
    },
  ],
  length: times.length,
});

const t = (n: number) => Array.from({ length: n }, (_, i) => i * 100);

// Distance counter that resets twice: once to 5, once to exactly 0.
export const xWithResets = frame('x', t(10), [0, 10, 20, 30, 5, 15, 25, 0, 10, 20]);

// Y series on the same timestamps as x.
export const ySame = frame('A', t(10), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

// Y series on its own timestamps, sparser and shifted by 50 ms.
export const yShifted = frame('B', [50, 250, 450, 650, 850], [100, 200, 300, 400, 500]);

// X series with gaps (null values) and no resets.
export const xWithNulls = frame('x', t(6), [0, null, 20, 30, null, 50]);

export const yEmpty = frame('C', [], []);

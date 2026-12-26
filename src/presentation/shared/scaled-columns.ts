import type { DataColumn } from "compose-typescript";

/** The same columns for larger or smaller text. See textScale(). */
export const scaledColumns = <T>(columns: readonly DataColumn<T>[], scale: number): DataColumn<T>[] =>
  columns.map((column) => ({ ...column, ...(column.width && { width: Math.round(column.width * scale) }), ...(column.minWidth && { minWidth: Math.round(column.minWidth * scale) }) }));

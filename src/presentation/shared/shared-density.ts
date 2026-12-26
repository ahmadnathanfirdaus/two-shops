import { DisposableEffect } from "compose-typescript";
import type { DataTableState } from "compose-typescript";
import type { AppModel } from "../app-model.ts";

/**
 * One choice for everything: the height of rows follows the density of the settings, and choosing another one in the menu of a table
 * changes the settings. A DataTable keeps a density of its own, so somebody has to connect the two.
 */
export const rememberSharedDensity = (table: DataTableState, app: AppModel): void => {
  DisposableEffect(app.density, () => {
    if (table.density !== app.density) table.setDensity(app.density);
  });
  DisposableEffect(table.density, () => {
    if (table.density !== app.density) app.setDensity(table.density);
  });
};

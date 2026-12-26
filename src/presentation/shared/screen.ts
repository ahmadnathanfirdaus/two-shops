import { DisposableEffect, mutableStateOf, remember, screenFrom, type Breakpoint } from "compose-typescript";
import type { AppModel } from "../app-model.ts";

/** Whether the screen is at least this wide, for what CSS cannot decide. To hide or arrange something, use visibleIn() or md(). */
export const rememberScreenFrom = (breakpoint: Breakpoint): boolean => {
  const query = screenFrom(breakpoint);
  const isWide = remember(query, () => mutableStateOf(matchMedia(query).matches));
  DisposableEffect(query, () => {
    const list = matchMedia(query);
    const update = (): void => { isWide.value = list.matches; };
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  });
  return isWide.value;
};

let sizeOfBrowser: number | undefined;
/**
 * 1.5 for text that is one and a half times as large as usual, by the browser and by the settings together. Columns of a DataTable
 * have their width in px, so they would not grow with their text.
 */
export const textScale = (app: AppModel): number => {
  // Asked once, before the settings of this app change it.
  sizeOfBrowser ??= parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
  return (sizeOfBrowser * app.textSize) / 100;
};

import { Alignment, Arrangement, Column, DisposableEffect, Icon, Modifier, Row, key, mutableStateOf, remember, rememberUpdatedState, visibleIn } from "compose-typescript";
import { Button, Dialog, IconButton, Kbd, Text, Tooltip, Typography } from "compose-typescript/ui";
import { otherShop } from "../../domain/shop.ts";
import type { AppModel } from "../app-model.ts";
import { rememberGoToShop } from "./go-to-shop.ts";
import { rememberNavigate } from "./navigate.ts";
import { PLACES, SETTINGS } from "./places.ts";
import { openQuickFind } from "./quick-find.ts";

const isHelpOpen = mutableStateOf(false);
const isMac = (): boolean => /Mac|iPhone|iPad/.test(navigator.platform);

interface Shortcut {
  text: string;
  keys: readonly string[];
  spoken: string;
}
const shortcuts = (): Shortcut[] => {
  const [command, alt] = isMac() ? ["⌘", "⌥"] : ["Ctrl", "Alt"];
  const altName = isMac() ? "Option" : "Alt";
  return [
    { text: "Find anything", keys: [command, "K"], spoken: `${isMac() ? "Command" : "Control"} K` },
    ...[...PLACES, SETTINGS].map((place) => ({ text: place.label, keys: [alt, place.digit], spoken: `${altName} ${place.digit}` })),
    { text: "Go to the other shop", keys: [alt, "S"], spoken: `${altName} S` },
    { text: "Show this list", keys: [alt, "H"], spoken: `${altName} H` },
  ];
};

/**
 * All of them need Alt, Ctrl, or Command, so nothing happens while somebody types or speaks to the device. They go by the place of a
 * key and not by its letter, because Alt writes other letters on a Mac.
 */
export const rememberShortcuts = (app: AppModel): void => {
  const navigate = rememberUpdatedState(rememberNavigate());
  const goToShop = rememberUpdatedState(rememberGoToShop(app));
  DisposableEffect(app, () => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.defaultPrevented || !app.hasShortcuts) return;
      const act = (action: () => void): void => {
        e.preventDefault();
        action();
      };
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.code === "KeyK") return act(openQuickFind);
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const place = [...PLACES, SETTINGS].find(({ digit }) => e.code === `Digit${digit}`);
      if (place) act(() => navigate.value(place.href));
      else if (e.code === "KeyS") act(() => goToShop.value(otherShop(app.shop)));
      else if (e.code === "KeyH") act(() => { isHelpOpen.value = true; });
    };
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  });
};

export const ShortcutHelp = (app: AppModel): void => {
  const list = remember(shortcuts);
  const close = (): void => { isHelpOpen.value = false; };
  if (app.hasShortcuts) {
    Tooltip({ text: "Keyboard shortcuts" }, () => {
      IconButton({ contentDescription: "Keyboard shortcuts", onClick: () => { isHelpOpen.value = true; }, modifier: visibleIn({ from: "lg", display: "inline-flex" }) }, () => Icon(["M3 6h18v12H3z", "M7 10h.01M11 10h.01M15 10h.01M8 14h8"]));
    });
  }
  Dialog({ open: isHelpOpen.value, onDismissRequest: close, label: "Keyboard shortcuts" }, () => {
    Column({ horizontalAlignment: "stretch", verticalArrangement: Arrangement.spacedBy(10) }, () => {
      Text("Keyboard shortcuts", { as: "h2", style: Typography.title });
      for (const { text, keys, spoken } of list) {
        key(text, () => Row({ horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.CenterVertically }, () => {
          Text(text);
          Kbd(keys, { contentDescription: spoken });
        }));
      }
      Text("In a table, Tab goes to it once, and the arrow keys go from cell to cell.", { as: "p", style: Typography.bodySmall });
      Button({ onClick: close, modifier: Modifier.align("flex-end") }, () => Text("Close"));
    });
  });
};

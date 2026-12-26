import { Arrangement, Box, Column, Icon, Modifier, mutableStateOf, remember, type ModifierChain } from "compose-typescript";
import { isCompleteRange, type DateRange, type DateRangePreset } from "compose-typescript/date";
import { Button, Popup, Text } from "compose-typescript/ui";
import { DateRangePicker } from "compose-typescript/ui/date";
import type { Day, Period } from "../../domain/calendar.ts";
import { period as periodText } from "./format.ts";
import { Icons } from "./icons.ts";

export interface PeriodButtonProps {
  /** What the days are for, e.g. "Placed". */
  label: string;
  value: Period | null;
  onChange: (period: Period | null) => void;
  presets: readonly DateRangePreset[];
  min?: Day;
  max?: Day;
  /** Offers to choose no days at all. */
  clearable?: boolean;
  align?: "start" | "end";
  modifier?: ModifierChain;
}
/** A button with a first and a last day. It opens a calendar, which closes with the second day or with one of the presets. */
export const PeriodButton = ({ label, value, onChange, presets, min, max, clearable, align = "end", modifier }: PeriodButtonProps): void => {
  const isOpen = remember(() => mutableStateOf(false));
  const draft = remember(value, () => mutableStateOf<DateRange>(value ?? { start: null, end: null }));
  const close = (): void => {
    isOpen.value = false;
    draft.value = value ?? { start: null, end: null };
  };
  const choose = (range: DateRange): void => {
    draft.value = range;
    if (!isCompleteRange(range)) return;
    isOpen.value = false;
    onChange(range);
  };
  Box({ modifier }, () => {
    Button({
      variant: "outlined", contentPadding: { horizontal: 12 }, leadingIcon: () => Icon(Icons.calendar, { size: 18 }), onClick: () => { isOpen.value = !isOpen.value; },
      modifier: Modifier.fillMaxWidth().attrs({ "aria-haspopup": "dialog", "aria-expanded": String(isOpen.value) }).semantics(`${label}: ${value ? periodText(value) : "any day"}`),
    }, () => Text(value ? periodText(value) : "Any day"));
    Popup({ expanded: isOpen.value, onDismissRequest: close, label, align, maxHeight: 640 }, () => {
      Column({ verticalArrangement: Arrangement.spacedBy(8), horizontalAlignment: "stretch" }, () => {
        DateRangePicker({ label, value: draft.value, onValueChange: choose, presets, min, max, colors: { container: "transparent" }, contentPadding: 0 });
        if (clearable && value) {
          Button({
            variant: "text", onClick: () => {
              isOpen.value = false;
              onChange(null);
            },
          }, () => Text("Any day"));
        }
      });
    });
  });
};

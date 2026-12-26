import { CompositionLocalProvider, type Content, LocalDataTableLabels } from "compose-typescript";
import { LocalLoadingLabels } from "compose-typescript/ui";
import { LocalDateLabels } from "compose-typescript/date";
import { count } from "./format.ts";

/** The words of Compose UI that nobody but the app can know, given once. */
export const Words = (content: Content): void => {
  CompositionLocalProvider([
    LocalLoadingLabels.provides({ loading: "Loading", loaded: "Loaded", failed: "This could not be loaded.", retry: "Try again" }),
    LocalDataTableLabels.provides({
      loading: "Loading", retry: "Try again", search: "Search", results: (n) => count(n, "row"), noMatches: "Nothing matches. Try fewer words or clear the filters.",
      filters: "Filters", clearFilters: "Clear filters", minimum: "At least", maximum: "At most", any: "Any", yes: "Yes", no: "No",
      view: "View", columns: "Columns", density: "Row height", comfortable: "Comfortable", compact: "Compact", export: "Export",
      sortBy: "Sort by", ascending: (column) => `${column}, low to high`, descending: (column) => `${column}, high to low`,
      selectRow: (row) => `Select ${row}`, selectPage: "Select this page", selectAll: (n) => `Select all ${count(n, "row")}`, selected: (n) => `${count(n, "row")} selected`,
      clearSelection: "Clear", copy: "Copy", copied: "Copied", details: (row) => `Details of ${row}`, resize: (column) => `Width of ${column}`,
      columnMenu: (column) => `Options for ${column}`, moveToStart: "Move left", moveToEnd: "Move right",
      columnMoved: (column, position, total) => `${column} is now column ${position} of ${total}`, pinToStart: "Pin left", pinToEnd: "Pin right", unpin: "Unpin",
      hideColumn: "Hide", groupBy: "Group by this", ungroup: "Stop grouping", groupCount: (n) => count(n, "row"),
    }),
    LocalDateLabels.provides({
      previousMonth: "Previous month", nextMonth: "Next month", chooseMonth: "Choose month and year", year: "Year", month: "Month", week: "Week",
      rangeStart: "first day", rangeEnd: "last day", openCalendar: "Open calendar", openClock: "Open clock", confirm: "OK", cancel: "Cancel",
      hours: "Hours", minutes: "Minutes", dayPeriod: "AM or PM", useKeyboard: "Type the time", useDial: "Use the dial", date: "Date", time: "Time",
      problem: (problem, limit) => ({
        unparsable: "Write a date such as 26/12/2026, or a time such as 14:30.", "too-early": `Not before ${limit ?? "this"}.`,
        "too-late": `Not after ${limit ?? "this"}.`, unavailable: "This one cannot be chosen.",
      })[problem],
    }),
  ], content);
};

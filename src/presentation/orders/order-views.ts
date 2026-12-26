import type { DataTableView } from "compose-typescript";
import type { OrderStatus } from "../../domain/order.ts";
import { STATUS_NAMES } from "./order-status.ts";

export interface ReadyView {
  id: string;
  name: string;
  view: DataTableView;
}
/** What stays the same in all of them, so that going from one to the next leaves nothing behind. */
const base: DataTableView = { search: "", filters: {}, groupBy: null };
const only = (...statuses: OrderStatus[]) => ({ status: statuses.map((status) => STATUS_NAMES[status]) });
const soonest = [{ column: "delivery", descending: false }];

/** The questions that somebody at the counter asks every day. The first one is what the page begins with. */
export const READY_VIEWS: readonly ReadyView[] = [
  { id: "open", name: "Open", view: { ...base, filters: only("new", "packed", "sent"), sort: soonest } },
  { id: "pack", name: "To pack", view: { ...base, filters: only("new"), sort: soonest } },
  { id: "packed", name: "Packed", view: { ...base, filters: only("packed"), sort: soonest } },
  { id: "late", name: "Late", view: { ...base, filters: { late: true }, sort: soonest } },
  { id: "all", name: "All orders", view: { ...base, sort: [{ column: "number", descending: true }] } },
];

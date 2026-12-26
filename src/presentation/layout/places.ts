import type { IconName } from "../shared/icons.ts";

export interface Place {
  href: string;
  label: string;
  icon: IconName;
  /** For Alt and this digit. */
  digit: string;
}
/** The five pages of every day. Settings are in the bar at the top, because nobody needs them every day. */
export const PLACES: readonly Place[] = [
  { href: "/", label: "Today", icon: "today", digit: "1" },
  { href: "/orders", label: "Orders", icon: "orders", digit: "2" },
  { href: "/deliveries", label: "Deliveries", icon: "deliveries", digit: "3" },
  { href: "/products", label: "Products", icon: "products", digit: "4" },
  { href: "/sales", label: "Sales", icon: "sales", digit: "5" },
];
export const SETTINGS: Place = { href: "/settings", label: "Settings", icon: "settings", digit: "6" };

/** The page of one order belongs to the orders, although its address is another one. */
export const BELONGS: Readonly<Record<string, string>> = { "/order": "/orders", "/product": "/products" };
export const isPlaceOf = (place: Place, path: string): boolean => (BELONGS[path] ?? path) === place.href;

export const orderHref = (number: string): string => `/order?number=${encodeURIComponent(number)}`;
export const productHref = (id: string): string => `/product?id=${encodeURIComponent(id)}`;
export const slipsHref = (numbers: readonly string[]): string => `/slips?numbers=${numbers.map(encodeURIComponent).join(",")}`;

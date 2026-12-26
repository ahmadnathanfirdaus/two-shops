export const SHOP_IDS = ["coffee", "plants"] as const;
export type ShopId = (typeof SHOP_IDS)[number];

export interface Shop {
  id: ShopId;
  /** On the sign above the door. */
  name: string;
  /** Where there is little room. */
  shortName: string;
  trade: string;
  address: string;
  phone: string;
  /** Order numbers begin with it, so a number alone says which shop it is from. */
  prefix: string;
  /** How many stops the van can make in a day. */
  stopsPerDay: number;
}

export const SHOPS: Readonly<Record<ShopId, Shop>> = {
  coffee: {
    id: "coffee", name: "Harbour Road Coffee", shortName: "Coffee", trade: "Roastery", address: "14 Harbour Road", phone: "555 0114", prefix: "H", stopsPerDay: 10,
  },
  plants: {
    id: "plants", name: "Long Acre Plants", shortName: "Plants", trade: "Nursery", address: "2 Long Acre Lane", phone: "555 0162", prefix: "L", stopsPerDay: 7,
  },
};
export const otherShop = (shop: ShopId): ShopId => (shop === "coffee" ? "plants" : "coffee");
export const shopOfNumber = (orderNumber: string): ShopId | null => SHOP_IDS.find((id) => orderNumber.startsWith(`${SHOPS[id].prefix}-`)) ?? null;

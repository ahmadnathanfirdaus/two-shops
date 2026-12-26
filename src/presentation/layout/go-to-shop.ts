import { DisposableEffect, rememberQuery, rememberRoute, rememberUpdatedState } from "compose-typescript";
import { SHOP_IDS, type ShopId } from "../../domain/shop.ts";
import type { AppModel } from "../app-model.ts";
import { rememberNavigate } from "./navigate.ts";
import { BELONGS } from "./places.ts";

/**
 * Changes the shop. An order or a product is from one shop only, so from there it goes to the list of the other shop. The shop is
 * in that address, and changes only once the page has: a form that is not saved yet may still ask to stay.
 */
export const rememberGoToShop = (app: AppModel): ((shop: ShopId) => void) => {
  const navigate = rememberNavigate();
  const { path } = rememberRoute();
  return (shop) => {
    if (shop === app.shop) return;
    if (BELONGS[path]) navigate(`${BELONGS[path]}?shop=${shop}`);
    else app.setShop(shop);
  };
};

/** Any page can be opened with ?shop=plants. It is taken out of the address again, because the settings remember it. */
export const rememberShopOfAddress = (app: AppModel): void => {
  const wanted = rememberQuery("shop");
  const { path } = rememberRoute();
  const navigate = rememberUpdatedState(rememberNavigate());
  DisposableEffect(wanted, path, () => {
    const shop = SHOP_IDS.find((id) => id === wanted);
    if (!shop) return;
    app.setShop(shop);
    navigate.value(path, { replace: true });
  });
};

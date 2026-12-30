import { DisposableEffect, Icon, Modifier, key, rememberRoute, visibleIn, type Content } from "compose-typescript";
import {
  Colors, HorizontalDivider, LinkButton, NavigationBar, NavigationBarItem, NavigationDrawerItem, NavigationProgress, NavigationRail, NavigationRailItem, PermanentNavigationDrawer,
  Scaffold, ScaffoldDefaults, SegmentedButton, SingleChoiceSegmentedButtonRow, SnackbarHost, Text, Tooltip, TopAppBar, Typography,
} from "compose-typescript/ui";
import { SHOPS, SHOP_IDS } from "../../domain/shop.ts";
import type { AppModel } from "../app-model.ts";
import { Icons } from "../shared/icons.ts";
import { textScale } from "../shared/screen.ts";
import { Words } from "../shared/words.ts";
import { ShopTheme } from "../theme/shop-theme.ts";
import { rememberGoToShop, rememberShopOfAddress } from "./go-to-shop.ts";
import { PLACES, SETTINGS, isPlaceOf } from "./places.ts";
import { QuickFind } from "./quick-find.ts";
import { ShortcutHelp, rememberShortcuts } from "./shortcuts.ts";

/** Sets the size of all text, for people who want it larger here than elsewhere. Everything is measured in it. */
const TextSizeOfPage = (percent: number): void => {
  DisposableEffect(percent, () => {
    document.documentElement.style.fontSize = percent === 100 ? "" : `${percent}%`;
  });
};

const ShopSwitch = (app: AppModel): void => {
  const goToShop = rememberGoToShop(app);
  SingleChoiceSegmentedButtonRow({ label: "Shop" }, () => {
    for (const id of SHOP_IDS) {
      key(id, () => SegmentedButton({ selected: app.shop === id, onClick: () => goToShop(id), icon: () => {}, contentDescription: SHOPS[id].name }, () => Text(SHOPS[id].shortName)));
    }
  });
};

const TopBar = (app: AppModel): void => {
  TopAppBar({
    title: () => QuickFind(app),
    navigationIcon: () => ShopSwitch(app),
    actions: () => {
      ShortcutHelp(app);
      Tooltip({ text: SETTINGS.label }, () => {
        LinkButton({ href: SETTINGS.href, variant: "text", contentDescription: SETTINGS.label, contentPadding: { horizontal: 10 }, colors: { content: Colors.onSurface } }, () => Icon(Icons.settings));
      });
    },
  });
};

/**
 * The frame around every page: a bar at the bottom of phones, a rail on tablets, and a drawer on wide screens. NavigationSuiteScaffold
 * does the same for simpler apps. Here the drawer also has the name of the shop, and is narrower.
 */
const Frame = (app: AppModel, page: Content): void => {
  const { path } = rememberRoute();
  const shop = SHOPS[app.shop];
  rememberShopOfAddress(app);
  rememberShortcuts(app);
  Scaffold({
    topBarHeight: 60, skipLinkLabel: "Skip to content", sidePlacement: "fullHeight",
    topBar: () => TopBar(app),
    bottomBar: () => NavigationBar({ label: "Main menu", modifier: visibleIn({ until: "md" }) }, () => {
      for (const place of PLACES) key(place.href, () => NavigationBarItem({ label: place.label, href: place.href, selected: isPlaceOf(place, path), icon: () => Icon(Icons[place.icon]) }));
    }),
    navigationRail: () => NavigationRail({ label: "Main menu", modifier: visibleIn({ from: "md", until: "xl" }) }, () => {
      for (const place of PLACES) key(place.href, () => NavigationRailItem({ label: place.label, href: place.href, selected: isPlaceOf(place, path), icon: () => Icon(Icons[place.icon]) }));
    }),
    drawer: () => PermanentNavigationDrawer({ label: "Main menu", width: 232, modifier: visibleIn({ from: "xl" }) }, () => {
      Text(shop.name, { as: "p", style: Typography.title, modifier: Modifier.padding({ horizontal: 12, top: 8 }) });
      Text(`${shop.trade}, ${shop.address}`, { as: "p", style: Typography.bodySmall, color: Colors.muted, modifier: Modifier.padding({ horizontal: 12, bottom: 12 }) });
      for (const place of PLACES) key(place.href, () => NavigationDrawerItem({ label: place.label, href: place.href, selected: isPlaceOf(place, path), icon: () => Icon(Icons[place.icon]) }));
      HorizontalDivider({ modifier: Modifier.margin({ vertical: 8 }) });
      NavigationDrawerItem({ label: SETTINGS.label, href: SETTINGS.href, selected: path === SETTINGS.href, icon: () => Icon(Icons.settings) });
    }),
    snackbarHost: () => SnackbarHost(app.messages, { modifier: ScaffoldDefaults.snackbar }),
  }, page);
};

export const AppLayout = (app: AppModel, page: Content, signIn: Content): void => {
  textScale(app);
  TextSizeOfPage(app.textSize);
  const { path } = rememberRoute();
  ShopTheme({ shop: app.shop, density: app.density }, () => Words(() => {
    NavigationProgress({ label: "Loading page" });
    if (app.isLocked.value) signIn();
    // Slips are for paper: nothing else is on that page.
    else if (path === "/slips") page();
    else Frame(app, page);
  }));
};

import { Alignment, Arrangement, Column, Icon, Modifier, Row, key, mutableStateOf, remember, rememberColorMode, setColorMode, type ColorMode } from "compose-typescript";
import { AlertDialog, Button, Card, Colors, RadioGroup, Select, SegmentedButton, SingleChoiceSegmentedButtonRow, Switch, Text, Typography } from "compose-typescript/ui";
import type { Demo } from "../../domain/repositories.ts";
import { DENSITIES, TEXT_SIZES, type TextSize } from "../../domain/settings.ts";
import { SHOPS, SHOP_IDS } from "../../domain/shop.ts";
import type { AppModel } from "../app-model.ts";
import { rememberNavigate } from "../layout/navigate.ts";
import { Icons } from "../shared/icons.ts";
import { PageFrame, Section } from "../shared/page-frame.ts";
import { ShopTheme } from "../theme/shop-theme.ts";

const MODES: readonly { value: ColorMode; label: string }[] = [{ value: "system", label: "Like the device" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }];
const DENSITY_NAMES = { comfortable: "Comfortable", compact: "Compact" } as const;
const part = { horizontalAlignment: Alignment.Stretch, verticalArrangement: Arrangement.spacedBy(20) };

const LookSettings = (app: AppModel): void => {
  const mode = rememberColorMode();
  Card({ ...part }, () => {
    RadioGroup({ label: "Colors", value: mode, onValueChange: (value) => setColorMode(value as ColorMode), options: MODES });
    Column({ verticalArrangement: Arrangement.spacedBy(6) }, () => {
      Text("Room between things", { style: Typography.label });
      SingleChoiceSegmentedButtonRow({ label: "Room between things" }, () => {
        for (const density of DENSITIES) key(density, () => SegmentedButton({ selected: app.density === density, onClick: () => app.setDensity(density) }, () => Text(DENSITY_NAMES[density])));
      });
    });
    Select({
      label: "Size of text", value: String(app.textSize), onValueChange: (value) => app.setTextSize(Number(value) as TextSize), supportingText: "On top of what your browser is set to.", modifier: Modifier.widthIn({ max: 320 }),
      options: TEXT_SIZES.map((size) => ({ value: String(size), label: size === 100 ? "Normal" : `${size}%` })),
    });
    Switch({ label: "Keyboard shortcuts", checked: app.hasShortcuts, onCheckedChange: app.setShortcuts });
  });
};

/** Each card is that shop, so people see what they choose. */
const ShopSettings = (app: AppModel): void => {
  Column({ modifier: Modifier.fillMaxWidth().css({ display: "grid", gap: "12px", "grid-template-columns": "minmax(0, 1fr)" }).sm((m) => m.css({ "grid-template-columns": "1fr 1fr" })) }, () => {
    for (const id of SHOP_IDS) {
      const { name, trade, address, phone, stopsPerDay } = SHOPS[id];
      const isOpen = app.shop === id;
      key(id, () => ShopTheme({ shop: id }, () => {
        Card({ as: "article", horizontalAlignment: Alignment.Stretch, verticalArrangement: Arrangement.spacedBy(12) }, () => {
          Column(() => {
            Text(name, { as: "h3", style: Typography.title });
            for (const line of [`${trade}, ${address}`, phone, `${stopsPerDay} van stops a day`]) key(line, () => Text(line, { as: "p", style: Typography.bodySmall, color: Colors.muted }));
          });
          Button({ enabled: !isOpen, onClick: () => app.setShop(id), modifier: Modifier.align("flex-start") }, () => Text(isOpen ? "You are here" : "Go to this shop"));
        });
      }));
    }
  });
};

const DemoSettings = ({ app, demo }: { app: AppModel; demo: Demo }): void => {
  const navigate = rememberNavigate();
  const willFail = remember(() => mutableStateOf(demo.willFail()));
  const isAsking = remember(() => mutableStateOf(false));
  const isWorking = remember(() => mutableStateOf(false));
  const startOver = async (): Promise<void> => {
    isWorking.value = true;
    try {
      await demo.startOver();
      app.messages.show("Everything is as it was at the beginning.");
    } catch {
      app.messages.show("This did not work. Close other tabs with this page, and try again.");
    }
    isWorking.value = false;
    isAsking.value = false;
  };
  Card({ ...part }, () => {
    Text("There is no server. Both shops are made up in this browser, and what you change stays on this device.", { as: "p" });
    Switch({ label: "Slow network, two seconds for every request", checked: app.isSlowNetwork, onCheckedChange: app.setSlowNetwork });
    Row({ wrap: true, modifier: Modifier.css({ gap: "8px" }) }, () => {
      Button({
        variant: "outlined", enabled: !willFail.value, leadingIcon: () => Icon(Icons.warning, { size: 18 }),
        onClick: () => {
          demo.failNext();
          willFail.value = true;
          app.messages.show({ text: "The next request fails.", action: { label: "See it in Orders", onClick: () => navigate("/orders") }, dismissLabel: "Close" });
        },
      }, () => Text(willFail.value ? "The next request fails" : "Let the next request fail"));
      Button({ variant: "outlined", leadingIcon: () => Icon(Icons.lock, { size: 18 }), onClick: () => { app.isLocked.value = true; } }, () => Text("Lock, and sign in with a code"));
      Button({ variant: "outlined", colors: { content: Colors.error }, onClick: () => { isAsking.value = true; } }, () => Text("Start over"));
    });
  });
  AlertDialog({
    open: isAsking.value, onDismissRequest: () => { isAsking.value = false; }, title: "Start over?", text: "All changes to orders and products, and your views, are gone then. Settings stay.",
    confirmLabel: "Start over", dismissLabel: "Cancel", destructive: true, loading: isWorking.value, onConfirm: () => void startOver(),
  });
};

export const SettingsScreen = ({ app, demo }: { app: AppModel; demo: Demo }): void => {
  PageFrame({ title: "Settings" }, () => {
    Column({ modifier: Modifier.fillMaxWidth().widthIn({ max: 760 }).css({ gap: "28px" }), horizontalAlignment: Alignment.Stretch }, () => {
      Section({ title: "Look" }, () => LookSettings(app));
      Section({ title: "Shops", note: "Each shop has its own look. Your choices above stay the same in both." }, () => ShopSettings(app));
      Section({ title: "Demonstration" }, () => DemoSettings({ app, demo }));
    });
  });
};

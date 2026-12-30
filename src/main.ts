import { createApp } from "compose-typescript";
import { composeUiTheme } from "compose-typescript/ui";
import { services } from "./di/container.ts";
import { AppLayout } from "./presentation/layout/app-layout.ts";
import { SignIn } from "./presentation/sign-in/sign-in.ts";
import { signs } from "./presentation/theme/shop-theme.ts";

export default createApp({
  // Every page renders in the browser: what is on it depends on the person and the day.
  rendering: "browser",
  pages: import.meta.glob("./presentation/pages/**/*.ts"),
  layout: (page) => {
    const { app } = services();
    AppLayout(app, page, () => SignIn(app));
  },
  i18n: { locales: ["en-GB"] },
  site: { name: "Two shops" },
  theme: composeUiTheme(),
  themes: [signs],
});

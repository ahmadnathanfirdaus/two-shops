import harbourLatinExt from "@fontsource-variable/sofia-sans/files/sofia-sans-latin-ext-wght-normal.woff2?font";
import harbourLatin from "@fontsource-variable/sofia-sans/files/sofia-sans-latin-wght-normal.woff2?font";
import { defineTheme, type Content } from "compose-typescript";
import { ComposeUiTheme, type ComposeUiThemeProps } from "compose-typescript/ui";
import type { Density } from "../../domain/settings.ts";
import type { ShopId } from "../../domain/shop.ts";

/** The typeface on the sign of the roastery. The nursery uses what the device has. */
export const { theme: signs } = defineTheme({
  name: "signs",
  fonts: {
    harbour: {
      family: "Sofia Sans", fallback: "sans-serif",
      files: [
        { src: harbourLatinExt, unicodeRange: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+1E00-1E9F, U+1EF2-1EFF" },
        { src: harbourLatin, unicodeRange: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2212" },
      ],
    },
  },
});

/**
 * Everything that makes one shop look different from the other. No page knows about it. Themes inside each other add up, and one shop
 * can be shown on the page of the other, so both have to say the same things.
 */
const LOOKS: Readonly<Record<ShopId, ComposeUiThemeProps>> = {
  /** The blue of the harbour, cut like a crate. */
  coffee: {
    colors: { primary: { light: "#1d4ab8", dark: "#86a9ff" } },
    corners: { extraSmall: 2, small: 3, medium: 4, large: 6, extraLarge: 8 },
    fonts: { heading: signs.fonts.harbour },
    text: { headline: { size: "1.875rem", weight: 780 }, title: { size: "1.3125rem", weight: 760 } },
  },
  /** Leaf green, and round like a pot. Small corners stay small, or a checkbox would look like a radio button. */
  plants: {
    colors: { primary: { light: "#2e7b34", dark: "#86cc7c" } },
    corners: { extraSmall: 5, small: 13, medium: 20, large: 24, extraLarge: 30 },
    fonts: { heading: (t) => t.fonts.body },
    text: { headline: { size: "1.75rem", weight: 750 }, title: { size: "1.25rem", weight: 750 } },
  },
};

export interface ShopThemeProps {
  shop: ShopId;
  /** What the person likes. Left out, it is that of the page around it. */
  density?: Density;
}
/** Dresses everything inside as this shop, dialogs and menus included. */
export const ShopTheme = ({ shop, density }: ShopThemeProps, content: Content): void => {
  ComposeUiTheme({ ...LOOKS[shop], ...(density && { density }) }, content);
};

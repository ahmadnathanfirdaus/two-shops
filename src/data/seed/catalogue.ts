import type { Category } from "../../domain/product.ts";
import type { ShopId } from "../../domain/shop.ts";
import type { Drawing } from "./pictures.ts";

export const CATEGORIES: Readonly<Record<ShopId, readonly Category[]>> = {
  coffee: [
    { id: "beans", name: "Beans", children: [{ id: "single", name: "Single origin" }, { id: "blends", name: "Blends" }, { id: "decaf", name: "Decaf" }] },
    { id: "brewing", name: "Brewing", children: [{ id: "drippers", name: "Drippers and filters" }, { id: "kettles", name: "Kettles and scales" }, { id: "grinders", name: "Grinders" }] },
    { id: "cups", name: "Cups" },
    { id: "gifts", name: "Gifts" },
  ],
  plants: [
    { id: "house", name: "House plants", children: [{ id: "shade", name: "For shade" }, { id: "light", name: "For bright rooms" }, { id: "trailing", name: "Trailing" }] },
    { id: "garden", name: "Garden", children: [{ id: "perennials", name: "Perennials" }, { id: "herbs", name: "Herbs" }, { id: "shrubs", name: "Shrubs" }] },
    { id: "seeds", name: "Seeds" },
    { id: "care", name: "Care", children: [{ id: "pots", name: "Pots" }, { id: "soil", name: "Soil and feed" }, { id: "tools", name: "Tools" }] },
  ],
};

export interface CatalogueItem {
  sku: string;
  name: string;
  category: string;
  price: number;
  /** How often it is bought, next to the others. */
  weight: number;
  tags: string[];
  text: string;
  drawing: Drawing;
}
const item = (sku: string, name: string, category: string, price: number, weight: number, tags: string, text: string, drawing: Drawing): CatalogueItem =>
  // A unit stays with its number at the end of a line.
  ({ sku, name: name.replace(/(\d) (?=(?:g|kg|l|ml|cm|m²|litres?|pieces)\b|m²)/g, "$1\u00a0"), category, price, weight, tags: tags ? tags.split(", ") : [], text, drawing });
const bag = (color: string, band: string): Drawing => ({ shape: "bag", color, second: band });

export const CATALOGUE: Readonly<Record<ShopId, readonly CatalogueItem[]>> = {
  coffee: [
    item("COF-101", "Yirgacheffe Kochere 250 g", "single", 1150, 9, "Filter, Light roast", "Washed, from Ethiopia. Bergamot, apricot, and black tea.", bag("#d9a441", "#7a3d10")),
    item("COF-102", "Huila Pink Bourbon 250 g", "single", 1290, 7, "Filter, Light roast", "Washed, from Colombia. Red berries and cane sugar.", bag("#c9566b", "#5a1a28")),
    item("COF-103", "Kayanza Hill 250 g", "single", 1180, 5, "Filter, Medium roast", "Washed, from Burundi. Plum, orange, and cocoa.", bag("#8a4a7d", "#3a1c36")),
    item("COF-104", "Antigua Bosque 250 g", "single", 1090, 6, "Filter, Espresso, Medium roast", "Washed, from Guatemala. Hazelnut and milk chocolate.", bag("#9a6a3f", "#3c2413")),
    item("COF-105", "Gayo Highland 250 g", "single", 1060, 5, "French press, Dark roast", "Wet-hulled, from Sumatra. Cedar, spice, and dark sugar.", bag("#4f6b4a", "#1f2f1e")),
    item("COF-106", "Cerrado Natural 1 kg", "single", 3150, 4, "Espresso, Medium roast", "Natural, from Brazil. Peanut brittle and cherry.", bag("#b9772f", "#4a2a0a")),
    item("COF-111", "Breakwater Espresso 250 g", "blends", 950, 14, "Espresso, Medium roast", "The one in our own machine. **Chocolate, almond**, and a little fruit.\n\n- 18 g in, 36 g out, in about 28 seconds\n- Best from ten days after roasting\n- Holds its own in milk", bag("#2c4fa3", "#e9edf6")),
    item("COF-112", "Breakwater Espresso 1 kg", "blends", 3300, 10, "Espresso, Medium roast", "The large bag, for offices and people who mean it.", bag("#2c4fa3", "#f2c14b")),
    item("COF-113", "Slack Water Blend 250 g", "blends", 980, 8, "Filter, French press, Medium roast", "Round and easy, for a large pot in the morning.", bag("#4b89a8", "#e8f1f4")),
    item("COF-114", "Night Watch 250 g", "blends", 960, 6, "Espresso, French press, Dark roast", "Roasted dark. Holds its own against milk.", bag("#2b2f38", "#c7ccd6")),
    item("COF-121", "Low Lamp Decaf 250 g", "decaf", 1120, 6, "Filter, Espresso, Decaf", "Decaffeinated with sugar cane in Colombia. Caramel and red apple.", bag("#a7b7c7", "#30455c")),
    item("COF-122", "Low Lamp Decaf 1 kg", "decaf", 3650, 2, "Filter, Espresso, Decaf", "The same coffee in the large bag.", bag("#a7b7c7", "#8c3b2a")),
    item("COF-201", "Ceramic dripper, size 02", "drippers", 2400, 3, "Filter", "For two to four cups. Takes ordinary cone filters.", { shape: "dripper", color: "#e9e4da", second: "#8b8375" }),
    item("COF-202", "Paper filters, 100 pieces", "drippers", 650, 7, "Filter", "Cone, size 02, bleached with oxygen.", { shape: "box", color: "#efe9dc", second: "#2c4fa3" }),
    item("COF-203", "French press, 1 litre", "drippers", 3900, 2, "French press", "Glass in a steel frame. Spare parts are in stock.", { shape: "press", color: "#5c4032", second: "#a9b1ba" }),
    item("COF-211", "Gooseneck kettle", "kettles", 6800, 1.2, "Filter", "Steel, 0.9 litres, for gas and electric stoves.", { shape: "kettle", color: "#a9b1ba", second: "#3a3f47" }),
    item("COF-212", "Coffee scale with timer", "kettles", 4500, 1.4, "Filter, Espresso", "Weighs up to 2 kg in steps of 0.1 g.", { shape: "scale", color: "#33383f", second: "#9ed8c8" }),
    item("COF-221", "Hand grinder, steel burr", "grinders", 11900, 0.8, "Filter, French press", "Fills up to 30 g. The burr can be taken out for cleaning.", { shape: "grinder", color: "#3a3f47", second: "#b58a55" }),
    item("COF-222", "Electric grinder", "grinders", 18900, 0.4, "Filter, Espresso", "Forty steps, from espresso to French press.", { shape: "grinder", color: "#22262c", second: "#a9b1ba" }),
    item("COF-301", "Harbour mug, 300 ml", "cups", 1600, 4, "Gift", "Stoneware, made in Saltby. Safe in the dishwasher.", { shape: "mug", color: "#2c4fa3", second: "#e9edf6" }),
    item("COF-302", "Espresso cup and saucer", "cups", 1400, 2.4, "Espresso, Gift", "70 ml, thick walls, keeps warm.", { shape: "mug", color: "#e9e4da", second: "#b9ad98" }),
    item("COF-303", "Travel cup, 350 ml", "cups", 2200, 2, "Gift", "Steel with a lid that stays closed in a bag.", { shape: "tumbler", color: "#4b89a8", second: "#22333c" }),
    item("COF-401", "Tasting box, 4 × 100 g", "gifts", 2600, 4, "Filter, Gift", "Four coffees with a card about each of them.", { shape: "box", color: "#2c4fa3", second: "#f2c14b" }),
    item("COF-402", "Three months of coffee", "gifts", 6300, 1.6, "Filter, Espresso, Gift", "Two bags a month, roasted the day before they leave.", { shape: "box", color: "#8a4a7d", second: "#f1dcec" }),
  ],
  plants: [
    item("PLT-101", "Cast-iron plant", "shade", 2400, 5, "Shade, Easy, Safe for pets", "Aspidistra elatior. Forgives dark corners and missed waterings.", { shape: "blades", color: "#2f6b3c", second: "#b5653a" }),
    item("PLT-102", "ZZ plant", "shade", 2100, 6, "Shade, Easy", "Zamioculcas zamiifolia. Water it when the soil is dry all the way down.", { shape: "pairs", color: "#2e7a41", second: "#54606b" }),
    item("PLT-103", "Prayer plant", "shade", 1650, 5, "Shade, Humid, Safe for pets", "Maranta leuconeura. Folds its leaves in the evening.", { shape: "bush", color: "#3f8b56", second: "#d9d3c5" }),
    item("PLT-104", "Boston fern", "shade", 1450, 4, "Shade, Humid, Safe for pets", "Nephrolepis exaltata. Likes a bathroom with a window.", { shape: "fern", color: "#4b9b4a", second: "#b5653a" }),
    item("PLT-111", "Rubber plant, 80 cm", "light", 3600, 3, "Bright, Easy", "Ficus elastica. Turn it now and then, or it leans.", { shape: "tree", color: "#2a5a3a", second: "#54606b" }),
    item("PLT-112", "Swiss cheese plant", "light", 3200, 7, "Bright", "Monstera deliciosa. Holes come with the fifth or sixth leaf.", { shape: "monstera", color: "#2f7a45", second: "#d9d3c5" }),
    item("PLT-113", "Aloe vera", "light", 1200, 6, "Bright, Easy, Dry", "Water it every three weeks, less in winter.", { shape: "aloe", color: "#6aa071", second: "#b5653a" }),
    item("PLT-114", "Golden barrel cactus", "light", 1550, 3, "Bright, Easy, Dry", "Echinocactus grusonii. Grows a centimetre a year.", { shape: "cactus", color: "#5f8f4e", second: "#e2c76a" }),
    item("PLT-121", "Golden pothos", "trailing", 1350, 8, "Shade, Easy", "Epipremnum aureum. Grows down a shelf or up a pole.", { shape: "trail", color: "#6fae4a", second: "#d9d3c5" }),
    item("PLT-122", "String of hearts", "trailing", 1750, 4, "Bright, Dry, Safe for pets", "Ceropegia woodii. Thin stems of up to a metre.", { shape: "trail", color: "#7f9f8a", second: "#8e5a77" }),
    item("PLT-123", "Heartleaf philodendron", "trailing", 1500, 5, "Shade, Easy", "Philodendron hederaceum. One of the easiest there is.", { shape: "trail", color: "#2f7a45", second: "#54606b" }),
    item("PLT-201", "Lavender 'Hidcote'", "perennials", 750, 9, "Bright, Dry, For bees", "Cut it back after flowering, and it stays in shape.", { shape: "flowers", color: "#7e9a78", second: "#7b62b5" }),
    item("PLT-202", "Purple coneflower", "perennials", 850, 6, "Bright, For bees", "Echinacea purpurea. Flowers from July to October.", { shape: "flowers", color: "#4f8f4a", second: "#c4568f" }),
    item("PLT-203", "Lady's mantle", "perennials", 680, 4, "Shade, Easy", "Alchemilla mollis. Fills the edge of a bed in one summer.", { shape: "bush", color: "#8fb35a", second: "#3f4a3a" }),
    item("PLT-211", "Rosemary", "herbs", 480, 8, "Bright, Dry, For cooking", "Stays outside in winter where it is sheltered.", { shape: "sprigs", color: "#55805f", second: "#b5653a" }),
    item("PLT-212", "Flat-leaved parsley", "herbs", 320, 7, "For cooking", "Two years old at most, so buy a new one in spring.", { shape: "bush", color: "#4b9b4a", second: "#b5653a" }),
    item("PLT-213", "Thai basil", "herbs", 380, 6, "Bright, For cooking", "Keeps its taste in hot food. Not for outside before June.", { shape: "sprigs", color: "#4f8f4a", second: "#6d4a86" }),
    item("PLT-221", "Hydrangea 'Annabelle'", "shrubs", 2650, 4, "Shade", "White flowers on this year's wood. Cut it back in March.", { shape: "flowers", color: "#4f8f4a", second: "#e6ead8" }),
    item("PLT-222", "Japanese maple, 60 cm", "shrubs", 4900, 1.6, "Shade", "Acer palmatum. Red in autumn, slow, and worth the wait.", { shape: "tree", color: "#a8402f", second: "#3f4a3a" }),
    item("PLT-301", "Tomato 'Marmande' seeds", "seeds", 290, 9, "Bright, For cooking", "About 40 seeds. Sow inside from March.", { shape: "packet", color: "#c8452f", second: "#4b9b4a" }),
    item("PLT-302", "Runner bean seeds", "seeds", 320, 6, "Easy, For cooking, For bees", "About 25 seeds. Sow outside from May, along a pole.", { shape: "packet", color: "#4b9b4a", second: "#c8452f" }),
    item("PLT-303", "Meadow mix, 10 m²", "seeds", 540, 7, "Easy, For bees", "Thirty kinds of flowers and no grass.", { shape: "packet", color: "#e2b23c", second: "#7b62b5" }),
    item("PLT-401", "Terracotta pot, 14 cm", "pots", 650, 8, "", "Fired twice, so it takes frost.", { shape: "pot", color: "#b5653a", second: "#8a4a28" }),
    item("PLT-402", "Glazed pot, 22 cm", "pots", 2200, 3, "", "With a hole and a saucer.", { shape: "pot", color: "#3e6f8e", second: "#2a4d63" }),
    item("PLT-411", "Peat-free compost, 40 l", "soil", 950, 10, "", "From the composting plant in Millbrook.", { shape: "sack", color: "#4a3a2c", second: "#8fb35a" }),
    item("PLT-412", "Liquid feed, 1 litre", "soil", 890, 5, "", "One cap in a watering can, every other week from April.", { shape: "bottle", color: "#3f7a4a", second: "#f1ead8" }),
    item("PLT-421", "Hand trowel", "tools", 1450, 3, "Gift", "Forged steel with a handle of ash.", { shape: "trowel", color: "#7b858f", second: "#b58a55" }),
    item("PLT-422", "Watering can, 5 litres", "tools", 2900, 2.4, "Gift", "Galvanised, with a brass rose.", { shape: "can", color: "#8b98a3", second: "#c49a48" }),
  ],
};
/** What the form of a product offers as tags. */
export const tagsOf = (shop: ShopId): string[] => [...new Set(CATALOGUE[shop].flatMap((i) => i.tags))].sort();

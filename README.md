# Two shops

The back office of somebody who runs a coffee roastery and a plant nursery. It is a sample project for Compose UI, the design system of [compose-typescript](https://github.com/ahmadnathanfirdaus/compose-typescript).

| Coffee | Plants |
|---|---|
| ![Sales of the coffee roastery, in blue](docs/pictures/coffee.webp) | ![Orders of the plant nursery, in green](docs/pictures/plants.webp) |

Press "Plants" at the top. Every page changes its color, corners, and typeface, and no page knows about it. The look of a shop is one object in [`src/presentation/theme/shop-theme.ts`](src/presentation/theme/shop-theme.ts).

There is no server. Both shops are made up in your browser from a fixed seed: about 9,700 orders over two years, with quiet Mondays, busy springs, and a rush before the holidays. What you change stays on your device, and "Start over" in the settings forgets it.

## Run it

You need [Bun](https://bun.sh).

```bash
bun install
bun run dev
```

| Script | |
|---|---|
| `dev` | shows the app while you work on it |
| `build` | writes the app into `dist` |
| `preview` | serves `dist` |
| `test` | runs the tests |
| `typecheck` | asks TypeScript |

`dist` holds only files, so any static host will do. For a site in a folder, such as GitHub Pages, say where it is:

```bash
BASE=/two-shops/ bun run build
```

After the first visit the app also starts without a connection.

With Docker you need nothing else. `docker compose up --build` shows the app on http://localhost:8203, and `PORT=9000` in front of it takes another port. The image has about 32 MB.

## Where to look

| To see | Open the page | And the code |
|---|---|---|
| One theme per shop | any, then press "Coffee" or "Plants" | `presentation/theme/shop-theme.ts` |
| A part of a page in another theme | Today, at the end; Sales, "Both shops" | `presentation/today/today-screen.ts`, `presentation/sales/sales-screen.ts` |
| `DataTable` with filters, saved views, a column menu, and a selection | Orders | `presentation/orders/order-columns.ts`, `orders-screen.ts` |
| Changing something at once, and undoing it | Orders, Today, Deliveries | `presentation/orders/change-orders.ts` |
| A context menu, with the same actions in a button | Orders | `presentation/orders/order-menu.ts` |
| Showing and scanning a QR code, and printing | an order, "Print slip"; Orders, "Scan a slip" | `presentation/orders/slip.ts`, `slip-scanner.ts` |
| Dragging, with a way that needs no dragging | Deliveries | `presentation/deliveries/delivery-card.ts`, `move-dialog.ts` |
| A form with rules, and one that asks a server | Products, "New product" | `presentation/products/product-form-model.ts` |
| Dropping and cropping a picture | the same form | `presentation/products/picture-field.ts` |
| Charts of `compose-typescript/ui/charts` in the colors of each shop, several of which point at the same day | Sales | `presentation/sales/bar-chart.ts` |
| A chart made with `Canvas` | Today | `presentation/shared/chart-frame.ts`, `presentation/today/sales-today.ts` |
| Search over everything, and shortcuts | Ctrl+K, or ⌘K | `presentation/layout/quick-find.ts`, `shortcuts.ts` |
| Loading and errors | Settings, "Let the next request fail" | `data/demo-network.ts`, `presentation/shared/load.ts` |

## How it is built

```text
src/
  domain/         models, rules, and what a repository can do. Imports nothing from outside.
  data/           the made-up shops, and what was changed about them. Knows domain.
  presentation/   pages, ViewModels, composables. Knows domain, but not data.
  di/             the one place that puts data into presentation
```

`tests/layers.test.ts` fails when a layer imports what it should not know.

To use a server of your own, write another `OrderRepository` and `ProductRepository`, for example with `createHttpClient()` from `compose-typescript/network`, and name them in `src/di/container.ts`. The pages stay as they are.

All people, companies, and places are invented. The pictures of the products are drawn in `src/data/seed/pictures.ts`. The headings of the roastery are set in [Sofia Sans](https://github.com/lettersoup/Sofia-Sans), which is under the SIL Open Font License.

## License

Copyright 2026 Ahmad Nathan Firdaus. The code, texts, and pictures are under the [Apache License 2.0](LICENSE), so you may use parts of them in projects of your own. The typeface Sofia Sans has its own license, as said above.

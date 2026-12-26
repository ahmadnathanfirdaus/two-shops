# Two shops

A sample project for Compose UI, the design system of compose-typescript. People judge Compose UI by it, so every page has to work on phones, tablets, and wide screens, in light and dark mode, for both shops, in both densities, and from the keyboard.

Use bun, not npm. Before calling a change done: `bun run typecheck && bun run test`, then look at it in a browser.

## Rules

- Everything is in English: names, comments, texts, tests.
- MVVM with three layers. `domain` imports nothing from outside, `data` only knows `domain`, `presentation` does not know `data`. `tests/layers.test.ts` checks it.
- ViewModels do not touch elements. Async work goes through `viewModelScope`, and `signal.aborted` is checked after every `await`.
- A page never asks which shop it shows in order to look different. That belongs in `presentation/theme/shop-theme.ts`. Both looks set the same names, because themes inside each other add up.
- Use components of Compose UI as they come, and their options and `parts` where something has to differ. Do not draw a component again.
- Colors come from `Colors`, corners from `Shapes`. The only fixed colors are those of paper and of the pictures.
- Money is a whole number of pence. Days are texts such as `"2026-12-26"`, and the time comes from the `Clock`.
- The seed gives the same orders on every device. A change to `data/seed/` changes the numbers of orders, so changes that people made may no longer fit.

## Good to know

- Pages have fixed addresses with a query, such as `/order?number=H-9884`, so a host for files has a file for each. A new page also goes into `oneFilePerPage()` in `vite.config.ts`.
- A `DropdownMenu` stays open until it is told to close. A `ContextMenuArea` closes by itself.
- The cell of a `DataTable` has to be one element. On phones, where rows are cards, two would end up in two places.
- Columns have their width in px. `scaledColumns()` makes them follow the size of text.
- From code, go to a page with `rememberNavigate()`. The router itself wants the address with the folder of the site in it, which only shows once the app is published in one.
- Change the shop with `rememberGoToShop()`, so a form that is not saved can ask first.

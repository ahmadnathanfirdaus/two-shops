import { flushSync } from "compose-typescript";
import { renderWithRouter } from "compose-typescript/testing";
import { expect, test, vi } from "vitest";
import type { TodayWork } from "../src/domain/today.ts";
import { OrdersModel } from "../src/presentation/orders/orders-model.ts";
import { OrdersScreen } from "../src/presentation/orders/orders-screen.ts";
import { Words } from "../src/presentation/shared/words.ts";
import DescriptionPreview from "../src/presentation/products/description-preview.ts";
import { SignIn } from "../src/presentation/sign-in/sign-in.ts";
import { ShopTheme } from "../src/presentation/theme/shop-theme.ts";
import { TodayModel } from "../src/presentation/today/today-model.ts";
import { TodayScreen, summaryOf } from "../src/presentation/today/today-screen.ts";
import { testShops } from "./helpers.ts";

const textOf = (container: HTMLElement): string => container.textContent!.replace(/\s+/g, " ");
const buttonOf = (container: HTMLElement, name: string): HTMLButtonElement =>
  [...container.querySelectorAll("button")].find((button) => (button.getAttribute("aria-label") ?? button.textContent)!.includes(name))!;

test("the first page says what to do, and doing it takes it off the list", async () => {
  const shops = testShops();
  const model = new TodayModel({ shop: "coffee", ...shops });
  const { container, dispose } = renderWithRouter(() => Words(() => TodayScreen({ model, app: shops.app })));
  await vi.waitFor(() => expect(container.querySelector("li")).not.toBeNull());
  const before = textOf(container).match(/(\d+) to pack/)![1];
  buttonOf(container.querySelector<HTMLElement>("[aria-label='Pack for today']")!, "Mark as packed").click();
  flushSync();
  expect(textOf(container)).toContain(`${Number(before) - 1} to pack`);
  expect(textOf(container)).toContain("Meanwhile at Long Acre Plants");
  dispose();
  model.clear();
});
test("one sentence for the state of the shop", () => {
  const work = (late: number, toPack: number, toHandOver: number) => ({ late: Array(late), toPack: Array(toPack), toHandOver: Array(toHandOver), tomorrow: [] }) as unknown as TodayWork;
  expect([summaryOf(work(0, 0, 0)), summaryOf(work(1, 0, 0)), summaryOf(work(5, 3, 4)), summaryOf(work(0, 2, 0)), summaryOf(work(1, 4, 1))])
    .toEqual(["Everything for today is done.", "1 order late.", "5 orders late, 3 to pack and 4 to hand over.", "2 orders to pack.", "1 order late, 4 to pack and 1 to hand over."]);
});

test("the orders begin with what is open, and a view shows others", async () => {
  const shops = testShops();
  const model = new OrdersModel({ shop: "coffee", views: { read: () => [], write: () => {}, clear: () => {} }, ...shops });
  const { container, dispose } = renderWithRouter(() => Words(() => OrdersScreen({ model, app: shops.app })), { url: "/orders?view=late" });
  await vi.waitFor(() => expect(container.querySelectorAll("tbody tr").length).toBeGreaterThan(1));
  await vi.waitFor(() => expect([...container.querySelectorAll("tbody tr")].every((row) => row.textContent!.includes("Late"))).toBe(true));
  dispose();
  model.clear();
});

test("only the right code opens the back office", () => {
  const { app } = testShops();
  app.isLocked.value = true;
  const { container, dispose } = renderWithRouter(() => SignIn(app));
  const type = (value: string): void => {
    const input = container.querySelector("input")!;
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    flushSync();
  };
  type("111111");
  expect([app.isLocked.value, textOf(container).includes("This is not the code")]).toEqual([true, true]);
  type("246810");
  expect(app.isLocked.value).toBe(false);
  dispose();
});

test("a shop inside of the other one sets everything again", () => {
  const varsOf = (outer: "coffee" | "plants", inner: "coffee" | "plants"): string[] => {
    const { container, dispose } = renderWithRouter(() => ShopTheme({ shop: outer }, () => ShopTheme({ shop: inner }, () => {})));
    const scopes = [...container.querySelectorAll<HTMLElement>("[data-k-through]")].map((scope) => [...(scope.getAttribute("style") ?? "").matchAll(/(--[\w-]+)\s*:/g)].map(([, name]) => name).filter((name) => /colors-primary$|corners|fonts-heading|text-(headline|title)-/.test(name)).sort().join());
    dispose();
    return scopes;
  };
  for (const scopes of [varsOf("coffee", "plants"), varsOf("plants", "coffee")]) expect(scopes[0]).toBe(scopes[1]);
});

test("the description shows how it will look, and nothing that is written in it runs", () => {
  const { container, dispose } = renderWithRouter(() => DescriptionPreview({ text: "**Almond**\n\n- one\n- two\n\n<img src=x onerror=alert(1)> [shop](javascript:alert(1))" }));
  expect(container.querySelector("strong")?.textContent).toBe("Almond");
  expect(container.querySelectorAll("li")).toHaveLength(2);
  expect([container.querySelector("img"), container.querySelector("a")]).toEqual([null, null]);
  dispose();
});

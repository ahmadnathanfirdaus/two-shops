import { Alignment, Arrangement, Column, Element, Form, Icon, Modifier, PageTitle, Row, lazyComposable, rememberUnsavedChangesBlocker, type FormState } from "compose-typescript";
import {
  AlertDialog, Breadcrumbs, Button, Card, Colors, EmptyState, LinkButton, MultiSelect, NumberStepper, SearchableSelect, Skeleton, SkeletonCard, Switch, Text, TextArea, TextField, UiStateContent,
} from "compose-typescript/ui";
import type { CategoryPlace } from "../../domain/product.ts";
import { Icons } from "../shared/icons.ts";
import { PageFrame } from "../shared/page-frame.ts";
import type { ProductFormModel, ProductValues } from "./product-form-model.ts";

/** Cutting out a picture and reading Markdown take code that most visits do not need. */
const DescriptionPreview = lazyComposable(() => import("./description-preview.ts"));
const PictureField = lazyComposable(() => import("./picture-field.ts"), { placeholder: () => Skeleton({ height: 140 }) });

const twoFields = Modifier.fillMaxWidth().css({ display: "grid", gap: "16px", "grid-template-columns": "minmax(0, 1fr)", "align-items": "start" }).sm((m) => m.css({ "grid-template-columns": "minmax(0, 1fr) minmax(0, 1fr)" }));
const part = { horizontalAlignment: Alignment.Stretch, verticalArrangement: Arrangement.spacedBy(16) };

const Fields = ({ form, places, tags }: { form: FormState<ProductValues>; places: readonly CategoryPlace[]; tags: readonly string[] }): void => {
  Card({ ...part }, () => {
    TextField({ label: "Name", placeholder: "Breakwater Espresso 250 g", ...form.field("name") });
    Element("div", { modifier: twoFields }, () => {
      TextField({ label: "SKU", placeholder: "COF-131", supportingText: form.info("sku").isChecking ? "Looking whether it is free…" : "Is on the shelf and on the box", ...form.field("sku") });
      SearchableSelect({
        label: "Category", placeholder: "Choose one", options: places, optionId: (p) => p.id, optionLabel: (p) => p.name, optionGroup: (p) => p.above.at(-1) ?? "Others", ...form.field("categoryId"),
      });
    });
    TextArea({ label: "Description", placeholder: "What it is, where it is from, what it goes with", supportingText: "**bold**, and lines that begin with - for a list", rows: 3, autoGrow: true, maxLength: 600, showCounter: true, ...form.field("description") });
    DescriptionPreview({ text: form.values.description });
    MultiSelect({ label: "Tags", placeholder: "Choose some", options: tags.map((tag) => ({ id: tag, label: tag })), supportingText: "People filter by them on the website.", ...form.field("tags") });
  });
  Card({ ...part }, () => {
    Element("div", { modifier: twoFields }, () => {
      TextField({ label: "Price", prefix: "£", inputMode: "decimal", placeholder: "12.50", ...form.field("price") });
    });
    Element("div", { modifier: twoFields }, () => {
      NumberStepper({ label: "In stock", min: 0, max: 9999, largeStep: 10, ...form.field("stock") });
      NumberStepper({ label: "Order more at", supportingText: "It then shows up under “Running out”.", min: 0, max: 9999, ...form.field("reorderAt") });
    });
    Switch({ label: "On sale on the website and at the counter", ...form.field("isOnSale") });
  });
};

const ProductForm = ({ model, places, tags }: { model: ProductFormModel; places: readonly CategoryPlace[]; tags: readonly string[] }): void => {
  const { form } = model;
  const blocker = rememberUnsavedChangesBlocker(form);
  Form({ state: form, label: model.id ? "Product" : "New product", modifier: Modifier.fillMaxWidth() }, () => {
    Element("div", { modifier: Modifier.css({ display: "grid", gap: "16px", "grid-template-columns": "minmax(0, 1fr)", "align-items": "start" }).lg((m) => m.css({ "grid-template-columns": "minmax(0, 7fr) minmax(0, 4fr)" })) }, () => {
      Column({ modifier: Modifier.css({ gap: "16px" }), horizontalAlignment: Alignment.Stretch }, () => Fields({ form, places, tags }));
      Card({ ...part }, () => PictureField({ value: form.values.picture, onChange: (picture: string | null) => form.set("picture", picture) }));
    });
    if (form.error) Text(form.error, { as: "p", color: Colors.error, modifier: Modifier.attr("role", "alert").margin({ top: 16 }) });
    Row({ modifier: Modifier.margin({ top: 20 }), horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      Button({ type: "submit", loading: form.isSubmitting }, () => Text(model.id ? "Save changes" : "Add product"));
      LinkButton({ href: "/products", variant: "outlined" }, () => Text("Cancel"));
    });
  });
  AlertDialog({
    open: blocker.pending !== null, title: "Leave without saving?", text: "What you changed here is gone then.", confirmLabel: "Leave", dismissLabel: "Stay", destructive: true, onConfirm: blocker.proceed, onDismissRequest: blocker.stay,
  });
};

export const ProductFormScreen = (model: ProductFormModel): void => {
  const state = model.start.value;
  const title = model.id ? (state.status === "success" && state.data.product?.name) || "Product" : "New product";
  PageTitle(title);
  PageFrame({ title, above: () => Breadcrumbs({ items: [{ label: "Products", href: "/products" }, { label: title }] }) }, () => {
    UiStateContent({ state, labels: { failed: "The product could not be loaded." }, loading: () => SkeletonCard({ lines: 8 }) }, ({ product, places, tags }) => {
      if (model.id && !product) {
        EmptyState({
          icon: () => Icon(Icons.products), title: "There is no such product", text: "It may have been removed, or the address is wrong.", actions: () => LinkButton({ href: "/products" }, () => Text("See all products")),
        });
      } else ProductForm({ model, places, tags });
    });
  });
};

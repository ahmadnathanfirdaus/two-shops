import { Icon, Modifier, rememberTreeState, type TreeNode } from "compose-typescript";
import { Colors, Text, TreeView, Typography } from "compose-typescript/ui";
import { idsBelow, type Category, type Product } from "../../domain/product.ts";
import { Icons } from "../shared/icons.ts";

const ALL = "all";
const nodesOf = (categories: readonly Category[], countIn: (id: string) => number): TreeNode<number>[] =>
  categories.map((c): TreeNode<number> => ({ id: c.id, label: c.name, data: countIn(c.id), ...(c.children && { children: nodesOf(c.children, countIn) }) }));

export interface CategoryTreeProps {
  categories: readonly Category[];
  products: readonly Product[];
  selected: string | null;
  onSelect: (id: string | null) => void;
}
/** Choosing a branch shows everything in it. */
export const CategoryTree = ({ categories, products, selected, onSelect }: CategoryTreeProps): void => {
  const tree = rememberTreeState<number>({ initiallyExpanded: categories.map((c) => c.id) });
  const countIn = (id: string): number => {
    const ids = idsBelow(categories, id);
    return products.filter((p) => ids.has(p.categoryId)).length;
  };
  TreeView<number>({
    label: "Categories", state: tree, nodes: [{ id: ALL, label: "All products", data: products.length }, ...nodesOf(categories, countIn)], selected: [selected ?? ALL], expandOnClick: false,
    onSelectedChange: ([id]) => onSelect(!id || id === ALL ? null : id),
    icon: ({ id }) => Icon(id === ALL ? Icons.products : Icons.folder, { size: 18 }),
    trailing: ({ data }) => Text(data ?? 0, { style: Typography.bodySmall, color: Colors.muted }), modifier: Modifier.fillMaxWidth(),
  });
};

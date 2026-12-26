import { Icon } from "compose-typescript";
import { EmptyState, LinkButton, Text } from "compose-typescript/ui";
import { Icons } from "../shared/icons.ts";
import { PageFrame } from "../shared/page-frame.ts";

export const meta = { title: "Page not found" };

const NotFoundPage = (): void => {
  PageFrame({ title: "Page not found" }, () => {
    EmptyState({ icon: () => Icon(Icons.folder), text: "There is nothing at this address. It may have been typed wrongly.", actions: () => LinkButton({ href: "/" }, () => Text("Go to today")) });
  });
};
export default NotFoundPage;

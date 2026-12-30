import { Alignment, Arrangement, Column, Modifier } from "compose-typescript";
import { rememberMarkdown } from "compose-typescript/markdown";
import { Colors, Text, Typography } from "compose-typescript/ui";
import { Markdown } from "compose-typescript/ui/markdown";

/** What people see on the website. Whoever writes it does not have to know how Markdown looks in the end. */
const DescriptionPreview = ({ text }: { text: string }): void => {
  if (!text.trim()) return;
  Column({ as: "section", modifier: Modifier.fillMaxWidth().attr("aria-label", "On the website"), horizontalAlignment: Alignment.Stretch, verticalArrangement: Arrangement.spacedBy(8) }, () => {
    Text("On the website", { as: "p", style: Typography.bodySmall, color: Colors.muted });
    Markdown(rememberMarkdown(text), { headingLevel: 3 });
  });
};
export default DescriptionPreview;

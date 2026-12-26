import { Alignment, Arrangement, Column, Modifier, Row, type Content } from "compose-typescript";
import { Colors, Text, Typography } from "compose-typescript/ui";

export interface PageFrameProps {
  title: string;
  /** One line below the title. */
  lead?: string | Content;
  /** Above the title, such as the way back. */
  above?: Content;
  actions?: Content;
}
/** Every page begins the same way: where we are, and the main thing to do here. */
export const PageFrame = ({ title, lead, above, actions }: PageFrameProps, content: Content): void => {
  Column({
    modifier: Modifier.fillMaxWidth().widthIn({ max: 1520 }).margin({ horizontal: "auto" }).padding({ horizontal: 16, top: 16, bottom: 40 }).md((m) => m.padding({ horizontal: 24, top: 20, bottom: 48 })),
    verticalArrangement: Arrangement.spacedBy(20), horizontalAlignment: "stretch",
  }, () => {
    Column({ verticalArrangement: Arrangement.spacedBy(6), horizontalAlignment: "stretch" }, () => {
      above?.();
      Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy("8px 16px", Arrangement.SpaceBetween) }, () => {
        Text(title, { as: "h1", style: Typography.headline });
        if (actions) Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, actions);
      });
      if (typeof lead === "string") Text(lead, { as: "p", color: Colors.muted });
      else lead?.();
    });
    content();
  });
};

/** A part of a page with a name. */
export const Section = ({ title, trailing, note }: { title: string; trailing?: Content; note?: string }, content: Content): void => {
  Column({ as: "section", modifier: Modifier.fillMaxWidth().semantics(title), verticalArrangement: Arrangement.spacedBy(10), horizontalAlignment: "stretch" }, () => {
    Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy("4px 12px", Arrangement.SpaceBetween) }, () => {
      Text(title, { as: "h2", style: Typography.title });
      trailing?.();
    });
    if (note) Text(note, { as: "p", style: Typography.bodySmall, color: Colors.muted });
    content();
  });
};

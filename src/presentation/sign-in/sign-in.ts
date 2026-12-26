import { Alignment, Arrangement, Column, Form, Modifier, mutableStateOf, remember } from "compose-typescript";
import { Button, Card, Colors, OtpField, Text, Typography } from "compose-typescript/ui";
import { SHOPS } from "../../domain/shop.ts";
import type { AppModel } from "../app-model.ts";

/** Nothing is sent anywhere, so the message with the code is on the page itself. */
const DEMO_CODE = "246810";

/** What somebody sees after locking the back office. A demonstration of OtpField: there is nobody to sign in. */
export const SignIn = (app: AppModel): void => {
  const code = remember(() => mutableStateOf(""));
  const error = remember(() => mutableStateOf<string | null>(null));
  const check = (typed: string): void => {
    if (typed === DEMO_CODE) app.isLocked.value = false;
    else error.value = "This is not the code. Look at the message again.";
  };
  Column({ as: "main", modifier: Modifier.fillMaxScreen().padding(16).attr("tabindex", -1).css({ outline: "none" }), horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.Center }, () => {
    Card({ contentPadding: 28, horizontalAlignment: Alignment.Stretch, verticalArrangement: Arrangement.spacedBy(20), modifier: Modifier.widthIn({ max: 420 }).fillMaxWidth() }, () => {
      Column({ verticalArrangement: Arrangement.spacedBy(4) }, () => {
        Text(SHOPS[app.shop].name, { as: "h1", style: Typography.headlineSmall });
        Text("The back office is locked. Type the code we sent to your phone.", { as: "p", color: Colors.muted });
      });
      Form({ label: "Unlock", onSubmit: () => check(code.value) }, () => {
        Column({ verticalArrangement: Arrangement.spacedBy(20), horizontalAlignment: Alignment.Stretch }, () => {
          OtpField({
            label: "Code from the message", value: code.value, groups: [3, 3], autofocus: true, error: error.value, onComplete: check,
            onValueChange: (value) => {
              code.value = value;
              error.value = null;
            },
          });
          Button({ type: "submit", enabled: code.value.length === DEMO_CODE.length }, () => Text("Unlock"));
        });
      });
      Text(`This is only a demonstration, so here is the message: “Your code is ${DEMO_CODE.slice(0, 3)} ${DEMO_CODE.slice(3)}.”`, { as: "p", style: Typography.bodySmall, color: Colors.muted });
    });
  });
};

import { key, rememberQuery, rememberViewModel } from "compose-typescript";
import { services } from "../../di/container.ts";
import { isOrderNumber } from "../../domain/slip.ts";
import { SlipsModel, SlipsScreen } from "../orders/slips-screen.ts";

export const meta = { title: "Slips" };

const SlipsPage = (): void => {
  const numbers = rememberQuery("numbers") ?? "";
  key(numbers, () => {
    const model = rememberViewModel(() => new SlipsModel(numbers.split(",").filter(isOrderNumber), services().orders));
    SlipsScreen(model);
  });
};
export default SlipsPage;

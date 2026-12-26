import { key, rememberViewModel } from "compose-typescript";
import { services } from "../../di/container.ts";
import { TodayModel } from "../today/today-model.ts";
import { TodayScreen } from "../today/today-screen.ts";

export const meta = { title: "Today" };

const TodayPage = (): void => {
  const { app, orders, products, clock } = services();
  const { shop } = app;
  key(shop, () => {
    const model = rememberViewModel(() => new TodayModel({ shop, orders, products, clock, app }));
    TodayScreen({ model, app });
  });
};
export default TodayPage;

import { services } from "../../di/container.ts";
import { SettingsScreen } from "../settings/settings-screen.ts";

export const meta = { title: "Settings" };

const SettingsPage = (): void => {
  const { app, demo } = services();
  SettingsScreen({ app, demo });
};
export default SettingsPage;

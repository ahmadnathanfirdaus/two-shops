import type { Day, Time } from "../domain/calendar.ts";
import type { Clock } from "../domain/repositories.ts";

const two = (n: number): string => String(n).padStart(2, "0");
/** The time of the device, as the shops have no place on a map. */
export const createDeviceClock = (read: () => Date = () => new Date()): Clock => {
  const dayOf = (d: Date): Day => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}` as Day;
  return {
    today: () => dayOf(read()),
    now: () => {
      const d = read();
      return `${dayOf(d)}T${`${two(d.getHours())}:${two(d.getMinutes())}` as Time}`;
    },
  };
};

import { formatDate, formatTime } from "compose-typescript/date";
import { addDays, dayOf, daysFrom, timeOf, type DateTime, type Day, type Period, type Time } from "../../domain/calendar.ts";

/** Days before months, and Monday first. */
export const LOCALE = "en-GB";

const exact = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "GBP" });
const whole = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "GBP", maximumFractionDigits: 0 });
const short = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "GBP", notation: "compact", maximumFractionDigits: 1 });
const plain = new Intl.NumberFormat(LOCALE);
const share = new Intl.NumberFormat(LOCALE, { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" });

/** £1,234.50, from pence. */
export const money = (pence: number): string => exact.format(pence / 100);
/** £1,235, where pennies say nothing. */
export const wholeMoney = (pence: number): string => whole.format(pence / 100);
/** £1.2k, for the side of a chart. */
export const shortMoney = (pence: number): string => short.format(pence / 100).toLowerCase();
export const number = (value: number): string => plain.format(value);
/** +12%, or −8%. */
export const change = (value: number): string => share.format(value).replace("-", "−");
export const count = (value: number, one: string, many = `${one}s`): string => `${number(value)} ${value === 1 ? one : many}`;

export const weekdayLong = (day: Day): string => formatDate(day, LOCALE, { weekday: "long" });
/** Sat 26 Dec */
export const dayShort = (day: Day): string => formatDate(day, LOCALE, { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
/** 26 Dec */
export const dayOfMonth = (day: Day): string => formatDate(day, LOCALE, { day: "numeric", month: "short" });
/** December 2026 */
export const monthOf = (day: Day): string => formatDate(day, LOCALE, { month: "long", year: "numeric" });
/** 26 Dec 2026 */
export const dayWithYear = (day: Day): string => formatDate(day, LOCALE, { day: "numeric", month: "short", year: "numeric" });
export const dayFull = (day: Day): string => formatDate(day, LOCALE, { weekday: "long", day: "numeric", month: "long" });
/** "Today", "Tomorrow", or the day itself, for days near now. */
export const dayNear = (day: Day, today: Day): string =>
  day === today ? "Today" : day === addDays(today, 1) ? "Tomorrow" : day === addDays(today, -1) ? "Yesterday" : Math.abs(daysFrom(today, day)) < 180 ? dayShort(day) : dayWithYear(day);
/** The same inside a sentence: "today", but "Sat 26 Dec". */
export const dayInText = (day: Day, today: Day): string => dayNear(day, today).replace(/^(Today|Tomorrow|Yesterday)$/, (word) => word.toLowerCase());
export const time = (value: Time): string => formatTime(value, LOCALE, { hour12: false });
export const span = (from: Time, to: Time): string => (from === to ? time(from) : `${time(from)} – ${time(to)}`);
export const moment = (value: DateTime, today: Day): string => `${dayNear(dayOf(value), today)}, ${time(timeOf(value))}`;
export const period = ({ start, end }: Period): string => (start === end ? dayWithYear(start) : `${daysFrom(start, end) < 365 ? dayOfMonth(start) : dayWithYear(start)} – ${dayWithYear(end)}`);

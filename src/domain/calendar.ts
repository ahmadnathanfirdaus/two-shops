/** A day as "2026-12-26". Days are texts, so `a < b` compares them and they survive JSON. */
export type Day = `${number}-${number}-${number}`;
/** A time as "14:05". */
export type Time = `${number}:${number}`;
/** Both, as "2026-12-26T14:05". The shops have one time zone, so none is stored. */
export type DateTime = `${Day}T${Time}`;

const DAY = 86_400_000;
const epochOf = (day: Day): number => Date.parse(`${day}T00:00:00Z`);
const dayOfEpoch = (time: number): Day => new Date(time).toISOString().slice(0, 10) as Day;

export const addDays = (day: Day, count: number): Day => dayOfEpoch(epochOf(day) + count * DAY);
export const daysFrom = (start: Day, end: Day): number => Math.round((epochOf(end) - epochOf(start)) / DAY);
/** 1 is Monday, 7 is Sunday. */
export const weekdayOf = (day: Day): number => new Date(epochOf(day)).getUTCDay() || 7;
export const isDay = (text: string): text is Day => /^\d{4}-\d\d-\d\d$/.test(text) && !Number.isNaN(epochOf(text as Day));

export const dayOf = (moment: DateTime): Day => moment.slice(0, 10) as Day;
export const timeOf = (moment: DateTime): Time => moment.slice(11, 16) as Time;
export const hourOf = (moment: DateTime): number => Number(moment.slice(11, 13));
export const at = (day: Day, time: Time): DateTime => `${day}T${time}`;

export const minutesOf = (time: Time): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const timeOfMinutes = (minutes: number): Time => {
  const inDay = Math.max(0, Math.min(1439, Math.round(minutes)));
  return `${String(Math.floor(inDay / 60)).padStart(2, "0")}:${String(inDay % 60).padStart(2, "0")}` as Time;
};

export interface Period {
  start: Day;
  end: Day;
}
/** Both ends count. */
export const daysIn = ({ start, end }: Period): Day[] => Array.from({ length: Math.max(0, daysFrom(start, end) + 1) }, (_, i) => addDays(start, i));
export const isInPeriod = (day: Day, { start, end }: Period): boolean => day >= start && day <= end;
/** The same number of days right before it. */
export const periodBefore = (period: Period): Period => {
  const length = daysFrom(period.start, period.end) + 1;
  return { start: addDays(period.start, -length), end: addDays(period.start, -1) };
};
/** 52 weeks earlier, so a Saturday is compared with a Saturday. */
export const yearBefore = ({ start, end }: Period): Period => ({ start: addDays(start, -364), end: addDays(end, -364) });
/** The first day of the month that was so many months ago. */
export const monthsBefore = (day: Day, count: number): Day => {
  const month = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1 - count;
  return `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}-01` as Day;
};
/** From Monday to Sunday. */
export const weekOf = (day: Day): Period => {
  const start = addDays(day, 1 - weekdayOf(day));
  return { start, end: addDays(start, 6) };
};

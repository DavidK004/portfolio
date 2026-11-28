import { uiStrings } from "../../../content/ui-strings";
import { isCalendarDate, isYearMonth } from "./dates";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function monthLabel(value: string): string {
  if (!isYearMonth(value)) throw new RangeError(`Invalid year-month: "${value}"`);
  const name = MONTHS[Number(value.slice(5, 7)) - 1];
  return `${name.slice(0, 3)} ${value.slice(0, 4)}`;
}

export function formatMonthRange(start: string, end: string | null): string {
  const startLabel = monthLabel(start);
  if (end === null) return `${startLabel} – ${uiStrings.dates.present}`;
  const endLabel = monthLabel(end);
  if (start > end) throw new RangeError(`Start ${start} is after end ${end}`);
  return `${startLabel} – ${endLabel}`;
}

export function formatLongDate(date: string): string {
  if (!isCalendarDate(date)) throw new RangeError(`Invalid date: "${date}"`);
  const month = MONTHS[Number(date.slice(5, 7)) - 1];
  return `${Number(date.slice(8, 10))} ${month} ${date.slice(0, 4)}`;
}

export function formatYearRange(startYear: number, endYear: number | null): string {
  if (!Number.isInteger(startYear)) throw new RangeError(`Invalid year: ${startYear}`);
  if (endYear === null) return `${startYear} – ${uiStrings.dates.present}`;
  if (!Number.isInteger(endYear)) throw new RangeError(`Invalid year: ${endYear}`);
  if (startYear > endYear) throw new RangeError(`Start ${startYear} is after end ${endYear}`);
  return `${startYear} – ${endYear}`;
}

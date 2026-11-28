import { expect, test } from "vitest";
import { isCalendarDate, isYearMonth } from "./dates";
import { formatLongDate, formatMonthRange, formatYearRange } from "./format";

test("CONTENT-08: month range", () => {
  expect(formatMonthRange("2025-09", "2025-11")).toBe("Sep 2025 – Nov 2025");
  expect(formatMonthRange("2025-09", null)).toBe("Sep 2025 – Present");
  expect(formatMonthRange("2025-09", "2025-09")).toBe("Sep 2025 – Sep 2025");
  expect(() => formatMonthRange("2025-11", "2025-09")).toThrow(RangeError);
  expect(() => formatMonthRange("2025-13", null)).toThrow(RangeError);
  expect(() => formatMonthRange("2025-00", null)).toThrow(RangeError);
  expect(() => formatMonthRange("2025-09", "2025-13")).toThrow(RangeError);
});

test("CONTENT-09: long date", () => {
  expect(formatLongDate("2026-02-15")).toBe("15 February 2026");
  expect(formatLongDate("2026-11-01")).toBe("1 November 2026");
  expect(formatLongDate("2024-02-29")).toBe("29 February 2024");
  for (const bad of ["2026-02-30", "2026-2-15", "15-02-2026", ""]) {
    expect(() => formatLongDate(bad)).toThrow(RangeError);
  }
  expect(isCalendarDate("2024-02-29")).toBe(true);
  expect(isCalendarDate("2026-02-30")).toBe(false);
  expect(isYearMonth("2025-12")).toBe(true);
  expect(isYearMonth("2025-13")).toBe(false);
});

test("CONTENT-17: year range", () => {
  expect(formatYearRange(2023, 2026)).toBe("2023 – 2026");
  expect(formatYearRange(2023, null)).toBe("2023 – Present");
  expect(() => formatYearRange(2026, 2023)).toThrow(RangeError);
});

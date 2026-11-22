import type { HistoryYearRecord } from "../api/read-models/history.read-model";

export type ReadingDay = HistoryYearRecord["cells"][number];

export type MonthReading = {
  month: number;
  seconds: number;
  days: number;
};

export type WeekdayReading = {
  index: number;
  seconds: number;
  days: number;
};

export type ReadingSummary = {
  readingDays: number;
  bestDay: ReadingDay | null;
  longestStreak: number;
  longestStreakRange: { start: string; end: string } | null;
  monthly: MonthReading[];
  weekday: WeekdayReading[];
  peakMonth: MonthReading | null;
  peakWeekday: WeekdayReading | null;
  monthlyMax: number;
  weekdayMax: number;
};

export const WEEKDAY_LABELS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

export function summarizeYear(cells: ReadingDay[]): ReadingSummary {
  const daysInYear = cells.filter((cell) => cell.inYear);
  const monthly = Array.from({ length: 12 }, (_, month) => ({
    month,
    seconds: 0,
    days: 0,
  }));
  const weekday = Array.from({ length: 7 }, (_, index) => ({
    index,
    seconds: 0,
    days: 0,
  }));

  let readingDays = 0;
  let bestDay: ReadingDay | null = null;
  let longestStreak = 0;
  let currentStreak = 0;
  let currentStart: string | null = null;
  let longestStreakRange: ReadingSummary["longestStreakRange"] = null;

  for (const cell of daysInYear) {
    const month = monthly[cell.month];
    if (month) {
      month.seconds += cell.seconds;
      if (cell.seconds > 0) month.days += 1;
    }

    const weekdayBucket = weekday[cell.weekDayIndex];
    if (weekdayBucket) {
      weekdayBucket.seconds += cell.seconds;
      if (cell.seconds > 0) weekdayBucket.days += 1;
    }

    if (cell.seconds > 0) {
      readingDays += 1;
      if (!bestDay || cell.seconds > bestDay.seconds) {
        bestDay = cell;
      }
    }

    if (cell.seconds > 0) {
      if (currentStreak === 0) currentStart = cell.label;
      currentStreak += 1;
      if (currentStreak > longestStreak) {
        longestStreak = currentStreak;
        longestStreakRange = { start: currentStart ?? cell.label, end: cell.label };
      }
    } else {
      currentStreak = 0;
      currentStart = null;
    }
  }

  const peakMonth = monthly.reduce<MonthReading | null>(
    (peak, item) => (item.seconds > 0 && (!peak || item.seconds > peak.seconds) ? item : peak),
    null,
  );
  const peakWeekday = weekday.reduce<WeekdayReading | null>(
    (peak, item) => (item.seconds > 0 && (!peak || item.seconds > peak.seconds) ? item : peak),
    null,
  );

  return {
    readingDays,
    bestDay,
    longestStreak,
    longestStreakRange,
    monthly,
    weekday,
    peakMonth,
    peakWeekday,
    monthlyMax: peakMonth?.seconds ?? 0,
    weekdayMax: peakWeekday?.seconds ?? 0,
  };
}

export function readingLevel(seconds: number, maxValue: number): 0 | 1 | 2 | 3 | 4 {
  if (seconds <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((seconds / Math.max(1, maxValue)) * 4))) as 1 | 2 | 3 | 4;
}

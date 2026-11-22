import { useMemo, useRef, useState } from "react";

import { formatDurationLong, formatIsoDateDots } from "@/lib/format";
import { readingLevel, type ReadingDay, type ReadingSummary } from "@/lib/reading";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";

const WEEKDAY_TICKS = ["一", "", "三", "", "五", "", "日"];
const CELL_GAP = 3;

type Segment = {
  id: string;
  weeks: number;
  cells: Array<{ cell: ReadingDay; index: number }>;
  monthLabels: Array<{ month: number; column: number }>;
};

function buildSegment(cells: ReadingDay[], startWeek: number, endWeek: number, id: string): Segment {
  const items = cells
    .map((cell, index) => ({ cell, index }))
    .filter(({ cell }) => cell.weekIndex >= startWeek && cell.weekIndex < endWeek);

  const usedWeeks = items.length > 0 ? Math.max(...items.map(({ cell }) => cell.weekIndex)) - startWeek + 1 : 0;
  const weeks = Math.max(1, usedWeeks);

  const firstWeekByMonth = new Map<number, number>();
  for (const cell of cells) {
    if (cell.inYear && !firstWeekByMonth.has(cell.month)) {
      firstWeekByMonth.set(cell.month, cell.weekIndex);
    }
  }
  const monthLabels: Segment["monthLabels"] = Array.from(firstWeekByMonth.entries())
    .filter(([, week]) => week >= startWeek && week < endWeek)
    .map(([month, week]) => ({ month, column: week - startWeek }))
    .sort((a, b) => a.column - b.column);

  return { id, weeks, cells: items, monthLabels };
}

export function ReadingCalendar({
  cells,
  maxValue,
  summary,
}: {
  cells: ReadingDay[];
  maxValue: number;
  summary: ReadingSummary;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [readout, setReadout] = useState<ReadingDay | null>(summary.bestDay);
  const [focusKey, setFocusKey] = useState<string | undefined>(
    summary.bestDay?.key ?? cells.filter((cell) => cell.inYear).at(-1)?.key,
  );
  const cellRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const segments = useMemo(() => {
    if (isDesktop) return [buildSegment(cells, 0, 53, "year")];
    return [
      buildSegment(cells, 0, 18, "q1"),
      buildSegment(cells, 18, 36, "q2"),
      buildSegment(cells, 36, 53, "q3"),
    ].filter((segment) => segment.cells.length > 0);
  }, [cells, isDesktop]);

  function moveFocus(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const steps: Record<string, number> = {
      ArrowUp: -1,
      ArrowDown: 1,
      ArrowLeft: -7,
      ArrowRight: 7,
    };

    let nextIndex: number;
    if (event.key === "Home") {
      nextIndex = cells.findIndex((cell) => cell.inYear);
    } else if (event.key === "End") {
      nextIndex = cells.length - 1;
      while (nextIndex >= 0 && !cells[nextIndex]?.inYear) nextIndex -= 1;
    } else if (event.key in steps) {
      const step = steps[event.key]!;
      nextIndex = index + step;
      while (nextIndex >= 0 && nextIndex < cells.length && !cells[nextIndex]?.inYear) {
        nextIndex += Math.sign(step);
      }
    } else {
      return;
    }

    if (nextIndex < 0 || nextIndex >= cells.length) return;
    const target = cells[nextIndex];
    if (!target) return;

    event.preventDefault();
    setFocusKey(target.key);
    setReadout(target);
    cellRefs.current[nextIndex]?.focus();
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex items-baseline gap-2.5 text-[12px]">
          <span className="font-mono tabular-nums text-muted-foreground">
            {readout ? formatIsoDateDots(readout.label) : "—"}
          </span>
          <span className="tabular-nums text-foreground">
            {readout && readout.seconds > 0 ? formatDurationLong(readout.seconds) : "未阅读"}
          </span>
          {readout && summary.bestDay?.key === readout.key ? (
            <span className="text-[10px] font-medium text-brand">单日最长</span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span>少</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span
              key={level}
              className="size-2.5 rounded-[2px]"
              style={{ backgroundColor: `var(--level-${level})` }}
            />
          ))}
          <span>多</span>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {segments.map((segment) => {
          const months = segment.cells.filter(({ cell }) => cell.inYear).map(({ cell }) => cell.month);
          const rangeLabel =
            months.length > 0 ? `${Math.min(...months) + 1} 月至 ${Math.max(...months) + 1} 月阅读日历` : "阅读日历";

          return (
          <div key={segment.id} className="grid grid-cols-[18px_minmax(0,1fr)] gap-x-2">
            <span />

            <div className="relative h-4">
              {segment.monthLabels.map((label) => (
                <span
                  key={label.month}
                  className="absolute top-0 whitespace-nowrap text-[10px] text-muted-foreground"
                  style={{ left: `${(label.column / segment.weeks) * 100}%` }}
                >
                  {label.month + 1}月
                </span>
              ))}
            </div>

            <div
              className="grid grid-rows-7 gap-[3px] pr-1 text-right font-mono text-[9px] leading-none text-muted-foreground"
              aria-hidden
            >
              {WEEKDAY_TICKS.map((label, index) => (
                <span key={index} className="flex items-center justify-end">
                  {label}
                </span>
              ))}
            </div>

            <div
              role="group"
              aria-label={segment.id === "year" ? "全年阅读日历" : rangeLabel}
              className="grid grid-flow-col grid-rows-7 gap-[3px]"
              style={{
                gridAutoColumns: `calc((100% - ${(segment.weeks - 1) * CELL_GAP}px) / ${segment.weeks})`,
              }}
            >
              {segment.cells.map(({ cell, index }) => {
                const level = readingLevel(cell.seconds, maxValue);
                const isFocused = cell.key === focusKey;

                return (
                  <button
                    key={cell.key}
                    ref={(node) => {
                      cellRefs.current[index] = node;
                    }}
                    type="button"
                    tabIndex={cell.inYear && isFocused ? 0 : -1}
                    disabled={!cell.inYear}
                    aria-hidden={cell.inYear ? undefined : "true"}
                    aria-label={`${cell.label}，${cell.seconds > 0 ? formatDurationLong(cell.seconds) : "没有阅读"}`}
                    onMouseEnter={() => setReadout(cell)}
                    onFocus={() => {
                      setFocusKey(cell.key);
                      setReadout(cell);
                    }}
                    onClick={() => setReadout(cell)}
                    onKeyDown={(event) => moveFocus(event, index)}
                    className={cn(
                      "aspect-square w-full rounded-[2px] outline-none transition-[box-shadow,opacity] duration-150",
                      "hover:ring-1 hover:ring-foreground/40",
                      "focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                      !cell.inYear && "pointer-events-none opacity-25",
                    )}
                    style={{ backgroundColor: `var(--level-${level})` }}
                  />
                );
              })}
            </div>
          </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>
          {summary.readingDays} 个阅读日 · 最长连续 {summary.longestStreak} 天
        </span>
        <span className="hidden md:inline">点按或用方向键查看当天</span>
        <span className="md:hidden">点按方块查看当天</span>
      </div>
    </div>
  );
}

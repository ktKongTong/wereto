import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

import type { HistoryYearRecord } from "../../api/read-models/history.read-model";
import { BookCover } from "@/components/book-cover";
import { SealMark } from "@/components/editorial";
import { ReadingCalendar } from "@/components/reading-calendar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatCompare,
  formatDateDots,
  formatDurationParts,
  formatDurationTight,
  formatMonthDay,
  formatNumber,
} from "@/lib/format";
import { summarizeYear } from "@/lib/reading";
import { useHistoryQuery, useSessionQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { useShell } from "./layout";

type TopReadItem = {
  rank: number;
  title: string;
  author: string;
  cover: string;
  seconds: number;
};

export default function HistoryPage() {
  return <HistoryScreen />;
}

function HistoryScreen() {
  const session = useSessionQuery();
  const canView = Boolean(session.data?.authenticated || session.data?.public);
  const { openSettings } = useShell();
  const { data, error, isPending, refetch } = useHistoryQuery(canView);
  const [activeYear, setActiveYear] = useState<number | null>(null);

  useEffect(() => {
    if (!data) return;
    setActiveYear((current) => {
      if (current !== null && data.records.some((record) => record.year === current)) {
        return current;
      }
      const thisYear = data.records.find((record) => record.year === new Date().getFullYear());
      return (thisYear ?? data.records[0])?.year ?? null;
    });
  }, [data]);

  if (error) {
    return (
      <HistoryEmptyState
        title="年鉴暂时打不开"
        description="历史数据加载失败，稍后再试。"
        detail={error instanceof Error ? error.message : "未知错误"}
        action={
          <button type="button" onClick={() => void refetch()} className="empty-action">
            重新加载
          </button>
        }
      />
    );
  }

  if (!session.isPending && !canView) {
    return (
      <HistoryEmptyState
        title="阅读数据未公开"
        description="登录后可以查看年度阅读年鉴、墨历与年度之书。"
        action={
          <button type="button" onClick={() => openSettings("account")} className="empty-action">
            登录
          </button>
        }
      />
    );
  }

  if (session.isPending || isPending || !data) {
    return <HistorySkeleton />;
  }

  if (data.records.length === 0) {
    return (
      <HistoryEmptyState
        title="还没有年鉴"
        description="完成一次同步后，这里会按年展开阅读时长、墨历、年度之书与边注。"
        action={
          <button type="button" onClick={() => openSettings("sync")} className="empty-action">
            开始同步
          </button>
        }
      />
    );
  }

  const activeRecord = data.records.find((record) => record.year === activeYear) ?? data.records[0]!;
  const summary = summarizeYear(activeRecord.cells);
  const topRead = toTopRead(activeRecord);

  return (
    <div className="page-enter">
      <AnnualHeader
        record={activeRecord}
        summary={summary}
        overallReadTime={data.overall.totalReadTime ?? 0}
      />

      <section className="grid gap-8 py-8 md:pt-9 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-12">
        <aside className="lg:pt-1">
          <h2 className="flex items-center gap-2 text-[15px] font-medium">
            <span className="size-1.5 rounded-full bg-brand" aria-hidden />
            阅读概览
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5 lg:mt-5 lg:grid-cols-1 lg:gap-y-6">
            <DurationMetric seconds={activeRecord.annual.totalReadTime} />
            <CountMetric label="有笔记的书" value={activeRecord.annotations.notebookBooks} />
            <CountMetric label="划线" value={activeRecord.annotations.highlights} />
            <CountMetric label="想法" value={activeRecord.annotations.reviews} />
          </div>
        </aside>

        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <h2 className="flex items-center gap-2 text-[15px] font-medium">
              <span className="size-1.5 rounded-full bg-brand" aria-hidden />
              阅读日历
            </h2>
            <YearIndex records={data.records} activeYear={activeRecord.year} onSelect={setActiveYear} />
          </div>

          <div className="mt-5">
            <ReadingCalendar
              key={activeRecord.year}
              cells={activeRecord.cells}
              maxValue={activeRecord.maxValue}
              summary={summary}
            />
          </div>
        </section>
      </section>

      <section className="pt-7 pb-10 md:pt-9">
        <div className="grid gap-9 md:grid-cols-3 md:gap-8">
          <TopRead items={topRead} />
          <AnnotationColumn
            title="划线"
            count={activeRecord.annotations.highlights}
            items={activeRecord.annotations.recentHighlights}
            href="/archive?tab=highlights"
            empty="本年度还没有划线。"
          />
          <AnnotationColumn
            title="想法"
            count={activeRecord.annotations.reviews}
            items={activeRecord.annotations.recentReviews}
            href="/archive?tab=reviews"
            empty="本年度还没有想法。"
          />
        </div>
      </section>
    </div>
  );
}

function HistoryEmptyState({
  title,
  description,
  detail,
  action,
}: {
  title: string;
  description: string;
  detail?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[62vh] flex-col justify-center py-16">
      <div className="flex items-center gap-2.5">
        <SealMark className="size-6 text-[11px]" />
        <span className="text-[12px] text-muted-foreground">年度阅读报告</span>
      </div>
      <h1 className="mt-6 max-w-2xl font-display text-[clamp(2.5rem,7vw,4rem)] font-light leading-[1.02] tracking-[-0.03em]">
        {title}
      </h1>
      <p className="mt-4 max-w-lg text-[14px] leading-7 text-muted-foreground">{description}</p>
      {detail ? <p className="mt-2 max-w-lg font-mono text-[10px] leading-5 text-muted-foreground/70">{detail}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

function AnnualHeader({
  record,
  summary,
  overallReadTime,
}: {
  record: HistoryYearRecord;
  summary: ReturnType<typeof summarizeYear>;
  overallReadTime: number;
}) {
  const compare = record.annual.compare;

  return (
    <header className="pb-7 pt-7 md:pb-8 md:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-brand" aria-hidden />
          微信读书 · 年度阅读报告
        </div>
        <span className="font-mono text-[10px] text-muted-foreground">
          历年累计 {formatDurationTight(overallReadTime)}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(3.25rem,9vw,4.75rem)] font-light leading-none tracking-[-0.04em]">
            {record.year}
          </h1>
          <p className="mt-3 max-w-[34rem] text-[13.5px] leading-7 text-muted-foreground">
            {summary.readingDays > 0 ? (
              <>
                {"在 "}
                <span className="font-medium text-foreground">{formatNumber(summary.readingDays)} 天</span>
                {"里翻开过书，累计 "}
                <span className="font-medium text-foreground">
                  {formatDurationTight(record.annual.totalReadTime)}
                </span>
                {compare !== undefined ? (
                  <span className="text-muted-foreground">。同比 {formatCompare(compare)}</span>
                ) : (
                  "。"
                )}
              </>
            ) : (
              "这一年还没有留下阅读记录。"
            )}
          </p>
        </div>

        <dl className="flex w-full items-end gap-6 sm:w-auto sm:gap-9">
          <HeaderStat label="阅读天数" value={formatNumber(summary.readingDays)} unit="天" />
          <HeaderStat
            label="最长连续"
            value={formatNumber(summary.longestStreak)}
            unit="天"
            hint={
              summary.longestStreakRange
                ? `${formatMonthDay(summary.longestStreakRange.start)} — ${formatMonthDay(summary.longestStreakRange.end)}`
                : undefined
            }
          />
          <HeaderStat label="日均" value={formatDurationTight(record.annual.dayAverageReadTime)} />
        </dl>
      </div>
    </header>
  );
}

function HeaderStat({ label, value, unit, hint }: { label: string; value: string; unit?: string; hint?: string }) {
  return (
    <div className="min-w-0" title={hint}>
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="mt-1.5 whitespace-nowrap font-display text-[21px] leading-none tabular-nums sm:text-[23px]">
        {value}
        {unit ? <span className="ml-1 font-sans text-[11px] text-muted-foreground">{unit}</span> : null}
      </dd>
    </div>
  );
}

function DurationMetric({ seconds }: { seconds: number }) {
  const { hours, minutes } = formatDurationParts(seconds);

  return (
    <div>
      <p className="text-[11px] text-muted-foreground">阅读时长</p>
      <p className="mt-1.5 flex items-baseline gap-1">
        <span className="font-display text-[30px] leading-none tabular-nums">{formatNumber(hours)}</span>
        <span className="text-[11px] text-muted-foreground">小时</span>
        <span className="ml-1 font-display text-[15px] leading-none tabular-nums text-muted-foreground">
          {minutes} <span className="font-sans text-[11px]">分</span>
        </span>
      </p>
    </div>
  );
}

function CountMetric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-1.5 font-display text-[24px] leading-none tabular-nums">{formatNumber(value)}</p>
    </div>
  );
}

function YearIndex({
  records,
  activeYear,
  onSelect,
}: {
  records: HistoryYearRecord[];
  activeYear: number;
  onSelect: (year: number) => void;
}) {
  return (
    <div className="no-scrollbar -mx-1 flex max-w-full items-center gap-1 overflow-x-auto px-1 py-0.5">
      {records.map((record) => {
        const active = record.year === activeYear;
        return (
          <button
            key={record.year}
            type="button"
            onClick={() => onSelect(record.year)}
            aria-current={active ? "true" : undefined}
            className={cn(
              "h-7 shrink-0 rounded-md px-2 font-mono text-[11px] tabular-nums transition-colors duration-150",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {record.year}
          </button>
        );
      })}
    </div>
  );
}

function toTopRead(record: HistoryYearRecord): TopReadItem[] {
  return record.annual.readLongest.slice(0, 10).map((item, index) => ({
    rank: index + 1,
    title: item.book?.title ?? item.albumInfo?.name ?? "未知条目",
    author: item.book?.author ?? item.albumInfo?.authorName ?? "",
    cover: item.book?.cover ?? item.albumInfo?.cover ?? "",
    seconds: item.readTime ?? 0,
  }));
}

function ColumnHeading({ title, meta, href }: { title: string; meta: React.ReactNode; href?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-brand" aria-hidden />
        <h2 className="text-[15px] font-medium">{title}</h2>
        <span className="font-mono text-[10px] text-muted-foreground">{meta}</span>
      </div>
      {href ? (
        <Link
          to={href}
          className="group flex items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-primary"
        >
          全部
          <ArrowRight className="size-3 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.5} />
        </Link>
      ) : null}
    </div>
  );
}

function TopRead({ items }: { items: TopReadItem[] }) {
  return (
    <section>
      <ColumnHeading title="年度之书" meta={items.length > 0 ? "按阅读时长" : "—"} />

      {items.length === 0 ? (
        <p className="py-4 text-[12px] text-muted-foreground">本年度还没有阅读排行。</p>
      ) : (
        <ol className="mt-2">
          {items.slice(0, 6).map((item) => (
            <li key={`${item.rank}-${item.title}`} className="flex gap-3 py-2.5">
              <span className="w-4 shrink-0 pt-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">
                {String(item.rank).padStart(2, "0")}
              </span>
              <BookCover src={item.cover} title={item.title} className="h-[46px] w-8 shrink-0" />
              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-1 font-serif text-[13px] leading-5">{item.title}</h3>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{item.author || "未知作者"}</p>
                <p className="mt-0.5 font-mono text-[10.5px] tabular-nums text-muted-foreground">
                  {formatDurationTight(item.seconds)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function AnnotationColumn({
  title,
  count,
  items,
  href,
  empty,
}: {
  title: string;
  count: number;
  items: HistoryYearRecord["annotations"]["recentHighlights"];
  href: string;
  empty: string;
}) {
  return (
    <section>
      <ColumnHeading title={title} meta={formatNumber(count)} href={href} />

      {items.length > 0 ? (
        <div className="mt-2">
          {items.slice(0, 4).map((item, index) => (
            <figure key={`${title}-${item.createTime}-${index}`} className="py-3">
              <blockquote className="line-clamp-3 font-serif text-[13px] leading-6 text-foreground/85">
                {item.content}
              </blockquote>
              <figcaption className="mt-2 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                <BookCover src={item.cover} title={item.bookTitle} className="h-4 w-3 shrink-0 rounded-[1px]" />
                <span className="truncate">{item.bookTitle}</span>
                <span className="ml-auto shrink-0 font-mono tabular-nums">{formatDateDots(item.createTime)}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className="py-4 text-[12px] text-muted-foreground">{empty}</p>
      )}
    </section>
  );
}

function HistorySkeleton() {
  return (
    <div aria-hidden>
      <div className="pb-7 pt-7 md:pb-8 md:pt-10">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
          <div>
            <Skeleton className="h-16 w-40" />
            <Skeleton className="mt-4 h-3.5 w-80 max-w-full" />
          </div>
          <div className="flex gap-9">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index}>
                <Skeleton className="h-2.5 w-12" />
                <Skeleton className="mt-2.5 h-5 w-14" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-8 py-9 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-12">
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-1">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index}>
              <Skeleton className="h-2.5 w-12" />
              <Skeleton className="mt-2.5 h-6 w-20" />
            </div>
          ))}
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-16" />
            <div className="flex gap-1">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-7 w-11 rounded-md" />
              ))}
            </div>
          </div>
          <Skeleton className="mt-5 h-3 w-48" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 2 }).map((_, row) => (
              <div key={row} className="grid grid-flow-col grid-rows-7 gap-[3px]">
                {Array.from({ length: 7 * 27 }).map((_, index) => (
                  <div key={index} className="aspect-square rounded-[2px] bg-muted" />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-9 py-9 md:grid-cols-3 md:gap-8">
        {Array.from({ length: 3 }).map((_, column) => (
          <div key={column}>
            <Skeleton className="h-4 w-20" />
            <div className="mt-4 space-y-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex gap-3">
                  <Skeleton className="h-11 w-8" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-4/5" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

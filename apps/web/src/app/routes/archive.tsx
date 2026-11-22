import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";

import type {
  ArchiveReadBook,
  ArchiveShelfAlbum,
  ArchiveShelfBook,
  ArchiveTimelineItem,
} from "@/api/read-models/archive.read-model.ts";
import { BookCover } from "@/components/book-cover";
import { SealMark } from "@/components/editorial";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatDateDots,
  formatDurationParts,
  formatDurationTight,
  formatIsoDateDots,
  formatNumber,
} from "@/lib/format";
import { useArchiveQuery, useSessionQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { useShell } from "./layout";

const PAGE_SIZE = 24;

type ArchiveTab = "shelf" | "read" | "highlights" | "reviews";

type ShelfEntry = {
  id: string;
  title: string;
  author: string;
  cover: string;
  category: string;
  finished: boolean;
};

const ARCHIVE_TABS: Array<{ key: ArchiveTab; label: string; search: string }> = [
  { key: "shelf", label: "书架", search: "搜索书名、作者或分类" },
  { key: "read", label: "读过", search: "搜索书名或作者" },
  { key: "highlights", label: "划线", search: "搜索划线或书名" },
  { key: "reviews", label: "想法", search: "搜索想法或书名" },
];

export default function ArchivePage() {
  return <ArchiveScreen />;
}

function ArchiveScreen() {
  const session = useSessionQuery();
  const canView = Boolean(session.data?.authenticated || session.data?.public);
  const { openSettings } = useShell();
  const { data, error, isPending, refetch } = useArchiveQuery(canView);
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [pageByTab, setPageByTab] = useState<Record<ArchiveTab, number>>({
    shelf: 1,
    read: 1,
    highlights: 1,
    reviews: 1,
  });
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeTab = parseTab(searchParams.get("tab"));
  const normalizedQuery = query.trim().toLowerCase();

  const shelfEntries = useMemo(() => (data ? toShelfEntries([...data.shelfBooks, ...data.shelfAlbums]) : []), [data]);
  const readBooks = useMemo<ArchiveReadBook[]>(() => data?.readBooks ?? [], [data]);
  const highlights = useMemo<ArchiveTimelineItem[]>(
    () => data?.timeline.filter((item) => item.type === "highlight") ?? [],
    [data],
  );
  const reviews = useMemo<ArchiveTimelineItem[]>(
    () => data?.timeline.filter((item) => item.type === "review") ?? [],
    [data],
  );

  const filteredShelf = useMemo(
    () => shelfEntries.filter((item) => matches(normalizedQuery, item.title, item.author, item.category)),
    [shelfEntries, normalizedQuery],
  );
  const filteredRead = useMemo(
    () => readBooks.filter((item) => matches(normalizedQuery, item.title, item.author)),
    [readBooks, normalizedQuery],
  );
  const filteredHighlights = useMemo(
    () => highlights.filter((item) => matches(normalizedQuery, item.content, item.bookTitle)),
    [highlights, normalizedQuery],
  );
  const filteredReviews = useMemo(
    () => reviews.filter((item) => matches(normalizedQuery, item.content, item.bookTitle)),
    [reviews, normalizedQuery],
  );

  const counts = {
    shelf: shelfEntries.length,
    read: readBooks.length,
    highlights: highlights.length,
    reviews: reviews.length,
  };
  const filteredByTab = {
    shelf: filteredShelf,
    read: filteredRead,
    highlights: filteredHighlights,
    reviews: filteredReviews,
  };
  const activeItems = filteredByTab[activeTab];
  const pageCount = Math.max(1, Math.ceil(activeItems.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, pageByTab[activeTab]), pageCount);
  const pageItems = activeItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activeTabConfig = ARCHIVE_TABS.find((tab) => tab.key === activeTab) ?? ARCHIVE_TABS[0]!;
  const totalRecords = counts.shelf + counts.read + counts.highlights + counts.reviews;

  function selectTab(tab: ArchiveTab) {
    setQuery("");
    setPageByTab((current) => ({ ...current, [tab]: 1 }));
    const next = new URLSearchParams(searchParams);
    next.set("tab", tab);
    setSearchParams(next, { replace: true });
  }

  function updateQuery(value: string) {
    setQuery(value);
    setPageByTab((current) => ({ ...current, [activeTab]: 1 }));
  }

  function setPage(nextPage: number) {
    setPageByTab((current) => ({ ...current, [activeTab]: Math.min(Math.max(nextPage, 1), pageCount) }));
  }

  function handleTabKey(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;

    if (event.key === "ArrowRight") nextIndex = (index + 1) % ARCHIVE_TABS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + ARCHIVE_TABS.length) % ARCHIVE_TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = ARCHIVE_TABS.length - 1;

    if (nextIndex === null) return;

    event.preventDefault();
    const nextTab = ARCHIVE_TABS[nextIndex]!;
    selectTab(nextTab.key);
    tabRefs.current[nextIndex]?.focus();
  }

  if (error) {
    return (
      <ArchiveEmptyState
        title="档案暂时打不开"
        description="书架、读过、划线与想法加载失败，稍后再试。"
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
      <ArchiveEmptyState
        title="阅读数据未公开"
        description="登录后可以查看书架、读过的书、所有划线与想法。"
        action={
          <button type="button" onClick={() => openSettings("account")} className="empty-action">
            登录
          </button>
        }
      />
    );
  }

  if (session.isPending || isPending || !data) {
    return <ArchiveSkeleton />;
  }

  if (totalRecords === 0) {
    return (
      <ArchiveEmptyState
        title="档案馆还空着"
        description="完成一次同步后，书架、读过的时间线、划线与想法会在这里归档。"
        action={
          <button type="button" onClick={() => openSettings("sync")} className="empty-action">
            开始同步
          </button>
        }
      />
    );
  }

  return (
    <div className="page-enter">
      <header className="pt-8 md:pt-12">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-brand" aria-hidden />
            档案馆
          </div>
          <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
            共 {formatNumber(totalRecords)} 条记录
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div className="min-w-0">
            <h1 className="font-serif text-[38px] leading-none md:text-[46px]">书与人</h1>
            <p className="mt-3 text-[12.5px] leading-6 text-muted-foreground">
              书架、读过的书，以及留在这里的句子
            </p>
          </div>

          <ArchiveSearch
            value={query}
            onChange={updateQuery}
            placeholder={activeTabConfig.search}
          />
        </div>
      </header>

      <div
        role="tablist"
        aria-label="档案分类"
        className="no-scrollbar -mx-1 mt-7 flex items-center gap-7 overflow-x-auto px-1 sm:gap-10"
      >
        {ARCHIVE_TABS.map((tab, index) => {
          const active = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              id={`archive-tab-${tab.key}`}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="archive-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => selectTab(tab.key)}
              onKeyDown={(event) => handleTabKey(event, index)}
              className={cn(
                "relative flex shrink-0 items-baseline gap-1.5 pt-2 pb-3 text-[13.5px] outline-none transition-colors duration-150 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-brand/60",
                active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className={cn(active && "font-medium")}>{tab.label}</span>
              <span
                className={cn(
                  "font-mono text-[10.5px] tabular-nums",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                {formatNumber(counts[tab.key])}
              </span>
              <span
                aria-hidden
                className={cn(
                  "absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-brand transition-opacity duration-150",
                  active ? "opacity-100" : "opacity-0",
                )}
              />
            </button>
          );
        })}
      </div>

      <section id="archive-panel" role="tabpanel" aria-labelledby={`archive-tab-${activeTab}`} className="mt-6 min-h-[46vh]">
        {normalizedQuery ? (
          <p className="mb-3 font-mono text-[10.5px] tabular-nums text-muted-foreground">
            {formatNumber(activeItems.length)} 条匹配
          </p>
        ) : null}

        {pageItems.length === 0 ? (
          <ArchiveTabEmpty activeTab={activeTab} searching={Boolean(normalizedQuery)} onClear={() => updateQuery("")} />
        ) : null}
        {pageItems.length > 0 && activeTab === "shelf" ? <ShelfGrid items={pageItems as ShelfEntry[]} /> : null}
        {pageItems.length > 0 && activeTab === "read" ? <ReadLedger items={pageItems as ArchiveReadBook[]} /> : null}
        {pageItems.length > 0 && activeTab === "highlights" ? (
          <QuoteWall items={pageItems as ArchiveTimelineItem[]} kind="highlight" />
        ) : null}
        {pageItems.length > 0 && activeTab === "reviews" ? (
          <QuoteWall items={pageItems as ArchiveTimelineItem[]} kind="review" />
        ) : null}
      </section>

      <Pagination
        page={page}
        pageCount={pageCount}
        total={activeItems.length}
        onPrev={() => setPage(page - 1)}
        onNext={() => setPage(page + 1)}
      />
    </div>
  );
}

function ArchiveSearch({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="flex h-9 w-full items-center gap-2 rounded-lg bg-muted px-3 text-muted-foreground transition-colors focus-within:bg-card focus-within:ring-2 focus-within:ring-brand/50 sm:w-64">
      <Search className="size-3.5 shrink-0" strokeWidth={1.6} />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[16px] text-foreground outline-none placeholder:text-muted-foreground/80 sm:text-[12.5px]"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="清除搜索"
          className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="size-3.5" strokeWidth={1.6} />
        </button>
      ) : null}
    </div>
  );
}

function ArchiveEmptyState({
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
        <span className="text-[12px] text-muted-foreground">档案馆</span>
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

function ArchiveTabEmpty({
  activeTab,
  searching,
  onClear,
}: {
  activeTab: ArchiveTab;
  searching: boolean;
  onClear: () => void;
}) {
  if (searching) {
    return (
      <div className="flex min-h-56 flex-col justify-center">
        <SealMark className="size-6 text-[10px]">寻</SealMark>
        <p className="mt-4 text-[15px] font-medium">没有找到匹配的内容</p>
        <p className="mt-1.5 max-w-md text-[13px] leading-6 text-muted-foreground">换一个关键词，或清除搜索。</p>
        <button
          type="button"
          onClick={onClear}
          className="mt-4 w-fit text-[12px] text-primary underline-offset-4 hover:underline"
        >
          清除搜索
        </button>
      </div>
    );
  }

  const copy = {
    shelf: {
      title: "书架还空着",
      body: "同步后，这里会按封面排成一面书墙。",
    },
    read: {
      title: "还没有读过的书",
      body: "同步阅读统计后，读过的书会按阅读时长排在这里。",
    },
    highlights: {
      title: "还没有划线",
      body: "读到喜欢的句子时，划线会落在这一页。",
    },
    reviews: {
      title: "还没有想法",
      body: "写下的想法会像便签一样贴在这里。",
    },
  } satisfies Record<ArchiveTab, { title: string; body: string }>;

  return (
    <div className="flex min-h-56 flex-col justify-center">
      <SealMark className="size-6 text-[10px]">读</SealMark>
      <p className="mt-4 text-[15px] font-medium">{copy[activeTab].title}</p>
      <p className="mt-1.5 max-w-md text-[13px] leading-6 text-muted-foreground">{copy[activeTab].body}</p>
    </div>
  );
}

function ShelfGrid({ items }: { items: ShelfEntry[] }) {
  return (
    <div className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
      {items.map((item) => (
        <article key={item.id} className="group min-w-0">
          <BookCover
            src={item.cover}
            title={item.title}
            className="aspect-[2/3] w-full shadow-[var(--surface-shadow)] transition-transform duration-200 group-hover:-translate-y-0.5"
          />
          <h3 className="mt-2.5 line-clamp-2 font-serif text-[12.5px] leading-5">{item.title}</h3>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{item.author || "未知作者"}</p>
          <p className="mt-0.5 hidden truncate text-[10.5px] text-muted-foreground sm:block">
            {item.category || "—"}
            {item.finished ? " · 已读完" : ""}
          </p>
        </article>
      ))}
    </div>
  );
}

function ReadLedger({ items }: { items: ArchiveReadBook[] }) {
  return (
    <div className="grid gap-x-10 lg:grid-cols-2">
      {items.map((book) => (
        <article
          key={book.bookId}
          className="-mx-2 flex items-center gap-3.5 rounded-lg px-2 py-3 transition-colors hover:bg-card/70"
        >
          <BookCover src={book.cover} title={book.title} className="h-[60px] w-10 shrink-0" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-serif text-[14px]">{book.title}</h3>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {book.author || "未知作者"}
              {book.inShelf ? " · 在架" : ""}
            </p>
            <p className="mt-1 font-mono text-[10.5px] tabular-nums text-muted-foreground">
              <span className="sm:hidden"><span className="text-foreground/70">{formatDurationTight(book.totalReadTime)}</span> · </span>
              {book.seenPeriods} 周 · 最近 {formatIsoDateDots(book.lastSeenPeriodStart)}
            </p>
          </div>
          <DurationFigure
            seconds={book.totalReadTime}
            className="hidden shrink-0 text-[19px] sm:block"
          />
        </article>
      ))}
    </div>
  );
}

function DurationFigure({ seconds, className }: { seconds: number; className?: string }) {
  const { hours, minutes } = formatDurationParts(seconds);

  if (hours === 0) {
    return (
      <span className={cn("whitespace-nowrap font-display leading-none tabular-nums", className)}>
        {minutes}
        <span className="ml-0.5 font-sans text-[10px] text-muted-foreground">分</span>
      </span>
    );
  }

  return (
    <span className={cn("whitespace-nowrap font-display leading-none tabular-nums", className)}>
      {formatNumber(hours)}
      <span className="ml-0.5 font-sans text-[10px] text-muted-foreground">小时</span>
      {minutes > 0 ? (
        <>
          <span className="ml-1.5 text-[0.68em] text-muted-foreground">{minutes}</span>
          <span className="ml-0.5 font-sans text-[10px] text-muted-foreground">分</span>
        </>
      ) : null}
    </span>
  );
}

function QuoteWall({ items, kind }: { items: ArchiveTimelineItem[]; kind: "highlight" | "review" }) {
  return (
    <div className="columns-1 gap-8 sm:columns-2 xl:columns-3">
      {items.map((item, index) => (
        <figure
          key={`${kind}-${item.bookTitle}-${item.createTime}-${index}`}
          className="mb-7 break-inside-avoid"
        >
          <blockquote className="whitespace-pre-line font-serif text-[13.5px] leading-7 text-foreground/85">
            {item.content}
          </blockquote>
          <figcaption className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
            <BookCover src={item.cover} title={item.bookTitle} className="h-4 w-3 shrink-0 rounded-[1px]" />
            <span className="truncate">{item.bookTitle}</span>
            <span className="ml-auto shrink-0 font-mono tabular-nums">{formatDateDots(item.createTime)}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function Pagination({
  page,
  pageCount,
  total,
  onPrev,
  onNext,
}: {
  page: number;
  pageCount: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="mt-8 flex items-center justify-between">
      <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
        {start}–{end} / {formatNumber(total)}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onPrev}
          disabled={page <= 1}
          aria-label="上一页"
          className="flex size-8 items-center justify-center rounded-md bg-card text-muted-foreground shadow-[var(--surface-shadow)] transition-colors hover:text-primary disabled:pointer-events-none disabled:opacity-30"
        >
          <ArrowLeft className="size-3.5" strokeWidth={1.5} />
        </button>
        <span className="min-w-12 text-center font-mono text-[10px] tabular-nums text-muted-foreground">
          {page} / {pageCount}
        </span>
        <button
          type="button"
          onClick={onNext}
          disabled={page >= pageCount}
          aria-label="下一页"
          className="flex size-8 items-center justify-center rounded-md bg-card text-muted-foreground shadow-[var(--surface-shadow)] transition-colors hover:text-primary disabled:pointer-events-none disabled:opacity-30"
        >
          <ArrowRight className="size-3.5" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}

function ArchiveSkeleton() {
  return (
    <div aria-hidden>
      <div className="pt-8 md:pt-12">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div>
            <Skeleton className="h-10 w-28" />
            <Skeleton className="mt-3 h-3 w-52" />
          </div>
          <Skeleton className="h-9 w-full rounded-lg sm:w-64" />
        </div>
      </div>

      <div className="mt-7 flex items-center gap-7 sm:gap-10">
        {ARCHIVE_TABS.map((tab) => (
          <div key={tab.key} className="flex items-baseline gap-1.5 pt-2 pb-3">
            <Skeleton className="h-3.5 w-8" />
            <Skeleton className="h-2.5 w-5" />
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {Array.from({ length: 12 }).map((_, index) => (
          <div key={index}>
            <Skeleton className="aspect-[2/3] w-full rounded-[3px]" />
            <Skeleton className="mt-2.5 h-3 w-11/12" />
            <Skeleton className="mt-1.5 h-2.5 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

function parseTab(value: string | null): ArchiveTab {
  return value === "read" || value === "highlights" || value === "reviews" ? value : "shelf";
}

function matches(query: string, ...values: Array<string | null | undefined>) {
  if (!query) return true;
  return values.some((value) => value?.toLowerCase().includes(query));
}

function toShelfEntries(items: Array<ArchiveShelfBook | ArchiveShelfAlbum>): ShelfEntry[] {
  return items.map((item, index) => {
    if ("albumInfo" in item) {
      return {
        id: `album-${item.albumInfo.albumId ?? index}`,
        title: item.albumInfo.name ?? "未知专辑",
        author: item.albumInfo.authorName ?? "",
        cover: item.albumInfo.cover ?? "",
        category: `${item.albumInfo.trackCount ?? 0} 集`,
        finished: false,
      };
    }

    return {
      id: `book-${item.bookId ?? index}`,
      title: item.title ?? "未知书籍",
      author: item.author ?? "",
      cover: item.cover ?? "",
      category: item.category ?? "",
      finished: (item.finishReading ?? 0) > 0,
    };
  });
}

import { CalendarDays, Github, Library, Settings2 } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router";

import { SealMark } from "./editorial";
import { SettingsDialog } from "./settings-dialog";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/", label: "年度", icon: CalendarDays, end: true },
  { to: "/archive", label: "档案", icon: Library, end: false },
];

const RAIL_ITEM =
  "flex size-10 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

export function AppShell({
  children,
  settingsOpen,
  onSettingsOpenChange,
  settingsInitialTab = "sync",
}: {
  children: React.ReactNode;
  settingsOpen?: boolean;
  onSettingsOpenChange?: (open: boolean) => void;
  settingsInitialTab?: "sync" | "account" | "appearance" | "about";
}) {
  const [internalSettingsOpen, setInternalSettingsOpen] = useState(false);
  const actualSettingsOpen = settingsOpen ?? internalSettingsOpen;
  const setActualSettingsOpen = onSettingsOpenChange ?? setInternalSettingsOpen;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-16 flex-col items-center bg-card py-5 md:flex">
        <Link
          to="/"
          aria-label="Wereto 首页"
          className="flex size-10 items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <SealMark className="size-8 text-[12px]" />
        </Link>

        <nav className="mt-7 flex flex-col gap-1.5" aria-label="主导航">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={item.label}
                className={({ isActive }) =>
                  cn(RAIL_ITEM, isActive && "bg-accent text-primary hover:bg-accent hover:text-primary")
                }
              >
                <Icon className="size-[18px]" strokeWidth={1.6} />
                <span className="sr-only">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-1.5">
          <a
            href="https://github.com/ktkongtong/wereto"
            target="_blank"
            rel="noreferrer"
            title="GitHub 仓库"
            className={RAIL_ITEM}
          >
            <Github className="size-[18px]" strokeWidth={1.6} />
            <span className="sr-only">GitHub 仓库</span>
          </a>
          <button
            type="button"
            onClick={() => setActualSettingsOpen(true)}
            title="设置"
            className={RAIL_ITEM}
          >
            <Settings2 className="size-[18px]" strokeWidth={1.6} />
            <span className="sr-only">设置</span>
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-background/90 px-4 backdrop-blur-md md:hidden">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Wereto 首页">
          <SealMark className="size-6 text-[10px]" />
          <span className="font-display text-[18px] tracking-[-0.01em]">Wereto</span>
        </Link>
        <button
          type="button"
          onClick={() => setActualSettingsOpen(true)}
          aria-label="设置"
          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Settings2 className="size-[18px]" strokeWidth={1.6} />
        </button>
      </header>

      <div className="md:pl-16">
        <div className="page-container flex min-h-screen flex-col">
          <main className="flex-1 pb-10">{children}</main>

          <footer className="flex flex-wrap items-center justify-between gap-3 py-5 pb-24 text-[11px] text-muted-foreground md:pb-6">
            <span className="flex items-center gap-2">
              <SealMark className="size-4 text-[8px]" />
              <span>Wereto · 阅读年鉴</span>
            </span>
            <span className="flex items-center gap-3">
              <span>数据来自微信读书</span>
              <a
                href="https://github.com/ktkongtong/wereto"
                target="_blank"
                rel="noreferrer"
                className="text-foreground/60 underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                源码
              </a>
            </span>
          </footer>
        </div>
      </div>

      {/* Mobile bottom tabs */}
      <nav
        aria-label="主导航"
        className="fixed inset-x-0 bottom-0 z-30 bg-card/95 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid h-14 max-w-md grid-cols-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "flex flex-col items-center justify-center gap-1 text-[10px] transition-colors",
                    isActive ? "text-primary" : "text-muted-foreground",
                  )
                }
              >
                <Icon className="size-5" strokeWidth={1.6} />
                {item.label}
              </NavLink>
            );
          })}
        </div>
        <div className="h-[env(safe-area-inset-bottom)] bg-card/95" />
      </nav>

      <SettingsDialog open={actualSettingsOpen} onOpenChange={setActualSettingsOpen} initialTab={settingsInitialTab} />
    </div>
  );
}

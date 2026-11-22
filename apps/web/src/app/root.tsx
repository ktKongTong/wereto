import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";

import type { Route } from "./+types/root";
import { AppQueryProvider } from "../lib/query-client";
import { defaultTheme, themeStorageKey, ThemeProvider } from "../lib/theme";
import "../styles/globals.css";

const themeInitScript = `(() => {
  try {
    const key = ${JSON.stringify(themeStorageKey)};
    const fallback = ${JSON.stringify(defaultTheme)};
    const theme = localStorage.getItem(key) || fallback;
    if (["paper", "sepia", "sage", "ink"].includes(theme)) {
      document.documentElement.dataset.theme = theme;
    } else {
      document.documentElement.dataset.theme = fallback;
    }
  } catch {
    document.documentElement.dataset.theme = ${JSON.stringify(defaultTheme)};
  }
})();`;

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" data-theme={defaultTheme}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#f5f6f8" />
        <meta name="description" content="从微信读书数据生成个人阅读年鉴与档案馆。" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300..700&family=IBM+Plex+Mono:wght@400;500&display=swap"
        />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <AppQueryProvider>
      <ThemeProvider>
        <Outlet />
      </ThemeProvider>
    </AppQueryProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const message = error instanceof Error ? error.message : "未知错误";

  return (
    <main className="page-container flex min-h-screen items-center py-20">
      <div className="max-w-xl">
        <span className="seal size-8 text-[15px]">读</span>
        <h1 className="mt-6 font-display text-5xl font-light tracking-[-0.03em]">页面加载失败</h1>
        <p className="mt-4 text-[15px] leading-7 text-muted-foreground">{message}</p>
      </div>
    </main>
  );
}

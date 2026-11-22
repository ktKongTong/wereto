import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type ThemeName = "paper" | "sepia" | "sage" | "ink";

export const themeOptions: Array<{
  value: ThemeName;
  label: string;
  description: string;
  swatches: string[];
}> = [
  {
    value: "paper",
    label: "白",
    description: "微信读书的白色界面与阅读蓝，默认主题。",
    swatches: ["#f5f6f8", "#212832", "#1b88ee"],
  },
  {
    value: "sepia",
    label: "纸",
    description: "暖黄纸面与蓝色墨水，适合长时间阅读。",
    swatches: ["#f6f0e2", "#2e2a22", "#0e6fcc"],
  },
  {
    value: "sage",
    label: "护眼",
    description: "浅绿护眼底色，蓝色作标记。",
    swatches: ["#ebf1ec", "#1f2b24", "#1b88ee"],
  },
  {
    value: "ink",
    label: "夜读",
    description: "深色界面与浅蓝高亮，适合夜间。",
    swatches: ["#14171c", "#e8edf3", "#4ea6ff"],
  },
];

export const defaultTheme: ThemeName = "paper";
export const themeStorageKey = "weread-theme";

type ThemeContextValue = {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialTheme(): ThemeName {
  if (typeof window === "undefined") return defaultTheme;
  const stored = window.localStorage.getItem(themeStorageKey);
  return isThemeName(stored) ? stored : defaultTheme;
}

function isThemeName(value: string | null): value is ThemeName {
  return themeOptions.some((theme) => theme.value === value);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>(readInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(themeStorageKey, theme);
  }, [theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme: setThemeState,
    }),
    [theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return context;
}

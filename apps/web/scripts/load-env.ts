import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

function appRoots(): string[] {
  const roots: string[] = [];
  try {
    roots.push(fileURLToPath(new URL("..", import.meta.url)));
  } catch {
    // Bundled configs may not expose a file URL.
  }
  roots.push(process.cwd());
  return roots;
}

export function loadEnv(mode?: string): void {
  const environment = (mode ?? process.env.NODE_ENV)?.trim();
  const roots = appRoots();

  // `process.loadEnvFile` never overwrites keys that are already set. Loading
  // the mode-specific file first makes it override `.env`, while values from
  // the shell or CI still win over both.
  const files = [
    environment ? `.env.${environment}` : undefined,
    ".env",
  ].filter((file): file is string => Boolean(file));

  for (const file of files) {
    const path = roots
      .map((root) => join(root, file))
      .find((candidate) => existsSync(candidate));
    if (!path) continue;

    process.loadEnvFile(path);
  }
}

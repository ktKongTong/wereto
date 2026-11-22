import { useState } from "react";

import { cn } from "@/lib/utils";

const coverTints = [
  "oklch(0.43 0.055 35)",
  "oklch(0.41 0.05 72)",
  "oklch(0.39 0.045 155)",
  "oklch(0.39 0.05 250)",
  "oklch(0.41 0.045 320)",
  "oklch(0.36 0.03 82)",
];

function tintFor(title: string) {
  let hash = 0;
  for (const char of title) {
    hash = (hash * 31 + char.charCodeAt(0)) % 997;
  }
  return coverTints[hash % coverTints.length];
}

function fallbackLabel(title: string) {
  const cleaned = title.replace(/^《|》$/g, "").trim();
  return Array.from(cleaned).slice(0, 2).join("") || "书";
}

export function BookCover({
  src,
  title,
  className,
}: {
  src?: string | null;
  title: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <div
      className={cn(
        "@container relative isolate overflow-hidden rounded-[3px] ring-1 ring-inset ring-foreground/10",
        className,
      )}
      style={{ backgroundColor: tintFor(title) }}
      aria-hidden="true"
    >
      <span className="absolute inset-y-0 left-0 w-[7%] bg-black/20" aria-hidden />
      <span className="absolute inset-0 flex items-center justify-center px-2 text-center font-serif text-[max(9px,28cqw)] leading-tight text-white/85">
        {fallbackLabel(title)}
      </span>
      {showImage ? (
        <img
          src={src ?? undefined}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 z-10 size-full object-cover"
        />
      ) : null}
    </div>
  );
}

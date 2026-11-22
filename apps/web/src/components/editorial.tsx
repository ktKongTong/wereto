import { cn } from "@/lib/utils";

export function SealMark({ className, children = "读" }: { className?: string; children?: React.ReactNode }) {
  return (
    <span aria-hidden className={cn("seal", className)}>
      {children}
    </span>
  );
}

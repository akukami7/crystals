"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

interface SplitLayoutProps {
  left: ReactNode;
  right: ReactNode;
  /** Initial width of the right pane as a percentage of the total width. */
  initialRightPercent?: number;
  minLeftPx?: number;
  minRightPx?: number;
}

export function SplitLayout({
  left,
  right,
  initialRightPercent = 34,
  minLeftPx = 420,
  minRightPx = 320,
}: SplitLayoutProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rightPercent, setRightPercent] = useState(initialRightPercent);
  const [isDragging, setIsDragging] = useState(false);

  const handlePointerDown = useCallback((event: React.PointerEvent) => {
    event.preventDefault();
    setIsDragging(true);
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (event: PointerEvent): void => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const offsetFromRight = rect.right - event.clientX;
      const maxRight = rect.width - minLeftPx;
      const clampedPx = Math.min(
        Math.max(offsetFromRight, minRightPx),
        Math.max(maxRight, minRightPx),
      );
      const percent = (clampedPx / rect.width) * 100;
      setRightPercent(percent);
    };
    const handleUp = (): void => setIsDragging(false);
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [isDragging, minLeftPx, minRightPx]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex h-full w-full select-none overflow-hidden",
        isDragging && "cursor-col-resize",
      )}
      style={{ cursor: isDragging ? "col-resize" : undefined }}
    >
      <div className="min-w-0 flex-1">{left}</div>
      <div
        role="separator"
        aria-orientation="vertical"
        onPointerDown={handlePointerDown}
        className="relative w-px shrink-0 cursor-col-resize bg-border transition-colors hover:bg-primary/50"
      >
        <span className="absolute inset-y-0 -left-1 -right-1" aria-hidden />
      </div>
      <div
        className="min-w-0 shrink-0"
        style={{ width: `${rightPercent}%` }}
      >
        {right}
      </div>
    </div>
  );
}

"use client";

import { Home } from "lucide-react";

/** Nút "Trang chủ" dùng chung trên header. */
export default function HomeButton({
  onClick,
  className = "",
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-blue-500 bg-blue-600 px-3 text-sm font-semibold text-white transition-all hover:bg-blue-700 active:scale-95 ${className}`}
    >
      <Home className="h-4 w-4 shrink-0" />
      Trang chủ
    </button>
  );
}

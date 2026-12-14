"use client";

import { floatStyle } from "@/lib/card-float";

const fmt = (n: number) => Math.round(n ?? 0).toLocaleString("vi-VN") + "đ";
const WARN = "var(--warning, #f59e0b)";

/**
 * Khoản khác (nước, đồ ăn…) — khối nổi bật có viền + bóng.
 * Truyền `items` (từng món có số tiền) hoặc `lines` (ghi chú dạng chữ).
 */
export default function OtherFeeCard({
  amount,
  lines = [],
  items,
  compact = false,
  className = "",
}: {
  amount: number;
  lines?: string[];
  items?: { label: string; amount: number | null }[];
  compact?: boolean;
  className?: string;
}) {
  if (!(amount > 0)) return null;
  return (
    <div
      className={`overflow-hidden rounded-xl border-[1.5px] ${className}`}
      style={floatStyle(WARN, true)}
    >
      <div className={`flex items-center justify-between gap-3 ${compact ? "px-3 py-2" : "px-3.5 py-2.5"}`}>
        <span className="flex items-center gap-2">
          <span
            className={`flex items-center justify-center rounded-full ${compact ? "h-6 w-6 text-xs" : "h-8 w-8 text-base"}`}
            style={{ background: `color-mix(in srgb, ${WARN} 22%, transparent)` }}
          >
            💰
          </span>
          <span className={`font-bold ${compact ? "text-[13px]" : "text-sm"}`} style={{ color: WARN }}>
            Khoản khác
          </span>
        </span>
        <span
          className={`flex-shrink-0 font-black tabular-nums ${compact ? "text-sm" : "text-base"}`}
          style={{ color: WARN }}
        >
          {fmt(amount)}
        </span>
      </div>

      {((items && items.length > 0) || lines.length > 0) && (
        <div
          className={compact ? "px-3 py-1.5" : "px-3.5 py-2"}
          style={{ borderTop: `1px dashed color-mix(in srgb, ${WARN} 35%, transparent)` }}
        >
          {items && items.length > 0
            ? items.map((it, i) => (
                <div key={i} className="flex items-center justify-between gap-3 py-0.5">
                  <span className={`min-w-0 truncate text-[var(--text)] ${compact ? "text-xs" : "text-[13px]"}`}>
                    {it.label}
                  </span>
                  {it.amount != null && (
                    <span className={`flex-shrink-0 tabular-nums text-[var(--text-muted)] ${compact ? "text-xs" : "text-[13px]"}`}>
                      {fmt(it.amount)}
                    </span>
                  )}
                </div>
              ))
            : lines.map((l, i) => (
                <p key={i} className="py-0.5 text-[11px] italic text-[var(--text-muted)] leading-snug">
                  • {l}
                </p>
              ))}
        </div>
      )}
    </div>
  );
}

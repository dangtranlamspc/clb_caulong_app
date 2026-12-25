"use client";

import type { BetBreakdown } from "@/lib/bet-lines";
import { floatStyle } from "@/lib/card-float";

const fmt = (n: number) => Math.round(n ?? 0).toLocaleString("vi-VN") + "đ";

/** Thua = "Trả thêm 5.000đ", thắng = "Được giảm 5.000đ" (không dùng dấu +/−) */
const moneyText = (v: number) => `${v > 0 ? "Trả thêm" : "Được giảm"} ${fmt(Math.abs(v))}`;

/**
 * Khoản tiền độ của 1 người. Số tiền chỉ xuất hiện 1 lần:
 *  - 1 trận / chỉ có tổng: 1 dòng
 *  - nhiều trận: liệt kê từng trận, TỔNG ở dòng cuối
 * Admin có chi tiết từng trận; member chỉ có tổng.
 */
export default function BetCostBlock({
  total,
  detail,
  compact = false,
  className = "",
}: {
  total: number;
  detail?: BetBreakdown | null;
  compact?: boolean;
  className?: string;
}) {
  if (!total) return null;
  const lose = total > 0;
  const tone = lose ? "var(--danger)" : "var(--success)";
  const rows = detail?.rows ?? [];
  const matchName = (label: string) => label.split(" · ")[0];
  const pad = compact ? "px-3 py-2" : "px-3.5 py-2.5";
  const rowPad = compact ? "px-3 py-1" : "px-3.5 py-1.5";
  const txt = compact ? "text-xs" : "text-[13px]";

  // Nhiều trận
  if (rows.length > 1 && detail) {
    return (
      <div className={`overflow-hidden rounded-xl border ${className}`} style={floatStyle(tone)}>
        <div className={pad}>
          <p className={`font-bold text-[var(--text)] ${compact ? "text-[13px]" : "text-sm"}`}>🏸 Giao hữu</p>
          <p className="text-[11px] text-[var(--text-faint)]">
            Thắng {detail.won} · Thua {detail.lost} trận
          </p>
        </div>
        <div style={{ borderTop: `1px dashed color-mix(in srgb, ${tone} 30%, transparent)` }}>
          {rows.map((r, i) => (
            <div key={i} className={`flex items-center justify-between gap-3 ${rowPad}`}>
              <span className={`text-[var(--text)] ${txt}`}>{r.label.replace(" độ", "")}</span>
              <span
                className={`font-semibold tabular-nums ${txt}`}
                style={{ color: r.bet > 0 ? "var(--danger)" : "var(--success)" }}
              >
                {moneyText(r.bet)}
              </span>
            </div>
          ))}
        </div>
        <div
          className={`flex items-center justify-between gap-3 ${pad}`}
          style={{ borderTop: `1px solid color-mix(in srgb, ${tone} 30%, transparent)` }}
        >
          <span className={`font-bold text-[var(--text)] ${txt}`}>Tổng tiền giao hữu</span>
          <span className={`font-black tabular-nums ${compact ? "text-sm" : "text-base"}`} style={{ color: tone }}>
            {moneyText(total)}
          </span>
        </div>
      </div>
    );
  }

  // 1 trận hoặc chỉ có tổng
  return (
    <div className={`overflow-hidden rounded-xl border ${className}`} style={floatStyle(tone)}>
      <div className={`flex items-center justify-between gap-3 ${pad}`}>
        <p className={`min-w-0 font-bold text-[var(--text)] ${compact ? "text-[13px]" : "text-sm"}`}>
          🏸 {lose ? "Thua" : "Thắng"}
          {rows[0] && (
            <span className="ml-1.5 text-[11px] font-medium text-[var(--text-faint)]">
              {matchName(rows[0].label)}
            </span>
          )}
        </p>
        <span
          className={`flex-shrink-0 font-black tabular-nums ${compact ? "text-sm" : "text-base"}`}
          style={{ color: tone }}
        >
          {moneyText(total)}
        </span>
      </div>
    </div>
  );
}

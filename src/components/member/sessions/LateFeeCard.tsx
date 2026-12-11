"use client";

import { lateFeeOf } from "@/lib/late-fee";

const fmt = (n: number) =>
  Math.round(n ?? 0).toLocaleString("vi-VN") + "đ";

const NIGHT = "var(--purple, #8b5cf6)";
const SHUTTLE = "var(--warning, #f59e0b)";

type Props = {
  /** registration có late_court_amount / late_shuttle_amount */
  reg: any;
  /** Gọn hơn, dùng trong danh sách người tham gia */
  compact?: boolean;
  className?: string;
};

/** Khối hiển thị riêng tiền đánh sau 22h: tổng, tỷ lệ sân/cầu và từng khoản. */
export default function LateFeeCard({ reg, compact = false, className = "" }: Props) {
  const { court, shuttle, total } = lateFeeOf(reg);
  if (total <= 0) return null;

  const rows = [
    {
      key: "court",
      icon: "🏸",
      label: "Tiền sân sau 22h",
      hint: "tính riêng từng người",
      amount: court,
      color: NIGHT,
    },
    {
      key: "shuttle",
      icon: "🪶",
      label: "Tiền cầu sau 22h",
      hint: "chia đều cho người chơi muộn",
      amount: shuttle,
      color: SHUTTLE,
    },
  ].filter((r) => r.amount > 0);

  const pct = (n: number) => Math.round((n / total) * 100);

  return (
    <div
      className={`overflow-hidden rounded-xl border ${className}`}
      style={{
        borderColor: `color-mix(in srgb, ${NIGHT} 35%, transparent)`,
        background: `color-mix(in srgb, ${NIGHT} 8%, transparent)`,
      }}
    >
      {/* Header */}
      <div className={`flex items-center gap-2.5 ${compact ? "px-3 py-2" : "px-3.5 py-3"}`}>
        <span
          className={`flex flex-shrink-0 items-center justify-center rounded-full ${compact ? "h-7 w-7 text-sm" : "h-9 w-9 text-lg"}`}
          style={{ background: `color-mix(in srgb, ${NIGHT} 22%, transparent)` }}
        >
          🌙
        </span>
        <div className="min-w-0 flex-1">
          <p className={`font-bold text-[var(--text)] ${compact ? "text-[13px]" : "text-sm"}`}>
            Đánh sau 22h
          </p>
          {!compact && (
            <p className="text-[11px] text-[var(--text-faint)] leading-snug">
              Tính riêng, ngoài tiền sân + cầu thường
            </p>
          )}
        </div>
        <span
          className={`flex-shrink-0 font-black tabular-nums ${compact ? "text-sm" : "text-base"}`}
          style={{ color: NIGHT }}
        >
          +{fmt(total)}
        </span>
      </div>

      {/* Thanh tỷ lệ sân / cầu */}
      {rows.length > 1 && (
        <div className={compact ? "px-3 pb-2" : "px-3.5 pb-2.5"}>
          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
            {rows.map((r) => (
              <div
                key={r.key}
                style={{ width: `${pct(r.amount)}%`, background: r.color }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Chi tiết từng khoản */}
      <div
        className="divide-y"
        style={{
          borderTop: `1px dashed color-mix(in srgb, ${NIGHT} 30%, transparent)`,
        }}
      >
        {rows.map((r) => (
          <div
            key={r.key}
            className={`flex items-center gap-2.5 ${compact ? "px-3 py-1.5" : "px-3.5 py-2.5"}`}
            style={{ borderColor: `color-mix(in srgb, ${NIGHT} 15%, transparent)` }}
          >
            {rows.length > 1 && (
              <span
                className="h-2 w-2 flex-shrink-0 rounded-full"
                style={{ background: r.color }}
              />
            )}
            <div className="min-w-0 flex-1">
              <p className={`text-[var(--text)] ${compact ? "text-xs" : "text-[13px]"}`}>
                <span className="mr-1">{r.icon}</span>
                {r.label}
              </p>
              {!compact && (
                <p className="text-[11px] italic text-[var(--text-faint)]">{r.hint}</p>
              )}
            </div>
            <div className="flex-shrink-0 text-right">
              <p className={`font-semibold tabular-nums text-[var(--text)] ${compact ? "text-xs" : "text-sm"}`}>
                {fmt(r.amount)}
              </p>
              {rows.length > 1 && (
                <p className="text-[10px] tabular-nums text-[var(--text-faint)]">
                  {pct(r.amount)}%
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

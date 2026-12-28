"use client";

import type { ReactNode } from "react";
import type { BetBreakdown } from "@/lib/bet-lines";
import { floatStyle } from "@/lib/card-float";

/**
 * Chi phí của 1 người trong modal admin.
 * Quy tắc màu: mọi khung chung 1 tông; màu chỉ báo ý nghĩa của số tiền
 * (xanh lá = được giảm, đỏ = trả thêm, vàng = được hoàn).
 */

const fmt = (n: number) => Math.round(n ?? 0).toLocaleString("vi-VN") + "đ";
const betText = (v: number) => `${v > 0 ? "Trả thêm" : "Được giảm"} ${fmt(Math.abs(v))}`;
const betColor = (v: number) => (v > 0 ? "var(--danger)" : "var(--success)");

type Item = { label: string; amount: number | null };

function Card({ children, tone = "var(--primary)", strong = false }: { children: ReactNode; tone?: string; strong?: boolean }) {
  return (
    <div className="overflow-hidden rounded-xl border" style={floatStyle(tone, strong)}>
      {children}
    </div>
  );
}

/** Một khoản: tên bên trái, số tiền bên phải, các dòng con thụt vào bên dưới */
function Entry({ label, amount, items = [] }: { label: string; amount: number; items?: Item[] }) {
  return (
    <div className="py-2.5">
      <div className="flex items-baseline justify-between gap-3 text-sm text-[var(--text)]">
        <span>{label}</span>
        <span className="shrink-0 font-semibold tabular-nums">{fmt(amount)}</span>
      </div>
      {items.map((it, i) => (
        <div key={i} className="mt-1.5 flex items-baseline justify-between gap-3 pl-3 text-xs text-[var(--text-muted)]">
          <span className="min-w-0">{it.label}</span>
          {it.amount != null && <span className="shrink-0 tabular-nums">{fmt(it.amount)}</span>}
        </div>
      ))}
    </div>
  );
}

/** Dòng chốt ở chân khung */
function Foot({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[var(--border-strong)] bg-black/[0.04] px-3.5 py-3 dark:bg-white/[0.03]">
      <span className="text-sm font-bold text-[var(--text)]">{label}</span>
      <span className="shrink-0 text-base font-black tabular-nums text-[var(--text)]" style={color ? { color } : undefined}>
        {value}
      </span>
    </div>
  );
}

/** Khung giao hữu: từng trận + tổng. Dùng chung với modal giao dịch ví của member. */
export function GiaoHuuCard({ bet, detail }: { bet: number; detail?: BetBreakdown | null }) {
  if (!bet) return null;
  const rows = detail?.rows ?? [];
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3 px-3.5 pt-3">
        <span className="text-sm font-bold text-[var(--text)]">Giao hữu</span>
        {rows.length > 1 && detail && (
          <span className="text-xs text-[var(--text-muted)]">
            Thắng {detail.won}, thua {detail.lost}
          </span>
        )}
      </div>
      <div className="px-3.5 pb-2.5 pt-1.5">
        {rows.map((r, i) => (
          <div key={i} className="flex items-baseline justify-between gap-3 py-1 text-xs">
            <span className="min-w-0 text-[var(--text-muted)]">{r.label.replace(" độ", "")}</span>
            {/* 1 trận thì số tiền chỉ hiện ở dòng chốt */}
            {rows.length > 1 && <span className="shrink-0 tabular-nums text-[var(--text)]">{betText(r.bet)}</span>}
          </div>
        ))}
      </div>
      <Foot label="Tổng giao hữu" value={betText(bet)} color={betColor(bet)} />
    </Card>
  );
}

export default function CostBreakdown({
  base,
  late,
  otherFee,
  otherItems,
  total,
  bet,
  detail,
  surplus,
}: {
  base: number;
  late: { court: number; shuttle: number; total: number };
  otherFee: number;
  otherItems: Item[];
  /** tổng chi phí trước khi tính giao hữu */
  total: number;
  bet: number;
  detail?: BetBreakdown | null;
  surplus: { excess: number; refund: number; used: number; toWallet: boolean };
}) {
  const { excess, refund, used, toWallet } = surplus;
  const note = [
    used > 0 ? `${fmt(used)} đã trừ vào tiền gộp chung` : "",
    refund > 0 ? (toWallet ? `${fmt(refund)} đã vào ví` : `${fmt(refund)} cần trả khách`) : "",
    excess - used - refund > 0 ? `${fmt(excess - used - refund)} chưa hoàn` : "",
  ].filter(Boolean).join(" · ");

  return (
    <div className="space-y-3 pb-1">
      <Card>
        <div className="divide-y divide-[var(--border)] px-3.5">
          <Entry label="Tiền sân + cầu" amount={base} />
          {late.total > 0 && (
            <Entry
              label="Đánh thêm"
              amount={late.total}
              items={[
                { label: "Tiền sân", amount: late.court },
                { label: "Tiền cầu", amount: late.shuttle },
              ].filter((i) => i.amount > 0)}
            />
          )}
          {otherFee > 0 && <Entry label="Khoản khác" amount={otherFee} items={otherItems} />}
        </div>
        {bet !== 0 && <Foot label="Tổng chi phí" value={fmt(total)} />}
      </Card>

      <GiaoHuuCard bet={bet} detail={detail} />

      {excess > 0 && (
        <Card tone="var(--warning)" strong>
          <div className="flex items-center justify-between gap-3 px-3.5 py-3">
            <span className="min-w-0 text-sm font-bold text-[var(--text)]">
              Được hoàn lại
              {note && <span className="block text-[11px] font-medium text-[var(--text-muted)]">{note}</span>}
            </span>
            <span className="shrink-0 text-lg font-black tabular-nums" style={{ color: "var(--warning)" }}>
              {fmt(excess)}
            </span>
          </div>
        </Card>
      )}
    </div>
  );
}
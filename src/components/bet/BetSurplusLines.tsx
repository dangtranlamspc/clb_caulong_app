"use client";

import { floatStyle } from "@/lib/card-float";

const fmt = (n: number) => Math.round(n ?? 0).toLocaleString("vi-VN") + "đ";

function Line({ label, note, value, tone }: { label: string; note?: string; value: number; tone: string }) {
    return (
        <div className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5" style={floatStyle(tone)}>
            <span className="min-w-0 text-sm font-bold text-[var(--text)]">
                {label}
                {note && <span className="block text-[11px] font-medium text-[var(--text-faint)]">{note}</span>}
            </span>
            <span className="flex-shrink-0 text-base font-black tabular-nums" style={{ color: tone }}>{fmt(value)}</span>
        </div>
    );
}

/** Phần được hoàn lại khi tiền thắng độ lớn hơn chi phí buổi */
export default function BetSurplusLines({
    excess,
    refund,
    used,
    toWallet,
}: {
    excess: number;
    refund: number;
    used: number;
    toWallet: boolean;
}) {
    const note = [
        used > 0 ? `${fmt(used)} đã trừ vào tiền gộp chung` : "",
        refund > 0 ? (toWallet ? `${fmt(refund)} đã vào ví` : `${fmt(refund)} cần trả khách`) : "",
        excess - used - refund > 0 ? `${fmt(excess - used - refund)} chưa hoàn` : "",
    ].filter(Boolean).join(" · ");
    return (
        <>
            {excess > 0 && <Line label="Được hoàn lại" note={note} value={excess} tone="var(--warning)" />}
        </>
    );
}

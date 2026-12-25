"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";
import { walletApi, walletAdminApi } from "@/lib/api";
import { normalizeFee, lateFeeOf } from "@/lib/late-fee";

/** Giao dịch hoàn phần tiền thắng độ còn dư sau khi trừ chi phí buổi đánh */
export const isSessionRefundTx = (tx: any) => tx?.type === "refund" && tx.title === "Tiền thắng độ";

const money = (n: number) => new Intl.NumberFormat("vi-VN").format(Math.round(n ?? 0)) + "đ";

export type RefundTone = "green" | "red" | "amber" | "purple";
export type RefundRow = { label: string; value: string; tone?: RefundTone; bold?: boolean; note?: string };
export type RefundSection = { title: string; rows: RefundRow[] };

/** Nội dung chi tiết hoàn tiền, dùng chung cho modal giao dịch và ảnh "Xem bill". */
export function refundSections(bill: any, refunded: number): RefundSection[] {
  const costOf = (p: any) => {
    const fee: any = normalizeFee(p);
    const late = lateFeeOf(fee);
    return { fee, late, cost: fee.base_amount + late.total + fee.other_fee_amount };
  };
  const betRow = (label: string, v: number): RefundRow => ({
    label,
    value: `${v < 0 ? "+" : "−"}${money(Math.abs(v))}`,
    tone: v < 0 ? "green" : "red",
  });
  const costSection = (title: string, p: any, extra: RefundRow[] = []): RefundSection => {
    const { fee, late, cost } = costOf(p);
    const rows: RefundRow[] = [{ label: "Tiền sân + cầu", value: money(fee.base_amount) }];
    late.items.forEach((it) => rows.push({ label: it.label, value: money(it.amount), tone: "purple" }));
    if (fee.other_fee_amount > 0) {
      rows.push({ label: "Khoản khác", value: money(fee.other_fee_amount), tone: "amber", note: fee.other_fee_note ?? undefined });
    }
    rows.push(...extra, { label: "Tổng chi phí", value: money(cost), bold: true });
    return { title, rows };
  };

  const selfName = bill.name ?? "Thành viên";
  const companions: any[] = bill.companions ?? [];
  const usedForOwn = Math.min(costOf(bill).cost, Math.max(0, -bill.bet_adjustment));
  // phần thắng độ đã bù cho người thanh toán gộp cùng
  const usedForGroup = Math.max(0, bill.bet_won - usedForOwn - bill.bet_surplus);
  // tách theo từng người chỉ khi khớp số (nhóm có nhiều người thắng độ thì không chia được)
  const splitByPerson = companions.reduce((sum, c) => sum + c.covered, 0) === usedForGroup;

  const sections: RefundSection[] = [costSection(`Chi phí của ${selfName}`, bill)];
  companions.forEach((c) => {
    sections.push(
      costSection(
        `Chi phí của ${c.name ?? "người đi cùng"} (${c.is_guest ? "khách" : "đi cùng"})`,
        c,
        c.bet_adjustment !== 0
          ? [betRow(c.bet_adjustment > 0 ? "Thua độ (trả thêm)" : "Thắng độ (được giảm)", c.bet_adjustment)]
          : [],
      ),
    );
  });

  sections.push({
    title: `Tiền độ của ${selfName}`,
    rows: [
      ...(bill.bet_matches ?? []).map((m: any) =>
        betRow(`Trận ${String(m.index).padStart(2, "0")} · ${m.bet < 0 ? "Thắng" : "Thua"}`, m.bet),
      ),
      { label: "Tổng tiền thắng độ", value: money(bill.bet_won), tone: "green", bold: true },
    ],
  });

  const settle: RefundRow[] = [
    { label: "Tiền thắng độ", value: money(bill.bet_won) },
    { label: `Trừ chi phí ${selfName}`, value: `−${money(usedForOwn)}` },
  ];
  if (splitByPerson) {
    companions.forEach((c) =>
      settle.push({ label: `Trừ chi phí ${c.name ?? "người đi cùng"}`, value: `−${money(c.covered)}` }),
    );
  } else if (usedForGroup > 0) {
    settle.push({ label: "Trừ cho người đi cùng", value: `−${money(usedForGroup)}` });
  }
  if (bill.total > 0) settle.push({ label: "Còn phải trả", value: money(bill.total), tone: "red" });
  settle.push({ label: "Tiền thừa hoàn vào ví", value: money(refunded), tone: "green", bold: true });
  sections.push({ title: "Quyết toán", rows: settle });

  return sections;
}

const TONE_VAR: Record<RefundTone, string> = {
  green: "var(--success)",
  red: "var(--danger)",
  amber: "var(--warning)",
  purple: "var(--purple)",
};

function Line({ label, value, color, bold }: { label: string; value: string; color?: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 px-4 py-2.5 text-sm ${bold ? "font-bold" : ""}`}>
      <span className="text-[var(--text-muted)]">{label}</span>
      <span className="font-medium text-right flex-shrink-0" style={{ color: color ?? "var(--text)" }}>
        {value}
      </span>
    </div>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--border)] divide-y divide-[var(--border)] overflow-hidden">
      <p className="px-4 py-2 text-xs font-semibold text-[var(--text-faint)] bg-[var(--surface-muted)]">{title}</p>
      {children}
    </div>
  );
}

/** `adminUserId`: truyền khi xem ở trang admin. */
export default function SessionRefundDetail({
  tx,
  adminUserId,
  onBill,
}: {
  tx: any;
  adminUserId?: string;
  /** undefined = đang tải */
  onBill?: (bill: any) => void;
}) {
  const [bill, setBill] = useState<any>(tx.metadata?.session_bill ?? null);
  const [loading, setLoading] = useState(!tx.metadata?.session_bill?.companions);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const saved = tx.metadata?.session_bill ?? null;
    setBill(saved);
    if (saved?.companions) {
      setLoading(false);
      return;
    }
    let ignore = false;
    setLoading(true);
    setFailed(false);
    const request = adminUserId
      ? walletAdminApi.getSessionBill(adminUserId, tx.id)
      : walletApi.getSessionBill(tx.id);
    request
      .then(({ data }: any) => { if (!ignore) setBill(data?.bill ?? saved); })
      .catch(() => { if (!ignore) setFailed(true); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [tx.id, adminUserId]);

  useEffect(() => {
    onBill?.(loading ? undefined : bill);
  }, [bill, loading]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-6 text-[var(--text-faint)] text-sm gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Đang tải...
      </div>
    );
  }
  if (!bill) {
    return (
      <p className="text-sm text-[var(--text-faint)] text-center py-4">
        {failed ? "Không tải được chi tiết" : "Giao dịch này không còn lưu chi phí buổi đánh"}
      </p>
    );
  }

  return (
    <div>
      <p className="text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide mb-2">
        Chi tiết buổi đánh
      </p>
      <div className="space-y-3">
        <div className="flex justify-between gap-3 px-4 py-2.5 text-sm bg-[var(--primary-soft)] rounded-xl">
          <span className="text-[var(--text-muted)]">Buổi đánh</span>
          <div className="text-right">
            <p className="font-semibold text-[var(--primary)]">{bill.session_title}</p>
            {bill.scheduled_at && (
              <p className="text-[11px] text-[var(--text-faint)]">
                {format(new Date(bill.scheduled_at), "dd/MM/yyyy")}
              </p>
            )}
          </div>
        </div>

        {refundSections(bill, tx.amount).map((section, i) => (
          <Box key={i} title={section.title}>
            {section.rows.map((r, j) => (
              <div key={j}>
                <Line label={r.label} value={r.value} color={r.tone && TONE_VAR[r.tone]} bold={r.bold} />
                {r.note && (
                  <p className="px-4 pb-2 -mt-1.5 text-xs italic text-[var(--text-faint)] whitespace-pre-line">
                    {r.note}
                  </p>
                )}
              </div>
            ))}
          </Box>
        ))}
      </div>
    </div>
  );
}

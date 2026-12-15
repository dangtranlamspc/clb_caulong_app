/**
 * Tiền đánh sau 22h được backend lưu riêng trên registration:
 *   late_court_amount   – tiền sân sau 22h
 *   late_shuttle_amount – tiền cầu sau 22h (đã chia)
 */
export type LateFeeItem = { label: string; amount: number };

export function lateFeeOf(reg: any): {
  court: number;
  shuttle: number;
  total: number;
  items: LateFeeItem[];
} {
  const court = Math.max(0, Math.round(reg?.late_court_amount ?? 0));
  const shuttle = Math.max(0, Math.round(reg?.late_shuttle_amount ?? 0));
  const items: LateFeeItem[] = [];
  if (court > 0) items.push({ label: "Tiền sân đánh thêm", amount: court });
  if (shuttle > 0) items.push({ label: "Tiền cầu đánh thêm", amount: shuttle });
  return { court, shuttle, total: court + shuttle, items };
}

/** Tách một registration thành: khoản khác (+ghi chú) và phần sau 22h. */
export function splitFee(reg: any): {
  otherFee: number;
  otherLines: string[];
  lateItems: LateFeeItem[];
  lateTotal: number;
} {
  const late = lateFeeOf(reg);
  const note: string | null | undefined = reg?.other_fee_note;
  return {
    otherFee: reg?.other_fee_amount ?? 0,
    otherLines: note
      ? note.split("\n").map((l) => l.trim()).filter(Boolean)
      : [],
    lateItems: late.items,
    lateTotal: late.total,
  };
}

/**
 * Chuẩn hoá dữ liệu phí của một registration / snapshot giao dịch:
 * - Dữ liệu mới: đã có late_court_amount / late_shuttle_amount → giữ nguyên.
 * - Dữ liệu cũ (snapshot ví, đăng ký trước khi tách cột): sau 22h nằm trong other_fee_note
 *   dạng "75.000đ - Đánh sau 22h" → tách ra khỏi khoản khác.
 */
export function normalizeFee<T = any>(r: T): T {
  const x: any = r;
  if (!x) return r;
  if ((x.late_court_amount ?? 0) + (x.late_shuttle_amount ?? 0) > 0) return r;
  const note: string | undefined | null = x.other_fee_note;
  if (!note || !/sau\s*22h/i.test(note)) return r;

  let court = 0;
  let shuttle = 0;
  const rest: string[] = [];
  for (const raw of note.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^\s*([\d.,]+)\s*đ?\s*[-–]\s*(.+)$/);
    if (m && /sau\s*22h/i.test(m[2])) {
      const amt = Number(m[1].replace(/\D/g, ""));
      if (/cầu/i.test(m[2])) shuttle += amt;
      else court += amt;
    } else {
      rest.push(line);
    }
  }
  return {
    ...x,
    other_fee_amount: Math.max(0, (x.other_fee_amount ?? 0) - court - shuttle),
    other_fee_note: rest.length ? rest.join("\n") : null,
    late_court_amount: court,
    late_shuttle_amount: shuttle,
  };
}

/** HTML (inline style) của khối sau 22h, dùng cho biên lai chụp bằng html2canvas. */
export function lateBoxHtml(
  reg: any,
  fmtMoney: (n: number) => string,
  opts: { indent?: boolean } = {},
): string {
  const { court, shuttle, total } = lateFeeOf(reg);
  if (total <= 0) return "";
  const pad = opts.indent ? "0 16px 10px 28px" : "10px 16px";
  const row = (icon: string, label: string, amt: number) =>
    `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-size:12px;color:#4b5563;">
       <span>${icon} ${label}</span><span style="font-weight:600;color:#111827;">${fmtMoney(amt)}</span>
     </div>`;
  return `
    <div style="padding:${pad};${opts.indent ? "" : "border-top:1px solid #f3f4f6;"}">
      <div style="border:1px solid #ddd6fe;background:#f5f3ff;border-radius:10px;padding:8px 10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <span style="font-size:13px;font-weight:700;color:#6d28d9;">🌙 Đánh thêm</span>
          <span style="font-size:13px;font-weight:700;color:#6d28d9;">${fmtMoney(total)}</span>
        </div>
        ${court > 0 ? row("🏸", "Tiền sân đánh thêm", court) : ""}
        ${shuttle > 0 ? row("🪶", "Tiền cầu đánh thêm", shuttle) : ""}
      </div>
    </div>`;
}

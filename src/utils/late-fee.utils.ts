/**
 * Tiền đánh sau 22h được lưu riêng trên registrations:
 *   late_court_amount   – tiền sân sau 22h của riêng người đó
 *   late_shuttle_amount – phần tiền cầu sau 22h đã chia cho người đó
 * Không còn ghi vào other_fee_amount / other_fee_note.
 */
const vnd = (n: number) =>
    new Intl.NumberFormat("vi-VN").format(Math.round(n)) + "đ";

export function lateOf(row: any): { court: number; shuttle: number; total: number } {
    const court = Math.max(0, Math.round(row?.late_court_amount ?? 0));
    const shuttle = Math.max(0, Math.round(row?.late_shuttle_amount ?? 0));
    return { court, shuttle, total: court + shuttle };
}

export function lateNoteLines(row: any): string[] {
    const { court, shuttle } = lateOf(row);
    const lines: string[] = [];
    if (court > 0) lines.push(`${vnd(court)} - Đánh sau 22h`);
    if (shuttle > 0) lines.push(`${vnd(shuttle)} - Cầu sau 22h`);
    return lines;
}

/**
 * Gộp khoản khác + sau 22h thành một khoản duy nhất.
 * CHỈ dùng cho snapshot hiển thị cũ (email, metadata giao dịch ví, báo cáo chi phí),
 * không dùng để lưu vào bảng registrations.
 */
export function lumpOtherFee(row: any): { amount: number; note: string | null } {
    const late = lateOf(row);
    const note = [row?.other_fee_note?.trim(), ...lateNoteLines(row)]
        .filter(Boolean)
        .join("\n");
    return {
        amount: (row?.other_fee_amount ?? 0) + late.total,
        note: note || null,
    };
}
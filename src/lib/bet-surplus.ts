import { lateFeeOf } from "./late-fee";

/** Chi phí buổi của 1 người, chưa tính tiền độ */
export const costOf = (r: any): number =>
    (r.base_amount ?? r.amount_override ?? 0) + (r.other_fee_amount ?? 0) + lateFeeOf(r).total;

/** Tiền độ đầy đủ (bill chỉ lưu phần đã trừ vào chi phí, phần thắng dư nằm ở các trận) */
export function fullBetOf(r: any, lines?: { won: boolean; amount: number }[]): number {
    const used: number = r.bet_adjustment ?? 0;
    const real = lines?.reduce((n, l) => n + (l.won ? -l.amount : l.amount), 0);
    if (real != null && real < 0 && real <= used) return real;
    return used - (r.bet_surplus ?? 0);
}

/** Số đã được trừ nhờ tiền thừa của người gộp chung. group = host + người đi cùng */
export function offsetOf(r: any, group: any[]): number {
    if (r.amount_override == null || r.base_amount == null) return 0;
    const hasWinner = group.some((g) => (g.bet_surplus ?? 0) > 0 || (g.bet_adjustment ?? 0) < 0);
    if (!hasWinner) return 0;
    return Math.max(0, costOf(r) + (r.bet_adjustment ?? 0) - r.amount_override);
}

export function surplusInfo(r: any, group: any[], lines?: { won: boolean; amount: number }[]) {
    const bet = fullBetOf(r, lines);
    const excess = r.amount_override == null || bet >= 0 ? 0 : Math.max(0, -(costOf(r) + bet));
    const refund: number = r.bet_surplus ?? 0;
    const groupUsed = group.reduce((n, g) => n + offsetOf(g, group), 0);
    return { bet, excess, refund, used: Math.min(groupUsed, Math.max(0, excess - refund)) };
}

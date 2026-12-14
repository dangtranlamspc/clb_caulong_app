import type { SessionBet } from "@/lib/api";

/** Một trận độ của 1 người: thắng (được giảm) hay thua (trả thêm) */
export interface BetLine {
    index: number;
    won: boolean;
    amount: number;
}

export interface BetLineMaps {
    byId: Record<string, BetLine[]>;
    /** dự phòng cho bill cũ không lưu registration id của khách đi cùng */
    byName: Record<string, BetLine[]>;
}

const nameKey = (s?: string | null) => (s ?? "").trim().toLowerCase();

/** Gom các trận độ đã có kết quả theo từng người chơi (registration id + tên) */
export function buildBetLineMaps(bets: SessionBet[]): BetLineMaps {
    const byId: Record<string, BetLine[]> = {};
    const byName: Record<string, BetLine[]> = {};
    for (const b of bets) {
        if (b.status !== "finished" || !b.winner) continue;
        for (const side of ["A", "B"] as const) {
            const team = side === "A" ? b.team_a : b.team_b;
            for (const p of team) {
                const line: BetLine = {
                    index: b.index,
                    won: b.winner === side,
                    amount: b.stake_per_player,
                };
                (byId[p.id] ??= []).push(line);
                (byName[nameKey(p.full_name)] ??= []).push(line);
            }
        }
    }
    return { byId, byName };
}

export function pickBetLines(
    maps: BetLineMaps | null | undefined,
    regId?: string | null,
    name?: string | null,
): BetLine[] | undefined {
    if (!maps) return undefined;
    if (regId && maps.byId[regId]) return maps.byId[regId];
    const k = nameKey(name);
    return k ? maps.byName[k] : undefined;
}

export interface BetBreakdown {
    rows: { label: string; bet: number }[];
    won: number;
    lost: number;
    total: number;
}

/**
 * Chi tiết từng trận. Trả null nếu thiếu dữ liệu hoặc tổng các trận không khớp
 * số đã chốt vào bill (khi đó UI dùng 1 dòng tổng như cũ).
 */
export function betBreakdown(
    lines: BetLine[] | undefined,
    total: number,
): BetBreakdown | null {
    if (!total || !lines || lines.length === 0) return null;
    const sum = lines.reduce((n, l) => n + (l.won ? -l.amount : l.amount), 0);
    if (sum !== total) return null;
    const won = lines.filter((l) => l.won).length;
    return {
        rows: lines.map((l) => ({
            label: `Trận ${String(l.index).padStart(2, "0")} · ${l.won ? "Thắng độ" : "Thua độ"}`,
            bet: l.won ? -l.amount : l.amount,
        })),
        won,
        lost: lines.length - won,
        total,
    };
}

export const betSummaryNote = (b: BetBreakdown) =>
    `Thắng ${b.won} · Thua ${b.lost} trận${b.total > 0 ? " → trả thêm" : " → được giảm"}`;

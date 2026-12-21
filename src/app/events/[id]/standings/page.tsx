"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, Trophy } from "lucide-react";
import { activitiesApi } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { createPortal } from "react-dom";
import BackButton from "@/components/common/BackButton";
import HomeButton from "@/components/common/HomeButton";

const HIDE_SCROLLBAR_CLASS =
    "[&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]";

function computeStandings(teams: any[], rounds: any[], adjustments: any[] = []) {
    const statsMap = new Map<
        string,
        {
            id: string;
            name: string;
            played: number;
            wins: number;
            losses: number;
            pointsFor: number;
            pointsAgainst: number;
            adjustment: number;
        }
    >();

    for (const t of teams ?? []) {
        statsMap.set(t.id, {
            id: t.id,
            name: t.name,
            played: 0,
            wins: 0,
            losses: 0,
            pointsFor: 0,
            pointsAgainst: 0,
            adjustment: 0,
        });
    }

    for (const r of rounds ?? []) {
        for (const m of r.matches ?? []) {
            if (m.status !== "completed") continue;
            const t1 = statsMap.get(m.team1?.id);
            const t2 = statsMap.get(m.team2?.id);
            if (!t1 || !t2) continue;

            t1.played += 1;
            t2.played += 1;
            t1.pointsFor += m.team1_score ?? 0;
            t1.pointsAgainst += m.team2_score ?? 0;
            t2.pointsFor += m.team2_score ?? 0;
            t2.pointsAgainst += m.team1_score ?? 0;

            if (m.team1_score > m.team2_score) {
                t1.wins += 1;
                t2.losses += 1;
            } else if (m.team2_score > m.team1_score) {
                t2.wins += 1;
                t1.losses += 1;
            }
        }
    }

    for (const a of adjustments ?? []) {
        const s = statsMap.get(a.team_id);
        if (s) s.adjustment += a.delta;
    }

    return Array.from(statsMap.values())
        .map((t) => ({
            ...t,
            total: t.pointsFor + t.adjustment,
            diff: t.pointsFor - t.pointsAgainst,
        }))
        .sort((a, b) => {
            if (b.total !== a.total) return b.total - a.total;
            if (b.diff !== a.diff) return b.diff - a.diff;
            return b.wins - a.wins;
        });
}

const RANK_ROW_STYLE: Record<number, string> = {
    1: "border-[color-mix(in_srgb,var(--warning)_30%,transparent)] bg-[var(--warning-soft)]",
    2: "border-[var(--border)] bg-[var(--surface-muted)]",
    3: "border-[color-mix(in_srgb,var(--warning)_30%,transparent)] bg-[var(--warning-soft)]",
};

function RankBadge({ rank }: { rank: number }) {
    const topStyles: Record<number, string> = {
        1: "bg-amber-400 text-white",
        2: "bg-gray-300 text-white",
        3: "bg-orange-400 text-white",
    };
    return (
        <span
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${topStyles[rank] ?? "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                }`}
        >
            {rank}
        </span>
    );
}


function TeamStatsModal({
    team,
    rank,
    isMyTeam,
    rounds,
    playoffRoundNumber,
    onClose,
}: {
    team: any;
    rank: number;
    isMyTeam: boolean;
    rounds: any[];
    playoffRoundNumber: number | null;
    onClose: () => void;
}) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const raf = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    const handleClose = () => {
        setVisible(false);
        setTimeout(onClose, 180);
    };

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") handleClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, []);

    const sideColor = (a: number, b: number) =>
        a > b ? "text-[var(--success)]" : a < b ? "text-[var(--danger)]" : "text-[var(--text-muted)]";

    const teamMatches = useMemo(() => {
        const list: any[] = [];
        for (const r of rounds ?? []) {
            for (const m of r.matches ?? []) {
                if (m.status !== "completed") continue;
                const isT1 = m.team1?.id === team.id;
                const isT2 = m.team2?.id === team.id;
                if (!isT1 && !isT2) continue;

                const own = (isT1 ? m.team1_score : m.team2_score) ?? 0;
                const opp = (isT1 ? m.team2_score : m.team1_score) ?? 0;

                list.push({
                    id: m.id,
                    roundNumber: r.round_number,
                    isPlayoff: playoffRoundNumber != null && r.round_number === playoffRoundNumber,
                    opponentName: (isT1 ? m.team2?.name : m.team1?.name) ?? "—",
                    own,
                    opp,
                    result: own > opp ? "win" : own < opp ? "lose" : "draw",
                    contentScores: (m.content_scores ?? []).map((c: any) => ({
                        label: c.label,
                        own: (isT1 ? c.score1 : c.score2) ?? 0,
                        opp: (isT1 ? c.score2 : c.score1) ?? 0,
                    })),
                });
            }
        }
        return list.sort((a, b) => a.roundNumber - b.roundNumber);
    }, [rounds, team.id, playoffRoundNumber]);

    const rows = [
        { label: "Trận đã đấu", value: team.played, color: "text-[var(--text)]" },
        { label: "Thắng", value: team.wins, color: "text-[var(--success)]" },
        { label: "Thua", value: team.losses, color: "text-[var(--danger)]" },
        { label: "Điểm ghi được", value: team.pointsFor, color: "text-[var(--primary)]" },
        ...(team.adjustment !== 0
            ? [
                {
                    label: "Điều chỉnh",
                    value: team.adjustment > 0 ? `+${team.adjustment}` : team.adjustment,
                    color: team.adjustment > 0 ? "text-[var(--success)]" : "text-[var(--danger)]",
                },
            ]
            : []),
        { label: "Tổng điểm", value: team.total, color: "text-[var(--text)]" },
    ];

    return typeof document === "undefined"
        ? null
        : createPortal(
            <div
                className={`fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
                onMouseDown={(e) => {
                    if (e.target === e.currentTarget) handleClose();
                }}
            >
                <div
                    className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm md:max-w-5xl max-h-[88vh] overflow-hidden flex flex-col transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"
                        }`}
                >
                    <div className="px-5 pt-5 pb-4 md:pt-6 md:pb-5 text-center border-b border-[var(--border)] relative flex-shrink-0">
                        <button
                            onClick={handleClose}
                            className="absolute right-3 top-3 w-8 h-8 md:right-4 md:top-4 md:w-11 md:h-11 md:text-xl rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)]"
                        >
                            ✕
                        </button>
                        <div className="flex items-center justify-center gap-2 mb-1">
                            <span className="md:scale-125 md:mr-2">
                                <RankBadge rank={rank} />
                            </span>
                            <h3 className="font-black text-[var(--text)] text-lg md:text-3xl truncate">{team.name}</h3>
                        </div>
                        {isMyTeam && (
                            <span className="inline-block text-[10px] md:text-sm md:px-3 font-bold text-white bg-blue-600 px-1.5 py-0.5 rounded-full">
                                Đội bạn
                            </span>
                        )}
                    </div>

                    <div className={`flex-1 min-h-0 overflow-y-auto p-4 space-y-4 md:p-6 md:flex md:gap-6 md:space-y-0 md:overflow-hidden ${HIDE_SCROLLBAR_CLASS}`}>
                        <div className={`space-y-2 md:w-2/5 md:flex-shrink-0 md:min-h-0 md:overflow-y-auto ${HIDE_SCROLLBAR_CLASS}`}>
                            {rows.map((r) => (
                                <div
                                    key={r.label}
                                    className="flex items-center justify-between px-4 py-2.5 md:px-5 md:py-4 rounded-xl bg-[var(--surface-muted)]"
                                >
                                    <span className="text-sm md:text-lg text-[var(--text-muted)]">{r.label}</span>
                                    <span className={`text-base md:text-2xl font-bold tabular-nums ${r.color}`}>{r.value}</span>
                                </div>
                            ))}
                        </div>

                        <div className={`md:flex-1 md:min-w-0 md:min-h-0 md:overflow-y-auto ${HIDE_SCROLLBAR_CLASS}`}>
                            <p className="md:text-base text-xs font-bold text-[var(--text-muted)] uppercase tracking-wide mb-2 px-1">
                                Các trận đã đấu ({teamMatches.length})
                            </p>

                            {teamMatches.length === 0 ? (
                                <p className="text-xs text-[var(--text-faint)] text-center py-6 border border-dashed border-[var(--border)] rounded-xl">
                                    Chưa có trận nào hoàn thành
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {teamMatches.map((m) => (
                                        <div key={m.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 md:px-5 md:py-4 shadow-sm">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[10px] md:text-sm font-semibold text-[var(--text-faint)] uppercase">
                                                    {m.isPlayoff ? "Tranh hạng" : `Lượt ${m.roundNumber}`}
                                                </span>
                                                <span
                                                    className={`text-[10px] md:text-sm md:px-3 md:py-1 font-semibold px-2 py-0.5 rounded-full ${m.result === "win"
                                                        ? "bg-[var(--success-soft)] text-[var(--success)]"
                                                        : m.result === "lose"
                                                            ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                                                            : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                                                        }`}
                                                >
                                                    {m.result === "win" ? "Thắng" : m.result === "lose" ? "Thua" : "Hoà"}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between gap-3 mt-1.5">
                                                <p className="text-sm md:text-xl truncate min-w-0">
                                                    <span className="text-[var(--text-faint)]">vs </span>
                                                    <span className={`font-semibold ${sideColor(m.opp, m.own)}`}>
                                                        {m.opponentName}
                                                    </span>
                                                </p>
                                                <p className="text-lg md:text-3xl font-bold tabular-nums flex-shrink-0">
                                                    <span className={sideColor(m.own, m.opp)}>{m.own}</span>
                                                    <span className="text-[var(--text-faint)] mx-1">-</span>
                                                    <span className={sideColor(m.opp, m.own)}>{m.opp}</span>
                                                </p>
                                            </div>

                                            {m.contentScores.length > 0 && (
                                                <div className="flex flex-wrap gap-1 md:gap-2 mt-2 md:mt-3">
                                                    {m.contentScores.map((c: any, i: number) => (
                                                        <span
                                                            key={i}
                                                            className="inline-flex items-center gap-1 text-[10px] md:text-sm md:px-2.5 md:py-1 font-semibold px-1.5 py-0.5 rounded-md bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text-muted)]"
                                                        >
                                                            {c.label}
                                                            <span className="tabular-nums">
                                                                <span className={sideColor(c.own, c.opp)}>{c.own}</span>
                                                                <span className="text-[var(--text-faint)]">-</span>
                                                                <span className={sideColor(c.opp, c.own)}>{c.opp}</span>
                                                            </span>
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="px-5 pb-5 pt-3 border-t border-[var(--border)] flex-shrink-0">
                        <button
                            onClick={handleClose}
                            className="w-full py-2.5 md:py-3.5 rounded-xl border border-[var(--border)] text-sm md:text-lg font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            </div>,
            document.body,
        );
}

export default function TournamentStandingsPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id;
    const router = useRouter();

    const goToActivityEventsTab = () => {
        try {
            sessionStorage.setItem("activity:return-tab", "events");
        } catch { }
        router.push("/activity");
    };

    const [teams, setTeams] = useState<any[]>([]);
    const [rounds, setRounds] = useState<any[]>([]);
    const [myTeamId, setMyTeamId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [ended, setEnded] = useState(false);
    const [selectedTeam, setSelectedTeam] = useState<any>(null);
    const [playoffRoundNumber, setPlayoffRoundNumber] = useState<number | null>(null);
    const [adjustments, setAdjustments] = useState<any[]>([]);

    const load = useCallback(
        async (opts?: { silent?: boolean }) => {
            if (!id) return;
            const silent = opts?.silent ?? false;
            if (!silent) setLoading(true);
            try {
                const [{ data: act }, { data: teamsData }, { data: scheduleData }, { data: myStatus }, { data: adjData }] =
                    await Promise.all([
                        activitiesApi.get(id),
                        activitiesApi.getTournamentTeams(id),
                        activitiesApi.getTournamentSchedule(id),
                        activitiesApi.getMyStatus(id),
                        activitiesApi.getPointAdjustments(id),
                    ]);
                setTeams(teamsData.teams ?? []);
                setRounds(scheduleData.rounds ?? []);
                setMyTeamId(myStatus?.my_registration?.team?.id ?? null);
                setEnded(Boolean(act?.ended_at));
                setPlayoffRoundNumber(act?.detail?.rules?.playoff_round_number ?? null);
                setAdjustments(adjData.adjustments ?? []);
            } finally {
                if (!silent) setLoading(false);
            }
        },
        [id],
    );

    useEffect(() => {
        load();
    }, [load]);

    const loadRef = useRef(load);
    useEffect(() => {
        loadRef.current = load;
    }, [load]);

    useEffect(() => {
        if (!id) return;

        const channel = supabase
            .channel(`tournament-schedule:${id}`)
            .on("broadcast", { event: "schedule_changed" }, () => {
                loadRef.current({ silent: true });
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [id]);

    const standings = useMemo(
        () => computeStandings(teams, rounds, adjustments),
        [teams, rounds, adjustments],
    );

    const totalPlayed = useMemo(
        () => standings.reduce((s, t) => s + t.played, 0) / 2,
        [standings],
    );

    return (
        <div className={`min-h-screen bg-[var(--bg)] overflow-y-auto ${HIDE_SCROLLBAR_CLASS}`}>
            <div
                className="sticky top-0 z-30"
                style={{
                    background: "color-mix(in srgb, var(--surface) 85%, transparent)",
                    backdropFilter: "blur(12px)",
                    WebkitBackdropFilter: "blur(12px)",
                    borderBottom: "1px solid var(--border)",
                    paddingTop: "env(safe-area-inset-top)",
                }}
            >
                <div className="max-w-lg lg:max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
                    <BackButton onClick={() => router.back()} variant="icon" />
                    <h1 className="text-base font-bold text-[var(--text)] truncate flex-1">Bảng xếp hạng</h1>
                    <HomeButton onClick={goToActivityEventsTab} />
                </div>
            </div>

            <div className="max-w-lg lg:max-w-3xl mx-auto px-4 pt-4 pb-8">
                {loading ? (
                    <div className="flex items-center justify-center py-20 text-[var(--text-faint)] text-sm gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" /> Đang tải...
                    </div>
                ) : (
                    <>
                        <div className="flex items-center gap-2.5 mb-4">
                            <div
                                className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${ended ? "bg-[var(--surface-muted)]" : "bg-[var(--success-soft)]"
                                    }`}
                            >
                                <Trophy className={`h-4 w-4 ${ended ? "text-[var(--text-muted)]" : "text-[var(--success)]"}`} />
                            </div>
                            <p className="text-xs text-[var(--text-faint)]">
                                {totalPlayed > 0 ? `Đã tính ${totalPlayed} trận đấu` : "Chưa có trận nào hoàn thành"}
                            </p>
                        </div>

                        {standings.length === 0 ? (
                            <div className="bg-[var(--surface)] rounded-2xl py-16 text-center border border-dashed border-[var(--border)]">
                                <Trophy className="w-9 h-9 mx-auto text-[var(--text-faint)] mb-3" />
                                <p className="text-[var(--text-faint)] text-sm">Chưa có đội nào</p>
                            </div>
                        ) : (
                            <>
                                <div className="space-y-2.5">
                                    {standings.map((t, idx) => {
                                        const rank = idx + 1;
                                        const isMine = !!myTeamId && t.id === myTeamId;

                                        return (
                                            <button
                                                type="button"
                                                key={t.id}
                                                onClick={() => setSelectedTeam({ team: t, rank })}
                                                className={`w-full flex items-center gap-3 px-3.5 py-3.5 rounded-2xl border shadow-sm text-left cursor-pointer hover:shadow-md active:scale-[0.99] transition-all ${isMine
                                                    ? "border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--primary-soft)] ring-1 ring-[color-mix(in_srgb,var(--primary)_30%,transparent)]"
                                                    : RANK_ROW_STYLE[rank] ?? "border-[var(--border)] bg-[var(--surface)] hover:border-[color-mix(in_srgb,var(--primary)_30%,transparent)]"
                                                    }`}
                                            >
                                                <RankBadge rank={rank} />

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="flex items-center gap-1.5 min-w-0">
                                                            <p className="font-semibold text-[var(--text)] truncate">{t.name}</p>
                                                            {isMine && (
                                                                <span className="text-[10px] font-bold text-white bg-blue-600 px-1.5 py-0.5 rounded-full flex-shrink-0">
                                                                    Đội bạn
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="flex items-baseline gap-1.5 flex-shrink-0">
                                                            {t.adjustment !== 0 && (
                                                                <span
                                                                    className={`text-[11px] font-semibold ${t.adjustment > 0 ? "text-[var(--success)]" : "text-[var(--danger)]"
                                                                        }`}
                                                                >
                                                                    {t.adjustment > 0 ? "+" : ""}
                                                                    {t.adjustment}
                                                                </span>
                                                            )}
                                                            <span className="text-lg font-black text-[var(--primary)] tabular-nums">
                                                                {t.total}
                                                            </span>
                                                            <span className="text-[10px] text-[var(--text-faint)]">điểm</span>
                                                        </div>
                                                    </div>

                                                    <p className="text-[11px] text-[var(--text-faint)] mt-1">
                                                        {t.played} trận ·{" "}
                                                        <span className="text-[var(--success)] font-medium">{t.wins} thắng</span> ·{" "}
                                                        <span className="text-[var(--danger)] font-medium">{t.losses} thua</span>
                                                    </p>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </>
                )}
            </div>
            {selectedTeam && (
                <TeamStatsModal
                    team={selectedTeam.team}
                    rank={selectedTeam.rank}
                    isMyTeam={!!myTeamId && selectedTeam.team.id === myTeamId}
                    rounds={rounds}
                    playoffRoundNumber={playoffRoundNumber}
                    onClose={() => setSelectedTeam(null)}
                />
            )}
        </div>
    );
}
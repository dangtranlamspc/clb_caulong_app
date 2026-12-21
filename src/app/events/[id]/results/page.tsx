"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Clock, Trophy } from "lucide-react";
import { activitiesApi } from "@/lib/api";
import { CustomSelect, CustomSelectOption } from "@/components/admin/sessions/CustomSelect";
import BackButton from "@/components/common/BackButton";
import HomeButton from "@/components/common/HomeButton";

type Match = any;
type Round = { round_number: number; bye_team_name: string | null; matches: Match[] };

const BADGE_COLORS = [
    { bg: "bg-emerald-500" },
    { bg: "bg-sky-500" },
    { bg: "bg-indigo-500" },
    { bg: "bg-amber-500" },
    { bg: "bg-rose-500" },
    { bg: "bg-violet-500" },
    { bg: "bg-cyan-500" },
    { bg: "bg-orange-500" },
];

export default function TournamentResultsPage() {
    const router = useRouter();
    const params = useParams<{ id: string }>();
    const activityId = params.id;

    const goToActivityEventsTab = () => {
        try {
            sessionStorage.setItem("activity:return-tab", "events");
        } catch { }
        router.push("/activity");
    };

    const [rounds, setRounds] = useState<Round[]>([]);
    const [teams, setTeams] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState<"all" | "byTeam">("all");
    const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

    const [playoffRoundNumber, setPlayoffRoundNumber] = useState<number | null>(null);
    const [adjustments, setAdjustments] = useState<any[]>([]);

    useEffect(() => {
        let mounted = true;
        Promise.all([
            activitiesApi.getTournamentSchedule(activityId),
            activitiesApi.getTournamentTeams(activityId),
            activitiesApi.get(activityId),
            activitiesApi.getPointAdjustments(activityId),
        ])
            .then(([sch, tms, act, adj]) => {
                if (!mounted) return;
                const rs: Round[] = sch.data.rounds ?? [];
                setRounds(rs);
                const teamList = tms.data.teams ?? [];
                setTeams(teamList);
                if (teamList.length) setSelectedTeamId(teamList[0].id);

                const pr = act.data?.detail?.rules?.playoff_round_number;
                setPlayoffRoundNumber(pr != null ? Number(pr) : null);
                setAdjustments(adj.data.adjustments ?? []);
            })
            .finally(() => mounted && setLoading(false));
        return () => {
            mounted = false;
        };
    }, [activityId]);

    const teamMeta = useMemo(() => {
        const map = new Map<string, { number: number; color: string }>();
        teams.forEach((t, idx) => {
            map.set(t.id, {
                number: idx + 1,
                color: BADGE_COLORS[idx % BADGE_COLORS.length].bg,
            });
        });
        return map;
    }, [teams]);

    const playoffLabelByMatch = useMemo(() => {
        const labels = new Map<string, string>();
        if (playoffRoundNumber == null) return labels;

        const stats = new Map<
            string,
            { id: string; pointsFor: number; pointsAgainst: number; wins: number; adj: number }
        >();
        teams.forEach((t) =>
            stats.set(t.id, { id: t.id, pointsFor: 0, pointsAgainst: 0, wins: 0, adj: 0 }),
        );

        for (const r of rounds) {
            if (r.round_number >= playoffRoundNumber) continue;
            for (const m of r.matches ?? []) {
                if (m.status !== "completed") continue;
                const t1 = stats.get(m.team1?.id);
                const t2 = stats.get(m.team2?.id);
                if (!t1 || !t2) continue;
                const s1 = m.team1_score ?? 0;
                const s2 = m.team2_score ?? 0;
                t1.pointsFor += s1;
                t1.pointsAgainst += s2;
                t2.pointsFor += s2;
                t2.pointsAgainst += s1;
                if (s1 > s2) t1.wins += 1;
                else if (s2 > s1) t2.wins += 1;
            }
        }
        for (const a of adjustments) {
            const s = stats.get(a.team_id);
            if (s) s.adj += a.delta;
        }

        const ranked = [...stats.values()].sort((a, b) => {
            const ta = a.pointsFor + a.adj;
            const tb = b.pointsFor + b.adj;
            if (tb !== ta) return tb - ta;
            const da = a.pointsFor - a.pointsAgainst;
            const db = b.pointsFor - b.pointsAgainst;
            if (db !== da) return db - da;
            return b.wins - a.wins;
        });
        const [r1, r2, r3, r4] = ranked.map((s) => s.id);

        const playoffRound = rounds.find((r) => r.round_number === playoffRoundNumber);
        for (const m of playoffRound?.matches ?? []) {
            const ids = [m.team1?.id, m.team2?.id];
            if (ids.includes(r1) && ids.includes(r2)) labels.set(m.id, "Tranh hạng Nhất - Nhì");
            else if (ids.includes(r3) && ids.includes(r4)) labels.set(m.id, "Tranh hạng Ba - Tư");
            else labels.set(m.id, "Trận tranh hạng");
        }
        return labels;
    }, [rounds, teams, adjustments, playoffRoundNumber]);

    const formatDate = (iso?: string | null) => {
        if (!iso) return null;
        return new Date(iso).toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    };

    const roundDate = (round: Round) => {
        const withDate = (round.matches ?? []).find((m: any) => m.scheduled_at);
        return withDate ? formatDate(withDate.scheduled_at) : null;
    };

    const teamOptions: CustomSelectOption[] = useMemo(
        () =>
            teams.map((t) => ({
                value: t.id,
                label: t.name,
            })),
        [teams],
    );

    const filteredRounds = useMemo(() => {
        if (tab === "all" || !selectedTeamId) return rounds;
        return rounds
            .map((r) => ({
                ...r,
                matches: (r.matches ?? []).filter(
                    (m: any) => m.team1?.id === selectedTeamId || m.team2?.id === selectedTeamId,
                ),
            }))
            .filter((r) => r.matches.length > 0);
    }, [rounds, tab, selectedTeamId]);

    if (loading) {
        return (
            <div className="mx-auto w-full max-w-md md:max-w-3xl lg:max-w-6xl min-h-screen bg-[var(--surface)] p-4 md:bg-transparent">
                <div className="h-8 w-40 animate-pulse rounded-lg bg-[var(--surface-muted)]" />
                <div className="mt-4 h-10 animate-pulse rounded-full bg-[var(--surface-muted)]" />
                <div className="mt-4 h-64 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
            </div>
        );
    }

    return (
        <div className="results-page flex h-[100dvh] w-full flex-col bg-[var(--surface)] md:bg-[var(--bg)]">
            <div className="results-wide mx-auto w-full max-w-md md:max-w-3xl lg:max-w-6xl flex-shrink-0">
                <Header onBack={() => router.back()} onHome={goToActivityEventsTab} />

                {/* Tabs */}
                <div className="px-4 pt-1 md:mx-auto md:max-w-md">
                    <div className="relative flex rounded-2xl bg-[var(--surface-muted)] p-1">
                        {/* Nền xanh trượt sang tab đang chọn */}
                        <span
                            aria-hidden
                            className={`absolute bottom-1 left-1 top-1 w-[calc(50%-0.25rem)] rounded-xl bg-blue-600 shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none ${tab === "byTeam" ? "translate-x-full" : "translate-x-0"}`}
                        />
                        {([["all", "Tất cả lượt"], ["byTeam", "Theo đội"]] as const).map(([key, label]) => (
                            <button
                                key={key}
                                onClick={() => setTab(key)}
                                aria-pressed={tab === key}
                                className={`relative z-10 flex-1 rounded-xl py-2.5 text-sm font-bold transition-colors duration-300 ${tab === key
                                    ? "text-white"
                                    : "text-[var(--text-faint)] hover:text-[var(--text-muted)]"
                                    }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                {tab === "byTeam" && (
                    <div className="results-in relative z-20 mt-3 px-4 md:mx-auto md:max-w-md">
                        <div className="flex items-center gap-2">
                            {selectedTeamId && (
                                <span
                                    className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-black text-white ${teamMeta.get(selectedTeamId)?.color ?? "bg-gray-400"
                                        }`}
                                >
                                    {teamMeta.get(selectedTeamId)?.number}
                                </span>
                            )}
                            <div className="flex-1">
                                <CustomSelect
                                    value={selectedTeamId ?? ""}
                                    onChange={(val) => setSelectedTeamId(val)}
                                    options={teamOptions}
                                    placeholder="Chọn đội"
                                    triggerClassName="w-full flex items-center justify-between rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold text-[var(--text)] text-left"
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <style>{`
                @keyframes resultsIn {
                    from { opacity: 0; transform: translateY(12px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                .results-in { animation: resultsIn .35s ease-out both; }
                /* Tablet / iPad xoay ngang: tràn hai bên, chữ và thẻ lớn hơn */
                @media (orientation: landscape) and (min-width: 1000px) and (max-width: 1400px) {
                    .results-page .results-wide { max-width: none; }
                    .results-page .results-fill .results-card { min-height: calc((100dvh - 200px) / 2); }
                    .results-page .results-card h2 { font-size: 1.125rem; }
                    .results-page .results-matches { flex: 1; display: flex; flex-direction: column; }
                    .results-page .results-match { flex: 1; display: flex; flex-direction: column; justify-content: center; }
                    .results-page .results-name { font-size: 1.125rem; }
                    .results-page .results-badge { width: 2rem; height: 2rem; font-size: 0.875rem; }
                    .results-page .results-mid { width: 6.5rem; }
                    .results-page .results-bye { font-size: 1.125rem; }
                    .results-page .results-score { font-size: 1.375rem; padding: 0.5rem 0.75rem; }
                    .results-page .results-tick { width: 1.75rem; height: 1.75rem; right: 0.75rem; top: 0.75rem; }
                }
                /* Tablet / iPad xoay đứng: chỉ 2 cột */
                @media (orientation: portrait) and (min-width: 768px) {
                    .results-page .grid.results-wide { grid-template-columns: repeat(2, minmax(0, 1fr)); }
                }
                /* Xoay đứng: chữ, số và thẻ to hơn cho dễ nhìn */
                @media (orientation: portrait) and (min-width: 768px) {
                    .results-page .results-fill .results-card { min-height: calc((100dvh - 220px) / 3); }
                    .results-page .results-card h2 { font-size: 1.25rem; }
                    .results-page .results-matches { flex: 1; display: flex; flex-direction: column; }
                    .results-page .results-match { flex: 1; display: flex; flex-direction: column; justify-content: center; padding-top: 1.75rem; padding-bottom: 1rem; }
                    .results-page .results-match .pr-6 { padding-right: 0; }
                    .results-page .results-name { font-size: 1.125rem; }
                    .results-page .results-badge { width: 2rem; height: 2rem; font-size: 0.875rem; }
                    .results-page .results-mid { width: 6rem; }
                    .results-page .results-score { font-size: 1.375rem; padding: 0.5rem 0.625rem; }
                    .results-page .results-tick { width: 1.5rem; height: 1.5rem; }
                    .results-page .results-bye { font-size: 1.125rem; }
                }
                /* iPad lớn xoay đứng còn rộng nên tăng thêm một nấc */
                @media (orientation: portrait) and (min-width: 960px) {
                    .results-page .results-card h2 { font-size: 1.5rem; }
                    .results-page .results-name { font-size: 1.375rem; }
                    .results-page .results-badge { width: 2.5rem; height: 2.5rem; font-size: 1.125rem; }
                    .results-page .results-mid { width: 8rem; }
                    .results-page .results-score { font-size: 1.75rem; }
                    .results-page .results-tick { width: 1.75rem; height: 1.75rem; }
                    .results-page .results-bye { font-size: 1.25rem; }
                }
                @media (prefers-reduced-motion: reduce) {
                    .results-in { animation: none; }
                }
            `}</style>

            <div className="min-h-0 flex-1 overflow-y-auto pb-10 pt-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                <div
                    key={tab === "all" ? "all" : `team-${selectedTeamId}`}
                    className={`results-wide ${tab === "all" ? "results-fill" : ""} mx-auto w-full max-w-md md:max-w-3xl lg:max-w-6xl grid gap-6 px-4 md:grid-cols-2 md:gap-4 lg:grid-cols-3`}>
                    {filteredRounds.map((round, index) => {
                        const date = roundDate(round);
                        const isPlayoff =
                            playoffRoundNumber != null && round.round_number === playoffRoundNumber;

                        const matches = isPlayoff
                            ? [...round.matches].sort((a: any, b: any) => {
                                const order = (m: any) =>
                                    playoffLabelByMatch.get(m.id)?.includes("Nhất") ? 0 : 1;
                                return order(a) - order(b);
                            })
                            : round.matches;

                        const doneCount = matches.filter((m: any) => m.status === "completed").length;
                        const allDone = doneCount === matches.length && matches.length > 0;

                        return (
                            <section
                                key={round.round_number}
                                style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
                                className={`results-card results-in flex flex-col overflow-hidden rounded-2xl border shadow-sm ${isPlayoff ? "md:col-span-full border-[color-mix(in_srgb,var(--warning)_30%,transparent)] bg-[var(--warning-soft)]" : "border-[var(--border)] bg-[var(--surface)]"
                                    }`}
                            >
                                <div
                                    className={`flex items-center justify-between gap-2 px-4 py-2.5 ${isPlayoff
                                        ? "bg-gradient-to-r from-amber-400 to-orange-500"
                                        : "bg-[var(--surface-muted)] border-b border-[var(--border)]"
                                        }`}
                                >
                                    <div className="flex min-w-0 items-center gap-2">
                                        {isPlayoff ? (
                                            <Trophy className="h-4 w-4 flex-shrink-0 text-white" />
                                        ) : (
                                            <span className="flex h-6 min-w-[24px] flex-shrink-0 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-black text-white">
                                                {round.round_number}
                                            </span>
                                        )}
                                        <h2
                                            className={`truncate text-sm font-black ${isPlayoff ? "text-white" : "text-[var(--text)]"
                                                }`}
                                        >
                                            {isPlayoff ? "Tranh hạng" : `Lượt ${round.round_number}`}
                                        </h2>
                                    </div>

                                    <div className="flex flex-shrink-0 items-center gap-2">
                                        {date && (
                                            <span
                                                className={`text-[11px] font-semibold ${isPlayoff ? "text-white/90" : "text-[var(--text-faint)]"
                                                    }`}
                                            >
                                                {date}
                                            </span>
                                        )}
                                        <span
                                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isPlayoff
                                                ? "bg-[color-mix(in_srgb,var(--surface)_25%,transparent)] text-white"
                                                : allDone
                                                    ? "bg-[var(--success-soft)] text-[var(--success)]"
                                                    : "bg-[var(--warning-soft)] text-[var(--warning)]"
                                                }`}
                                        >
                                            {doneCount}/{matches.length} trận
                                        </span>
                                    </div>
                                </div>

                                <div
                                    className={`results-matches divide-y divide-[var(--border)] ${isPlayoff ? "md:grid md:grid-cols-2 md:divide-x md:divide-y-0" : ""}`}
                                >
                                    {matches.map((m: any) => (
                                        <MatchRow
                                            key={m.id}
                                            match={m}
                                            teamMeta={teamMeta}
                                            label={isPlayoff ? playoffLabelByMatch.get(m.id) : undefined}
                                        />
                                    ))}
                                </div>

                                {round.bye_team_name && !isPlayoff && (
                                    <p className="results-bye mt-auto border-t border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--text-muted)]">
                                        Nghỉ: <span className="font-extrabold text-[var(--text)]">{round.bye_team_name}</span>
                                    </p>
                                )}
                            </section>
                        );
                    })}

                    {filteredRounds.length === 0 && (
                        <div className="col-span-full py-10 text-center text-sm text-[var(--text-faint)]">
                            Chưa có kết quả thi đấu
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function TeamBadge({ meta }: { meta?: { number: number; color: string } }) {
    return (
        <span
            className={`results-badge flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-black text-white ${meta?.color ?? "bg-gray-400"
                }`}
        >
            {meta?.number ?? ""}
        </span>
    );
}

function MatchRow({
    match,
    teamMeta,
    label,
}: {
    match: any;
    teamMeta: Map<string, { number: number; color: string }>;
    label?: string;
}) {
    const completed = match.status === "completed";
    const ongoing = match.status === "ongoing";
    const s1 = match.team1_score ?? 0;
    const s2 = match.team2_score ?? 0;
    const team1Won = completed && s1 > s2;
    const team2Won = completed && s2 > s1;

    const nameCls = (won: boolean, lost: boolean) =>
        `results-name truncate text-sm ${won
            ? "font-black text-[var(--success)]"
            : lost
                ? "font-semibold text-[var(--text-faint)]"
                : "font-bold text-[var(--text)]"
        }`;

    const scoreCls = (won: boolean, lost: boolean) =>
        won ? "text-[var(--success)]" : lost ? "text-[var(--danger)]" : "text-[var(--text)]";

    return (
        <div className="results-match relative px-3 py-3">
            {completed && (
                <CheckCircle2
                    aria-label="Đã đấu xong"
                    className="results-tick absolute right-2 top-2 h-5 w-5 text-[var(--success)]"
                />
            )}
            {label && (
                <p className="mb-2 text-center">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warning-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--warning)]">
                        <Trophy className="h-3 w-3" />
                        {label}
                    </span>
                </p>
            )}

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div className="flex min-w-0 items-center justify-end gap-2">
                    <span className={nameCls(team1Won, team2Won)}>{match.team1?.name ?? "—"}</span>
                    <TeamBadge meta={teamMeta.get(match.team1?.id)} />
                </div>

                <div className="results-mid flex w-[76px] flex-col items-center gap-0.5">
                    {completed ? (
                        <div className="results-score flex items-center justify-center gap-1.5 rounded-xl bg-[var(--surface-muted)] px-3 py-1 text-base font-black tabular-nums ring-1 ring-[var(--border)]">
                            <span className={scoreCls(team1Won, team2Won)}>{s1}</span>
                            <span className="text-[var(--text-faint)]">-</span>
                            <span className={scoreCls(team2Won, team1Won)}>{s2}</span>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center rounded-xl bg-[var(--surface-muted)] px-3 py-1 text-xs font-black tracking-widest text-[var(--text-faint)] ring-1 ring-[var(--border)]">
                            VS
                        </div>
                    )}

                    {completed ? null : ongoing ? (
                        <span className="text-[10px] font-bold text-[var(--warning)] animate-pulse">
                            Đang đấu
                        </span>
                    ) : (
                        <span className="flex items-center gap-0.5 text-[10px] font-medium text-[var(--text-faint)]">
                            <Clock className="h-3 w-3" /> Chưa đấu
                        </span>
                    )}
                </div>

                <div className={`flex min-w-0 items-center gap-2 ${completed ? "pr-6" : ""}`}>
                    <TeamBadge meta={teamMeta.get(match.team2?.id)} />
                    <span className={nameCls(team2Won, team1Won)}>{match.team2?.name ?? "—"}</span>
                </div>
            </div>
        </div>
    );
}

function Header({ onBack, onHome }: { onBack: () => void; onHome: () => void }) {
    return (
        <div className="flex items-center gap-2 bg-[var(--surface)] px-3 pb-2 pt-3 md:bg-transparent md:px-4">
            <BackButton
                onClick={onBack}
                aria-label="Quay lại"
                variant="icon"
                className="md:h-12 md:w-12 md:[&>svg]:h-6 md:[&>svg]:w-6"
            />
            <h1 className="flex-1 truncate text-lg font-black text-[var(--text)] md:text-3xl">Kết quả giải đấu</h1>
            <HomeButton onClick={onHome} className="md:h-12 md:px-5 md:text-base" />
        </div>
    );
}
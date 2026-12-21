"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { CalendarDays, MapPin } from "lucide-react";
import { activitiesApi } from "@/lib/api";

import { TournamentHeroCard } from "./TournamentHeroCard";
import { ShirtOrderSection } from "./shirt-order/ShirtOrderSection";
import { TournamentSection } from "./tournament/TournamentSection";
import { OfflineEventSection } from "./OfflineEventSection";
import { PollSection } from "./PollSection";
import { BirthdaySection } from "./BirthdaySection";
import { TYPE_META } from "@/constants/constants";
import { supabase } from "@/lib/supabase";
import { TournamentLiveHub } from "./tournament/TournamentLiveHub";
import BackButton from "@/components/common/BackButton";

export default function EventsDetailPage() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const [activity, setActivity] = useState<any>(null);
    const [myStatus, setMyStatus] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const fetchAll = async () => {
        try {
            const [{ data: a }, { data: s }] = await Promise.all([
                activitiesApi.get(id),
                activitiesApi.getMyStatus(id),
            ]);
            setActivity(a);
            setMyStatus(s);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAll();
    }, [id]);

    useEffect(() => {
        if (!id) return;

        const channel = supabase
            .channel(`event-detail:${id}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "tournament_registrations",
                    filter: `activity_id=eq.${id}`,
                },
                () => fetchAll(),
            )
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "activities",
                    filter: `id=eq.${id}`,
                },
                () => fetchAll(),
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [id]);

    const handleBack = () => {
        sessionStorage.setItem("activity:return-tab", "events");
        router.push("/activity");
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[var(--bg)]">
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
                        <BackButton onClick={handleBack} variant="icon" />
                        <div className="h-5 bg-[var(--border-strong)] rounded w-40 animate-pulse" />
                    </div>
                </div>

                <div className="max-w-lg lg:max-w-3xl mx-auto px-4 pt-4 pb-8 space-y-4">
                    <div className="bg-[var(--surface)] rounded-2xl h-40 animate-pulse" />
                    <div className="bg-[var(--surface)] rounded-2xl h-56 animate-pulse" />
                </div>
            </div>
        );
    }
    if (!activity) return null;

    const meta = TYPE_META[activity.type];
    const Icon = meta?.icon ?? CalendarDays;

    return (
        <div className="min-h-screen bg-[var(--bg)] pb-[calc(env(safe-area-inset-bottom)+32px)]">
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
                <style>{`
                /* Chỉ mobile và thiết bị cảm ứng (iPad, tablet); desktop dùng chuột giữ nguyên */
                @media (max-width: 699px), (pointer: coarse) { .tn-head.tn-head { max-width: none; margin: 0; zoom: 1.15; } }
                @media (pointer: coarse) and (min-width: 700px) and (min-height: 600px) { .tn-head.tn-head { zoom: 1.4; } }
                `}</style>
                <div className={`px-4 h-14 flex items-center gap-3 ${activity.type === "tournament" ? "tn-head max-w-lg lg:max-w-3xl mx-auto" : "max-w-lg lg:max-w-3xl mx-auto"}`}>
                    <BackButton onClick={handleBack} variant="icon" />
                    <h1 className={`text-base font-bold text-[var(--text)] truncate ${activity.type === "tournament" ? "min-w-0" : "flex-1"}`}>{activity.title}</h1>
                    {activity.type === "shirt_order" && (
                        <div
                            id="shirt-cart-slot-desktop"
                            className="hidden lg:flex items-center flex-shrink-0"
                        />
                    )}
                </div>
            </div>

            <div className="max-w-lg lg:max-w-3xl mx-auto px-4 pt-4 space-y-4">
                {activity.type === "tournament" ? (
                    <TournamentHeroCard activity={activity} />
                ) : (
                    <div className="bg-[var(--surface)] rounded-2xl p-5 shadow-sm space-y-3">
                        <div className="flex items-center gap-3">
                            <div className="w-14 h-14 rounded-2xl bg-[var(--primary-soft)] flex items-center justify-center text-3xl flex-shrink-0 overflow-hidden">
                                {activity.cover_image_url ? (
                                    <img src={activity.cover_image_url} className="w-full h-full object-cover" />
                                ) : (
                                    (activity.emoji ?? "📌")
                                )}
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs text-[var(--text-faint)] flex items-center gap-1">
                                    <Icon className="w-3 h-3" /> {meta?.label}
                                </p>
                                <p className="font-bold text-[var(--text)] truncate">{activity.title}</p>
                            </div>
                        </div>

                        <div className="space-y-1.5 text-sm text-[var(--text-muted)] border-t border-[var(--border)] pt-3">
                            {(activity.event_date || activity.deadline) && (
                                <div className="flex items-center gap-2">
                                    <CalendarDays className="w-3.5 h-3.5 text-[var(--text-faint)] flex-shrink-0" />
                                    <span>
                                        {activity.deadline ? "Deadline: " : "Ngày diễn ra: "}
                                        {format(
                                            new Date(activity.deadline ?? activity.event_date),
                                            "EEEE, dd/MM/yyyy HH:mm",
                                            { locale: vi },
                                        )}
                                    </span>
                                </div>
                            )}
                            {activity.location && (
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-3.5 h-3.5 text-[var(--text-faint)] flex-shrink-0" />
                                    <span>{activity.location}</span>
                                </div>
                            )}
                        </div>

                        {activity.description && (
                            <p className="text-sm text-[var(--text-muted)] border-t border-[var(--border)] pt-3 whitespace-pre-line">
                                {activity.description}
                            </p>
                        )}
                    </div>
                )}

                {activity.type === "shirt_order" && (
                    <ShirtOrderSection activity={activity} myStatus={myStatus} onChanged={fetchAll} />
                )}
                {activity.type === "tournament" && (
                    activity.started_at && myStatus?.my_registration ? (
                        <TournamentLiveHub activity={activity} myStatus={myStatus} />
                    ) : (
                        <TournamentSection activity={activity} myStatus={myStatus} onChanged={fetchAll} />
                    )
                )}
                {activity.type === "offline_event" && (
                    <OfflineEventSection activity={activity} myStatus={myStatus} onChanged={fetchAll} />
                )}
                {activity.type === "poll" && (
                    <PollSection activity={activity} myStatus={myStatus} onChanged={fetchAll} />
                )}
                {activity.type === "birthday" && <BirthdaySection myStatus={myStatus} />}
            </div>
        </div>
    );
}
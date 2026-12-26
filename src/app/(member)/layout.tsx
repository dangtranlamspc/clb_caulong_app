"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "../../store/auth.store";
import { useNavLoadingStore } from "@/store/nav-loading.store";
import { authApi, sessionsApi } from "../../lib/api";
import {
    BirthdayModal,
    useBirthdayGreeting,
} from "../../components/member/modals/BirthdayModal";
import { MatchResultModal } from "../../components/member/matches/MatchResultModal";
import { ChallengeModal } from "../../components/member/matches/ChallengeModal";
import { useMatchResultNotification } from "../../hooks/useMatchResultNotification";
import { useChallengeNotification } from "../../hooks/useChallengeNotification";
import {
    Home,
    CalendarDays,
    Trophy,
    UserCircle2,
    LogOut,
    BadgePercent,
    Wallet,
    Menu,
} from "lucide-react";
import { useTeamInviteNotification } from "@/hooks/useTeamInviteNotification";
import { TeamInviteModal } from "@/components/member/matches/TeamInviteModal";
import { NotificationBell } from "@/components/member/noti/NotificationBell";
import { useNotificationsRealtimeStore } from "@/store/notifications-realtime.store";
import { AdminMenuDrawer } from "@/components/admin/AdminMenuDrawer";
import { supabase } from "@/lib/supabase";
import { FeedbackWidget } from "@/components/member/feedback/FeedBackChats";
import { NavLoadingOverlay } from "@/components/common/NavLoadingOverlay";
import { ThemeSwitch } from "@/components/common/ThemeSwitch";

const NAV_ITEMS = [
    { href: "/home", icon: Home, label: "Trang chủ" },
    { href: "/activity", icon: CalendarDays, label: "Hoạt động" },
    { href: "/wallet", icon: Wallet, label: "Ví" },
    { href: "/cost", icon: BadgePercent, label: "Chi phí" },
    { href: "/leaderboard", icon: Trophy, label: "Xếp hạng" },
    { href: "/profile", icon: UserCircle2, label: "Hồ sơ" },
];

function BadmintonLogo({ size = 26 }: { size?: number }) {
    return (
        <img
            src="https://res.cloudinary.com/ds6mtnyyk/image/upload/v1783494767/LOGO_TEAM_BNB_WHITE_hs59vg.png"
            width={size}
            height={size}
            alt="BNB Badminton Club"
            style={{ objectFit: "contain" }}
        />
    );
}

function UserAvatar({
    fullName,
    avatarUrl,
}: {
    fullName?: string;
    avatarUrl?: string | null;
}) {
    const initials = fullName
        ? fullName
            .trim()
            .split(" ")
            .slice(-2)
            .map((w) => w[0])
            .join("")
            .toUpperCase()
        : "?";

    if (avatarUrl) {
        return (
            <img
                src={avatarUrl}
                alt={fullName}
                className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                style={{ border: "1.5px solid rgba(255,255,255,0.25)" }}
            />
        );
    }

    return (
        <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 select-none"
            style={{
                background: "linear-gradient(135deg, #6366f1, #06b6d4)",
                border: "1.5px solid rgba(255,255,255,0.25)",
            }}
        >
            {initials}
        </div>
    );
}

function BottomNav({
    pathname,
    showActivityDot,
}: {
    pathname: string;
    showActivityDot: boolean;
}) {
    const activeIndex = NAV_ITEMS.findIndex(({ href }) =>
        href === "/profile" ? pathname === "/profile" : pathname.startsWith(href),
    );
    const count = NAV_ITEMS.length;
    const hasActive = activeIndex >= 0;

    // Tab đang chọn mở rộng (icon + nhãn), các tab còn lại thu còn icon (giống bnb_app).
    const slot = `clamp(34px, (100% - 100px) / ${count - 1}, 46px)`;
    const activeWidth = `calc(100% - ${count - 1} * ${slot})`;
    const evenWidth = `calc(100% / ${count})`;
    const ease = "duration-[380ms] ease-[cubic-bezier(0.215,0.61,0.355,1)] motion-reduce:transition-none";

    return (
        <nav
            aria-label="Điều hướng chính"
            className="fixed bottom-0 left-0 right-0 z-40 flex justify-center px-4"
            style={{ paddingBottom: "var(--nav-bottom-gap)" }}
        >
            <div
                className="w-full max-w-lg px-[6px]"
                style={{
                    height: 62,
                    borderRadius: 31,
                    background: "var(--nav-bg)",
                    border: "1px solid var(--nav-border)",
                    boxShadow: "var(--nav-shadow)",
                }}
            >
                <div className="relative flex h-full items-stretch">
                    {/* Viên chỉ báo: trượt + giãn theo tab đang chọn */}
                    <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute bottom-[6px] top-[6px] rounded-full transition-[left,width,opacity] ${ease}`}
                        style={{
                            left: `calc(${Math.max(activeIndex, 0)} * ${slot})`,
                            width: activeWidth,
                            opacity: hasActive ? 1 : 0,
                            background: "var(--nav-icon-active-bg)",
                            border: "1px solid color-mix(in srgb, var(--nav-icon-active) 28%, transparent)",
                            boxShadow: "0 4px 16px color-mix(in srgb, var(--nav-icon-active) 30%, transparent)",
                        }}
                    />

                    {NAV_ITEMS.map(({ href, icon: Icon, label }, i) => {
                        const isActive = i === activeIndex;
                        const showDot = href === "/activity" && showActivityDot;

                        return (
                            <Link
                                key={href}
                                href={href}
                                aria-label={label}
                                aria-current={isActive ? "page" : undefined}
                                className={`relative z-10 flex min-w-0 shrink-0 grow-0 items-center justify-center transition-[flex-basis,transform] active:scale-[0.88] ${ease}`}
                                style={{ flexBasis: !hasActive ? evenWidth : isActive ? activeWidth : slot }}
                            >
                                <span className="relative flex h-[22px] w-[22px] shrink-0 items-center justify-center">
                                    <Icon
                                        style={{
                                            width: 22,
                                            height: 22,
                                            color: isActive ? "var(--nav-icon-active)" : "var(--nav-icon)",
                                            transition: "color 0.26s ease",
                                        }}
                                    />
                                    {showDot && (
                                        <span className="absolute flex" style={{ top: -3, right: -4, width: 10, height: 10 }}>
                                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75 motion-reduce:animate-none" />
                                            <span
                                                className="relative inline-flex rounded-full bg-red-500"
                                                style={{ width: 10, height: 10, border: "2px solid var(--nav-dot-border)" }}
                                            />
                                        </span>
                                    )}
                                </span>

                                {/* Nhãn chỉ hiện ở tab đang chọn: mở dần theo chiều ngang + mờ vào */}
                                <span
                                    aria-hidden="true"
                                    className={`grid transition-[grid-template-columns,opacity] ${ease}`}
                                    style={{
                                        gridTemplateColumns: isActive ? "1fr" : "0fr",
                                        opacity: isActive ? 1 : 0,
                                    }}
                                >
                                    <span className="min-w-0 overflow-hidden whitespace-nowrap">
                                        <span
                                            className="block pl-[7px] pr-[2px] font-bold"
                                            style={{
                                                fontSize: 12.5,
                                                lineHeight: 1.1,
                                                letterSpacing: "-0.1px",
                                                color: "var(--nav-label-active)",
                                            }}
                                        >
                                            {label}
                                        </span>
                                    </span>
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </nav>
    );
}

export default function MemberLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const { isAuthenticated, logout, user } = useAuthStore();
    const [mounted, setMounted] = useState(false);
    const [showLoading, setShowLoading] = useState(true);
    const [adminDrawerOpen, setAdminDrawerOpen] = useState(false);
    const [hasPendingPayment, setHasPendingPayment] = useState(false);
    const pendingSeqRef = useRef(0);
    const pendingDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isAdmin = user?.role === "admin";

    const [isPending, startTransition] = useTransition();
    const startNavLoading = useNavLoadingStore((s) => s.start);
    const stopNavLoading = useNavLoadingStore((s) => s.stop);
    const navLoadingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!isPending) {
            if (navLoadingTimerRef.current) clearTimeout(navLoadingTimerRef.current);
            navLoadingTimerRef.current = setTimeout(() => {
                stopNavLoading();
            }, 400);
        }
        return () => {
            if (navLoadingTimerRef.current) clearTimeout(navLoadingTimerRef.current);
        };
    }, [isPending]);

    const handleAdminNavigate = (href: string) => {
        startNavLoading();
        startTransition(() => {
            router.push(href);
        });
    };

    const fetchPendingPaymentFlag = async () => {
        const mySeq = ++pendingSeqRef.current;
        try {
            const { data } = await sessionsApi.list({ limit: 50 });
            if (mySeq !== pendingSeqRef.current) return;
            const hasPending = (data.data ?? []).some(
                (s: any) =>
                    s.my_registration?.amount_override > 0 &&
                    s.my_registration?.payment_status === "pending" &&
                    !s.my_registration?.payment_reference,
            );
            setHasPendingPayment(hasPending);
        } catch {
        }
    };

    const schedulePendingFetch = () => {
        if (pendingDebounceRef.current) clearTimeout(pendingDebounceRef.current);
        pendingDebounceRef.current = setTimeout(fetchPendingPaymentFlag, 300);
    };

    useEffect(() => {
        if (!user?.id) return;
        useNotificationsRealtimeStore.getState().connect(user.id);
        return () => {
            useNotificationsRealtimeStore.getState().disconnect();
        };
    }, [user?.id]);

    useEffect(() => {
        if (!user?.id) return;
        fetchPendingPaymentFlag();

        const channel = supabase
            .channel(`layout-pending-payment:${user.id}`)
            .on(
                "postgres_changes",
                { event: "*", schema: "public", table: "registrations" },
                schedulePendingFetch,
            )
            .on(
                "postgres_changes",
                { event: "*", schema: "public", table: "sessions" },
                schedulePendingFetch,
            )
            .subscribe();

        return () => {
            if (pendingDebounceRef.current) clearTimeout(pendingDebounceRef.current);
            supabase.removeChannel(channel);
        };
    }, [user?.id]);

    const { show: showBirthday, close: closeBirthday } = useBirthdayGreeting(
        user ?? null,
    );

    const { current: matchResult, dismiss: dismissResult } =
        useMatchResultNotification();

    const { current: teamInvite, dismiss: dismissTeamInvite } =
        useTeamInviteNotification();

    const {
        current: challenge,
        handleAccept,
        handleReject,
        dismiss: dismissChallenge,
    } = useChallengeNotification();

    useEffect(() => {
        setMounted(true);
        const timer = setTimeout(() => setShowLoading(false), 900);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (!mounted || !isAuthenticated || !isAdmin) return;
        if (sessionStorage.getItem("admin_landed")) return;

        sessionStorage.setItem("admin_landed", "1");
        if (pathname === "/home") {
            router.replace("/admin/dashboard");
        }
    }, [mounted, isAuthenticated, isAdmin, pathname, router]);

    const handleLogout = async () => {
        try {
            await authApi.logout();
        } finally {
            sessionStorage.removeItem("admin_landed");
            useAuthStore.getState().logout();
            window.location.href = "/auth/login";
        }
    };

    if (!mounted) {
        return <NavLoadingOverlay fadingOut={false} />;
    }

    if (!isAuthenticated) return null;


    return (
        <div className="app-shell min-h-screen pb-24 overflow-x-hidden">
            {showLoading && <NavLoadingOverlay fadingOut={false} />}

            <div
                className="fixed inset-0 -z-10"
                style={{ backgroundColor: "var(--bg)" }}
            />
            <BirthdayModal
                userName={user?.full_name ?? ""}
                show={showBirthday}
                onClose={closeBirthday}
            />
            {challenge && !matchResult && (
                <ChallengeModal
                    challenge={challenge}
                    onAccept={handleAccept}
                    onReject={handleReject}
                    onClose={dismissChallenge}
                />
            )}

            {teamInvite && !challenge && !matchResult && (
                <TeamInviteModal invite={teamInvite} onClose={dismissTeamInvite} />
            )}

            {matchResult && (
                <MatchResultModal
                    key={matchResult.matchId}
                    result={matchResult}
                    onClose={dismissResult}
                />
            )}

            <header className="fixed top-0 left-0 right-0 z-30 flex justify-center">
                <div
                    className="relative w-full max-w-lg md:max-w-none overflow-hidden"
                    style={{
                        background: "var(--header-bg)",
                        borderBottomLeftRadius: 24,
                        borderBottomRightRadius: 24,
                        paddingTop: "env(safe-area-inset-top, 0px)",
                        boxShadow: "var(--shadow)",
                    }}
                >
                    <div
                        className="relative max-w-lg md:max-w-none mx-auto px-4 md:px-6 lg:px-8 flex items-center justify-between"
                        style={{
                            height: 64,
                            borderBottom: "1px solid var(--header-border)",
                        }}
                    >
                        <div className="flex items-center gap-2.5">
                            {isAdmin && (
                                <button
                                    onClick={() => setAdminDrawerOpen(true)}
                                    title="Menu quản trị"
                                    className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all"
                                    style={{
                                        background: "var(--header-btn-bg)",
                                        border: "0.5px solid var(--header-btn-border)",
                                        color: "var(--header-btn-text)",
                                    }}
                                >
                                    <Menu className="w-4.5 h-4.5" />
                                </button>
                            )}

                            <div className="flex-shrink-0 pt-3" style={{ objectFit: "contain", filter: "var(--logo-filter)" }}>
                                <BadmintonLogo size={68} />
                            </div>
                            <div>
                                <p
                                    className="font-bold leading-none"
                                    style={{ fontSize: 14, letterSpacing: "-0.01em", color: "var(--header-text)" }}
                                >
                                    BNB BADMINTON CLUB
                                </p>
                                <span
                                    className="inline-flex items-center gap-1 font-semibold"
                                    style={{
                                        marginTop: 4,
                                        padding: "2px 8px",
                                        fontSize: 9,
                                        borderRadius: 20,
                                        background: "var(--header-btn-bg)",
                                        border: "0.5px solid var(--header-btn-border)",
                                        color: "var(--header-text-muted)",
                                        letterSpacing: "0.03em",
                                    }}
                                >
                                    🏸 Mùa giải {new Date().getFullYear()}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                            <NotificationBell />
                            {/* Admin: nút gạt theme nằm trong drawer; thành viên thường không có drawer nên giữ ở header */}
                            {!isAdmin && <ThemeSwitch />}
                        </div>
                    </div>
                </div>
            </header>

            <main
                className="max-w-lg md:max-w-none mx-auto px-4 md:px-6 lg:px-8 pb-5"
                style={{ paddingTop: "calc(64px + env(safe-area-inset-top, 0px) + 1.25rem)" }}
            >
                {children}
            </main>

            <FeedbackWidget />

            <BottomNav pathname={pathname} showActivityDot={hasPendingPayment} />

            {isAdmin && (
                <AdminMenuDrawer
                    open={adminDrawerOpen}
                    onClose={() => setAdminDrawerOpen(false)}
                    onNavigateStart={handleAdminNavigate}
                />
            )}
        </div>
    );
}
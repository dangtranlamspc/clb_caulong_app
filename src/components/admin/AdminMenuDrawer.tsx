'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
    X, Home, LayoutDashboard, Users, CalendarDays, Wallet, Megaphone, ChevronRight, ChevronDown,
    Swords,
    BookOpen,
    GlassWater,
    LogOut,
    UtensilsCrossed,
} from 'lucide-react';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { ThemeSwitch } from '@/components/common/ThemeSwitch';

type AdminMenuChild = { href: string; label: string };
type AdminMenuItem = {
    href?: string;
    icon: any;
    label: string;
    desc: string;
    iconBg: string;
    children?: AdminMenuChild[];
};

export const ADMIN_MENU: AdminMenuItem[] = [
    { href: '/home', icon: Home, label: 'Trang chủ', desc: 'Về trang chính của thành viên', iconBg: 'bg-slate-500' },
    { href: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard', desc: 'Tổng quan số liệu CLB', iconBg: 'bg-blue-500' },
    { href: '/admin/members', icon: Users, label: 'Quản lý thành viên', desc: 'Danh sách, phân loại, VIP', iconBg: 'bg-emerald-500' },
    { href: '/admin/sessions', icon: CalendarDays, label: 'Buổi đánh', desc: 'Lịch, đăng ký, điểm danh', iconBg: 'bg-violet-500' },
    { href: '/admin/matches', icon: Swords, label: 'Trận giao hữu', desc: 'Duyệt kết quả, tính điểm rank', iconBg: 'bg-orange-500' },
    {
        icon: Wallet,
        label: 'Ví / Tài chính',
        desc: 'Nạp quỹ, thu chi, báo cáo',
        iconBg: 'bg-amber-500',
        children: [
            { href: '/admin/wallet/deposits', label: 'Duyệt nạp tiền' },
            { href: '/admin/wallet/summary', label: 'Tổng hợp' },
        ],
    },
    { href: '/admin/announcements', icon: Megaphone, label: 'Thông báo', desc: 'Thông báo', iconBg: 'bg-orange-500' },
    { href: '/admin/events', icon: Megaphone, label: 'Hoạt động', desc: 'Sự kiện, giải đấu, đặt áo', iconBg: 'bg-rose-500' },
    {
        icon: GlassWater,
        label: 'Nước',
        desc: 'Kho nước, tổng quan sở hữu',
        iconBg: 'bg-sky-500',
        children: [
            { href: '/admin/drinks/category', label: 'Loại nước' },
            { href: '/admin/drinks/stocks-clb', label: 'Kho nước BNB' },
            { href: '/admin/drinks/overview', label: 'Tổng quan' },
        ],
    },
    { href: '/admin/dining', icon: UtensilsCrossed, label: 'Ăn - Uống', desc: 'Chia bill ăn uống, thu tiền', iconBg: 'bg-pink-500' },
    { href: '/admin/fund', icon: BookOpen, label: 'Quỹ', desc: 'Quỹ', iconBg: 'bg-teal-500' },
    { href: '/admin/feedback', icon: BookOpen, label: 'Feedbacks', desc: 'Feedbacks', iconBg: 'bg-teal-500' },
    { href: '/admin/rankings', icon: Swords, label: 'BXH', desc: 'Bảng xếp hạng', iconBg: 'bg-orange-500' },
    { href: '/admin/handbook', icon: BookOpen, label: 'Sổ tay CLB', desc: 'Quản lý các trang sổ tay', iconBg: 'bg-teal-500' },
];

const ANIM_MS = 250;

export const isAdminMenuActive = (href: string, pathname: string) =>
    href === '/home' ? pathname === href : pathname === href || pathname.startsWith(href + '/');

const isChildActive = (children: AdminMenuChild[] | undefined, pathname: string) =>
    children?.some((c) => isAdminMenuActive(c.href, pathname)) ?? false;

export function AdminMenuDrawer({
    open,
    onClose,
    onNavigateStart,
}: {
    open: boolean;
    onClose: () => void;
    onNavigateStart?: (href: string) => void;
}) {
    const router = useRouter();
    const pathname = usePathname();

    const [mounted, setMounted] = useState(open);
    const [closing, setClosing] = useState(false);
    const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});


    useEffect(() => {
        if (open) {
            setMounted(true);
            setClosing(false);
        } else if (mounted) {
            setClosing(true);
            const t = setTimeout(() => {
                setMounted(false);
                setClosing(false);
            }, ANIM_MS);
            return () => clearTimeout(t);
        }
    }, [open]);

    if (!mounted) return null;

    const handleLogout = async () => {
        onClose();
        try {
            await authApi.logout();
        } finally {
            sessionStorage.removeItem('admin_landed');
            useAuthStore.getState().logout();
            window.location.href = '/auth/login';
        }
    };

    const go = (href: string) => {
        onClose();
        if (href === pathname) return;
        if (onNavigateStart) {
            onNavigateStart(href);
        } else {
            router.push(href);
        }
    };

    const isActive = (href: string) => isAdminMenuActive(href, pathname);

    const toggleMenu = (label: string) => {
        setOpenMenus((prev) => ({ ...prev, [label]: !prev[label] }));
    };

    return (
        <div className="fixed inset-0 z-[60]">
            <div
                className={`absolute inset-0 bg-black/50 ${closing ? 'animate-fade-out' : 'animate-fade-in'}`}
                onClick={onClose}
            />
            <div
                className={`absolute top-0 left-0 h-full bg-[var(--bg)] shadow-2xl overflow-y-auto drawer-scroll rounded-r-3xl flex flex-col ${closing ? 'animate-slide-out-left' : 'animate-slide-in-left'
                    }`}
                style={{ width: 'min(85vw, 360px)' }}
            >
                <div
                    className="sticky top-0 z-10 bg-[var(--surface)] border-b border-[var(--border)] px-4 py-3 flex items-center justify-between rounded-tr-3xl"
                    style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 0.75rem)" }}
                >
                    <h2 className="font-bold text-[var(--text)] text-sm">⚙️ Khu vực quản trị</h2>
                    <div className="flex items-center gap-2.5 flex-shrink-0">
                        <ThemeSwitch />
                        <button
                            onClick={onClose}
                            aria-label="Đóng menu"
                            className="w-8 h-8 rounded-full bg-[var(--surface-muted)] flex items-center justify-center text-[var(--text-faint)]"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="p-4 space-y-2.5 flex-1">
                    {ADMIN_MENU.map(({ href, icon: Icon, label, desc, iconBg, children }, idx) => {
                        if (children) {
                            const childActive = isChildActive(children, pathname);
                            const isOpen = openMenus[label] ?? childActive;

                            return (
                                <div key={label}>
                                    <button
                                        onClick={() => toggleMenu(label)}
                                        className={`w-full rounded-2xl p-3.5 flex items-center gap-3 border shadow-sm active:scale-[0.98] transition-colors text-left ${childActive ? 'bg-[var(--primary-soft)] border-[color-mix(in_srgb,var(--primary)_30%,transparent)]' : 'bg-[var(--surface)] border-[var(--border)]'
                                            }`}
                                    >
                                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
                                            <Icon className="w-5 h-5 text-white" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className={`text-sm font-bold ${childActive ? 'text-[var(--primary)]' : 'text-[var(--text)]'}`}>{label}</p>
                                            <p className="text-xs mt-0.5 truncate text-[var(--text-faint)]">{desc}</p>
                                        </div>
                                        <ChevronDown
                                            className={`w-4 h-4 flex-shrink-0 text-[var(--text-faint)] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                                                }`}
                                        />
                                    </button>

                                    <div
                                        className={`grid transition-[grid-template-rows] duration-200 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                                            }`}
                                    >
                                        <div className="overflow-hidden">
                                            <div className="mt-1.5 ml-5 pl-4 border-l-2 border-[var(--border)] space-y-1.5 py-0.5">
                                                {children.map((child) => {
                                                    const active = isActive(child.href);
                                                    return (
                                                        <button
                                                            key={child.href}
                                                            onClick={() => go(child.href)}
                                                            className={`relative w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm transition-colors text-left ${active
                                                                ? 'bg-blue-500 text-white font-semibold'
                                                                : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-muted)]'
                                                                }`}
                                                        >
                                                            <span className="flex-1">{child.label}</span>
                                                            <ChevronRight className={`w-3.5 h-3.5 flex-shrink-0 ${active ? 'text-white/80' : 'text-[var(--text-faint)]'}`} />
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                    {idx === 0 && <div className="h-px bg-[var(--border-strong)] my-2.5" />}
                                </div>
                            );
                        }

                        const active = isActive(href!);
                        return (
                            <div key={href}>
                                <button
                                    onClick={() => go(href!)}
                                    className={`w-full rounded-2xl p-3.5 flex items-center gap-3 border shadow-sm active:scale-[0.98] transition-colors text-left ${active
                                        ? 'bg-blue-500 border-blue-500'
                                        : 'bg-[var(--surface)] border-[var(--border)]'
                                        }`}
                                >
                                    <div
                                        className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${active ? 'bg-[color-mix(in_srgb,var(--surface)_20%,transparent)]' : iconBg
                                            }`}
                                    >
                                        <Icon className="w-5 h-5 text-white" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className={`text-sm font-bold ${active ? 'text-white' : 'text-[var(--text)]'}`}>
                                            {label}
                                        </p>
                                        <p
                                            className={`text-xs mt-0.5 truncate ${active ? 'text-white/80' : 'text-[var(--text-faint)]'
                                                }`}
                                        >
                                            {desc}
                                        </p>
                                    </div>
                                    <ChevronRight
                                        className={`w-4 h-4 flex-shrink-0 ${active ? 'text-white/80' : 'text-[var(--text-faint)]'}`}
                                    />
                                </button>
                                {idx === 0 && <div className="h-px bg-[var(--border-strong)] my-2.5" />}
                            </div>
                        );
                    })}
                </div>

                {/* Đăng xuất: luôn nằm dưới cùng drawer */}
                <div
                    className="px-4 pt-2"
                    style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' }}
                >
                    <div className="h-px bg-[var(--border-strong)] mb-3" />
                    <button
                        onClick={handleLogout}
                        className="w-full rounded-2xl p-3.5 flex items-center justify-center gap-2 bg-[var(--danger-soft)] text-[var(--danger)] text-sm font-bold border border-[color-mix(in_srgb,var(--danger)_25%,transparent)] active:scale-[0.98] transition-transform"
                    >
                        <LogOut className="w-4 h-4" />
                        Đăng xuất
                    </button>
                </div>
            </div>

            <style jsx>{`

                @keyframes slide-in-left {
                from { transform: translateX(-100%); }
                to { transform: translateX(0); }
                }
                @keyframes slide-out-left {
                from { transform: translateX(0); }
                to { transform: translateX(-100%); }
                }
                .animate-slide-in-left {
                animation: slide-in-left 0.25s cubic-bezier(0.32, 0.72, 0, 1) forwards;
                }
                .animate-slide-out-left {
                animation: slide-out-left 0.25s cubic-bezier(0.32, 0.72, 0, 1) forwards;
                }
                @keyframes fade-in {
                from { opacity: 0; }
                to { opacity: 1; }
                }
                @keyframes fade-out {
                from { opacity: 1; }
                to { opacity: 0; }
                }
                .animate-fade-in {
                animation: fade-in 0.2s ease-out forwards;
                }
                .animate-fade-out {
                animation: fade-out 0.2s ease-out forwards;
                }
                .drawer-scroll {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
                .drawer-scroll::-webkit-scrollbar {
                    display: none;
                }
            `}</style>
        </div>
    );
}
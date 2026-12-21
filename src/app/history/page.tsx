'use client';
import { Suspense, useEffect, useState, useMemo, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CalendarDays, ChevronRight, Trophy, ArrowLeft } from 'lucide-react';
import { registrationsApi } from '@/lib/api';
import { STATUS_CFG, SHUTTLE_ICON } from '@/components/member/history/registrationStatus';
import { RegistrationDetailModal } from '@/components/member/history/RegistrationDetailModal';

const TABS = [
    { value: '', label: 'Tất cả' },
    { value: 'pending', label: 'Chờ' },
    { value: 'confirmed', label: 'Đã xác nhận' },
    { value: 'rejected', label: 'Từ chối' },
];

function HistoryList() {
    const router = useRouter();
    const [regs, setRegs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true); // chỉ true ở lần tải đầu
    const [fading, setFading] = useState(false); // đang chuyển tab: mờ danh sách cũ rồi hiện danh sách mới
    const [tab, setTab] = useState('');
    const [totalPoints, setTotal] = useState(0);
    const reqRef = useRef(0);
    const firstRef = useRef(true);
    const listRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const reqId = ++reqRef.current;
        const isFirst = firstRef.current;
        if (!isFirst) setFading(true);

        const run = async () => {
            try {
                const params: any = { limit: 50 };
                if (tab) params.payment_status = tab;
                const [{ data }] = await Promise.all([
                    registrationsApi.getMyRegistrations(params),
                    // chờ hết hiệu ứng mờ để đổi nội dung không bị giật
                    isFirst ? Promise.resolve() : new Promise((r) => setTimeout(r, 160)),
                ]);
                if (reqId !== reqRef.current) return; // đã có yêu cầu mới hơn
                const list = data.data ?? [];
                setRegs(list);
                listRef.current?.scrollTo({ top: 0 });
                // Tổng cầu tích lũy luôn tính trên toàn bộ, không đổi theo tab
                if (!tab) {
                    setTotal(
                        list.filter((r: any) => r.payment_status === 'confirmed' && r.points_awarded).length,
                    );
                }
            } finally {
                if (reqId === reqRef.current) {
                    firstRef.current = false;
                    setLoading(false);
                    setFading(false);
                }
            }
        };
        run();
    }, [tab]);

    // Gom theo tháng
    const groups = useMemo(() => {
        const map = new Map<string, any[]>();
        for (const r of regs) {
            const d = r.sessions?.scheduled_at ? new Date(r.sessions.scheduled_at) : null;
            const key = d ? format(d, 'yyyy-MM') : 'unknown';
            if (!map.has(key)) map.set(key, []);
            map.get(key)!.push(r);
        }
        return Array.from(map.entries()).map(([key, items]) => ({
            key,
            label:
                key === 'unknown'
                    ? 'Không rõ ngày'
                    : `Tháng ${format(new Date(`${key}-01`), 'M/yyyy')}`,
            items,
        }));
    }, [regs]);

    // Modal chi tiết đi theo URL: nút Back của máy đóng modal, quay lại từ buổi đánh thì mở lại
    const searchParams = useSearchParams();
    const openRegId = searchParams.get('reg');
    const pushedRef = useRef(false);

    const openDetail = (regId: string, sessionId?: string) => {
        const query = new URLSearchParams({ reg: regId });
        if (sessionId) query.set('session', sessionId);
        window.history.pushState(null, '', `/history?${query}`);
        pushedRef.current = true;
    };

    const closeDetail = () => {
        if (pushedRef.current) {
            pushedRef.current = false;
            window.history.back();
        } else {
            window.history.replaceState(null, '', '/history');
        }
    };

    const goBack = () => {
        if (window.history.length > 1) router.back();
        else router.push("/home");
    };

    return (
        <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg)]">
            {/* Header */}
            <div
                className="flex-shrink-0 bg-[color-mix(in_srgb,var(--surface)_85%,transparent)] backdrop-blur-md border-b border-[var(--border)] px-4 md:px-6 lg:px-8 pb-3 flex items-center gap-3"
                style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1.25rem)' }}
            >
                <button
                    onClick={goBack}
                    className="w-9 h-9 rounded-full bg-[var(--surface)] border border-[var(--border)] shadow-sm flex items-center justify-center flex-shrink-0 active:scale-95 transition-transform"
                >
                    <ArrowLeft className="w-4 h-4 text-[var(--text-muted)]" />
                </button>
                <div className="min-w-0">
                    <h1 className="text-base font-bold text-[var(--text)] leading-tight">Lịch sử đăng ký</h1>
                    <p className="text-xs text-[var(--text-faint)]">Các buổi bạn đã tham gia</p>
                </div>
            </div>

            {/* Phần đứng yên: tổng cầu + tab */}
            <div className="w-full max-w-screen-2xl mx-auto flex-shrink-0 px-4 md:px-6 lg:px-8 pt-4 pb-2 space-y-4">
                {/* Points summary */}
                {(
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-600 to-teal-500 p-5 text-white md:max-w-xl md:mx-auto">
                        <div className="relative flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-[color-mix(in_srgb,var(--surface)_20%,transparent)] flex items-center justify-center flex-shrink-0">
                                <Trophy className="w-6 h-6 text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-white/80 text-xs">Tổng cầu lông tích lũy</p>
                                <p className="text-3xl font-black flex items-center gap-1.5 leading-tight">
                                    {totalPoints}
                                    <img
                                        src={SHUTTLE_ICON}
                                        alt="cầu lông"
                                        className="w-8 h-8 object-contain"
                                        style={{ mixBlendMode: 'screen' }}
                                    />
                                </p>
                                <p className="text-white/70 text-xs">từ các buổi đã xác nhận thanh toán</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tabs (segmented) */}
                <div className="relative flex w-full md:w-[420px] mx-auto bg-[var(--surface-muted)] rounded-2xl p-1">
                    <div
                        className="absolute top-1 bottom-1 bg-blue-600 rounded-xl shadow-sm"
                        style={{
                            left: `calc(${(Math.max(0, TABS.findIndex((t) => t.value === tab)) * 100) / TABS.length}% + 4px)`,
                            width: `calc(${100 / TABS.length}% - ${8 / TABS.length}px)`,
                            transition: 'left .25s cubic-bezier(.4,0,.2,1), width .25s cubic-bezier(.4,0,.2,1)',
                        }}
                    />
                    {TABS.map(({ value, label }) => (
                        <button
                            key={value}
                            onClick={() => setTab(value)}
                            className={`relative z-10 flex-1 whitespace-nowrap py-2.5 rounded-xl text-sm font-semibold transition-colors duration-200 ${tab === value ? 'text-white' : 'text-[var(--text-muted)]'}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

            </div>

            {/* Chỉ phần danh sách được cuộn */}
            <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                <div
                    className="max-w-screen-2xl mx-auto px-4 md:px-6 lg:px-8 pt-2"
                    style={{
                        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 2rem)',
                        opacity: fading ? 0 : 1,
                        transform: fading ? 'translateY(6px)' : 'translateY(0)',
                        transition: 'opacity .16s ease, transform .16s ease',
                    }}
                >
                {loading ? (
                    <div className="space-y-3 md:grid md:grid-cols-2 md:gap-3 md:space-y-0 md:items-start xl:grid-cols-3">
                        {[...Array(4)].map((_, i) => (
                            <div key={i} className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-[0_2px_4px_rgba(15,23,42,0.08),0_10px_22px_-6px_rgba(15,23,42,0.20)] dark:shadow-[0_2px_4px_rgba(0,0,0,0.4),0_12px_24px_-6px_rgba(0,0,0,0.65)] p-4 animate-pulse flex gap-3">
                                <div className="w-12 h-14 rounded-xl bg-[var(--surface-muted)]" />
                                <div className="flex-1 space-y-2 pt-1">
                                    <div className="h-4 bg-[var(--surface-muted)] rounded w-2/3" />
                                    <div className="h-3 bg-[var(--surface-muted)] rounded w-1/2" />
                                    <div className="h-5 bg-[var(--surface-muted)] rounded-full w-24" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : regs.length === 0 ? (
                    <div className="bg-[var(--surface)] rounded-3xl border border-[var(--border)] shadow-[0_2px_4px_rgba(15,23,42,0.08),0_10px_22px_-6px_rgba(15,23,42,0.20)] dark:shadow-[0_2px_4px_rgba(0,0,0,0.4),0_12px_24px_-6px_rgba(0,0,0,0.65)] py-14 text-center">
                        <div className="w-16 h-16 rounded-full bg-[var(--surface-muted)] flex items-center justify-center mx-auto mb-3">
                            <CalendarDays className="w-8 h-8 text-[var(--text-faint)]" />
                        </div>
                        <p className="text-[var(--text-muted)] text-sm font-medium">Chưa có lịch sử đăng ký</p>
                        <p className="text-[var(--text-faint)] text-xs mt-1">Các buổi bạn đăng ký sẽ hiện ở đây</p>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {groups.map((group) => (
                            <section key={group.key} className="space-y-3 md:grid md:grid-cols-2 md:gap-3 md:space-y-0 md:items-start xl:grid-cols-3">
                                <h2 className="md:col-span-full px-1 text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide">
                                    {group.label}
                                </h2>

                                {group.items.map((reg) => {
                                    const cfg = STATUS_CFG[reg.payment_status] ?? STATUS_CFG.pending;
                                    const Icon = cfg.icon;
                                    const sess = reg.sessions;
                                    const d = sess?.scheduled_at ? new Date(sess.scheduled_at) : null;

                                    return (
                                        <button
                                            key={reg.id}
                                            type="button"
                                            onClick={() => openDetail(reg.id, sess?.id)}
                                            className="block w-full text-left"
                                        >
                                            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-[0_2px_4px_rgba(15,23,42,0.08),0_10px_22px_-6px_rgba(15,23,42,0.20)] dark:shadow-[0_2px_4px_rgba(0,0,0,0.4),0_12px_24px_-6px_rgba(0,0,0,0.65)] overflow-hidden active:scale-[0.99] transition-all hover:border-[color-mix(in_srgb,var(--primary)_30%,transparent)]">
                                                <div className="flex items-center gap-3 px-3 py-3.5">
                                                    {/* Khối ngày */}
                                                    <div className="w-12 flex-shrink-0 rounded-xl bg-[var(--surface-muted)] py-1.5 text-center">
                                                        {d ? (
                                                            <>
                                                                <p className="text-lg font-black text-[var(--text)] leading-none">
                                                                    {format(d, 'dd')}
                                                                </p>
                                                                <p className="text-[10px] font-semibold text-[var(--text-faint)] uppercase mt-0.5">
                                                                    {format(d, 'MMM', { locale: vi })}
                                                                </p>
                                                            </>
                                                        ) : (
                                                            <CalendarDays className="w-5 h-5 mx-auto text-[var(--text-faint)]" />
                                                        )}
                                                    </div>

                                                    {/* Nội dung */}
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-semibold text-[var(--text)] truncate text-sm">
                                                            {sess?.title ?? 'Buổi đánh'}
                                                        </p>
                                                        {d && (
                                                            <p className="text-xs text-[var(--text-faint)] mt-0.5">
                                                                {format(d, 'EEEE · HH:mm', { locale: vi })}
                                                            </p>
                                                        )}

                                                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                                            <span
                                                                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${cfg.pill}`}
                                                            >
                                                                <Icon className="w-3 h-3" />
                                                                {cfg.label}
                                                            </span>
                                                            {reg.points_awarded && (
                                                                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-700 text-white">
                                                                    +1
                                                                    <img
                                                                        src={SHUTTLE_ICON}
                                                                        alt="cầu lông"
                                                                        className="w-4 h-4 object-contain brightness-0 invert"
                                                                    />
                                                                </span>
                                                            )}
                                                        </div>

                                                        {reg.payment_reference && (
                                                            <p className="text-[10px] font-mono text-[var(--text-faint)] mt-1.5 bg-[var(--surface-muted)] px-2 py-0.5 rounded-lg inline-block max-w-full truncate">
                                                                Mã: {reg.payment_reference}
                                                            </p>
                                                        )}

                                                        {reg.payment_status === 'pending' &&
                                                            !reg.payment_reference &&
                                                            reg.qr_url && (
                                                                <p className="text-xs text-[var(--primary)] mt-1.5 font-medium">
                                                                    ⚠️ Chưa gửi mã — nhấn để thanh toán
                                                                </p>
                                                            )}
                                                    </div>

                                                    {/* Giá + mũi tên */}
                                                    <div className="flex flex-col items-end justify-between self-stretch flex-shrink-0">
                                                        {sess?.price_per_slot > 0 ? (
                                                            <span className="text-sm font-bold text-[var(--text)] tabular-nums">
                                                                {sess.price_per_slot.toLocaleString('vi-VN')}đ
                                                            </span>
                                                        ) : (
                                                            <span />
                                                        )}
                                                        <ChevronRight className="w-4 h-4 text-[var(--text-faint)]" />
                                                    </div>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </section>
                        ))}
                    </div>
                )}
                </div>
            </div>

            {openRegId && (
                <RegistrationDetailModal
                    key={openRegId}
                    id={openRegId}
                    sessionIdParam={searchParams.get('session')}
                    onClose={closeDetail}
                />
            )}
        </div>
    );
}

export default function HistoryPage() {
    return (
        <Suspense fallback={null}>
            <HistoryList />
        </Suspense>
    );
}

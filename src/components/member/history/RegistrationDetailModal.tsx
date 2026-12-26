'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CalendarDays, MapPin, ChevronRight, Users, Wallet, Receipt, X } from 'lucide-react';
import { registrationsApi, sessionsApi } from '@/lib/api';
import { lateFeeOf, normalizeFee } from '@/lib/late-fee';
import { statusOf, SHUTTLE_ICON } from '@/components/member/history/registrationStatus';

const fmt = (n: number) => Math.round(n ?? 0).toLocaleString('vi-VN') + 'đ';

const METHOD_LABEL: Record<string, string> = {
    wallet: 'Ví BNB',
    transfer: 'Chuyển khoản',
    cash: 'Tiền mặt',
};

type Row = { label: string; hint?: string | null; notes?: string[]; value: number; tone?: 'default' | 'warning' | 'danger' | 'success' };

const TONE_CLS: Record<string, string> = {
    default: 'text-[var(--text)]',
    warning: 'text-[var(--warning)]',
    danger: 'text-[var(--danger)]',
    success: 'text-[var(--success)]',
};

/** Tách chi tiết tiền của 1 registration thành các dòng hiển thị. */
function buildRows(rawReg: any, session: any): { rows: Row[]; total: number } {
    const reg = normalizeFee(rawReg);
    const amount: number = reg?.amount_override ?? 0;
    const other: number = reg?.other_fee_amount ?? 0;
    const late = lateFeeOf(reg);
    const bet: number = reg?.bet_adjustment ?? 0;

    const base: number =
        reg?.base_amount ?? Math.max(0, amount - other - late.total - bet);

    const shuttleCount: number = session?.shuttle_count ?? 0;
    const shuttlePrice: number = session?.shuttle_price ?? 0;
    const courtTotal: number = session?.court_fee ?? 0;
    const shuttleTotal = shuttleCount * shuttlePrice;
    const sum = courtTotal + shuttleTotal;
    const court = sum > 0 ? (base * courtTotal) / sum : base;
    const shuttle = base - court;

    const rows: Row[] = [{ label: 'Tiền sân', value: court }];
    if (shuttleCount > 0 || shuttle > 0) {
        rows.push({
            label: 'Tiền cầu',
            hint: shuttleCount > 0 ? `${shuttleCount} × ${fmt(shuttlePrice)} chia đều` : null,
            value: shuttle,
        });
    }
    if (other > 0) {
        rows.push({
            label: 'Khoản khác',
            notes: (reg?.other_fee_note ?? '')
                .split('\n')
                .map((l: string) => l.trim())
                .filter(Boolean),
            value: other,
            tone: 'warning',
        });
    }
    if (late.court > 0) rows.push({ label: 'Tiền sân đánh thêm', value: late.court, tone: 'warning' });
    if (late.shuttle > 0) rows.push({ label: 'Tiền cầu đánh thêm', value: late.shuttle, tone: 'warning' });
    if (bet !== 0) {
        rows.push({
            label: bet > 0 ? 'Giao hữu (thua)' : 'Giao hữu (thắng, được giảm)',
            value: Math.abs(bet),
            tone: bet > 0 ? 'danger' : 'success',
        });
    }
    return { rows, total: amount };
}

function PersonCost({
    title,
    subtitle,
    reg,
    session,
    covered = false,
}: {
    title: string;
    subtitle?: string;
    reg: any;
    session: any;
    covered?: boolean;
}) {
    const { rows, total } = buildRows(reg, session);
    return (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[var(--surface-muted)]">
                <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text)] truncate">{title}</p>
                    {subtitle && <p className="text-xs text-[var(--text-faint)]">{subtitle}</p>}
                </div>
                {covered ? (
                    <span className="flex-shrink-0 rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--primary)]">
                        Đã được trả hộ
                    </span>
                ) : (
                    <span className="flex-shrink-0 text-sm font-black tabular-nums text-[var(--text)]">{fmt(total)}</span>
                )}
            </div>
            <div className="divide-y divide-[var(--border)]">
                {rows.map((r, i) => {
                    const sign = r.tone === 'danger' ? '+' : r.tone === 'success' ? '−' : '';
                    return (
                        <div key={i} className="flex items-start justify-between gap-3 px-4 py-2.5">
                            <div className="min-w-0">
                                <p className="text-sm text-[var(--text-muted)]">{r.label}</p>
                                {r.hint && <p className="text-xs italic text-[var(--text-faint)]">{r.hint}</p>}
                                {r.notes?.map((n, j) => (
                                    <p key={j} className="text-xs italic text-[var(--text-faint)]">{n}</p>
                                ))}
                            </div>
                            <span className={`flex-shrink-0 text-sm font-semibold tabular-nums ${TONE_CLS[r.tone ?? 'default']}`}>
                                {sign}{fmt(r.value)}
                            </span>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

function Skeleton() {
    return (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] animate-pulse">
            <div className="h-64 rounded-2xl bg-[var(--surface)]" />
            <div className="h-80 rounded-2xl bg-[var(--surface)]" />
        </div>
    );
}

export function RegistrationDetailModal({
    id,
    sessionIdParam,
    onClose,
}: {
    id: string;
    sessionIdParam: string | null;
    onClose: () => void;
}) {
    const closeRef = useRef<HTMLButtonElement>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    // Esc để đóng; đóng xong trả focus về mục vừa bấm
    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        closeRef.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onCloseRef.current();
        };
        window.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('keydown', onKey);
            previous?.focus();
        };
    }, []);

    const [detail, setDetail] = useState<any>(null);
    const [session, setSession] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            setFailed(false);
            try {
                const { data } = await registrationsApi.getDetail(id);
                if (cancelled) return;
                setDetail(data);
                const sid =
                    sessionIdParam ?? data?.registration?.session_id ?? data?.registration?.sessions?.id;
                if (sid) {
                    const { data: s } = await sessionsApi.get(sid);
                    if (!cancelled) setSession(s);
                }
            } catch {
                if (!cancelled) setFailed(true);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [id, sessionIdParam]);

    const reg = detail?.registration;
    const groupedGuests: any[] = detail?.grouped_guests ?? [];
    const onBehalf: any[] = detail?.on_behalf ?? [];
    const paidBy = detail?.paid_by ?? null;
    const isPaidForMe = Boolean(reg?.paid_by_registration_id);

    const total = useMemo(() => {
        if (!reg) return 0;
        const own = isPaidForMe ? 0 : (reg.amount_override ?? 0);
        const sum = (list: any[]) => list.reduce((s, g) => s + (g.amount_override ?? 0), 0);
        return own + sum(groupedGuests) + sum(onBehalf);
    }, [reg, isPaidForMe, groupedGuests, onBehalf]);

    const nameOf = (g: any) => (g.is_guest ? g.guest_full_name : g.users?.full_name) ?? 'Người chơi';

    const sess = session ?? reg?.sessions;
    const d = sess?.scheduled_at ? new Date(sess.scheduled_at) : null;
    const cfg = statusOf(reg);
    const StatusIcon = cfg.icon;
    // Chỉ mời thanh toán khi đã điểm danh và đã có số tiền
    const needPay =
        reg?.payment_status === 'pending' &&
        (reg?.participation_status ?? 'confirmed') === 'confirmed' &&
        total > 0 &&
        !reg?.payment_reference &&
        !isPaidForMe;
    const sessionId = sess?.id ?? sessionIdParam;

    return (
        <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--overlay)] md:items-center md:p-6"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="registration-detail-title"
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[90dvh] w-full max-w-lg animate-[sheet-up_.22s_ease-out] flex-col overflow-hidden rounded-t-3xl bg-[var(--bg)] shadow-2xl motion-reduce:animate-none md:max-w-3xl md:rounded-3xl"
            >
                <div className="flex flex-shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                    <div className="min-w-0">
                        <h1 id="registration-detail-title" className="text-base font-bold leading-tight text-[var(--text)]">Chi tiết đăng ký</h1>
                        <p className="text-xs text-[var(--text-faint)]">Chi phí của bạn trong buổi đánh</p>
                    </div>
                    <button
                        ref={closeRef}
                        onClick={onClose}
                        aria-label="Đóng"
                        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] active:scale-95 transition-transform"
                    >
                        <X className="h-4 w-4 text-[var(--text-muted)]" />
                    </button>
                </div>

                <div
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4"
                    style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' }}
                >
                {loading ? (
                    <Skeleton />
                ) : failed || !reg ? (
                    <div className="rounded-2xl bg-[var(--surface)] py-14 text-center">
                        <p className="text-sm text-[var(--text-muted)]">Không tải được chi tiết đăng ký</p>
                        <button onClick={onClose} className="mt-2 text-xs font-semibold text-[var(--primary)]">
                            Đóng
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:items-start md:gap-5 md:space-y-0">
                        {/* Trái: thông tin buổi + thanh toán */}
                        <div className="space-y-4 min-w-0">
                            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                                <div className="flex items-start justify-between gap-3">
                                    <h2 className="text-lg font-bold leading-snug text-[var(--text)]">
                                        {sess?.title ?? 'Buổi đánh'}
                                    </h2>
                                    <span className={`inline-flex flex-shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${cfg.pill}`}>
                                        <StatusIcon className="h-3 w-3" />
                                        {cfg.label}
                                    </span>
                                </div>
                                <div className="space-y-1.5 text-sm text-[var(--text-muted)]">
                                    {d && (
                                        <p className="flex items-center gap-2">
                                            <CalendarDays className="h-4 w-4 flex-shrink-0 text-[var(--text-faint)]" />
                                            <span className="capitalize">{format(d, 'EEEE, dd/MM/yyyy · HH:mm', { locale: vi })}</span>
                                        </p>
                                    )}
                                    {sess?.location && (
                                        <p className="flex items-center gap-2">
                                            <MapPin className="h-4 w-4 flex-shrink-0 text-[var(--text-faint)]" />
                                            {sess.location}
                                        </p>
                                    )}
                                </div>
                                {reg.points_awarded && (
                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-purple-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                                        +1
                                        <img src={SHUTTLE_ICON} alt="cầu lông" className="h-4 w-4 object-contain brightness-0 invert" />
                                    </span>
                                )}
                            </section>

                            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                                <p className="mb-3 flex items-center gap-2 text-sm font-bold text-[var(--text)]">
                                    <Receipt className="h-4 w-4 text-[var(--text-faint)]" /> Thanh toán
                                </p>
                                <div className="space-y-2 text-sm">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-[var(--text-muted)]">Tổng phải trả</span>
                                        <span className="text-xl font-black tabular-nums text-[var(--text)]">{fmt(total)}</span>
                                    </div>
                                    {isPaidForMe ? (
                                        <p className="rounded-xl bg-[var(--primary-soft)] px-3 py-2 text-xs text-[var(--primary)]">
                                            {paidBy?.name ?? 'Một thành viên'} đã thanh toán phần của bạn.
                                        </p>
                                    ) : (
                                        <>
                                            {reg.payment_method && (
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-[var(--text-muted)]">Hình thức</span>
                                                    <span className="font-medium text-[var(--text)]">
                                                        {METHOD_LABEL[reg.payment_method] ?? reg.payment_method}
                                                    </span>
                                                </div>
                                            )}
                                            {reg.payment_reference && (
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-[var(--text-muted)]">Mã thanh toán</span>
                                                    <span className="min-w-0 truncate rounded-lg bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-xs text-[var(--text)]">
                                                        {reg.payment_reference}
                                                    </span>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            </section>

                            {needPay && sessionId && (
                                <Link
                                    href={`/sessions/${sessionId}?from=${encodeURIComponent(`/history?reg=${id}&session=${sessionId}`)}`}
                                    className="flex items-center justify-between gap-3 rounded-2xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                                >
                                    <span className="flex items-center gap-2">
                                        <Wallet className="h-4 w-4" />
                                        Chưa gửi mã, thanh toán ngay
                                    </span>
                                    <ChevronRight className="h-4 w-4" />
                                </Link>
                            )}
                        </div>

                        {/* Phải: chi tiết cost */}
                        <div className="space-y-3 min-w-0">
                            <h2 className="flex items-center gap-2 px-1 text-sm font-bold text-[var(--text)]">
                                <Users className="h-4 w-4 text-[var(--text-faint)]" /> Chi tiết chi phí
                            </h2>
                            <PersonCost
                                title={isPaidForMe ? 'Phần của bạn' : 'Bạn'}
                                subtitle={isPaidForMe ? `${paidBy?.name ?? 'Người khác'} đã thanh toán hộ` : undefined}
                                reg={reg}
                                session={sess}
                                covered={isPaidForMe}
                            />
                            {groupedGuests.map((g) => (
                                <PersonCost
                                    key={g.id}
                                    title={nameOf(g)}
                                    subtitle={g.is_guest ? 'Khách đi cùng' : 'Người đi cùng'}
                                    reg={g}
                                    session={sess}
                                />
                            ))}
                            {onBehalf.map((g) => (
                                <PersonCost
                                    key={g.id}
                                    title={nameOf(g)}
                                    subtitle="Bạn thanh toán hộ"
                                    reg={g}
                                    session={sess}
                                />
                            ))}
                            {(groupedGuests.length > 0 || onBehalf.length > 0) && (
                                <div className="flex items-center justify-between rounded-2xl bg-[var(--surface-muted)] px-4 py-3">
                                    <span className="text-sm font-bold text-[var(--text)]">Tổng cộng</span>
                                    <span className="text-lg font-black tabular-nums text-[var(--text)]">{fmt(total)}</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}
                </div>
            </div>
        </div>
    );
}

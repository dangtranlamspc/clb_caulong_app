import {
    CheckCircle2, Hourglass, AlertCircle, XCircle,
} from 'lucide-react';

export const STATUS_CFG: Record<
    string,
    { label: string; icon: any; pill: string; iconBg: string }
> = {
    pending: {
        label: 'Chờ xác nhận',
        icon: Hourglass,
        pill: 'bg-amber-700 text-white',
        iconBg: 'bg-[var(--warning-soft)] text-[var(--warning)]',
    },
    confirmed: {
        label: 'Đã xác nhận',
        icon: CheckCircle2,
        pill: 'bg-emerald-700 text-white',
        iconBg: 'bg-[var(--success-soft)] text-[var(--success)]',
    },
    rejected: {
        label: 'Từ chối',
        icon: AlertCircle,
        pill: 'bg-red-600 text-white',
        iconBg: 'bg-[var(--danger-soft)] text-[var(--danger)]',
    },
    refunded: {
        label: 'Hoàn tiền',
        icon: XCircle,
        pill: 'bg-slate-600 text-white',
        iconBg: 'bg-[var(--surface-muted)] text-[var(--text-muted)]',
    },
};

export const SHUTTLE_ICON =
    'https://res.cloudinary.com/ds6mtnyyk/image/upload/v1782118304/cau-long-icon_qeymuc.png';

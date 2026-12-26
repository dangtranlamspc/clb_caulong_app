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

const WAITING = {
    icon: Hourglass,
    pill: 'bg-slate-600 text-white',
    iconBg: 'bg-[var(--surface-muted)] text-[var(--text-muted)]',
};

/**
 * Trạng thái hiển thị của 1 đăng ký: xét tình trạng tham gia (duyệt, điểm danh)
 * trước, sau đó mới tới thanh toán (payment_status mặc định đã là 'pending').
 */
export function statusOf(reg: any) {
    switch (reg?.participation_status) {
        case 'pending_approval':
            return { ...STATUS_CFG.pending, label: 'Chờ admin duyệt' };
        case 'awaiting_checkin':
            return { ...WAITING, label: 'Chờ điểm danh' };
        case 'declined':
            return { ...STATUS_CFG.rejected, label: 'Đã từ chối tham gia' };
    }
    // Đã điểm danh nhưng buổi chưa chốt tiền
    if (
        reg?.participation_status === 'confirmed' &&
        reg.payment_status === 'pending' &&
        reg.amount_override == null
    ) {
        return { ...WAITING, label: 'Chờ buổi đánh kết thúc' };
    }
    return STATUS_CFG[reg?.payment_status] ?? STATUS_CFG.pending;
}

export const SHUTTLE_ICON =
    'https://res.cloudinary.com/ds6mtnyyk/image/upload/v1782118304/cau-long-icon_qeymuc.png';

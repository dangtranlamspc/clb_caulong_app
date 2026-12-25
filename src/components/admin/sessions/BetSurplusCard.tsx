/** Tiền thắng độ còn dư sau khi trừ chi phí buổi: khách cần admin chuyển khoản, thành viên đã cộng ví. */
export default function BetSurplusCard({ registrations }: { registrations: any[] }) {
    const rows = registrations.filter((r) => (r.bet_surplus ?? 0) > 0);
    if (rows.length === 0) return null;

    const nameOf = (r: any) => r.users?.full_name ?? r.guest_full_name ?? '?';
    const fmt = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

    return (
        <div className="card space-y-2">
            <p className="text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide">
                Tiền thắng độ còn dư
            </p>
            {rows.map((r) => {
                const host = registrations.find((h) => h.id === r.host_registration_id);
                return (
                    <div key={r.id} className="flex items-start justify-between gap-3 text-sm">
                        <div className="min-w-0">
                            <p className="font-semibold text-[var(--text)] truncate">{nameOf(r)}</p>
                            <p className={`text-xs ${r.bet_surplus_wallet ? 'text-[var(--success)]' : 'text-[var(--warning)]'}`}>
                                {r.bet_surplus_wallet ? 'Đã cộng vào ví' : 'Cần chuyển khoản lại'}
                                {host ? ` · đi cùng ${nameOf(host)}` : ''}
                            </p>
                        </div>
                        <span className="font-bold whitespace-nowrap text-[var(--text)]">{fmt(r.bet_surplus)}</span>
                    </div>
                );
            })}
        </div>
    );
}

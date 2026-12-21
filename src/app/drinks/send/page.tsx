"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { GlassWater, Search, Send, Building2, ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import { userDrinksApi, usersApi } from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import { supabase } from "@/lib/supabase";

type InventoryItem = {
    drink_id: string;
    quantity: number;
    drinks: { id: string; name: string; price: number; image_url?: string | null };
};

type SearchedUser = { id: string; full_name: string; phone?: string; avatar_url?: string };

export default function SendDrinksPage() {
    const userId = useAuthStore((s) => s.user?.id);
    const [tab, setTab] = useState<"member" | "club">("member");
    const [inventory, setInventory] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [amounts, setAmounts] = useState<Record<string, string>>({});
    const [note, setNote] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [query, setQuery] = useState("");
    const [results, setResults] = useState<SearchedUser[]>([]);
    const [searching, setSearching] = useState(false);
    const [selectedUser, setSelectedUser] = useState<SearchedUser | null>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const loadInventory = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await userDrinksApi.getMyInventory();
            setInventory(data ?? []);
        } catch {
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadInventory(); }, [loadInventory]);

    useEffect(() => {
        if (!userId) return;

        const channel = supabase
            .channel(`drink-wallet:${userId}`)
            .on("broadcast", { event: "wallet_updated" }, () => {
                loadInventory();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [userId, loadInventory]);

    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (!query.trim() || query.trim().length < 2) {
            setResults([]);
            return;
        }
        debounceRef.current = setTimeout(async () => {
            setSearching(true);
            try {
                const { data } = await usersApi.searchMembers(query.trim());
                setResults(data ?? []);
            } catch {
            } finally {
                setSearching(false);
            }
        }, 300);
        return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    }, [query]);

    const selectedItems = inventory
        .map((item) => ({ item, quantity: Number(amounts[item.drink_id]) || 0 }))
        .filter((x) => x.quantity > 0);

    const totalSelectedQuantity = selectedItems.reduce((s, x) => s + x.quantity, 0);

    const invalidQuantity = selectedItems.some((x) => x.quantity > x.item.quantity);

    const resetForm = () => {
        setAmounts({});
        setNote("");
        setSelectedUser(null);
        setQuery("");
    };

    const handleSendToMember = async () => {
        if (!selectedUser) return toast.error("Vui lòng chọn người nhận");
        if (selectedItems.length === 0) return toast.error("Vui lòng nhập số lượng ít nhất 1 loại nước");
        if (invalidQuantity) return toast.error("Có loại nước vượt quá số lượng bạn đang sở hữu");

        setSubmitting(true);
        try {
            for (const { item, quantity } of selectedItems) {
                await userDrinksApi.gift({
                    drink_id: item.drink_id,
                    to_user_id: selectedUser.id,
                    quantity,
                    note: note || undefined,
                });
            }
            toast.success(`Đã gửi nước cho ${selectedUser.full_name}`);
            resetForm();
            loadInventory();
        } catch {
        } finally {
            setSubmitting(false);
        }
    };

    const handleSendToClub = async () => {
        if (selectedItems.length === 0) return toast.error("Vui lòng nhập số lượng ít nhất 1 loại nước");
        if (invalidQuantity) return toast.error("Có loại nước vượt quá số lượng bạn đang sở hữu");

        setSubmitting(true);
        try {
            for (const { item, quantity } of selectedItems) {
                await userDrinksApi.sendToClub({
                    drink_id: item.drink_id,
                    quantity,
                    note: note || undefined,
                });
            }
            toast.success("Đã gửi nước về kho CLB");
            resetForm();
            loadInventory();
        } catch {
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 md:px-6 lg:px-8 pt-[calc(env(safe-area-inset-top)+2.5rem)]">
            <div className="flex items-center gap-2">
                <Link href="/drinks/my" className="rounded-lg p-2 hover:bg-[var(--surface-hover)] flex-shrink-0">
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <div>
                    <h1 className="text-xl font-bold text-[var(--text)]">Gửi nước</h1>
                    <p className="text-sm text-[var(--text-muted)]">
                        Gửi nước bạn đang sở hữu cho người khác hoặc trả về kho CLB.
                    </p>
                </div>
            </div>

            <div className="mx-auto flex gap-1 rounded-xl bg-[var(--surface-muted)] p-1 md:w-[420px]">
                {[
                    { v: "member", label: "Gửi đến người khác" },
                    { v: "club", label: "Gửi đến BnB" },
                ].map((t) => (
                    <button
                        key={t.v}
                        onClick={() => { setTab(t.v as any); resetForm(); }}
                        className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors ${tab === t.v ? "bg-[var(--surface)] shadow-sm text-[var(--text)]" : "text-[var(--text-muted)]"
                            }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--text-faint)]">
                    Đang tải...
                </div>
            ) : inventory.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-faint)]">
                    Bạn chưa sở hữu loại nước nào để gửi.
                </div>
            ) : (
                <div className="flex flex-col gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 md:grid md:grid-cols-2 md:grid-rows-[auto_auto_1fr] md:items-start md:gap-x-6 md:gap-y-3.5 md:p-6">
                    <div className="contents md:col-start-1 md:row-start-1 md:block md:min-w-0">
                    {tab === "member" && (
                        <div className="order-1">
                            <label className="text-xs font-semibold text-[var(--text-muted)]">Người nhận</label>
                            {selectedUser ? (
                                <div className="mt-1.5 flex items-center justify-between rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2.5">
                                    <div className="flex items-center gap-2.5">
                                        {selectedUser.avatar_url ? (
                                            <img src={selectedUser.avatar_url} className="h-7 w-7 rounded-full object-cover" alt="" />
                                        ) : (
                                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-200 text-xs font-bold text-cyan-700">
                                                {selectedUser.full_name?.[0]?.toUpperCase()}
                                            </div>
                                        )}
                                        <div>
                                            <p className="text-sm font-semibold text-[var(--text)]">{selectedUser.full_name}</p>
                                            {selectedUser.phone && <p className="text-xs text-[var(--text-faint)]">{selectedUser.phone}</p>}
                                        </div>
                                    </div>
                                    <button onClick={() => { setSelectedUser(null); setQuery(""); }} className="text-xs font-semibold text-cyan-600 hover:underline">
                                        Đổi
                                    </button>
                                </div>
                            ) : (
                                <div className="relative mt-1.5">
                                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-faint)]" />
                                    <input
                                        value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                        placeholder="Nhập tên hoặc SĐT thành viên..."
                                        className="w-full rounded-xl border border-[var(--border)] py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                                    />
                                    {(searching || results.length > 0) && (
                                        <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg">
                                            {searching && <div className="px-3 py-2.5 text-xs text-[var(--text-faint)]">Đang tìm...</div>}
                                            {!searching && results.length === 0 && query.trim().length >= 2 && (
                                                <div className="px-3 py-2.5 text-xs text-[var(--text-faint)]">Không tìm thấy thành viên</div>
                                            )}
                                            {!searching && results.map((u) => (
                                                <button
                                                    key={u.id}
                                                    onClick={() => { setSelectedUser(u); setResults([]); }}
                                                    className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left hover:bg-[var(--surface-hover)]"
                                                >
                                                    {u.avatar_url ? (
                                                        <img src={u.avatar_url} className="h-7 w-7 rounded-full object-cover" alt="" />
                                                    ) : (
                                                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-100 text-xs font-bold text-cyan-600">
                                                            {u.full_name?.[0]?.toUpperCase()}
                                                        </div>
                                                    )}
                                                    <div>
                                                        <p className="text-sm font-semibold text-[var(--text)]">{u.full_name}</p>
                                                        {u.phone && <p className="text-xs text-[var(--text-faint)]">{u.phone}</p>}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {tab === "club" && (
                        <div className="order-1 flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--warning)_30%,transparent)] bg-[var(--warning-soft)] px-3 py-2.5 text-xs text-[var(--warning)]">
                            <Building2 className="h-4 w-4 flex-shrink-0" />
                            Nước sẽ được cộng thẳng vào kho chung của CLB, không hoàn lại.
                        </div>
                    )}

                    </div>

                    <div className="order-2 md:col-start-2 md:row-start-1 md:row-span-3 md:min-w-0">
                        <label className="text-xs font-semibold text-[var(--text-muted)]">Loại nước &amp; số lượng</label>
                        <div className="mt-1.5 space-y-2">
                            {inventory.map((item) => {
                                const qty = Number(amounts[item.drink_id]) || 0;
                                const exceeds = qty > item.quantity;
                                return (
                                    <div
                                        key={item.drink_id}
                                        className={`flex items-center gap-3 rounded-xl border p-2.5 ${exceeds ? "border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-soft)]" : "border-[var(--border)]"
                                            }`}
                                    >
                                        <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-[var(--surface-muted)]">
                                            {item.drinks.image_url ? (
                                                <img src={item.drinks.image_url} alt={item.drinks.name} className="h-full w-full object-cover" />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center">
                                                    <GlassWater className="h-4 w-4 text-[var(--text-faint)]" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-[var(--text)]">{item.drinks.name}</p>
                                            <p className="text-[11px] text-[var(--text-faint)]">Đang sở hữu: {item.quantity}</p>
                                        </div>
                                        <input
                                            type="number"
                                            min={0}
                                            max={item.quantity}
                                            placeholder="0"
                                            value={amounts[item.drink_id] ?? ""}
                                            onChange={(e) =>
                                                setAmounts((prev) => ({ ...prev, [item.drink_id]: e.target.value }))
                                            }
                                            className={`w-16 flex-shrink-0 rounded-lg border px-2 py-1.5 text-center text-sm focus:outline-none ${exceeds
                                                ? "border-[color-mix(in_srgb,var(--danger)_30%,transparent)] focus:border-[var(--danger)]"
                                                : "border-[var(--border)] focus:border-cyan-400"
                                                }`}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                        {totalSelectedQuantity > 0 && (
                            <p className="mt-1.5 text-xs text-[var(--text-faint)]">
                                Tổng số lượng đã chọn: <span className="font-semibold text-[var(--text-muted)]">{totalSelectedQuantity}</span>
                            </p>
                        )}
                    </div>

                                        <div className="order-3 md:col-start-1 md:row-start-2">
                        <label className="text-xs font-semibold text-[var(--text-muted)]">Ghi chú (tuỳ chọn)</label>
                        <input
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-[var(--border)] px-3 py-2.5 text-sm"
                            placeholder="VD: Cảm ơn bạn đã giúp đỡ"
                        />
                    </div>

                    <button
                        onClick={tab === "member" ? handleSendToMember : handleSendToClub}
                        disabled={submitting || selectedItems.length === 0 || invalidQuantity}
                        className="order-4 md:col-start-1 md:row-start-3 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 py-3 font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
                    >
                        <Send className="h-4 w-4" />
                        {submitting ? "Đang gửi..." : "Xác nhận gửi"}
                    </button>
                </div>
            )}
        </div>
    );
}
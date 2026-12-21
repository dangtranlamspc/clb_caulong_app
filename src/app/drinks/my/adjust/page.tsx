"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { GlassWater, Plus, X, ArrowLeft, Clock, Check, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { userDrinksApi, drinksApi } from "@/lib/api";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/auth.store";

type InventoryItem = {
    drink_id: string;
    quantity: number;
    drinks: { id: string; name: string; price: number; image_url?: string | null };
};

type CatalogDrink = { id: string; name: string; price: number; image_url?: string | null };

type MyRequest = {
    id: string;
    quantity: number;
    note?: string;
    status: "pending" | "approved" | "rejected";
    type: "add" | "deduct";
    created_at: string;
    reject_reason?: string;
    drinks?: { name: string; image_url?: string | null };
};

const formatVND = (n: number) => n.toLocaleString("vi-VN") + " đ";

const REQ_STATUS_BADGE: Record<string, string> = {
    pending: "bg-[var(--warning-soft)] text-[var(--warning)]",
    approved: "bg-[var(--success-soft)] text-[var(--success)]",
    rejected: "bg-[var(--danger-soft)] text-[var(--danger)]",
};
const REQ_STATUS_LABEL: Record<string, string> = {
    pending: "Chờ duyệt",
    approved: "Đã duyệt",
    rejected: "Từ chối",
};

export default function AdjustMyDrinksPage() {
    const userId = useAuthStore((s) => s.user?.id);
    const [tab, setTab] = useState<"deduct" | "add">("deduct");
    const [inventory, setInventory] = useState<InventoryItem[]>([]);
    const [catalog, setCatalog] = useState<CatalogDrink[]>([]);
    const [loading, setLoading] = useState(true);
    const [amounts, setAmounts] = useState<Record<string, string>>({});
    const [notes, setNotes] = useState<Record<string, string>>({});
    const [submittingId, setSubmittingId] = useState<string | null>(null);
    const [showAddDrinkModal, setShowAddDrinkModal] = useState(false);
    const [mounted, setMounted] = useState(false);

    const [myRequests, setMyRequests] = useState<MyRequest[]>([]);
    const [loadingRequests, setLoadingRequests] = useState(true);

    useEffect(() => {
        setMounted(true);
    }, []);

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

    const loadMyRequests = useCallback(async () => {
        setLoadingRequests(true);
        try {
            const { data } = await userDrinksApi.getMyRequests({ limit: 10 });
            setMyRequests(data.data ?? []);
        } catch {
        } finally {
            setLoadingRequests(false);
        }
    }, []);

    useEffect(() => {
        loadInventory();
        loadMyRequests();
        drinksApi.list().then(({ data }) => setCatalog(data ?? [])).catch(() => { });
    }, [loadInventory, loadMyRequests]);

    useEffect(() => {
        if (!userId) return;

        const channel = supabase
            .channel(`drink-wallet:${userId}`)
            .on("broadcast", { event: "wallet_updated" }, () => {
                loadInventory();
                loadMyRequests();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [userId, loadInventory, loadMyRequests]);

    const handleSelfDeduct = async (drinkId: string, owned: number) => {
        const raw = amounts[drinkId];
        const qty = Number(raw);
        if (!raw || qty <= 0) return toast.error("Nhập số lượng cần trừ");
        if (qty > owned) return toast.error("Số lượng vượt quá số bạn đang sở hữu");

        setSubmittingId(drinkId);
        try {
            await userDrinksApi.selfDeduct({
                drink_id: drinkId,
                quantity: qty,
                note: notes[drinkId]?.trim() || undefined,
            });
            toast.success(`Đã gửi yêu cầu trừ ${qty}, chờ admin duyệt`);
            setAmounts((prev) => ({ ...prev, [drinkId]: "" }));
            setNotes((prev) => ({ ...prev, [drinkId]: "" }));
            loadMyRequests();
        } catch {
        } finally {
            setSubmittingId(null);
        }
    };

    const handleSelfAdd = async (drinkId: string) => {
        const raw = amounts[drinkId];
        const qty = Number(raw);
        if (!raw || qty <= 0) return toast.error("Nhập số lượng cần cộng");

        setSubmittingId(drinkId);
        try {
            await userDrinksApi.selfAdd({
                drink_id: drinkId,
                quantity: qty,
                note: notes[drinkId]?.trim() || undefined,
            });
            toast.success(`Đã gửi yêu cầu thêm ${qty}, chờ admin duyệt`);
            setAmounts((prev) => ({ ...prev, [drinkId]: "" }));
            setNotes((prev) => ({ ...prev, [drinkId]: "" }));
            loadMyRequests();
        } catch {
        } finally {
            setSubmittingId(null);
        }
    };

    const ownedIds = new Set(inventory.map((i) => i.drink_id));
    const addableCatalog = catalog.filter((d) => !ownedIds.has(d.id));

    const currentType = tab === "add" ? "add" : "deduct";
    const visibleRequests = myRequests.filter(
        (r) => (r.type ?? "add") === currentType,
    );

    return (
        <div className="mx-auto w-full max-w-screen-2xl space-y-5 p-4 md:px-6 lg:px-8 pt-[calc(env(safe-area-inset-top)+2.5rem)]">
            <div className="flex items-center gap-2">
                <Link href="/drinks/my" className="rounded-lg p-2 hover:bg-[var(--surface-hover)]">
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <div>
                    <h1 className="text-xl font-bold text-[var(--text)]">Điều chỉnh kho nước</h1>
                    <p className="text-sm text-[var(--text-muted)]">Tự cập nhật số lượng nước bạn đang sở hữu.</p>
                </div>
            </div>

            <div className="mx-auto flex gap-1 rounded-xl bg-[var(--surface-muted)] p-1 md:w-[420px]">
                {[
                    { v: "deduct", label: "Tự trừ nước" },
                    { v: "add", label: "Tự cộng nước" },
                ].map((t) => (
                    <button
                        key={t.v}
                        onClick={() => setTab(t.v as any)}
                        className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors ${tab === t.v ? "bg-[var(--surface)] shadow-sm text-[var(--text)]" : "text-[var(--text-muted)]"
                            }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {(tab === "add" || tab === "deduct") && (
                <div className="flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--primary-soft)] px-3 py-2.5 text-xs text-[var(--primary)]">
                    <Clock className="h-4 w-4 flex-shrink-0" />
                    {tab === "add"
                        ? "Yêu cầu thêm nước sẽ được gửi tới admin duyệt trước khi cộng vào kho của bạn."
                        : "Yêu cầu trừ nước sẽ được gửi tới admin duyệt trước khi trừ khỏi kho của bạn."}
                </div>
            )}

            {loading && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--text-faint)]">
                    Đang tải...
                </div>
            )}

            {!loading && inventory.length === 0 && (
                <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-faint)]">
                    Bạn chưa sở hữu loại nước nào.
                    {tab === "add" && ' Bấm "Thêm nước" bên dưới để bắt đầu.'}
                </div>
            )}

            {!loading && inventory.length > 0 && (
                <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 md:items-start xl:grid-cols-3">
                    {inventory.map((item) => (
                        <div
                            key={item.drink_id}
                            className="space-y-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3"
                        >
                            <div className="flex items-center gap-3">
                                <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-xl bg-[var(--surface-muted)]">
                                    {item.drinks.image_url ? (
                                        <img src={item.drinks.image_url} alt={item.drinks.name} className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center">
                                            <GlassWater className="h-5 w-5 text-[var(--text-faint)]" />
                                        </div>
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-[var(--text)]">{item.drinks.name}</p>
                                    <p className="text-xs text-[var(--text-faint)]">
                                        Đang sở hữu: <span className="font-medium text-[var(--text-muted)]">{item.quantity}</span>
                                    </p>
                                </div>
                                <input
                                    type="number"
                                    min={1}
                                    placeholder="SL"
                                    value={amounts[item.drink_id] ?? ""}
                                    onChange={(e) => setAmounts((prev) => ({ ...prev, [item.drink_id]: e.target.value }))}
                                    className="w-16 rounded-lg border border-[var(--border)] px-2 py-2 text-center text-sm focus:border-cyan-500 focus:outline-none"
                                />
                                {tab === "deduct" ? (
                                    <button
                                        onClick={() => handleSelfDeduct(item.drink_id, item.quantity)}
                                        disabled={submittingId === item.drink_id}
                                        className="flex-shrink-0 rounded-lg bg-red-500 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50"
                                    >
                                        Gửi yêu cầu
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => handleSelfAdd(item.drink_id)}
                                        disabled={submittingId === item.drink_id}
                                        className="flex-shrink-0 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                                    >
                                        Gửi yêu cầu
                                    </button>
                                )}
                            </div>

                            <input
                                type="text"
                                placeholder="Ghi chú (tuỳ chọn)..."
                                value={notes[item.drink_id] ?? ""}
                                onChange={(e) => setNotes((prev) => ({ ...prev, [item.drink_id]: e.target.value }))}
                                className="w-full rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs focus:border-cyan-500 focus:outline-none"
                            />
                        </div>
                    ))}
                </div>
            )}

            {tab === "add" && (
                <button
                    onClick={() => setShowAddDrinkModal(true)}
                    className="mx-auto flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-cyan-300 md:w-[420px] bg-cyan-50 py-3 text-sm font-semibold text-cyan-600 hover:bg-cyan-100"
                >
                    <Plus className="h-4 w-4" /> Thêm nước
                </button>
            )}


            <div className="space-y-2.5 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 md:items-start xl:grid-cols-3">
                <h2 className="text-sm font-bold text-[var(--text)] md:col-span-full">Yêu cầu gần đây</h2>
                {loadingRequests && (
                    <div className="md:col-span-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-xs text-[var(--text-faint)]">
                        Đang tải...
                    </div>
                )}
                {!loadingRequests && visibleRequests.length === 0 && (
                    <div className="md:col-span-full rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-4 text-center text-xs text-[var(--text-faint)]">
                        {tab === "add"
                            ? "Bạn chưa gửi yêu cầu thêm nước nào."
                            : "Bạn chưa gửi yêu cầu trừ nước nào."}
                    </div>
                )}
                {!loadingRequests && visibleRequests.map((r) => (
                    <div key={r.id} className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
                        <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-[var(--surface-muted)]">
                            {r.drinks?.image_url ? (
                                <img src={r.drinks.image_url} alt={r.drinks?.name} className="h-full w-full object-cover" />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                    <GlassWater className="h-4 w-4 text-[var(--text-faint)]" />
                                </div>
                            )}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="truncate text-sm font-semibold text-[var(--text)]">{r.drinks?.name}</p>
                                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-0.5 ${REQ_STATUS_BADGE[r.status]}`}>
                                    {r.status === "pending" && <Clock className="w-2.5 h-2.5" />}
                                    {r.status === "approved" && <Check className="w-2.5 h-2.5" />}
                                    {r.status === "rejected" && <XCircle className="w-2.5 h-2.5" />}
                                    {REQ_STATUS_LABEL[r.status]}
                                </span>
                            </div>
                            <p className="text-xs text-[var(--text-faint)]">
                                Số lượng: {r.quantity} · {new Date(r.created_at).toLocaleDateString("vi-VN")}
                            </p>
                            {r.status === "rejected" && r.reject_reason && (
                                <p className="text-xs text-[var(--danger)] mt-0.5">Lý do: {r.reject_reason}</p>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {mounted && createPortal(
                <AnimatePresence>
                    {showAddDrinkModal && (
                        <AddNewDrinkModal
                            options={addableCatalog}
                            onClose={() => setShowAddDrinkModal(false)}
                            onSuccess={() => {
                                setShowAddDrinkModal(false);
                                loadMyRequests();
                            }}
                        />
                    )}
                </AnimatePresence>,
                document.body
            )}
        </div>
    );
}

function AddNewDrinkModal({
    options,
    onClose,
    onSuccess,
}: {
    options: CatalogDrink[];
    onClose: () => void;
    onSuccess: () => void;
}) {
    const [drinkId, setDrinkId] = useState("");
    const [quantity, setQuantity] = useState("");
    const [note, setNote] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (!drinkId) return toast.error("Vui lòng chọn loại nước");
        const qty = Number(quantity);
        if (!quantity || qty <= 0) return toast.error("Số lượng phải lớn hơn 0");

        setSubmitting(true);
        try {
            await userDrinksApi.selfAdd({
                drink_id: drinkId,
                quantity: qty,
                note: note.trim() || undefined,
            });
            toast.success("Đã gửi yêu cầu, chờ admin duyệt để thêm vào kho của bạn");
            onSuccess();
        } catch {
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div
                className="absolute inset-0 bg-black/50"
                onClick={onClose}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
            />
            <motion.div
                className="relative w-full max-w-md rounded-2xl bg-[var(--surface)] p-5 shadow-2xl"
                initial={{ opacity: 0, scale: 0.92, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: 16 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="font-bold text-[var(--text)]">Thêm loại nước mới</h3>
                    <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-faint)]">
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="mb-3.5 flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--primary-soft)] px-3 py-2.5 text-xs text-[var(--primary)]">
                    <Clock className="h-4 w-4 flex-shrink-0" />
                    Yêu cầu sẽ được gửi tới admin duyệt trước khi cộng vào kho.
                </div>

                {options.length === 0 ? (
                    <p className="py-6 text-center text-sm text-[var(--text-faint)]">
                        Bạn đã sở hữu tất cả các loại nước trong danh mục.
                    </p>
                ) : (
                    <div className="space-y-3.5">
                        <div>
                            <label className="text-xs font-semibold text-[var(--text-muted)]">Chọn loại nước</label>
                            <div className="mt-1.5 grid max-h-56 grid-cols-3 gap-2 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                                {options.map((d) => (
                                    <button
                                        key={d.id}
                                        onClick={() => setDrinkId(d.id)}
                                        className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition-colors ${drinkId === d.id ? "border-cyan-500 bg-cyan-50" : "border-[var(--border)]"
                                            }`}
                                    >
                                        <div className="h-12 w-12 overflow-hidden rounded-lg bg-[var(--surface-muted)]">
                                            {d.image_url ? (
                                                <img src={d.image_url} alt={d.name} className="h-full w-full object-cover" />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center">
                                                    <GlassWater className="h-5 w-5 text-[var(--text-faint)]" />
                                                </div>
                                            )}
                                        </div>
                                        <p className="line-clamp-2 text-[11px] font-medium text-[var(--text)]">{d.name}</p>
                                        <p className="text-[10px] text-[var(--text-faint)]">{formatVND(d.price)}</p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-[var(--text-muted)]">Số lượng</label>
                            <input
                                type="number"
                                min={1}
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-[var(--border)] px-3 py-2.5 text-sm"
                                placeholder="Nhập số lượng"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-[var(--text-muted)]">Ghi chú (tuỳ chọn)</label>
                            <input
                                type="text"
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-[var(--border)] px-3 py-2.5 text-sm"
                                placeholder="VD: Mua thêm để dự trữ"
                            />
                        </div>

                        <button
                            onClick={handleSubmit}
                            disabled={submitting || !drinkId}
                            className="w-full rounded-xl bg-emerald-500 py-3 font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
                        >
                            {submitting ? "Đang gửi..." : "Gửi yêu cầu"}
                        </button>
                    </div>
                )}
            </motion.div>
        </div >
    );
}
"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  Loader2,
  Wallet,
  Search,
  TrendingDown,
  Users,
  AlertTriangle,
  Download,
  ChevronLeft,
  ChevronRight,
  Plus,
  SlidersHorizontal,
  X,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Minus,
  Share2,
  Eye,
  CheckCircle2,
  XCircle,
  Bell,
  Inbox,
  Check,
  BellRing,
  Send,
  ArrowLeftRight,
  Info,
  ArrowDownToLine,
  ArrowUpFromLine,
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { walletAdminApi } from "@/lib/api";
import AdminTransactionDetailModal from "@/components/admin/wallet/AdminTransactionDetailModal";
import { CustomSelect } from "@/components/admin/sessions/CustomSelect";
import { subscribeAdminTopupRequests, subscribeWalletChanged } from "@/lib/wallet-events";

function fmt(n: number) {
  return new Intl.NumberFormat("vi-VN").format(n) + "đ";
}

function relativeDay(dateStr: string | null) {
  if (!dateStr) return "—";
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Hôm nay";
  if (days === 1) return "Hôm qua";
  return `${days} ngày trước`;
}

const TIER_STYLE: Record<string, { color: string; bg: string; dot: string }> = {
  "Tân thủ": { color: "text-[var(--text-muted)]", bg: "bg-[var(--surface-muted)]", dot: "🔘" },
  "Phong trào": { color: "text-[var(--success)]", bg: "bg-[var(--success-soft)]", dot: "🟢" },
  "Cứng cựa": { color: "text-cyan-700", bg: "bg-cyan-50", dot: "🔵" },
  "Chủ lực": { color: "text-[var(--primary)]", bg: "bg-[var(--primary-soft)]", dot: "🔷" },
  "Cao thủ": { color: "text-[var(--purple)]", bg: "bg-[var(--purple-soft)]", dot: "🟣" },
  "Kiện tướng": { color: "text-[var(--warning)]", bg: "bg-[var(--warning-soft)]", dot: "🥇" },
  "Đại Kiện Tướng": { color: "text-[var(--warning)]", bg: "bg-[var(--warning-soft)]", dot: "🏆" },
  "Huyền Thoại": { color: "text-[var(--pink)]", bg: "bg-[var(--pink-soft)]", dot: "👑" },
};

function RankTag({ tier, points }: { tier: string | null; points?: number }) {
  if (!tier) return <span className="text-xs text-[var(--text-faint)]">—</span>;
  const t = TIER_STYLE[tier] ?? {
    color: "text-[var(--text-muted)]",
    bg: "bg-[var(--surface-muted)]",
    dot: "•",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${t.bg} ${t.color}`}
    >
      <span>{t.dot}</span>
      {tier}
      {typeof points === "number" && (
        <span className="opacity-60">· {points}/50</span>
      )}
    </span>
  );
}

function formatThousands(value: string, allowNegative: boolean) {
  const isNegative = allowNegative && value.trim().startsWith("-");
  const digits = value.replace(/\D/g, "");
  if (!digits) return isNegative ? "-" : "";
  const formatted = Number(digits).toLocaleString("vi-VN");
  return isNegative ? `-${formatted}` : formatted;
}

function parseThousands(value: string) {
  const isNegative = value.trim().startsWith("-");
  const digits = value.replace(/\D/g, "");
  const num = digits ? Number(digits) : 0;
  return isNegative ? -num : num;
}

function StatusBadge({ balance }: { balance: number }) {
  if (balance < 0)
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--danger-soft)] text-[var(--danger)] whitespace-nowrap">
        Âm ví
      </span>
    );
  if (balance === 0)
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--surface-muted)] text-[var(--text-muted)] whitespace-nowrap">
        Hết tiền
      </span>
    );
  if (balance < 50000)
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--warning-soft)] text-[var(--warning)] whitespace-nowrap">
        Sắp hết
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--success-soft)] text-[var(--success)] whitespace-nowrap">
      Bình thường
    </span>
  );
}

function MemberMobileCard({
  m,
  active,
  onSelect,
  onRemind,
  reminding,
  delay,
}: {
  m: any;
  active: boolean;
  onSelect: () => void;
  onRemind: () => void;
  reminding: boolean;
  delay: number;
}) {
  const isNegative = m.balance < 0;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      style={{ animationDelay: `${delay}ms` }}
      className={`w-full flex flex-col text-left cursor-pointer rounded-2xl bg-[var(--surface)] border transition-all duration-150 active:scale-[0.98] animate-row-fade overflow-hidden ${active
        ? "border-[color-mix(in_srgb,var(--primary)_30%,transparent)] ring-2 ring-blue-100 shadow-lg"
        : "border-[var(--border)] shadow-[0_0_0_1px_rgba(0,0,0,0.03),0_2px_6px_rgba(0,0,0,0.06),0_8px_20px_-4px_rgba(0,0,0,0.1)]"
        }`}
    >
      <div className="flex items-center gap-3 px-4 pt-3.5 pb-2.5">
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0 overflow-hidden">
          {m.avatar_url ? (
            <img
              src={m.avatar_url}
              alt={m.full_name}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            m.full_name[0]
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="font-semibold text-[var(--text)] truncate text-sm leading-tight">
            {m.full_name}
          </p>
          <p className="text-xs text-[var(--text-faint)] mt-0.5 truncate">{m.phone}</p>
        </div>

        <span
          className={`text-base font-bold whitespace-nowrap flex-shrink-0 ${isNegative ? "text-[var(--danger)]" : "text-[var(--text)]"}`}
        >
          {fmt(m.balance)}
        </span>
      </div>

      <div className="flex items-center flex-wrap gap-1.5 px-4 pb-3">
        {m.tier && <RankTag tier={m.tier} points={m.total_points} />}
        <StatusBadge balance={m.balance} />
      </div>

      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-[var(--border)] bg-[var(--surface-muted)]/40 min-h-[52px]">
        <p className="min-w-0 flex-1 text-[11px] leading-snug text-[var(--text-faint)] truncate">
          Buổi gần nhất:{" "}
          <span className="text-[var(--text-muted)] font-medium">
            {relativeDay(m.last_session_at)}
          </span>
        </p>

        {isNegative && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemind();
            }}
            disabled={reminding}
            className="shrink-0 whitespace-nowrap flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold shadow-sm active:scale-95 disabled:opacity-50 transition-transform duration-150"
          >
            {reminding ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <BellRing className="w-4 h-4 text-white" />
            )}
            Nhắc nợ
          </button>
        )}
      </div>
    </div>
  );
}

function Checkbox({
  checked,
  indeterminate,
  onChange,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
}) {
  const active = checked || indeterminate;
  return (
    <button
      type="button"
      onClick={onChange}
      className={`relative w-[18px] h-[18px] rounded-[6px] border-[1.5px] flex items-center justify-center transition-all duration-150 ease-out active:scale-80 ${active
        ? "bg-blue-600 border-blue-600 shadow-sm shadow-blue-200"
        : "bg-[var(--surface)] border-[var(--border-strong)] hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]"
        }`}
    >
      <Minus
        className={`absolute w-2.5 h-2.5 text-white transition-all duration-150 ease-out ${indeterminate ? "scale-100 opacity-100" : "scale-0 opacity-0"
          }`}
        strokeWidth={3}
      />
      <Check
        className={`absolute w-3 h-3 text-white transition-all duration-150 ease-out ${checked && !indeterminate ? "scale-100 opacity-100" : "scale-0 opacity-0"
          }`}
        strokeWidth={3}
      />
    </button>
  );
}

async function ensureReceiptFonts() {
  try {
    if (!document.querySelector("link[data-receipt-fonts]")) {
      await new Promise<void>((resolve) => {
        const l = document.createElement("link");
        l.rel = "stylesheet";
        l.setAttribute("data-receipt-fonts", "1");
        l.href =
          "https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Semi+Condensed:wght@500;600&family=Barlow+Condensed:wght@600;700&display=swap";
        l.onload = () => resolve();
        l.onerror = () => resolve();
        document.head.appendChild(l);
        setTimeout(resolve, 3000);
      });
    }
    const sample = "Sao kê ví Số dư hiện tại ĐđẾỂỄ Lịch sử giao dịch Tổng đã chọn 0123456789.đ";
    await Promise.race([
      Promise.all([
        document.fonts.load("500 20px 'Barlow'", sample),
        document.fonts.load("600 20px 'Barlow'", sample),
        document.fonts.load("500 18px 'Barlow Semi Condensed'", sample),
        document.fonts.load("700 52px 'Barlow Condensed'", sample),
      ]),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
  } catch {
  }
}

function drawReceiptBackground(
  ctx: CanvasRenderingContext2D,
  bgImg: HTMLImageElement | null,
  W: number,
  H: number,
) {
  const base = ctx.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, "#f6f8fb");
  base.addColorStop(1, "#e7edf5");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);
  if (!bgImg) return;

  const iw = bgImg.naturalWidth;
  const ih = bgImg.naturalHeight;
  const k = W / iw;
  const fullH = ih * k;
  ctx.imageSmoothingQuality = "high";

  if (H <= fullH) {
    ctx.drawImage(bgImg, 0, 0, W, fullH);
    return;
  }

  const A = 0.55;
  const B = 0.68;
  const topH = ih * A * k;
  const botH = ih * (1 - B) * k;
  const bandH = ih * (B - A) * k;
  const midH = H - topH - botH;

  if (midH <= bandH * 4) {
    ctx.drawImage(bgImg, 0, ih * A, iw, ih * (B - A), 0, topH - 1, W, midH + 2);
  } else {
    let y = topH;
    let flip = false;
    while (y < topH + midH) {
      const h = Math.min(bandH, topH + midH - y);
      const srcH = h / k;
      if (!flip) {
        ctx.drawImage(bgImg, 0, ih * A, iw, srcH, 0, y - 0.5, W, h + 1);
      } else {
        ctx.save();
        ctx.translate(0, y);
        ctx.scale(1, -1);
        ctx.drawImage(bgImg, 0, ih * B - srcH, iw, srcH, 0, -h - 0.5, W, h + 1);
        ctx.restore();
      }
      y += h;
      flip = !flip;
    }
  }
  ctx.drawImage(bgImg, 0, 0, iw, ih * A, 0, 0, W, topH);
  ctx.drawImage(bgImg, 0, ih * B, iw, ih * (1 - B), 0, H - botH, W, botH);
}


function PayOnBehalfSheet({
  member,
  onClose,
  onDone,
}: {
  member: any;
  onClose: () => void;
  onDone: (newBalance: number) => void;
}) {
  const debt = member.balance < 0 ? Math.abs(member.balance) : 0;

  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [payer, setPayer] = useState<any | null>(null);
  const [amountDisplay, setAmountDisplay] = useState(
    debt > 0 ? debt.toLocaleString("vi-VN") : "",
  );
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const amount = parseThousands(amountDisplay);
  const notEnough = payer ? amount > payer.balance : false;
  const canSubmit = Boolean(payer) && amount >= 1000 && !notEnough && !submitting;
  const hasQuery = search.trim().length > 0;

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleClose = () => {
    if (submitting) return;
    setVisible(false);
    setTimeout(onClose, 250);
  };

  useEffect(() => {
    if (payer) return;

    const q = search.trim();
    if (!q) {
      setSearching(false);
      return; // không fetch khi chưa gõ gì (giữ results cũ để animation thu lại không bị giật)
    }

    let cancelled = false;
    setSearching(true); // báo "Đang tìm..." ngay, tránh nháy "Không tìm thấy"
    const t = setTimeout(async () => {
      try {
        const { data } = await walletAdminApi.listMembers({
          search: q,
          limit: 8,
          page: 1,
          sort_by: "balance",
          sort_order: "desc",
        });
        if (!cancelled) {
          setResults((data.data ?? []).filter((m: any) => m.id !== member.id));
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [search, payer, member.id]);

  const handleSubmit = async () => {
    if (!canSubmit || !payer) return;
    setSubmitting(true);
    try {
      const { data } = await walletAdminApi.payOnBehalf(member.id, {
        from_user_id: payer.id,
        amount,
        note: note.trim() || undefined,
      });
      toast.success(data.message ?? "Đã thanh toán hộ");
      onDone(data.to_new_balance);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Thanh toán hộ thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="absolute inset-0 z-20 flex items-end">
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
        onClick={handleClose}
      />
      <div
        className={`relative w-full max-h-[92%] overflow-y-auto overscroll-contain rounded-t-2xl bg-[var(--surface)] border-t border-[var(--border)] shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${visible ? "translate-y-0" : "translate-y-full"}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--purple-soft)] text-[var(--purple)] flex items-center justify-center flex-shrink-0">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-[var(--text)] text-sm">Thanh toán hộ</p>
              <p className="text-[11px] text-[var(--text-faint)] truncate">
                Dùng ví người khác để thanh toán cho {member.full_name}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-7 h-7 rounded-full bg-[var(--surface-muted)] flex items-center justify-center hover:bg-[var(--border-strong)] flex-shrink-0"
          >
            <X className="w-4 h-4 text-[var(--text-muted)]" />
          </button>
        </div>

        <div className="px-4 pb-4 space-y-3">
          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1.5">Thanh toán cho ví</p>
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5">
              <span className="text-sm font-semibold text-[var(--text)] truncate">
                {member.full_name}
              </span>
              <span className="text-right flex-shrink-0 ml-3">
                <span className="block text-[10px] text-[var(--text-faint)]">
                  {debt > 0 ? "Dư nợ hiện tại" : "Số dư hiện tại"}
                </span>
                <span
                  className={`text-sm font-bold tabular-nums ${debt > 0 ? "text-[var(--danger)]" : "text-[var(--text)]"}`}
                >
                  {debt > 0 ? fmt(debt) : fmt(member.balance)}
                </span>
              </span>
            </div>
          </div>

          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1.5">Trả từ ví của</p>
            {payer ? (
              <div className="flex items-center justify-between rounded-xl border border-[color-mix(in_srgb,var(--purple)_40%,transparent)] bg-[var(--purple-soft)] px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text)] truncate">{payer.full_name}</p>
                  <p className="text-[11px] text-[var(--text-faint)]">{payer.phone}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  <div className="text-right">
                    <span className="block text-[10px] text-[var(--text-faint)]">Số dư</span>
                    <span className={`text-sm font-bold tabular-nums ${payer.balance < 0 ? "text-[var(--danger)]" : "text-[var(--success)]"}`}>
                      {fmt(payer.balance)}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setPayer(null);
                      setSearch("");
                    }}
                    className="w-6 h-6 rounded-full bg-[var(--surface)] flex items-center justify-center hover:bg-[var(--border-strong)]"
                    aria-label="Chọn lại"
                  >
                    <X className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border)] overflow-hidden bg-[var(--surface)]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-faint)]" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Nhập tên hoặc số điện thoại để tìm..."
                    className="w-full pl-8 pr-3 py-2.5 text-base sm:text-sm bg-[var(--surface)] text-[var(--text)] focus:outline-none"
                  />
                </div>

                {/* Danh sách: trượt xuống + fade khi bắt đầu gõ */}
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${hasQuery ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
                    }`}
                  aria-hidden={!hasQuery}
                >
                  <div className="overflow-hidden">
                    <div className="max-h-48 overflow-y-auto overscroll-contain scrollbar-hide border-t border-[var(--border)]">
                      {searching ? (
                        <p className="py-4 text-center text-xs text-[var(--text-faint)]">Đang tìm...</p>
                      ) : results.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[var(--text-faint)]">Không tìm thấy thành viên</p>
                      ) : (
                        results.map((m, i) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setPayer(m)}
                            style={{ animationDelay: `${Math.min(i, 6) * 30}ms` }}
                            className="animate-row-fade w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-[var(--surface-hover)] border-b border-[var(--border)] last:border-b-0 transition-colors duration-150"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--text)] truncate">{m.full_name}</p>
                              <p className="text-[11px] text-[var(--text-faint)]">{m.phone}</p>
                            </div>
                            <span
                              className={`text-sm font-bold tabular-nums flex-shrink-0 ${m.balance < 0 ? "text-[var(--danger)]" : "text-[var(--text)]"
                                }`}
                            >
                              {fmt(m.balance)}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs text-[var(--text-muted)]">Số tiền thanh toán</p>
              {debt > 0 && (
                <button
                  type="button"
                  onClick={() => setAmountDisplay(debt.toLocaleString("vi-VN"))}
                  className="text-[11px] font-semibold text-[var(--purple)] hover:underline"
                >
                  Trả đúng dư nợ ({fmt(debt)})
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={amountDisplay}
                onChange={(e) => setAmountDisplay(formatThousands(e.target.value, false))}
                placeholder="0"
                className={`w-full pl-3 pr-8 py-2.5 text-base sm:text-sm font-semibold rounded-xl border bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:ring-2 ${notEnough
                  ? "border-[var(--danger)] focus:ring-red-100"
                  : "border-[var(--border)] focus:border-[var(--purple)] focus:ring-[color-mix(in_srgb,var(--purple)_25%,transparent)]"
                  }`}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[var(--text-faint)]">đ</span>
            </div>
            {notEnough && payer && (
              <p className="mt-1 text-[11px] text-[var(--danger)]">
                Ví {payer.full_name} chỉ còn {fmt(payer.balance)}, không đủ để trả {fmt(amount)}.
              </p>
            )}
          </div>

          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1.5">Nội dung (tuỳ chọn)</p>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Thanh toán hộ phí buổi chơi 08/11"
              className="w-full px-3 py-2.5 text-base sm:text-sm rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--purple)]"
            />
          </div>

          {payer && amount >= 1000 && !notEnough && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] overflow-hidden">
              {/* Ví bị trừ */}
              <div className="flex items-center gap-3 px-3.5 py-3">
                <div className="w-8 h-8 rounded-full bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {payer.full_name?.[0]?.toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--text)] truncate">{payer.full_name}</p>
                  <p className="text-[11px] text-[var(--text-faint)]">Ví bị trừ</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold tabular-nums text-[var(--danger)]">−{fmt(amount)}</p>
                  <p className="text-[11px] tabular-nums text-[var(--text-faint)]">
                    {fmt(payer.balance)} → <span className="text-[var(--text-muted)] font-medium">{fmt(payer.balance - amount)}</span>
                  </p>
                </div>
              </div>

              {/* Mũi tên nối */}
              <div className="relative h-px bg-[var(--border)]">
                <span className="absolute left-7 -translate-x-1/2 -top-2.5 w-5 h-5 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center">
                  <ArrowDown className="w-3 h-3 text-[var(--text-faint)]" />
                </span>
              </div>

              {/* Ví được cộng */}
              <div className="flex items-center gap-3 px-3.5 py-3">
                <div className="w-8 h-8 rounded-full bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {member.full_name?.[0]?.toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--text)] truncate">{member.full_name}</p>
                  <p className="text-[11px] text-[var(--text-faint)]">Ví được cộng</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold tabular-nums text-[var(--success)]">+{fmt(amount)}</p>
                  <p className="text-[11px] tabular-nums text-[var(--text-faint)]">
                    {fmt(member.balance)} → <span className="text-[var(--text-muted)] font-medium">{fmt(member.balance + amount)}</span>
                  </p>
                </div>
              </div>

              {/* Ghi chú */}
              <div className="flex items-center gap-2 px-3.5 py-2 border-t border-[var(--border)] bg-[var(--surface)]">
                <Info className="w-3.5 h-3.5 text-[var(--text-faint)] flex-shrink-0" />
                <p className="text-[11px] leading-snug text-[var(--text-muted)]">
                  Cả hai thành viên sẽ nhận được thông báo sau khi xác nhận.
                </p>
              </div>
            </div>
          )}

          {/* Nút */}
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleClose}
              disabled={submitting}
              className="flex-1 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] text-sm font-semibold active:scale-[0.98] disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="flex-[2] min-h-[44px] rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Xác nhận thanh toán hộ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TransferSheet({
  member,
  onClose,
  onDone,
}: {
  member: any; // ví đang chọn = người chuyển
  onClose: () => void;
  onDone: (newBalance: number) => void;
}) {
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [receiver, setReceiver] = useState<any | null>(null);
  const [amountDisplay, setAmountDisplay] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const amount = parseThousands(amountDisplay);
  const notEnough = amount > member.balance;
  const canSubmit = Boolean(receiver) && amount >= 1000 && !notEnough && !submitting;
  const hasQuery = search.trim().length > 0;

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleClose = () => {
    if (submitting) return;
    setVisible(false);
    setTimeout(onClose, 250);
  };

  useEffect(() => {
    if (receiver) return;

    const q = search.trim();
    if (!q) {
      setSearching(false);
      return; // không fetch khi chưa gõ gì (giữ results cũ để animation thu lại không bị giật)
    }

    let cancelled = false;
    setSearching(true); // báo "Đang tìm..." ngay, tránh nháy "Không tìm thấy"
    const t = setTimeout(async () => {
      try {
        const { data } = await walletAdminApi.listMembers({
          search: q,
          limit: 8,
          page: 1,
          sort_by: "full_name",
          sort_order: "asc",
        });
        if (!cancelled) {
          setResults((data.data ?? []).filter((m: any) => m.id !== member.id));
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [search, receiver, member.id]);

  const handleSubmit = async () => {
    if (!canSubmit || !receiver) return;
    setSubmitting(true);
    try {
      const { data } = await walletAdminApi.transfer(member.id, {
        to_user_id: receiver.id,
        amount,
        note: note.trim() || undefined,
      });
      toast.success(data.message ?? "Đã chuyển tiền");
      onDone(data.new_balance);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Chuyển tiền thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="absolute inset-0 z-20 flex items-end">
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
        onClick={handleClose}
      />
      <div
        className={`relative w-full max-h-[92%] overflow-y-auto overscroll-contain rounded-t-2xl bg-[var(--surface)] border-t border-[var(--border)] shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${visible ? "translate-y-0" : "translate-y-full"}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center flex-shrink-0">
              <Send className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-[var(--text)] text-sm">Chuyển tiền</p>
              <p className="text-[11px] text-[var(--text-faint)] truncate">
                Chuyển từ ví của {member.full_name} sang ví thành viên khác
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-7 h-7 rounded-full bg-[var(--surface-muted)] flex items-center justify-center hover:bg-[var(--border-strong)] flex-shrink-0"
          >
            <X className="w-4 h-4 text-[var(--text-muted)]" />
          </button>
        </div>

        <div className="px-4 pb-4 space-y-3">
          {/* Người chuyển */}
          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1.5">Chuyển từ ví</p>
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5">
              <span className="text-sm font-semibold text-[var(--text)] truncate">{member.full_name}</span>
              <span className="text-right flex-shrink-0 ml-3">
                <span className="block text-[10px] text-[var(--text-faint)]">Số dư hiện tại</span>
                <span className="text-sm font-bold tabular-nums text-[var(--success)]">{fmt(member.balance)}</span>
              </span>
            </div>
          </div>

          {/* Người nhận */}
          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1.5">Chuyển đến ví của</p>
            {receiver ? (
              <div className="flex items-center justify-between rounded-xl border border-[color-mix(in_srgb,var(--primary)_40%,transparent)] bg-[var(--primary-soft)] px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text)] truncate">{receiver.full_name}</p>
                  <p className="text-[11px] text-[var(--text-faint)]">{receiver.phone}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  <div className="text-right">
                    <span className="block text-[10px] text-[var(--text-faint)]">Số dư</span>
                    <span className={`text-sm font-bold tabular-nums ${receiver.balance < 0 ? "text-[var(--danger)]" : "text-[var(--text)]"}`}>
                      {fmt(receiver.balance)}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setReceiver(null);
                      setSearch("");
                    }}
                    className="w-6 h-6 rounded-full bg-[var(--surface)] flex items-center justify-center hover:bg-[var(--border-strong)]"
                    aria-label="Chọn lại"
                  >
                    <X className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border)] overflow-hidden bg-[var(--surface)]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-faint)]" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Nhập tên hoặc số điện thoại để tìm..."
                    className="w-full pl-8 pr-3 py-2.5 text-base sm:text-sm bg-[var(--surface)] text-[var(--text)] focus:outline-none"
                  />
                </div>

                {/* Danh sách: trượt xuống + fade khi bắt đầu gõ */}
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${hasQuery ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
                    }`}
                  aria-hidden={!hasQuery}
                >
                  <div className="overflow-hidden">
                    <div className="max-h-48 overflow-y-auto overscroll-contain scrollbar-hide border-t border-[var(--border)]">
                      {searching ? (
                        <p className="py-4 text-center text-xs text-[var(--text-faint)]">Đang tìm...</p>
                      ) : results.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[var(--text-faint)]">Không tìm thấy thành viên</p>
                      ) : (
                        results.map((m, i) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setReceiver(m)}
                            style={{ animationDelay: `${Math.min(i, 6) * 30}ms` }}
                            className="animate-row-fade w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-[var(--surface-hover)] border-b border-[var(--border)] last:border-b-0 transition-colors duration-150"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--text)] truncate">{m.full_name}</p>
                              <p className="text-[11px] text-[var(--text-faint)]">{m.phone}</p>
                            </div>
                            <span
                              className={`text-sm font-bold tabular-nums flex-shrink-0 ${m.balance < 0 ? "text-[var(--danger)]" : "text-[var(--text)]"
                                }`}
                            >
                              {fmt(m.balance)}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Số tiền */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs text-[var(--text-muted)]">Số tiền chuyển</p>
              <button
                type="button"
                onClick={() => setAmountDisplay(member.balance.toLocaleString("vi-VN"))}
                className="text-[11px] font-semibold text-[var(--primary)] hover:underline"
              >
                Chuyển hết ({fmt(member.balance)})
              </button>
            </div>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={amountDisplay}
                onChange={(e) => setAmountDisplay(formatThousands(e.target.value, false))}
                placeholder="0"
                className={`w-full pl-3 pr-8 py-2.5 text-base sm:text-sm font-semibold rounded-xl border bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:ring-2 ${notEnough
                  ? "border-[var(--danger)] focus:ring-red-100"
                  : "border-[var(--border)] focus:border-[var(--primary)] focus:ring-[color-mix(in_srgb,var(--primary)_25%,transparent)]"
                  }`}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[var(--text-faint)]">đ</span>
            </div>
            {notEnough && (
              <p className="mt-1 text-[11px] text-[var(--danger)]">
                Ví {member.full_name} chỉ còn {fmt(member.balance)}, không đủ để chuyển {fmt(amount)}.
              </p>
            )}
          </div>

          {/* Nội dung */}
          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1.5">Nội dung (tuỳ chọn)</p>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              placeholder="Ví dụ: Chuyển tiền cầu buổi 08/11"
              className="w-full px-3 py-2.5 text-base sm:text-sm rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--primary)]"
            />
          </div>

          {/* Xem trước */}
          {receiver && amount >= 1000 && !notEnough && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] overflow-hidden">
              <div className="flex items-center gap-3 px-3.5 py-3">
                <div className="w-8 h-8 rounded-full bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {member.full_name?.[0]?.toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--text)] truncate">{member.full_name}</p>
                  <p className="text-[11px] text-[var(--text-faint)]">Người chuyển</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold tabular-nums text-[var(--danger)]">−{fmt(amount)}</p>
                  <p className="text-[11px] tabular-nums text-[var(--text-faint)]">
                    {fmt(member.balance)} → <span className="text-[var(--text-muted)] font-medium">{fmt(member.balance - amount)}</span>
                  </p>
                </div>
              </div>

              <div className="relative h-px bg-[var(--border)]">
                <span className="absolute left-7 -translate-x-1/2 -top-2.5 w-5 h-5 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center">
                  <ArrowDown className="w-3 h-3 text-[var(--text-faint)]" />
                </span>
              </div>

              <div className="flex items-center gap-3 px-3.5 py-3">
                <div className="w-8 h-8 rounded-full bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {receiver.full_name?.[0]?.toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--text)] truncate">{receiver.full_name}</p>
                  <p className="text-[11px] text-[var(--text-faint)]">Người nhận</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold tabular-nums text-[var(--success)]">+{fmt(amount)}</p>
                  <p className="text-[11px] tabular-nums text-[var(--text-faint)]">
                    {fmt(receiver.balance)} → <span className="text-[var(--text-muted)] font-medium">{fmt(receiver.balance + amount)}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3.5 py-2 border-t border-[var(--border)] bg-[var(--surface)]">
                <Info className="w-3.5 h-3.5 text-[var(--text-faint)] flex-shrink-0" />
                <p className="text-[11px] leading-snug text-[var(--text-muted)]">
                  Người chuyển và người nhận đều nhận được thông báo sau khi xác nhận.
                </p>
              </div>
            </div>
          )}

          {/* Nút */}
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleClose}
              disabled={submitting}
              className="flex-1 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] text-sm font-semibold active:scale-[0.98] disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="flex-[2] min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Xác nhận chuyển tiền
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


function MemberPanel({
  member,
  onClose,
  onChanged,
  onSelectTx,
  onTransactionsLoaded,
}: {
  member: any;
  onClose: () => void;
  onChanged: (newBalance?: number) => void;
  onSelectTx: (tx: any) => void;
  onTransactionsLoaded: (transactions: any[]) => void;
}) {
  const [showTopup, setShowTopup] = useState(false);
  const [showDeduct, setShowDeduct] = useState(false);
  const [showPayFor, setShowPayFor] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [amountDisplay, setAmountDisplay] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingTx, setLoadingTx] = useState(true);
  const [walletStats, setWalletStats] = useState<{
    total_topup: number;
    total_spent: number;
    debt: number;
  } | null>(null);

  const [selectedTxIds, setSelectedTxIds] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);

  const lastCountRef = useRef(0);
  if (selectedTxIds.size > 0) lastCountRef.current = selectedTxIds.size;
  const shownCount = selectedTxIds.size || lastCountRef.current;
  const hasSelection = selectedTxIds.size > 0;

  const toggleTxSelect = (id: string) => {
    setSelectedTxIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDeleteSelected = async () => {
    if (selectedTxIds.size === 0) return;
    if (!window.confirm(`Xoá ${selectedTxIds.size} giao dịch đã chọn? Số dư ví sẽ được hoàn tác tương ứng.`)) {
      return;
    }
    setDeleting(true);
    try {
      const { data } = await walletAdminApi.deleteTransactions(
        member.id,
        Array.from(selectedTxIds),
      );
      toast.success(data.message ?? "Đã xoá giao dịch");
      setSelectedTxIds(new Set());
      await fetchTx();
      onChanged(data.new_balance);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Xoá giao dịch thất bại");
    } finally {
      setDeleting(false);
    }
  };

  const receiptRef = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState<null | "all" | "selected">(null);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [receiptTxs, setReceiptTxs] = useState<any[] | null>(null);
  const receiptList = receiptTxs ?? transactions; // null = chia sẻ tất cả

  const amount = parseThousands(amountDisplay);
  const formOpen = showTopup || showDeduct;

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAmountDisplay(formatThousands(e.target.value, false));
  };

  const fetchTx = useCallback(async () => {
    setLoadingTx(true);
    try {
      const { data } = await walletAdminApi.getMemberTransactions(member.id, {
        limit: 1000,
      });
      const tx = data.data ?? [];
      setTransactions(tx);
      onTransactionsLoaded(tx);
    } finally {
      setLoadingTx(false);
    }
    // Tổng nạp / tổng chi / công nợ: lỗi thì giữ số cũ, không chặn danh sách giao dịch
    try {
      const { data: w } = await walletAdminApi.getMemberWallet(member.id);
      if (w?.summary) setWalletStats(w.summary);
    } catch { }
  }, [member.id, onTransactionsLoaded]);

  useEffect(() => {
    fetchTx();
    setSelectedTxIds(new Set());
  }, [fetchTx]);

  useEffect(() => {
    const unsubscribe = subscribeWalletChanged(() => fetchTx());
    return unsubscribe;
  }, [fetchTx]);

  const closeForm = () => {
    setShowTopup(false);
    setShowDeduct(false);
    setAmountDisplay("");
    setNote("");
  };

  const handleSubmit = async (mode: "topup" | "deduct") => {
    const finalAmount = mode === "deduct" ? -Math.abs(amount) : amount;

    if (!finalAmount || (mode === "topup" && finalAmount < 1000)) {
      toast.error("Số tiền không hợp lệ");
      return;
    }
    setSubmitting(true);
    try {
      const { data } =
        mode === "topup"
          ? await walletAdminApi.manualTopup(member.id, finalAmount, note || undefined)
          : await walletAdminApi.manualAdjust(member.id, finalAmount, note || undefined);

      toast.success("Đã cập nhật số dư");
      closeForm();
      fetchTx();
      onChanged(data.new_balance);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSign = () => {
    setAmountDisplay((prev) => {
      const trimmed = prev.trim();
      if (trimmed.startsWith("-")) return trimmed.slice(1);
      return trimmed ? `-${trimmed}` : "-";
    });
  };


  const handleExportExcel = async () => {
    if (exportingExcel) return;
    setExportingExcel(true);
    try {
      const { data } = await walletAdminApi.exportMemberReport(member.id);
      const blob = new Blob([data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const slug =
        String(member.full_name ?? "thanh-vien")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/đ/g, "d")
          .replace(/Đ/g, "D")
          .replace(/[^a-zA-Z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .toLowerCase() || "thanh-vien";
      const a = document.createElement("a");
      a.href = url;
      a.download = `bao-cao-vi-${slug}-${format(new Date(), "yyyy-MM-dd")}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Đã xuất báo cáo Excel");
    } catch (err: any) {
      toast.error("Xuất báo cáo thất bại");
    } finally {
      setExportingExcel(false);
    }
  };

  const handleShareImage = async (kind: "all" | "selected") => {
    if (sharing) return;
    if (kind === "selected" && selectedTxIds.size === 0) return;

    setSharing(kind);
    try {
      const list: any[] =
        kind === "selected"
          ? transactions.filter((t: any) => selectedTxIds.has(t.id))
          : transactions;

      const W = 390;
      const SVG_SCALE = 3;
      const PAD = 22;
      const CW = W - PAD * 2;

      const FALLBACK =
        "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
      const SANS = `-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,Helvetica,Arial,sans-serif`;
      const HEAD = `'Barlow',${FALLBACK}`;
      const ROWNUM = `'Barlow Semi Condensed','Barlow',${FALLBACK}`;
      const AMOUNT = `'Barlow Condensed','Barlow',${FALLBACK}`;

      const NAVY = "#10294a";
      const ICON = "#1e3a5f";
      const MUTED = "#8a9bb5";
      const SOFT = "#445a7a";
      const LINE = "rgba(16,41,74,0.14)";
      const GREEN = "#059669";
      const RED = "#dc2626";

      const BG_SRC = "/bg/receipt-bg.webp";
      const QR_SRC = "/qr/qr-ng-ngoi.webp";
      const SHOW_QR = true;

      const lastName = (member.full_name ?? "").trim().split(/\s+/).pop() ?? "";
      const noDiacritics = lastName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D");
      const transferNote = `BNB NAP VI ${noDiacritics}`.trim();

      const MAX_CANVAS_PX = 14_000_000;
      const MAX_HEIGHT = 30000;

      const exportedAt = `Xuất lúc ${format(new Date(), "HH:mm, dd/MM/yyyy", { locale: vi })}`;
      const txLabel = (tx: any) =>
        (tx.type === "manual_expense" || tx.type === "manual_credit") && tx.description
          ? tx.description
          : tx.title ?? "";

      const loadImg = (src: string, cors = false) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          if (cors) img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = src;
        });

      const svgImg = (inner: string, color: string, size: number) => {
        const px = size * SVG_SCALE;
        const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
        return loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(s));
      };

      const P = {
        user: `<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>`,
        phone: `<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>`,
        star: `<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>`,
        doc: `<path d="M6 3h10l3 3v15H6z"/><path d="M9 9h7M9 13h7M9 17h5"/>`,
        wallet: `<path d="M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/><path d="M3 7l12-3v3M17 14h.01"/>`,
        card: `<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/>`,
        bank: `<path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>`,
        chat: `<path d="M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.5A8 8 0 1 1 21 12z"/>`,
        copy: `<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>`,
      };

      const [icUser, icPhone, icStar, icDoc, icWallet, icCard, icBank, icChat, icCopy, bgImg, qrImg] =
        await Promise.all([
          svgImg(P.user, ICON, 22),
          svgImg(P.phone, ICON, 22),
          svgImg(P.star, ICON, 22),
          svgImg(P.doc, ICON, 22),
          svgImg(P.wallet, ICON, 16),
          svgImg(P.card, ICON, 22),
          svgImg(P.bank, ICON, 22),
          svgImg(P.chat, ICON, 22),
          svgImg(P.copy, "#2563eb", 16),
          loadImg(BG_SRC, true),
          SHOW_QR ? loadImg(QR_SRC, true) : Promise.resolve(null),
        ]);

      await ensureReceiptFonts();

      const render = (ctx: CanvasRenderingContext2D, H: number): number => {
        const fontStr = (size: number, weight = 500, italic = false, family = SANS) =>
          `${italic ? "italic " : ""}${weight} ${size}px ${family}`;

        type TOpt = {
          size?: number; weight?: number; color?: string; align?: "left" | "center" | "right";
          italic?: boolean; family?: string; spacing?: number;
        };

        const measure = (s: string, o: TOpt = {}) => {
          const { size = 13, weight = 500, italic = false, family = SANS, spacing = 0 } = o;
          ctx.font = fontStr(size, weight, italic, family);
          return ctx.measureText(s).width + spacing * Math.max(0, [...s].length - 1);
        };

        const text = (s: string, x: number, cy: number, o: TOpt = {}) => {
          const { size = 13, weight = 500, color = NAVY, align = "left", italic = false, family = SANS, spacing = 0 } = o;
          ctx.font = fontStr(size, weight, italic, family);
          ctx.fillStyle = color;
          ctx.textBaseline = "alphabetic";
          const by = cy + size * 0.35;
          if (!spacing) {
            ctx.textAlign = align;
            ctx.fillText(s, x, by);
            return;
          }
          const total = measure(s, o);
          let sx = x;
          if (align === "center") sx = x - total / 2;
          else if (align === "right") sx = x - total;
          ctx.textAlign = "left";
          for (const ch of [...s]) {
            ctx.fillText(ch, sx, by);
            sx += ctx.measureText(ch).width + spacing;
          }
        };

        const wrap = (s: string, maxW: number, o: TOpt = {}) => {
          const words = String(s).split(/\s+/);
          const lines: string[] = [];
          let cur = "";
          for (const w of words) {
            const t = cur ? cur + " " + w : w;
            if (measure(t, o) <= maxW || !cur) cur = t;
            else { lines.push(cur); cur = w; }
          }
          if (cur) lines.push(cur);
          return lines.length ? lines : [""];
        };

        const rr = (x: number, y: number, w: number, h: number, r: number) => {
          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.arcTo(x + w, y, x + w, y + h, r);
          ctx.arcTo(x + w, y + h, x, y + h, r);
          ctx.arcTo(x, y + h, x, y, r);
          ctx.arcTo(x, y, x + w, y, r);
          ctx.closePath();
        };

        const fillRR = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
          ctx.fillStyle = fill;
          rr(x, y, w, h, r);
          ctx.fill();
        };

        const hline = (x1: number, x2: number, y: number, color = LINE) => {
          ctx.fillStyle = color;
          ctx.fillRect(x1, y, x2 - x1, 1);
        };

        const dline = (x1: number, x2: number, y: number) => {
          ctx.save();
          ctx.strokeStyle = LINE;
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(x1, y + 0.5);
          ctx.lineTo(x2, y + 0.5);
          ctx.stroke();
          ctx.restore();
        };

        const icon = (img: HTMLImageElement | null, x: number, cy: number, w: number, h = w) => {
          if (img) ctx.drawImage(img, x, cy - h / 2, w, h);
        };

        // ── nền ──
        drawReceiptBackground(ctx, bgImg, W, H);

        // ── header ──
        text("SAO KÊ VÍ", W / 2, 38, { size: 20, weight: 500, family: HEAD, align: "center", spacing: 3 });
        text("BNB BADMINTON CLUB", W / 2, 62, { size: 9, weight: 500, family: HEAD, color: MUTED, align: "center", spacing: 4 });
        hline(W / 2 - 22, W / 2 + 22, 74, "rgba(16,41,74,0.35)");
        text("PLAY  •  FRIENDS  •  GOOD VIBES", W / 2, 92, {
          size: 8, weight: 500, family: HEAD, color: "#42536e", align: "center", spacing: 3.5,
        });

        // ── số dư ──
        const negative = member.balance < 0;
        text("SỐ DƯ HIỆN TẠI", W / 2, 128, { size: 9, weight: 500, family: HEAD, align: "center", spacing: 3 });
        const balStr = fmt(member.balance);
        let balSize = 62;
        while (balSize > 28 && measure(balStr, { size: balSize, weight: 700, family: AMOUNT }) > CW) balSize -= 2;
        text(balStr, W / 2, 166, {
          size: balSize, weight: 700, family: AMOUNT, align: "center", color: negative ? RED : NAVY,
        });

        // chip trạng thái ví
        const statusTxt =
          member.balance < 0 ? "Âm ví" : member.balance === 0 ? "Hết tiền" : member.balance < 50000 ? "Sắp hết" : "Bình thường";
        const statusColor =
          member.balance < 0 ? RED : member.balance === 0 ? "#5b6b8c" : member.balance < 50000 ? "#b45309" : GREEN;
        const chipW = measure(statusTxt, { size: 12, weight: 500 }) + 52;
        const chipY = 200;
        const chipX = W / 2 - chipW / 2;
        fillRR(chipX, chipY, chipW, 26, 13, "rgba(205,218,236,0.75)");
        icon(icWallet, chipX + 12, chipY + 13, 15);
        text(statusTxt, chipX + 34, chipY + 13, { size: 12, weight: 500, color: statusColor });

        // ── thông tin ──
        const tierText = member.tier
          ? `${TIER_STYLE[member.tier]?.dot ?? "•"} ${member.tier}${typeof member.total_points === "number" ? ` · ${member.total_points}/50` : ""}`
          : "";
        const infoRows: { icon: HTMLImageElement | null; label: string; value: string }[] = [
          { icon: icUser, label: "Thành viên", value: member.full_name ?? "" },
          { icon: icPhone, label: "Số điện thoại", value: member.phone ?? "—" },
        ];
        if (tierText) infoRows.push({ icon: icStar, label: "Hạng", value: tierText });
        infoRows.push({
          icon: icDoc,
          label: "Phạm vi",
          value: kind === "selected" ? `${list.length} giao dịch đã chọn` : "Toàn bộ lịch sử",
        });

        const LABEL_X = PAD + 40;
        const VAL_W = CW - 40 - 100;
        const infoLayout = infoRows.map((r) => {
          const lines = wrap(r.value, VAL_W, { size: 13, weight: 600 });
          return { ...r, lines, h: Math.max(42, lines.length * 17 + 16) };
        });

        const infoY = 244;
        let ry = infoY;
        infoLayout.forEach((r, i) => {
          if (i > 0) hline(LABEL_X, W - PAD, ry);
          const cy = ry + r.h / 2;
          icon(r.icon, PAD, cy, 22);
          text(r.label, LABEL_X, cy, { size: 13, color: SOFT });
          r.lines.forEach((ln, li) => {
            text(ln, W - PAD, cy + (li - (r.lines.length - 1) / 2) * 17, { size: 13, weight: 600, align: "right" });
          });
          ry += r.h;
        });
        hline(PAD, W - PAD, ry, "rgba(16,41,74,0.28)");

        // ── lịch sử giao dịch ──
        const secCy = ry + 28;
        const secTitle = "LỊCH SỬ GIAO DỊCH";
        const secW = measure(secTitle, { size: 12, weight: 500, family: HEAD, spacing: 3 });
        text(secTitle, PAD, secCy, { size: 12, weight: 500, family: HEAD, spacing: 3 });
        hline(PAD + secW + 14, PAD + secW + 14 + 40, secCy, "rgba(16,41,74,0.35)");
        text(`${list.length} giao dịch`, W - PAD, secCy, { size: 11, color: SOFT, align: "right" });

        const DATE_W = 54;
        const AMT_W = 104;
        const LABEL_W = CW - DATE_W - AMT_W;
        const rows = list.map((tx) => {
          const lines = wrap(txLabel(tx), LABEL_W, { size: 12.5 });
          return { tx, lines, h: Math.max(50, lines.length * 16 + 22) };
        });

        const rowsTop = secCy + 16;
        let py = rowsTop;
        if (rows.length === 0) {
          text("Chưa có giao dịch nào", W / 2, py + 28, { size: 12, color: SOFT, align: "center" });
          py += 56;
        } else {
          rows.forEach(({ tx, lines, h }, i) => {
            if (i > 0) dline(PAD, W - PAD, py);
            const cy = py + h / 2;
            const d = new Date(tx.created_at);
            text(format(d, "dd/MM", { locale: vi }), PAD, cy - 6, { size: 13, weight: 600 });
            text(format(d, "yyyy", { locale: vi }), PAD, cy + 9, { size: 10, color: SOFT });

            lines.forEach((ln, li) => {
              text(ln, PAD + DATE_W, cy + (li - (lines.length - 1) / 2) * 16, { size: 12.5 });
            });

            const pos = tx.amount > 0;
            text(`${pos ? "+" : ""}${fmt(tx.amount)}`, W - PAD, cy - 6, {
              size: 16, weight: 500, family: ROWNUM, align: "right", color: pos ? GREEN : RED,
            });
            text(`Dư ${fmt(tx.balance_after)}`, W - PAD, cy + 10, { size: 10, color: SOFT, align: "right" });
            py += h;
          });
        }

        // ── tổng đã chọn ──
        if (kind === "selected" && list.length > 0) {
          const sum = list.reduce((s, t) => s + Number(t.amount ?? 0), 0);
          const totalY = py + 2;
          hline(PAD, W - PAD, totalY, "rgba(16,41,74,0.28)");
          const totalCy = totalY + 32;
          text("Tổng đã chọn", PAD, totalCy, { size: 15, weight: 500, family: HEAD, spacing: 4 });
          text(`${sum > 0 ? "+" : ""}${fmt(sum)}`, W - PAD, totalCy, {
            size: 30, weight: 700, family: AMOUNT, align: "right", color: sum >= 0 ? GREEN : RED,
          });
          py = totalY + 64;
        } else {
          py += 8;
        }

        // ── QR + tài khoản ──
        if (SHOW_QR) {
          const qTop = py + 14;
          const qTitle = "QUÉT MÃ ĐỂ CHUYỂN KHOẢN";
          const qTitleW = measure(qTitle, { size: 11, weight: 500, family: HEAD, spacing: 2.5 });
          text(qTitle, W / 2, qTop, {
            size: 11, weight: 500, family: HEAD, align: "center", spacing: 2.5, color: "#2b3f63",
          });
          hline(W / 2 - qTitleW / 2 - 14 - 38, W / 2 - qTitleW / 2 - 14, qTop, "rgba(16,41,74,0.4)");
          hline(W / 2 + qTitleW / 2 + 14, W / 2 + qTitleW / 2 + 14 + 38, qTop, "rgba(16,41,74,0.4)");

          const FR = 140;
          const fx = PAD + 6;
          const fy = qTop + 22;

          // nền kính mờ
          ctx.save();
          ctx.shadowColor = "rgba(16,41,74,0.14)";
          ctx.shadowBlur = 16;
          ctx.shadowOffsetY = 4;
          const panel = ctx.createLinearGradient(fx, fy, fx + FR, fy + FR);
          panel.addColorStop(0, "rgba(248,251,255,0.93)");
          panel.addColorStop(1, "rgba(222,233,248,0.93)");
          ctx.fillStyle = panel;
          rr(fx, fy, FR, FR, 12);
          ctx.fill();
          ctx.restore();
          ctx.save();
          ctx.strokeStyle = "rgba(255,255,255,0.75)";
          ctx.lineWidth = 1;
          rr(fx + 0.5, fy + 0.5, FR - 1, FR - 1, 12);
          ctx.stroke();
          ctx.restore();

          if (qrImg) {
            const area = FR - 20;
            const k = Math.min(area / qrImg.naturalWidth, area / qrImg.naturalHeight);
            const dw = qrImg.naturalWidth * k;
            const dh = qrImg.naturalHeight * k;
            ctx.drawImage(qrImg, fx + 10 + (area - dw) / 2, fy + 10 + (area - dh) / 2, dw, dh);
          }

          // 4 góc khung
          ctx.save();
          ctx.strokeStyle = NAVY;
          ctx.lineWidth = 3;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          const L = 20;
          const corner = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.lineTo(x3, y3);
            ctx.stroke();
          };
          corner(fx, fy + L, fx, fy, fx + L, fy);
          corner(fx + FR - L, fy, fx + FR, fy, fx + FR, fy + L);
          corner(fx, fy + FR - L, fx, fy + FR, fx + L, fy + FR);
          corner(fx + FR - L, fy + FR, fx + FR, fy + FR, fx + FR, fy + FR - L);
          ctx.restore();

          // thông tin ngân hàng
          const rx = fx + FR + 20;
          const tx = rx + 32;
          const avail = W - PAD - tx;
          const bankItems: [HTMLImageElement | null, string, string][] = [
            [icUser, "Chủ tài khoản", "NGO VAN NGOI"],
            [icCard, "Số tài khoản", "9961 0600 42"],
            [icBank, "Ngân hàng", "Techcombank"],
          ];
          const STEP = 35;
          bankItems.forEach(([ic, label, val], i) => {
            const t = fy + 2 + i * STEP;
            icon(ic, rx, t + 15, 20);
            text(label, tx, t + 6, { size: 10, color: MUTED });
            text(val, tx, t + 23, { size: 13, weight: 700 });
          });

          const nt = fy + 2 + 3 * STEP;
          icon(icChat, rx, nt + 15, 20);
          text("Nội dung (tuỳ chọn)", tx, nt + 6, { size: 10, color: MUTED });

          let noteSize = 11;
          while (noteSize > 8 && measure(transferNote, { size: noteSize, weight: 600 }) > avail - 40) noteSize--;
          const nW = Math.min(avail, measure(transferNote, { size: noteSize, weight: 600 }) + 42);
          fillRR(tx, nt + 14, nW, 24, 12, "rgba(205,218,236,0.75)");
          text(transferNote, tx + 12, nt + 26, { size: noteSize, weight: 600, color: "#1e3a5f" });
          icon(icCopy, tx + nW - 24, nt + 26, 14);

          py = fy + FR + 14; // chân trang sẽ vẽ tiếp từ đây
        }

        // ── chân trang ──
        hline(W / 2 - 22, W / 2 + 22, py + 12, "rgba(16,41,74,0.3)");
        text(exportedAt, W / 2, py + 30, { size: 10, color: SOFT, align: "center" });

        return py + 56;
      };

      // Pass 1: đo chiều cao
      const scratch = document.createElement("canvas");
      scratch.width = 2;
      scratch.height = 2;
      const totalH = Math.ceil(render(scratch.getContext("2d")!, 2000));

      if (totalH > MAX_HEIGHT) {
        toast.error("Quá nhiều giao dịch để tạo 1 ảnh, hãy chọn bớt rồi chia sẻ");
        return;
      }

      // Giảm độ nét khi ảnh dài để không vượt giới hạn canvas
      const scale = Math.max(1, Math.min(3, Math.sqrt(MAX_CANVAS_PX / (W * totalH))));

      // Pass 2: vẽ thật
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(W * scale);
      canvas.height = Math.round(totalH * scale);
      const ctx = canvas.getContext("2d")!;
      ctx.scale(scale, scale);
      render(ctx, totalH);

      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png"),
      );
      if (!blob) throw new Error("Không tạo được ảnh");

      const baseName = member.full_name?.replace(/\s+/g, "-") ?? member.id;
      const fileName =
        kind === "selected"
          ? `giao-dich-${baseName}-${selectedTxIds.size}.png`
          : `so-du-${baseName}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      if (
        typeof navigator !== "undefined" &&
        (navigator as any).canShare?.({ files: [file] })
      ) {
        await (navigator as any).share({ files: [file], title: "Sao kê ví — Ví BNB" });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Đã tải ảnh sao kê xuống");
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        console.error("[handleShareImage]", err);
        toast.error("Tạo ảnh sao kê thất bại");
      }
    } finally {
      setSharing(null);
    }
  };

  return (
    <div className="relative flex flex-col h-full min-h-0 bg-[var(--surface)] lg:border-l border-[var(--border)]">
      <style jsx>{`
        @media (max-width: 639px) {
          .hide-scrollbar-mobile {
            scrollbar-width: none;
            -ms-overflow-style: none;
          }
          .hide-scrollbar-mobile::-webkit-scrollbar {
            display: none;
          }
        }
      `}</style>
      <div className="flex items-start justify-between p-4 sm:p-5 border-b border-[var(--border)] flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-base sm:text-lg font-bold text-white flex-shrink-0 overflow-hidden">
            {member.avatar_url ? (
              <img
                src={member.avatar_url}
                alt={member.full_name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              member.full_name[0]
            )}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-[var(--text)] truncate">
              {member.full_name}
            </p>
            <RankTag tier={member.tier} points={member.total_points} />
            <p className="text-xs text-[var(--text-faint)] mt-0.5">{member.phone}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={handleExportExcel}
            disabled={exportingExcel}
            className="flex items-center gap-1.5 px-3 h-7 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-transform duration-150 active:scale-95 disabled:opacity-50"
            title="Xuất báo cáo Excel chi tiết ví"
          >
            {exportingExcel ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Excel</span>
          </button>
          <button
            onClick={() => handleShareImage("all")}
            disabled={!!sharing}
            className="flex items-center gap-1.5 px-3 h-7 rounded-full bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-transform duration-150 active:scale-95 disabled:opacity-50"
            title="Chia sẻ ảnh sao kê"
          >
            {sharing === "all" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span>Chia sẻ</span>
          </button>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-[var(--surface-muted)] flex items-center justify-center hover:bg-[var(--border-strong)] transition-transform duration-150 active:scale-90"
          >
            <X className="w-4 h-4 text-[var(--text-muted)]" />
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-4 border-b border-[var(--border)] flex-shrink-0">
        <p className="text-xs text-[var(--text-faint)] mb-1">Số dư ví hiện tại</p>
        <p
          className={`text-2xl sm:text-3xl font-black ${member.balance < 0 ? "text-[var(--danger)]" : "text-[var(--text)]"}`}
        >
          {fmt(member.balance)}
        </p>

        <div className="grid grid-cols-3 gap-2 mt-3">
          {[
            {
              label: "Tổng nạp",
              value: walletStats?.total_topup,
              Icon: ArrowDownToLine,
              cls: "bg-[var(--success-soft)] text-[var(--success)]",
              valueCls: "text-[var(--text)]",
            },
            {
              label: "Tổng chi",
              value: walletStats?.total_spent,
              Icon: ArrowUpFromLine,
              cls: "bg-[var(--danger-soft)] text-[var(--danger)]",
              valueCls: "text-[var(--text)]",
            },
            {
              label: "Công nợ",
              value: walletStats?.debt,
              Icon: AlertCircle,
              cls:
                (walletStats?.debt ?? 0) > 0
                  ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                  : "bg-[var(--surface-muted)] text-[var(--text-faint)]",
              valueCls:
                (walletStats?.debt ?? 0) > 0
                  ? "text-[var(--danger)]"
                  : "text-[var(--text)]",
            },
          ].map(({ label, value, Icon, cls, valueCls }) => (
            <div
              key={label}
              className="rounded-xl bg-[var(--surface-muted)] px-2.5 py-2 min-w-0"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 ${cls}`}
                >
                  <Icon className="w-3 h-3" />
                </span>
                <span className="text-[10px] sm:text-[11px] text-[var(--text-faint)] truncate">
                  {label}
                </span>
              </div>
              <p className={`text-xs sm:text-sm font-bold truncate ${valueCls}`}>
                {value == null ? "—" : fmt(value)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="border-b border-[var(--border)] flex-shrink-0">
        <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setShowTopup(true);
              setShowDeduct(false);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 transition-transform duration-150 active:scale-95 text-white text-xs sm:text-sm font-semibold flex-shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Nạp tiền
          </button>
          <button
            onClick={() => {
              setShowDeduct(true);
              setShowTopup(false);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] hover:bg-[var(--danger-soft)] transition-transform duration-150 active:scale-95 text-[var(--danger)] text-xs sm:text-sm font-medium flex-shrink-0"
          >
            <Minus className="w-3.5 h-3.5" /> Trừ tiền
          </button>
          {member.balance < 0 && (
            <button
              onClick={() => setShowPayFor(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[color-mix(in_srgb,var(--purple)_40%,transparent)] bg-[var(--purple-soft)] hover:brightness-110 transition-transform duration-150 active:scale-95 text-[var(--purple)] text-xs sm:text-sm font-semibold flex-shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" /> Thanh toán hộ
            </button>
          )}

          {member.balance > 0 && (
            <button
              onClick={() => setShowTransfer(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[color-mix(in_srgb,var(--primary)_40%,transparent)] bg-[var(--primary-soft)] hover:brightness-110 transition-transform duration-150 active:scale-95 text-[var(--primary)] text-xs sm:text-sm font-semibold flex-shrink-0"
            >
              <Send className="w-3.5 h-3.5" /> Chuyển tiền
            </button>
          )}
        </div>

        <div
          aria-hidden={!hasSelection}
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${hasSelection
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
        >
          <div className="overflow-hidden">
            <div
              className={`px-4 sm:px-5 pb-3 flex items-center justify-end gap-2 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${hasSelection ? "translate-y-0" : "-translate-y-2"
                }`}
            >
              <button
                onClick={() => handleShareImage("selected")}
                disabled={!!sharing || !hasSelection}
                tabIndex={hasSelection ? 0 : -1}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 transition-transform duration-150 active:scale-95 text-white text-xs sm:text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
              >
                {sharing === "selected" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" />
                )}
                Chia sẻ ({shownCount})
              </button>

              <button
                onClick={handleDeleteSelected}
                disabled={deleting || !hasSelection}
                tabIndex={hasSelection ? 0 : -1}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 transition-transform duration-150 active:scale-95 text-white text-xs sm:text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
              >
                {deleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <X className="w-3.5 h-3.5" />
                )}
                Xoá ({shownCount})
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out flex-shrink-0 ${formOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
      >
        <div className="overflow-hidden">
          <div
            className={`px-4 sm:px-5 py-3 border-b ${showDeduct ? "bg-[var(--danger-soft)] border-[color-mix(in_srgb,var(--danger)_30%,transparent)]" : "bg-[var(--primary-soft)] border-[color-mix(in_srgb,var(--primary)_30%,transparent)]"}`}
          >
            <p className={`text-xs font-semibold mb-2 ${showDeduct ? "text-[var(--danger)]" : "text-[var(--primary)]"}`}>
              {showTopup ? "Nạp tiền thủ công" : "Trừ tiền thủ công"}
            </p>
            <div className="flex flex-col gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={amountDisplay}
                onChange={handleAmountChange}
                placeholder="Số tiền"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 transition-shadow duration-150 bg-[var(--surface)] ${showDeduct
                  ? "border-[color-mix(in_srgb,var(--danger)_30%,transparent)] focus:border-[var(--danger)] focus:ring-red-100"
                  : "border-[color-mix(in_srgb,var(--primary)_30%,transparent)] focus:border-[var(--primary)] focus:ring-[color-mix(in_srgb,var(--primary)_25%,transparent)]"
                  }`}
              />
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 transition-shadow duration-150 bg-[var(--surface)] ${showDeduct
                  ? "border-[color-mix(in_srgb,var(--danger)_30%,transparent)] focus:border-[var(--danger)] focus:ring-red-100"
                  : "border-[color-mix(in_srgb,var(--primary)_30%,transparent)] focus:border-[var(--primary)] focus:ring-[color-mix(in_srgb,var(--primary)_25%,transparent)]"
                  }`}
              />
              <div className="flex gap-2">
                <button
                  onClick={closeForm}
                  disabled={submitting}
                  className="flex-1 px-3 py-2 bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border)] transition-transform duration-150 active:scale-[0.98] text-[var(--text-muted)] text-sm font-semibold rounded-lg disabled:opacity-50 disabled:active:scale-100"
                >
                  Thu lại
                </button>
                <button
                  onClick={() => handleSubmit(showTopup ? "topup" : "deduct")}
                  disabled={submitting}
                  className={`flex-1 px-3 py-2 transition-transform duration-150 active:scale-[0.98] text-white text-sm font-semibold rounded-lg disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-1.5 ${showDeduct ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"}`}
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Xác nhận"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain min-h-0 hide-scrollbar-mobile">
        <div className="px-4 sm:px-5 pt-4 pb-2">
          <p className="font-bold text-[var(--text)] text-sm">Lịch sử giao dịch</p>
        </div>
        {loadingTx ? (
          <div className="px-4 sm:px-5 py-2 space-y-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-8 bg-[var(--surface-muted)] rounded animate-pulse" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="px-4 sm:px-5 py-6 text-center text-[var(--text-faint)] text-sm">
            Chưa có giao dịch nào
          </div>
        ) : (
          <div
            className="overflow-x-hidden sm:overflow-x-auto hide-scrollbar-mobile touch-pan-y"
            style={{ touchAction: "pan-y" }}
          >
            <table className="w-full text-xs sm:text-sm table-fixed sm:table-auto">
              <colgroup>
                <col className="w-9" />
                <col className="w-12 sm:w-auto" />
                <col />
                <col className="w-[82px] sm:w-auto" />
                <col className="w-[78px] sm:w-auto" />
              </colgroup>
              <thead>
                <tr>
                  <th className="px-3 sm:px-5 py-2">
                    <Checkbox
                      checked={transactions.length > 0 && selectedTxIds.size === transactions.length}
                      indeterminate={selectedTxIds.size > 0 && selectedTxIds.size < transactions.length}
                      onChange={() => {
                        setSelectedTxIds((prev) =>
                          prev.size === transactions.length
                            ? new Set()
                            : new Set(transactions.map((t: any) => t.id)),
                        );
                      }}
                    />
                  </th>
                  <th />
                  <th />
                  <th />
                  <th />
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx: any) => {
                  const isSelected = selectedTxIds.has(tx.id);
                  return (
                    <tr
                      key={tx.id}
                      className={`border-b border-[var(--border)] animate-row-fade transition-colors duration-200 align-middle ${isSelected ? "bg-[var(--primary-soft)] hover:bg-[var(--primary-soft)]" : "hover:bg-[var(--surface-hover)]"
                        }`}
                    >
                      <td className="px-3 sm:px-5 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <Checkbox checked={isSelected} onChange={() => toggleTxSelect(tx.id)} />
                      </td>
                      <td
                        onClick={() => onSelectTx(tx)}
                        className="pl-1 pr-2 py-2.5 text-[11px] sm:text-xs text-[var(--text-faint)] whitespace-nowrap cursor-pointer"
                      >
                        {format(new Date(tx.created_at), "dd/MM", { locale: vi })}
                        <span className="hidden sm:inline">
                          /{format(new Date(tx.created_at), "yyyy", { locale: vi })}
                        </span>
                      </td>
                      <td
                        onClick={() => onSelectTx(tx)}
                        className="px-2 py-2.5 text-[var(--text)] cursor-pointer whitespace-normal break-words leading-snug"
                      >
                        {(tx.type === "manual_expense" || tx.type === "manual_credit") && tx.description
                          ? tx.description
                          : tx.title}
                      </td>
                      <td
                        onClick={() => onSelectTx(tx)}
                        className={`pl-2 pr-1.5 py-2.5 font-bold text-right whitespace-nowrap cursor-pointer ${tx.amount > 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}`}
                      >
                        {tx.amount > 0 ? "+" : ""}
                        {fmt(tx.amount)}
                      </td>
                      <td
                        onClick={() => onSelectTx(tx)}
                        className="pl-1.5 pr-3 sm:pr-5 py-2.5 text-[11px] sm:text-xs text-[var(--text-faint)] text-right whitespace-nowrap cursor-pointer"
                      >
                        {fmt(tx.balance_after)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ position: "fixed", left: -9999, top: 0, width: 420 }} aria-hidden="true">
        <div
          ref={receiptRef}
          style={{ width: 420, background: "#ffffff", padding: 28, fontFamily: "inherit" }}
        >
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: "#2563eb", letterSpacing: 0.5 }}>
              VÍ BNB — CLB CẦU LÔNG
            </p>
            <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 2 }}>
              {receiptTxs ? `Sao kê ${receiptTxs.length} giao dịch đã chọn` : "Sao kê ví thành viên"}
            </p>
          </div>

          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <p style={{ fontSize: 18, fontWeight: 700, color: "#111827", margin: 0 }}>
              {member.full_name}
            </p>
            <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 2 }}>{member.phone}</p>
            <p
              style={{
                fontSize: 30,
                fontWeight: 900,
                color: member.balance < 0 ? "#ef4444" : "#111827",
                marginTop: 10,
                lineHeight: 1.3,
              }}
            >
              {fmt(member.balance)}
            </p>
            <p style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>Số dư hiện tại</p>
          </div>

          <div style={{ border: "1px solid #f3f4f6", borderRadius: 12, overflow: "hidden" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "8px 16px",
                fontSize: 11,
                color: "#9ca3af",
                background: "#f9fafb",
                fontWeight: 600,
              }}
            >
              <span>Ngày</span>
              <span>Giao dịch</span>
              <span>Số dư sau</span>
            </div>
            {receiptList.length === 0 ? (
              <div style={{ padding: "16px", textAlign: "center", fontSize: 12, color: "#9ca3af" }}>
                Chưa có giao dịch nào
              </div>
            ) : (
              receiptList.map((tx: any, idx: number) => {
                const label =
                  (tx.type === "manual_expense" || tx.type === "manual_credit") && tx.description
                    ? tx.description
                    : tx.title;
                return (
                  <div
                    key={tx.id ?? idx}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      padding: "8px 16px",
                      fontSize: 12,
                      borderTop: "1px solid #f3f4f6",
                      gap: 8,
                    }}
                  >
                    <span style={{ color: "#9ca3af", flexShrink: 0, whiteSpace: "nowrap" }}>
                      {format(new Date(tx.created_at), "dd/MM/yyyy", { locale: vi })}
                    </span>
                    <span style={{ color: "#374151", flex: 1, textAlign: "left" }}>{label}</span>
                    <span
                      style={{
                        fontWeight: 700,
                        color: tx.amount > 0 ? "#059669" : "#ef4444",
                        flexShrink: 0,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {tx.amount > 0 ? "+" : ""}
                      {fmt(tx.amount)}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <p style={{ textAlign: "center", fontSize: 10, color: "#d1d5db", marginTop: 20 }}>
            Xuất lúc {format(new Date(), "HH:mm, dd/MM/yyyy", { locale: vi })}
          </p>
        </div>
      </div>

      {showPayFor && (
        <PayOnBehalfSheet
          member={member}
          onClose={() => setShowPayFor(false)}
          onDone={(newBalance) => {
            setShowPayFor(false);
            fetchTx();
            onChanged(newBalance);
          }}
        />
      )}

      {showTransfer && (
        <TransferSheet
          member={member}
          onClose={() => setShowTransfer(false)}
          onDone={(newBalance) => {
            setShowTransfer(false);
            fetchTx();
            onChanged(newBalance);
          }}
        />
      )}
    </div>
  );
}

type SortField = "balance" | "full_name" | "last_session_at";
type SortOrder = "asc" | "desc";

function StatMembersModal({
  title,
  status,
  onClose,
  onSelectMember,
}: {
  title: string;
  status: string;
  onClose: () => void;
  onSelectMember: (member: any) => void;
}) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ total: 0, total_pages: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const perPage = 10;

  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
  }, []);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 200);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    walletAdminApi
      .listMembers({
        status: status || undefined,
        search: search || undefined,
        page,
        limit: perPage,
        sort_by: "balance",
        sort_order: status === "negative" ? "asc" : "desc",
      })
      .then(({ data }) => {
        if (cancelled) return;
        setMembers(data.data ?? []);
        setMeta(data.meta ?? {});
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [status, search, page]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const totalPages = meta.total_pages ?? 0;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      style={{
        background: visible ? "var(--overlay)" : "rgba(0,0,0,0)",
        backdropFilter: visible ? "blur(2px)" : "none",
        transition: "background .2s ease, backdrop-filter .2s ease",
      }}
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg bg-[var(--surface)] rounded-2xl shadow-xl h-[80vh] sm:h-[85vh] overflow-hidden relative flex flex-col"
        style={{
          transform: visible ? "scale(1) translateY(0)" : "scale(0.95) translateY(12px)",
          opacity: visible ? 1 : 0,
          transition: "transform .22s cubic-bezier(.34,1.56,.64,1), opacity .18s ease",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] shadow-sm"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header cố định */}
        <div className="flex-shrink-0 px-5 pt-5 pb-3 border-b border-[var(--border)]">
          <h2 className="text-lg font-bold text-[var(--text)] pr-8">{title}</h2>
          <p className="text-xs text-[var(--text-faint)] mt-0.5">{meta.total ?? 0} thành viên</p>

          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-faint)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm thành viên..."
              className="w-full pl-8 pr-3 py-2 text-sm bg-[var(--surface-muted)] border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_25%,transparent)]"
            />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          {loading ? (
            <div className="px-5 py-4 space-y-2">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-14 bg-[var(--surface-muted)] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : members.length === 0 ? (
            <div className="px-5 py-16 text-center text-[var(--text-faint)] text-sm">
              Không có thành viên nào
            </div>
          ) : (
            <div className="px-3 py-3 space-y-2">
              {members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    onSelectMember(m);
                    handleClose();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-[var(--surface-hover)] transition-colors text-left"
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0 overflow-hidden">
                    {m.avatar_url ? (
                      <img src={m.avatar_url} alt={m.full_name} className="w-full h-full object-cover" />
                    ) : (
                      m.full_name[0]
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[var(--text)] truncate text-sm">{m.full_name}</p>
                    <p className="text-xs text-[var(--text-faint)]">{m.phone}</p>
                  </div>
                  <span className={`text-sm font-bold whitespace-nowrap ${m.balance < 0 ? "text-[var(--danger)]" : "text-[var(--text)]"}`}>
                    {fmt(m.balance)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex-shrink-0 flex items-center justify-center gap-1 px-5 py-3 border-t border-[var(--border)]">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="w-7 h-7 rounded-md border border-[var(--border)] flex items-center justify-center disabled:opacity-40 hover:bg-[var(--surface-hover)]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs text-[var(--text-muted)] px-2">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="w-7 h-7 rounded-md border border-[var(--border)] flex items-center justify-center disabled:opacity-40 hover:bg-[var(--surface-hover)]"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function MemberTopupsModal({
  member,
  onClose,
  isMobile,
}: {
  member: any;
  onClose: () => void;
  isMobile: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);

  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
  }, []);

  useEffect(() => {
    let cancelled = false;
    walletAdminApi
      .getMemberTopups(member.id)
      .then(({ data }) => {
        if (cancelled) return;
        setItems(data.data ?? []);
        setSummary(data.summary ?? null);
      })
      .catch(() => {
        if (!cancelled) toast.error("Không tải được các lần nạp");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [member.id]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, isMobile ? 320 : 200);
  };

  return (
    <div
      className={`fixed inset-0 z-[10000] flex justify-center ${isMobile ? "items-end" : "items-center p-4"}`}
      style={{
        background: visible ? "var(--overlay)" : "rgba(0,0,0,0)",
        backdropFilter: !isMobile && visible ? "blur(2px)" : "none",
        transition: isMobile ? "background 320ms ease-out" : "background .2s ease",
      }}
      onClick={handleClose}
    >
      <div
        className={`w-full bg-[var(--surface)] shadow-xl overflow-hidden relative flex flex-col ${isMobile ? "rounded-t-2xl" : "max-w-md rounded-2xl"}`}
        style={
          isMobile
            ? {
              height: "82dvh",
              maxHeight: "82dvh",
              transform: visible ? "translateY(0)" : "translateY(100%)",
              transition: "transform 380ms cubic-bezier(0.32,0.72,0,1)",
              willChange: "transform",
            }
            : {
              height: "80vh",
              maxHeight: 640,
              transform: visible ? "scale(1) translateY(0)" : "scale(0.95) translateY(12px)",
              opacity: visible ? 1 : 0,
              transition: "transform .22s cubic-bezier(.34,1.56,.64,1), opacity .18s ease",
            }
        }
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile && (
          <div className="flex justify-center pt-2 pb-1 flex-shrink-0">
            <span className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
          </div>
        )}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] shadow-sm"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex-shrink-0 px-5 pt-4 pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-3 pr-8">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-base font-bold text-white flex-shrink-0 overflow-hidden">
              {member.avatar_url ? (
                <img src={member.avatar_url} alt={member.full_name} className="w-full h-full object-cover" />
              ) : (
                member.full_name?.[0]
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[var(--text)] truncate">{member.full_name}</h2>
              <p className="text-xs text-[var(--text-faint)] truncate">
                Lịch sử nạp tiền{member.phone ? ` · ${member.phone}` : ""}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-3">
            {[
              { label: "Tổng đã nạp", value: summary?.total_topup, cls: "text-[var(--success)]" },
              { label: "Tự nạp", value: summary?.self_topup, cls: "text-[var(--text)]" },
              { label: "Admin nạp giúp", value: summary?.admin_topup, cls: "text-[var(--text)]" },
            ].map((k) => (
              <div key={k.label} className="rounded-xl bg-[var(--surface-muted)] px-2.5 py-2 min-w-0">
                <p className="text-[10px] sm:text-[11px] text-[var(--text-faint)] truncate">{k.label}</p>
                <p className={`text-xs sm:text-sm font-bold truncate ${k.cls}`}>
                  {k.value == null ? "—" : fmt(k.value)}
                </p>
              </div>
            ))}
          </div>
          <p className="text-xs text-[var(--text-faint)] mt-2">
            {summary?.topup_count ?? 0} lần nạp
          </p>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto" style={{ overscrollBehavior: "contain" }}>
          {loading ? (
            <div className="px-5 py-4 space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-[var(--surface-muted)] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="px-5 py-16 text-center text-[var(--text-faint)] text-sm">
              Chưa có lần nạp nào
            </div>
          ) : (
            <div className="px-3 py-3 space-y-1">
              {items.map((t) => (
                <div
                  key={t.id}
                  className="flex items-start gap-3 px-3 py-3 rounded-xl hover:bg-[var(--surface-hover)] transition-colors"
                >
                  <span className="w-9 h-9 rounded-full bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center flex-shrink-0">
                    <ArrowDownToLine className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-[var(--text)] truncate">
                        {t.title || "Nạp tiền"}
                      </p>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${t.source === "self"
                          ? "bg-[var(--success-soft)] text-[var(--success)]"
                          : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                          }`}
                      >
                        {t.source === "self" ? "Tự nạp" : "Admin nạp giúp"}
                      </span>
                    </div>
                    {t.description ? (
                      <p className="text-[11px] text-[var(--text-faint)] mt-0.5 break-words">
                        {t.description}
                      </p>
                    ) : null}
                    <p className="text-[11px] text-[var(--text-faint)] mt-0.5">
                      {format(new Date(t.created_at), "HH:mm dd/MM/yyyy")}
                      {t.by_name
                        ? ` · ${t.source === "self" ? "Duyệt bởi" : "Nạp bởi"} ${t.by_name}`
                        : ""}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-[var(--success)] whitespace-nowrap">
                      +{fmt(t.amount)}
                    </p>
                    <p className="text-[10px] text-[var(--text-faint)] whitespace-nowrap">
                      Sau nạp: {fmt(t.balance_after)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TopupTotalsModal({ onClose }: { onClose: () => void }) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ total: 0, total_pages: 0 });
  const [summary, setSummary] = useState<any>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [detailMember, setDetailMember] = useState<any | null>(null);
  const [isMobile] = useState(
    () => typeof window !== "undefined" && !window.matchMedia("(min-width: 640px)").matches,
  );
  const perPage = 10;

  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
  }, []);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, isMobile ? 320 : 200);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    walletAdminApi
      .getTopupTotals({ search: debounced || undefined, page, limit: perPage })
      .then(({ data }) => {
        if (cancelled) return;
        setRows(data.data ?? []);
        setMeta(data.meta ?? {});
        setSummary(data.summary ?? null);
      })
      .catch(() => {
        if (!cancelled) toast.error("Không tải được danh sách tổng nạp");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced, page]);

  const totalPages = meta.total_pages ?? 0;

  return (
    <>
      <div
        className={`fixed inset-0 z-[9999] flex justify-center ${isMobile ? "items-end" : "items-center p-4"}`}
        style={{
          background: visible ? "var(--overlay)" : "rgba(0,0,0,0)",
          backdropFilter: !isMobile && visible ? "blur(2px)" : "none",
          transition: isMobile ? "background 320ms ease-out" : "background .2s ease, backdrop-filter .2s ease",
        }}
        onClick={handleClose}
      >
        <div
          className={`w-full bg-[var(--surface)] shadow-xl overflow-hidden relative flex flex-col ${isMobile ? "rounded-t-2xl" : "max-w-lg rounded-2xl h-[85vh]"}`}
          style={
            isMobile
              ? {
                height: "85dvh",
                maxHeight: "85dvh",
                transform: detailMember
                  ? "scale(0.95) translateY(0)"
                  : visible
                    ? "translateY(0)"
                    : "translateY(100%)",
                transformOrigin: "bottom center",
                filter: detailMember ? "brightness(0.85)" : "none",
                transition: "transform 380ms cubic-bezier(0.32,0.72,0,1), filter 380ms ease",
                willChange: "transform",
              }
              : {
                transform: visible ? "scale(1) translateY(0)" : "scale(0.95) translateY(12px)",
                opacity: visible ? 1 : 0,
                transition: "transform .22s cubic-bezier(.34,1.56,.64,1), opacity .18s ease",
              }
          }
          onClick={(e) => e.stopPropagation()}
        >
          {isMobile && (
            <div className="flex justify-center pt-2 pb-1 flex-shrink-0">
              <span className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
            </div>
          )}
          <button
            onClick={handleClose}
            className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] shadow-sm"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex-shrink-0 px-5 pt-3 sm:pt-5 pb-3 border-b border-[var(--border)]">
            <h2 className="text-lg font-bold text-[var(--text)] pr-8">Tổng nạp</h2>
            <p className="text-xs text-[var(--text-faint)] mt-0.5">
              Tổng tiền đã nạp của từng thành viên từ trước đến nay
            </p>

            <div className="grid grid-cols-3 gap-2 mt-3">
              {[
                { label: "Tổng đã nạp", value: summary?.total_topup, cls: "text-[var(--success)]" },
                { label: "Tự nạp", value: summary?.self_topup, cls: "text-[var(--text)]" },
                { label: "Admin nạp giúp", value: summary?.admin_topup, cls: "text-[var(--text)]" },
              ].map((k) => (
                <div key={k.label} className="rounded-xl bg-[var(--surface-muted)] px-2.5 py-2 min-w-0">
                  <p className="text-[10px] sm:text-[11px] text-[var(--text-faint)] truncate">{k.label}</p>
                  <p className={`text-xs sm:text-sm font-bold truncate ${k.cls}`}>
                    {k.value == null ? "—" : fmt(k.value)}
                  </p>
                </div>
              ))}
            </div>

            <div className="relative mt-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-faint)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm kiếm thành viên..."
                className="w-full pl-8 pr-3 py-2 text-sm bg-[var(--surface-muted)] border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_25%,transparent)]"
              />
            </div>
            <p className="text-xs text-[var(--text-faint)] mt-2">
              {meta.total ?? 0} thành viên đã nạp
            </p>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            {loading ? (
              <div className="px-5 py-4 space-y-2">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-14 bg-[var(--surface-muted)] rounded-xl animate-pulse" />
                ))}
              </div>
            ) : rows.length === 0 ? (
              <div className="px-5 py-16 text-center text-[var(--text-faint)] text-sm">
                Chưa có thành viên nào nạp tiền
              </div>
            ) : (
              <div className="px-3 py-3 space-y-1">
                {rows.map((m, i) => (
                  <button
                    key={m.id}
                    onClick={() => setDetailMember(m)}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-[var(--surface-hover)] active:bg-[var(--surface-muted)] transition-colors text-left"
                  >
                    <span className="w-5 text-center text-xs font-semibold text-[var(--text-faint)] flex-shrink-0">
                      {(page - 1) * perPage + i + 1}
                    </span>
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0 overflow-hidden">
                      {m.avatar_url ? (
                        <img src={m.avatar_url} alt={m.full_name} className="w-full h-full object-cover" />
                      ) : (
                        m.full_name[0]
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[var(--text)] truncate text-sm">{m.full_name}</p>
                      <p className="text-[11px] text-[var(--text-faint)] truncate">
                        Tự nạp {fmt(m.self_topup)}
                        {m.admin_topup > 0 ? ` · Admin nạp ${fmt(m.admin_topup)}` : ""}
                      </p>
                      <p className="text-[11px] text-[var(--text-faint)]">
                        {m.topup_count} lần
                        {m.last_topup_at
                          ? ` · gần nhất ${format(new Date(m.last_topup_at), "dd/MM/yyyy")}`
                          : ""}
                      </p>
                    </div>
                    <span className="text-sm font-bold whitespace-nowrap text-[var(--success)]">
                      {fmt(m.total_topup)}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[var(--text-faint)] flex-shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex-shrink-0 flex items-center justify-center gap-1 px-5 py-3 border-t border-[var(--border)]">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="w-7 h-7 rounded-md border border-[var(--border)] flex items-center justify-center disabled:opacity-40 hover:bg-[var(--surface-hover)]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs text-[var(--text-muted)] px-2">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="w-7 h-7 rounded-md border border-[var(--border)] flex items-center justify-center disabled:opacity-40 hover:bg-[var(--surface-hover)]"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {detailMember && (
        <MemberTopupsModal
          member={detailMember}
          isMobile={isMobile}
          onClose={() => setDetailMember(null)}
        />
      )}
    </>
  );
}

function TopupRequestsModal({
  onClose,
  onProcessed,
}: {
  onClose: () => void;
  onProcessed: () => void; // gọi lại khi duyệt/từ chối xong để refresh badge count
}) {
  const [visible, setVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<"pending" | "resolved">("pending");
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [showReject, setShowReject] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<Record<string, string>>({});
  const [viewingBillUrl, setViewingBillUrl] = useState<string | null>(null);
  const [isMobile] = useState(
    () => typeof window !== "undefined" && !window.matchMedia("(min-width: 640px)").matches,
  );

  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
  }, []);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, isMobile ? 320 : 200);
  };

  const fetchRequests = useCallback(async (status: "pending" | "resolved") => {
    setLoading(true);
    try {
      if (status === "pending") {
        const { data } = await walletAdminApi.listTopupRequests({ status: "pending", limit: 50 });
        setRequests(data.data ?? []);
      } else {
        const [{ data: approved }, { data: rejected }] = await Promise.all([
          walletAdminApi.listTopupRequests({ status: "approved", limit: 30 }),
          walletAdminApi.listTopupRequests({ status: "rejected", limit: 30 }),
        ]);
        const merged = [...(approved.data ?? []), ...(rejected.data ?? [])].sort(
          (a, b) => new Date(b.reviewed_at ?? b.created_at).getTime() - new Date(a.reviewed_at ?? a.created_at).getTime(),
        );
        setRequests(merged);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests(activeTab);
  }, [activeTab, fetchRequests]);

  const handleApprove = async (id: string) => {
    setActionId(id);
    try {
      await walletAdminApi.approveTopup(id);
      toast.success("Đã duyệt nạp tiền");
      await fetchRequests(activeTab);
      onProcessed();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Duyệt thất bại");
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = rejectReason[id]?.trim();
    if (!reason) {
      toast.error("Vui lòng nhập lý do từ chối");
      return;
    }
    setActionId(id);
    try {
      await walletAdminApi.rejectTopup(id, reason);
      toast.success("Đã từ chối");
      setShowReject(null);
      await fetchRequests(activeTab);
      onProcessed();
    } finally {
      setActionId(null);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[9999] flex justify-center ${isMobile ? "items-end" : "items-center p-4"}`}
      style={{
        background: visible ? "var(--overlay)" : "rgba(0,0,0,0)",
        backdropFilter: !isMobile && visible ? "blur(2px)" : "none",
        transition: isMobile ? "background 320ms ease-out" : "background .2s ease, backdrop-filter .2s ease",
      }}
      onClick={handleClose}
    >
      <div
        className={`w-full bg-[var(--surface)] shadow-xl overflow-hidden relative flex flex-col ${isMobile ? "rounded-t-2xl" : "max-w-lg rounded-2xl h-[85vh]"}`}
        style={
          isMobile
            ? {
              height: "85dvh",
              maxHeight: "85dvh",
              transform: visible ? "translateY(0)" : "translateY(100%)",
              transition: "transform 380ms cubic-bezier(0.32,0.72,0,1)",
              willChange: "transform",
            }
            : {
              transform: visible ? "scale(1) translateY(0)" : "scale(0.95) translateY(12px)",
              opacity: visible ? 1 : 0,
              transition: "transform .22s cubic-bezier(.34,1.56,.64,1), opacity .18s ease",
            }
        }
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile && (
          <div className="flex justify-center pt-2 pb-1 flex-shrink-0">
            <span className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
          </div>
        )}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] shadow-sm"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex-shrink-0 px-5 pt-3 sm:pt-5 pb-3 border-b border-[var(--border)]">
          <h2 className="text-lg font-bold text-[var(--text)] pr-8">Yêu cầu nạp tiền</h2>
          <div className="flex gap-1 bg-[var(--surface-muted)] rounded-lg p-1 w-fit mt-3">
            {(
              [
                ["pending", "Chờ duyệt"],
                ["resolved", "Đã duyệt"],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                onClick={() => setActiveTab(val)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${activeTab === val ? "bg-[var(--surface)] text-[var(--text)] shadow-sm" : "text-[var(--text-muted)]"
                  }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-3">
          {loading ? (
            [...Array(3)].map((_, i) => (
              <div key={i} className="h-24 rounded-xl animate-pulse bg-[var(--surface-muted)]" />
            ))
          ) : requests.length === 0 ? (
            <div className="py-16 text-center text-[var(--text-faint)]">
              <Wallet className="w-8 h-8 mx-auto mb-2 opacity-20" />
              <p>{activeTab === "pending" ? "Không có yêu cầu nào" : "Chưa có lịch sử duyệt"}</p>
            </div>
          ) : (
            requests.map((r) => {
              const busy = actionId === r.id;
              return (
                <div key={r.id} className="border border-[var(--border)] rounded-xl p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[var(--primary-soft)] flex items-center justify-center text-sm font-semibold text-[var(--primary)] flex-shrink-0 overflow-hidden">
                        {r.users?.avatar_url ? (
                          <img src={r.users.avatar_url} alt={r.users?.full_name} className="w-full h-full object-cover" />
                        ) : (
                          r.users?.full_name?.[0]?.toUpperCase() ?? "?"
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text)] truncate">{r.users?.full_name}</p>
                        <p className="text-xs text-[var(--text-faint)]">
                          {r.users?.phone} · {format(new Date(r.created_at), "dd/MM HH:mm", { locale: vi })}
                        </p>
                      </div>
                    </div>
                    <span className="text-base font-black text-[var(--primary)] whitespace-nowrap">{fmt(r.amount)}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span className="px-2 py-0.5 rounded-full bg-[var(--surface-muted)] border border-[var(--border)]">
                      {r.payment_method === "cash" ? "💵 Tiền mặt" : "🏦 Chuyển khoản"}
                    </span>
                    {r.payment_reference && (
                      <span className="font-mono bg-[var(--surface-muted)] px-1.5 py-0.5 rounded">{r.payment_reference}</span>
                    )}
                    {r.payment_proof_url && (
                      <button
                        onClick={() => setViewingBillUrl(r.payment_proof_url)}
                        className="flex items-center gap-1 text-[var(--primary)] hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" /> Xem bill
                      </button>
                    )}
                  </div>
                  {r.note && <p className="text-xs text-[var(--text-faint)] italic">{r.note}</p>}

                  {activeTab === "resolved" ? (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${r.status === "approved" ? "bg-[var(--success-soft)] text-[var(--success)]" : "bg-[var(--danger-soft)] text-[var(--danger)]"
                        }`}
                    >
                      {r.status === "approved" ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <XCircle className="w-3 h-3" />
                      )}
                      {r.status === "approved"
                        ? `Đã duyệt${r.reviewed_at ? " · " + format(new Date(r.reviewed_at), "dd/MM HH:mm", { locale: vi }) : ""}`
                        : `Từ chối: ${r.reject_reason ?? ""}`}
                    </span>
                  ) : showReject !== r.id ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(r.id)}
                        disabled={busy}
                        className="flex items-center gap-1 px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white text-xs font-medium rounded-lg disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Duyệt
                      </button>
                      <button
                        onClick={() => setShowReject(r.id)}
                        disabled={busy}
                        className="flex items-center gap-1 px-3 py-1.5 bg-[var(--danger-soft)] hover:bg-[var(--danger-soft)] text-[var(--danger)] text-xs font-medium rounded-lg disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Từ chối
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={rejectReason[r.id] ?? ""}
                        onChange={(e) => setRejectReason((n) => ({ ...n, [r.id]: e.target.value }))}
                        className="input-field text-sm flex-1"
                        placeholder="Lý do từ chối"
                        autoFocus
                      />
                      <button
                        onClick={() => handleReject(r.id)}
                        disabled={busy}
                        className="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg disabled:opacity-50"
                      >
                        Xác nhận
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {viewingBillUrl && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setViewingBillUrl(null);
          }}
        >
          <img
            src={viewingBillUrl}
            alt="Bill"
            className="max-w-lg w-full max-h-[80vh] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

type PageItem = number | "ellipsis-left" | "ellipsis-right";


function getPageItems(current: number, total: number): PageItem[] {
  const range = (a: number, b: number) =>
    Array.from({ length: b - a + 1 }, (_, i) => a + i);

  if (total <= 7) return range(1, total);
  if (current <= 4) return [1, 2, 3, 4, 5, "ellipsis-right", total];
  if (current >= total - 3) return [1, "ellipsis-left", ...range(total - 4, total)];
  return [1, "ellipsis-left", current - 1, current, current + 1, "ellipsis-right", total];
}

export default function WalletAdminSummaryPage() {
  const [stats, setStats] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ total: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const hasLoadedRef = useRef(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [rankFilter, setRankFilter] = useState("");
  const [selectedMember, setSelectedMember] = useState<any | null>(null);
  const [page, setPage] = useState(1);
  const [sortField, setSortField] = useState<SortField>("balance");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [memberTransactions, setMemberTransactions] = useState<any[]>([]);
  const [statModal, setStatModal] = useState<{ title: string; status: string } | null>(null);
  const perPage = 8;

  const [panelMember, setPanelMember] = useState<any | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  // Modal chi tiết giao dịch đang mở -> trên mobile, modal ví lùi ra sau (thu nhỏ) kiểu iOS
  const [txSheetVisible, setTxSheetVisible] = useState(false);

  const [selectedTx, setSelectedTx] = useState<any>(null);

  const [exporting, setExporting] = useState(false);


  const [pendingTopupCount, setPendingTopupCount] = useState(0);
  const [showTopupModal, setShowTopupModal] = useState(false);
  const [showTopupTotals, setShowTopupTotals] = useState(false);

  const [remindingId, setRemindingId] = useState<string | null>(null);

  const fetchPendingTopupCount = useCallback(async () => {
    const { data } = await walletAdminApi.listTopupRequests({ status: "pending", limit: 1 });
    setPendingTopupCount(data.meta?.total ?? 0);
  }, []);

  const fetchSummary = useCallback(async () => {
    const { data } = await walletAdminApi.getSummary();
    setStats(data);
  }, []);

  const fetchMembers = useCallback(async () => {
    if (!hasLoadedRef.current) setLoading(true);
    else setRefreshing(true);
    try {
      const { data } = await walletAdminApi.listMembers({
        search: search || undefined,
        status: statusFilter || undefined,
        rank: rankFilter || undefined,
        page,
        limit: perPage,
        sort_by: sortField,
        sort_order: sortOrder,
      });
      setMembers(data.data ?? []);
      setMeta(data.meta ?? {});
      hasLoadedRef.current = true;

      setSelectedMember((prev: any) => {
        if (!prev) return prev;
        const updated = (data.data ?? []).find((m: any) => m.id === prev.id);
        return updated ? { ...prev, ...updated } : prev;
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, statusFilter, rankFilter, page, sortField, sortOrder]);

  const handleRemindDebt = async (m: any) => {
    if (remindingId) return;
    setRemindingId(m.id);
    try {
      const { data } = await walletAdminApi.sendDebtReminder(m.id);
      toast.success(data.message ?? "Đã gửi nhắc nợ");
    } catch (err: any) {
    } finally {
      setRemindingId(null);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchPendingTopupCount();
  }, [fetchPendingTopupCount]);

  useEffect(() => {
    const unsubscribe = subscribeAdminTopupRequests(() => {
      fetchPendingTopupCount();
    });
    return unsubscribe;
  }, [fetchPendingTopupCount]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      fetchMembers();
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    fetchMembers();
  }, [statusFilter, rankFilter, page, sortField, sortOrder]);

  useEffect(() => {
    const unsubscribe = subscribeWalletChanged(() => {
      fetchSummary();
      fetchMembers();
    });
    return unsubscribe;
  }, [fetchSummary, fetchMembers]);

  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedMember) {
      setPanelMember(selectedMember);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setPanelOpen(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    } else {
      setPanelOpen(false);
    }
  }, [selectedMember]);

  useEffect(() => {
    if (panelOpen || !panelMember) return;
    const el = panelRef.current;
    if (!el) {
      setPanelMember(null);
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setPanelMember(null);
    };
    const onEnd = (e: TransitionEvent) => {
      if (e.propertyName === "transform") finish();
    };
    el.addEventListener("transitionend", onEnd);
    const fallback = setTimeout(finish, 350);
    return () => {
      el.removeEventListener("transitionend", onEnd);
      clearTimeout(fallback);
    };
  }, [panelOpen, panelMember]);

  useEffect(() => {
    if (!panelMember) return;
    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    if (isDesktop) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [panelMember]);

  const totalPages = meta.total_pages ?? 0;

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
    setPage(1);
  };

  const handleStatusFilterChange = (val: string) => {
    setStatusFilter(val);
    setSortField("balance");
    // Âm ví: nợ nhiều nhất lên đầu (balance nhỏ nhất = asc). Còn lại: nhiều tiền nhất lên đầu.
    setSortOrder(val === "negative" ? "asc" : "desc");
    setPage(1);
  };

  const handleExportReport = async () => {
    setExporting(true);
    try {
      const { data } = await walletAdminApi.exportReport();
      const url = URL.createObjectURL(new Blob([data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `bao-cao-vi-clb-${format(new Date(), "yyyy-MM-dd")}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Xuất báo cáo thành công!");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Xuất báo cáo thất bại");
    } finally {
      setExporting(false);
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field)
      return <ArrowUpDown className="w-3 h-3 text-[var(--text-faint)]" />;
    return sortOrder === "desc" ? (
      <ArrowDown className="w-3 h-3 text-[var(--primary)]" />
    ) : (
      <ArrowUp className="w-3 h-3 text-[var(--primary)]" />
    );
  };

  if (!stats) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  const statCards = [
    {
      label: "Tổng số dư CLB đang giữ",
      value: fmt(stats.club_balance),
      delta: `${stats.club_balance_delta >= 0 ? "+" : ""}${fmt(stats.club_balance_delta)} trong 30 ngày qua`,
      deltaPositive: stats.club_balance_delta >= 0,
      icon: <Wallet className="w-5 h-5 text-[var(--primary)]" />,
      iconBg: "bg-[var(--primary-soft)]",
      status: "", // tất cả
    },
    {
      label: "Thành viên còn tiền",
      value: String(stats.member_count),
      delta: `${stats.member_pct}% tổng thành viên`,
      deltaPositive: true,
      icon: <Users className="w-5 h-5 text-[var(--success)]" />,
      iconBg: "bg-[var(--success-soft)]",
      status: "ok",
    },
    {
      label: "Thành viên âm ví",
      value: String(stats.negative_count),
      delta: `${stats.negative_pct}% tổng thành viên`,
      deltaPositive: false,
      icon: <AlertTriangle className="w-5 h-5 text-[var(--warning)]" />,
      iconBg: "bg-[var(--warning-soft)]",
      status: "negative",
    },
    {
      label: "Tổng công nợ",
      value: fmt(stats.total_debt),
      delta: "Chưa có dữ liệu so sánh tháng trước",
      deltaPositive: false,
      icon: <TrendingDown className="w-5 h-5 text-[var(--purple)]" />,
      iconBg: "bg-[var(--purple-soft)]",
      status: "negative",
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--surface-muted)] font-sans">
      <style>{`
                @keyframes rowFade {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                .animate-row-fade { animation: rowFade 0.25s ease-out both; }

                @keyframes cardFadeUp {
                    from { opacity: 0; transform: translate3d(0, 4px, 0); }
                    to { opacity: 1; transform: translate3d(0, 0, 0); }
                }
                .animate-card-fade { animation: cardFadeUp 0.28s ease-out both; will-change: transform, opacity; }
            `}</style>

      <div className="bg-[var(--surface)] border-b border-[var(--border)] px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Wallet className="w-5 h-5 text-[var(--primary)]" />
          <span className="font-bold text-[var(--text)] text-base sm:text-lg">Ví BNB</span>
        </div>
        <div className="flex items-center gap-2 max-sm:w-full max-sm:justify-end">
          <button
            onClick={() => setShowTopupModal(true)}
            className="relative flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors"
          >
            <Inbox className="w-4 h-4" />
            <span>Duyệt nạp tiền</span>
            {pendingTopupCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {pendingTopupCount > 99 ? "99+" : pendingTopupCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setShowTopupTotals(true)}
            className="order-first flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors"
          >
            <ArrowDownToLine className="w-4 h-4 text-[var(--success)]" />
            <span>Tổng nạp</span>
          </button>
          <button
            onClick={handleExportReport}
            disabled={exporting}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span className="hidden sm:inline">{exporting ? "Đang xuất..." : "Xuất báo cáo Excel"}</span>
          </button>
        </div>
      </div>

      <div className="px-3 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {statCards.map((s, i) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setStatModal({ title: s.label, status: s.status })}
              style={{ animationDelay: `${i * 40}ms` }}
              className="text-left bg-[var(--surface)] rounded-xl p-3 sm:p-4 shadow-sm border border-[var(--border)] transition-all duration-150 animate-card-fade hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <div className="flex items-center gap-2 mb-2 sm:mb-3">
                <div className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${s.iconBg}`}>
                  {s.icon}
                </div>
                <p className="text-[11px] sm:text-xs text-[var(--text-muted)] leading-tight">
                  {s.label}
                </p>
              </div>
              <p className="text-lg sm:text-2xl font-black text-[var(--text)] truncate">
                {s.value}
              </p>
              <p className={`text-[10px] sm:text-xs mt-1 font-medium ${s.deltaPositive ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
                {s.delta}
              </p>
            </button>
          ))}
        </div>

        <div className="flex flex-col lg:flex-row gap-4">
          <div className="bg-[var(--surface)] rounded-xl shadow-sm border border-[var(--border)] flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-4 sm:px-5 py-3 sm:py-4 border-b border-[var(--border)]">
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-faint)]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm kiếm thành viên..."
                  className="pl-8 pr-3 py-2 sm:py-1.5 text-sm bg-[var(--surface-muted)] border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_25%,transparent)] transition-shadow duration-150 w-full"
                />
              </div>
              <div className="flex gap-2">
                <div className="flex-1 sm:flex-none sm:w-40">
                  <CustomSelect
                    value={statusFilter}
                    onChange={handleStatusFilterChange}
                    placeholder="Tất cả trạng thái"
                    options={[
                      { value: '', label: 'Tất cả trạng thái' },
                      { value: 'ok', label: 'Bình thường' },
                      { value: 'low', label: 'Sắp hết' },
                      { value: 'negative', label: 'Âm ví' },
                    ]}
                    triggerClassName="w-full flex items-center justify-between text-left px-3 py-2 sm:py-1.5 text-sm border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none"
                  />
                </div>
                <div className="flex-1 sm:flex-none sm:w-44">
                  <CustomSelect
                    value={rankFilter}
                    onChange={(val) => {
                      setRankFilter(val);
                      setPage(1);
                    }}
                    placeholder="Tất cả hạng"
                    options={[
                      { value: '', label: 'Tất cả hạng' },
                      ...Object.keys(TIER_STYLE).map((k) => ({
                        value: k,
                        label: `${TIER_STYLE[k].dot} ${k}`,
                      })),
                    ]}
                    triggerClassName="w-full flex items-center justify-between text-left px-3 py-2 sm:py-1.5 text-sm border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div
              className={`transition-opacity duration-200 ${refreshing ? "opacity-50 pointer-events-none" : "opacity-100"
                }`}
            >
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[var(--border)]">
                      <th className="text-left px-4 sm:px-5 py-3 text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide">
                        <button
                          onClick={() => handleSort("full_name")}
                          className="flex items-center gap-1 hover:text-[var(--text-muted)] transition-colors duration-150"
                        >
                          Thành viên <SortIcon field="full_name" />
                        </button>
                      </th>
                      <th className="text-left px-3 py-3 text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide">
                        Hạng
                      </th>
                      <th className="text-right px-3 py-3 text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide">
                        <button
                          onClick={() => handleSort("balance")}
                          className="flex items-center gap-1 hover:text-[var(--text-muted)] transition-colors duration-150 ml-auto"
                        >
                          Số dư ví <SortIcon field="balance" />
                        </button>
                      </th>
                      <th className="text-center px-3 py-3 text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide">
                        Trạng thái
                      </th>
                      <th className="hidden sm:table-cell text-left px-3 py-3 text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide">
                        <button
                          onClick={() => handleSort("last_session_at")}
                          className="flex items-center gap-1 hover:text-[var(--text-muted)] transition-colors duration-150"
                        >
                          Buổi gần nhất <SortIcon field="last_session_at" />
                        </button>
                      </th>
                      <th className="px-4 sm:px-5 py-3 text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide text-right">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      [...Array(5)].map((_, i) => (
                        <tr key={i}>
                          <td colSpan={6} className="px-4 sm:px-5 py-3">
                            <div className="h-4 bg-[var(--surface-muted)] rounded animate-pulse" />
                          </td>
                        </tr>
                      ))
                    ) : members.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 sm:px-5 py-12 text-center text-[var(--text-faint)]"
                        >
                          Không tìm thấy thành viên
                        </td>
                      </tr>
                    ) : (
                      members.map((m, i) => (
                        <tr
                          key={m.id}
                          className={`border-b border-[var(--border)] hover:bg-[var(--primary-soft)] cursor-pointer transition-colors duration-150 animate-row-fade ${selectedMember?.id === m.id ? "bg-[var(--primary-soft)]" : ""}`}
                          style={{ animationDelay: `${Math.min(i, 8) * 25}ms` }}
                          onClick={() =>
                            setSelectedMember(
                              selectedMember?.id === m.id ? null : m,
                            )
                          }
                        >
                          <td className="px-4 sm:px-5 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0 overflow-hidden">
                                {m.avatar_url ? (
                                  <img
                                    src={m.avatar_url}
                                    alt={m.full_name}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (
                                        e.currentTarget as HTMLImageElement
                                      ).style.display = "none";
                                    }}
                                  />
                                ) : (
                                  m.full_name[0]
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-[var(--text)] truncate">
                                  {m.full_name}
                                </p>
                                <p className="text-xs text-[var(--text-faint)]">
                                  {m.phone}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <RankTag tier={m.tier} points={m.total_points} />
                          </td>
                          <td
                            className={`px-3 py-3 text-right font-bold whitespace-nowrap ${m.balance < 0 ? "text-[var(--danger)]" : "text-[var(--text)]"}`}
                          >
                            {fmt(m.balance)}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <StatusBadge balance={m.balance} />
                          </td>
                          <td className="hidden sm:table-cell px-3 py-3 text-[var(--text-muted)] text-xs whitespace-nowrap">
                            {relativeDay(m.last_session_at)}
                          </td>
                          <td className="px-4 sm:px-5 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {m.balance < 0 && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemindDebt(m);
                                  }}
                                  disabled={remindingId === m.id}
                                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white border border-red-800 text-xs font-medium shadow-sm transition-transform duration-150 active:scale-95 whitespace-nowrap disabled:opacity-50"
                                >
                                  {remindingId === m.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                                  ) : (
                                    <BellRing className="w-3.5 h-3.5 text-white" />
                                  )}
                                  Nhắc nợ
                                </button>
                              )}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedMember(m);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-transform duration-150 active:scale-95 whitespace-nowrap"
                              >
                                Chi tiết
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="sm:hidden flex flex-col gap-2.5 px-3 py-3">
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <div key={i} className="px-4 py-3">
                      <div className="h-12 bg-[var(--surface-muted)] rounded-lg animate-pulse" />
                    </div>
                  ))
                ) : members.length === 0 ? (
                  <div className="px-4 py-12 text-center text-[var(--text-faint)] text-sm">
                    Không tìm thấy thành viên
                  </div>
                ) : (
                  members.map((m, i) => (
                    <MemberMobileCard
                      key={m.id}
                      m={m}
                      active={selectedMember?.id === m.id}
                      delay={Math.min(i, 8) * 25}
                      reminding={remindingId === m.id}
                      onRemind={() => handleRemindDebt(m)}
                      onSelect={() =>
                        setSelectedMember(selectedMember?.id === m.id ? null : m)
                      }
                    />
                  ))
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-[var(--border)]">
              <p className="text-xs text-[var(--text-faint)] order-2 sm:order-1">
                Hiển thị {(page - 1) * perPage + 1} –{" "}
                {Math.min(page * perPage, meta.total ?? 0)} của{" "}
                {meta.total ?? 0} thành viên
              </p>
              <div className="flex items-center gap-1 order-1 sm:order-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="w-7 h-7 rounded-md border border-[var(--border)] flex items-center justify-center disabled:opacity-40 hover:bg-[var(--surface-hover)] transition-transform duration-150 active:scale-90"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                {getPageItems(page, totalPages).map((item) =>
                  typeof item === "string" ? (
                    <span
                      key={item}
                      className="w-7 h-7 flex items-center justify-center text-xs text-[var(--text-faint)] select-none"
                      aria-hidden="true"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      onClick={() => setPage(item)}
                      aria-current={page === item ? "page" : undefined}
                      className={`w-7 h-7 rounded-md text-xs font-medium transition-transform duration-150 active:scale-90 ${page === item
                        ? "bg-blue-600 text-white"
                        : "border border-[var(--border)] hover:bg-[var(--surface-hover)] text-[var(--text-muted)]"
                        }`}
                    >
                      {item}
                    </button>
                  ),
                )}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages || totalPages === 0}
                  className="w-7 h-7 rounded-md border border-[var(--border)] flex items-center justify-center disabled:opacity-40 hover:bg-[var(--surface-hover)] transition-transform duration-150 active:scale-90"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {panelMember && (
            <>
              <div
                className={`fixed inset-0 bg-black/30 z-40 transition-opacity duration-250 ${panelOpen ? "opacity-100" : "opacity-0"
                  }`}
                style={{ touchAction: "none" }}
                onClick={() => setSelectedMember(null)}
              />
              <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center pointer-events-none">
                <div
                  ref={panelRef}
                  className={`pointer-events-auto bg-[var(--surface)] shadow-xl overflow-hidden flex flex-col transform-gpu overscroll-contain
          transition-[transform,opacity,filter] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform
          w-full h-[85dvh] max-h-[85dvh] rounded-t-2xl origin-top
          lg:w-[480px] lg:h-[85vh] lg:max-h-[720px] lg:rounded-2xl lg:origin-center
          ${panelOpen
                      ? txSheetVisible
                        ? "translate-y-0 opacity-100 max-lg:scale-[0.93] max-lg:brightness-[0.85] lg:scale-100"
                        : "translate-y-0 opacity-100 lg:scale-100"
                      : "translate-y-full opacity-0 lg:translate-y-0 lg:scale-95"
                    }`}
                >
                  <div className="lg:hidden flex justify-center pt-2 pb-1 flex-shrink-0">
                    <span className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
                  </div>
                  <div className="flex-1 min-h-0 overscroll-contain flex flex-col">
                    <MemberPanel
                      member={panelMember}
                      onClose={() => setSelectedMember(null)}
                      onChanged={(newBalance) => {
                        if (typeof newBalance === "number") {
                          setSelectedMember((prev: any) =>
                            prev ? { ...prev, balance: newBalance } : prev,
                          );
                        }
                        fetchMembers();
                        fetchSummary();
                      }}
                      onSelectTx={(tx) => setSelectedTx(tx)}
                      onTransactionsLoaded={setMemberTransactions}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {selectedTx && (
            <AdminTransactionDetailModal
              tx={selectedTx}
              onClose={() => setSelectedTx(null)}
              onVisibleChange={setTxSheetVisible}
              transactions={memberTransactions}
              onDeleted={() => {
                fetchMembers();
                fetchSummary();
              }}
            />
          )}

          {statModal && (
            <StatMembersModal
              title={statModal.title}
              status={statModal.status}
              onClose={() => setStatModal(null)}
              onSelectMember={(m) => setSelectedMember(m)}
            />
          )}

          {showTopupTotals && (
            <TopupTotalsModal onClose={() => setShowTopupTotals(false)} />
          )}

          {showTopupModal && (
            <TopupRequestsModal
              onClose={() => setShowTopupModal(false)}
              onProcessed={() => {
                fetchPendingTopupCount();
                fetchSummary();
                fetchMembers();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
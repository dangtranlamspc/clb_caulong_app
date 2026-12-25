"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Loader2, Swords, Trophy, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import BetFormatTabs, { type BetSize } from "@/components/bet/BetFormatTabs";
import { CustomSelect } from "@/components/admin/sessions/CustomSelect";
import {
  sessionBetsMemberApi,
  type MemberBetCandidate,
  type MyBetMatch,
} from "@/lib/api";

const STAKE_PRESETS = [2000, 5000, 10000, 20000];
const MIN_STAKE = 1000;
const MAX_STAKE = 10_000_000;

const fmt = (n: number) => Math.round(n ?? 0).toLocaleString("vi-VN") + "đ";
const parseMoney = (v: string) => Number(v.replace(/\D/g, "")) || 0;

const SELECT_TRIGGER =
  "w-full flex items-center justify-between text-left rounded-xl px-3 py-2.5 text-sm transition-all " +
  "border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text)] " +
  "focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent";

const STATUS_UI: Record<MyBetMatch["status"], { label: string; cls: string }> = {
  pending_approval: {
    label: "Chờ admin duyệt",
    cls: "bg-[var(--warning-soft)] text-[var(--warning)]",
  },
  pending: {
    label: "Chờ kết quả",
    cls: "bg-[var(--warning-soft)] text-[var(--warning)]",
  },
  finished: {
    label: "Đã duyệt",
    cls: "bg-[var(--success-soft)] text-[var(--success)]",
  },
};

/**
 * Member đã được admin duyệt đánh độ -> tự tạo trận, chọn bên thắng, gửi admin duyệt.
 * Người tạo luôn là 1 trong 4 người chơi (đội A, người chơi 1).
 */
export default function BetMatchModal({
  sessionId,
  onClose,
}: {
  sessionId: string;
  onClose: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState("");
  const [players, setPlayers] = useState<MemberBetCandidate[]>([]);
  const [mine, setMine] = useState<MyBetMatch[]>([]);

  const [a2, setA2] = useState("");
  const [b1, setB1] = useState("");
  const [b2, setB2] = useState("");
  const [a3, setA3] = useState("");
  const [b3, setB3] = useState("");
  const [size, setSize] = useState<BetSize>(2);
  const [preset, setPreset] = useState<number | null>(5000);
  const [custom, setCustom] = useState("");
  const [winner, setWinner] = useState<"A" | "B" | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prev;
    };
  }, []);

  const close = useCallback(() => {
    setVisible(false);
    setTimeout(onClose, 200);
  }, [onClose]);

  const load = useCallback(async () => {
    try {
      const [c, m] = await Promise.all([
        sessionBetsMemberApi.candidates(sessionId),
        sessionBetsMemberApi.myMatches(sessionId),
      ]);
      setMe(c.data.my_registration_id);
      setPlayers(c.data.players);
      setMine(m.data);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Không tải được dữ liệu");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    load();
  }, [load]);

  // Thể thức vượt quá số người đã điểm danh -> hạ về mức tối đa chọn được
  useEffect(() => {
    const max = Math.min(3, Math.floor(players.length / 2));
    if (max >= 1 && size > max) setSize(max as BetSize);
  }, [players.length, size]);

  const stake = custom ? parseMoney(custom) : (preset ?? 0);
  const stakeInvalid = stake < MIN_STAKE || stake > MAX_STAKE;
  const canSubmit =
    !!me && !!b1 && (size < 2 || (!!a2 && !!b2)) && (size < 3 || (!!a3 && !!b3)) && !!winner && !stakeInvalid && !busy;

  const nameOf = useMemo(() => {
    const m = new Map(players.map((p) => [p.registration_id, p.full_name]));
    return (id: string) => m.get(id) ?? "?";
  }, [players]);

  const optionsFor = (self: string) => {
    const taken = [
      me,
      b1,
      ...(size >= 2 ? [a2, b2] : []),
      ...(size >= 3 ? [a3, b3] : []),
    ];
    return players.filter(
      (p) => p.registration_id === self || !taken.includes(p.registration_id),
    );
  };

  const slot = (label: string, value: string, set: (v: string) => void) => (
    <div>
      <label className="mb-1 block text-xs text-[var(--text-muted)]">{label}</label>
      <CustomSelect
        searchable
        value={value}
        onChange={set}
        options={optionsFor(value).map((p) => ({
          value: p.registration_id,
          label: p.full_name,
          subLabel: p.is_guest ? "Khách" : undefined,
          imageUrl: p.avatar_url,
        }))}
        placeholder="Chọn người chơi"
        searchPlaceholder="Tìm theo tên..."
        triggerClassName={SELECT_TRIGGER}
      />
    </div>
  );

  const submit = async () => {
    if (!canSubmit || !winner) return;
    setBusy(true);
    try {
      await sessionBetsMemberApi.createMatch(sessionId, {
        team_a_p1: me,
        team_b_p1: b1,
        ...(size >= 2 ? { team_a_p2: a2, team_b_p2: b2 } : {}),
        ...(size === 3 ? { team_a_p3: a3, team_b_p3: b3 } : {}),
        stake_per_player: stake,
        winner,
      });
      toast.success("Đã gửi kết quả cho admin duyệt");
      setA2("");
      setB1("");
      setB2("");
      setA3("");
      setB3("");
      setWinner(null);
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Gửi thất bại, thử lại nhé");
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async (id: string) => {
    try {
      await sessionBetsMemberApi.withdrawMatch(sessionId, id);
      toast.success("Đã rút trận");
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Không rút được");
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center transition-opacity duration-200 sm:items-center sm:p-4"
      style={{ background: "var(--overlay)", opacity: visible ? 1 : 0 }}
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tạo trận giao hữu"
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-[var(--surface)] shadow-2xl transition-all duration-300 sm:max-w-lg sm:rounded-2xl ${
          visible ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <Swords className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">Tạo trận giao hữu</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Chọn đội thắng, admin duyệt xong mới tính tiền & rank
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Đóng"
            className="rounded-full p-1.5 text-[var(--text-faint)] hover:bg-[var(--surface-hover)]"
          >
            <XCircle className="h-6 w-6" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {loading ? (
            <div className="flex justify-center py-12 text-[var(--text-faint)]">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : players.length < 2 ? (
            <p className="rounded-xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-xs text-[var(--text-muted)]">
              Chưa đủ người đã điểm danh trong buổi để tạo trận (tối thiểu 2).
            </p>
          ) : (
            <>
              <div>
                <p className="mb-2 text-sm font-semibold text-[var(--text)]">Thể thức</p>
                <BetFormatTabs value={size} onChange={setSize} available={players.length} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-[13px] font-bold uppercase tracking-wide text-[var(--text)]">
                    Đội A
                  </p>
                  <div>
                    <label className="mb-1 block text-xs text-[var(--text-muted)]">
                      {size === 1 ? "Người chơi (bạn)" : "Người chơi 1 (bạn)"}
                    </label>
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm font-semibold text-[var(--text)]">
                      {nameOf(me)}
                    </div>
                  </div>
                  {size >= 2 && slot("Người chơi 2", a2, setA2)}
                  {size === 3 && slot("Người chơi 3", a3, setA3)}
                </div>
                <div className="space-y-2">
                  <p className="text-[13px] font-bold uppercase tracking-wide text-[var(--text)]">
                    Đội B
                  </p>
                  {slot(size === 1 ? "Người chơi" : "Người chơi 1", b1, setB1)}
                  {size >= 2 && slot("Người chơi 2", b2, setB2)}
                  {size === 3 && slot("Người chơi 3", b3, setB3)}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-[var(--text)]">Mức đánh mỗi người</p>
                <div className="grid grid-cols-4 gap-2">
                  {STAKE_PRESETS.map((v) => {
                    const active = !custom && preset === v;
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => {
                          setPreset(v);
                          setCustom("");
                        }}
                        className={`h-10 rounded-xl border text-sm font-semibold transition-all active:scale-[0.97] ${
                          active
                            ? "border-transparent bg-[var(--primary)] text-white"
                            : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)]"
                        }`}
                      >
                        {v / 1000}K
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={custom ? parseMoney(custom).toLocaleString("vi-VN") : ""}
                  onChange={(e) => {
                    const raw = parseMoney(e.target.value);
                    setCustom(raw ? String(raw) : "");
                    if (raw) setPreset(null);
                  }}
                  placeholder="Hoặc nhập số tiền khác (đ)"
                  className="mt-2 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 text-sm text-[var(--text)] outline-none placeholder:text-[var(--text-faint)]"
                />
                {custom && stakeInvalid && (
                  <p className="mt-1 text-xs text-[var(--danger)]">
                    Mức đánh từ {fmt(MIN_STAKE)} đến {fmt(MAX_STAKE)}.
                  </p>
                )}
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-[var(--text)]">Đội thắng</p>
                <div className="grid grid-cols-2 gap-2">
                  {(["A", "B"] as const).map((side) => {
                    const active = winner === side;
                    return (
                      <button
                        key={side}
                        type="button"
                        onClick={() => setWinner(side)}
                        className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-all active:scale-[0.98] ${
                          active
                            ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]"
                            : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)]"
                        }`}
                      >
                        {active && <Trophy className="h-4 w-4" />}
                        Đội {side} thắng
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={submit}
                disabled={!canSubmit}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] text-[15px] font-semibold text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Gửi admin duyệt
              </button>
            </>
          )}

          {mine.length > 0 && (
            <div>
              <p className="mb-2 text-[13px] font-bold uppercase tracking-wide text-[var(--text)]">
                Trận của bạn
              </p>
              <ul className="space-y-2">
                {mine.map((b) => {
                  const st = STATUS_UI[b.status];
                  const w = b.winner ?? b.submitted_winner;
                  return (
                    <li
                      key={b.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[var(--text-muted)]">
                          {fmt(b.stake_per_player)}/người
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${st.cls}`}>
                          {st.label}
                        </span>
                      </div>
                      <p className={`mt-1 text-sm ${w === "A" ? "font-bold text-[var(--text)]" : "text-[var(--text-muted)]"}`}>
                        A: {b.team_a.join(" – ")}
                      </p>
                      <p className={`text-sm ${w === "B" ? "font-bold text-[var(--text)]" : "text-[var(--text-muted)]"}`}>
                        B: {b.team_b.join(" – ")}
                      </p>
                      {b.status === "pending_approval" && b.is_mine && (
                        <button
                          type="button"
                          onClick={() => withdraw(b.id)}
                          className="mt-1.5 text-[11px] font-medium text-[var(--text-faint)] hover:text-[var(--danger)]"
                        >
                          Rút trận
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

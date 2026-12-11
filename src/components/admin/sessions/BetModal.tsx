"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Check,
  Search,
  CheckCircle2,
  Loader2,
  UserPlus,
  X,
  Pencil,
  PlusCircle,
  Swords,
  Trash2,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  sessionBetsAdminApi,
  type SessionBet,
  type SessionBetPlayer,
  type SessionBetsData,
} from "@/lib/api";
import { CustomSelect } from "@/components/admin/sessions/CustomSelect";
import { Avatar, formatVnd } from "@/components/admin/sessions/session-ui";

export type BetParticipant = {
  /** registrations.id (thành viên hoặc khách không tài khoản) */
  registration_id: string;
  full_name: string;
  avatar_url?: string | null;
  is_guest?: boolean;
};

type TabKey = "players" | "pair" | "matches" | "debt";

const TABS: { key: TabKey; label: string }[] = [
  { key: "players", label: "Người chơi" },
  { key: "pair", label: "Ghép cặp" },
  { key: "matches", label: "Trận đấu" },
  { key: "debt", label: "Công nợ" },
];

const STAKE_PRESETS = [2000, 5000, 10000, 20000];
const MIN_STAKE = 1000;
const MAX_STAKE = 10_000_000;

const parseMoney = (v: string) => Number(v.replace(/\D/g, "")) || 0;
const fmtInput = (n: number) => (n ? n.toLocaleString("vi-VN") : "");
const shortK = (n: number) =>
  n >= 1000 && n % 1000 === 0 ? `${n / 1000}K` : formatVnd(n);

const normalizeText = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();

const SECTION_TITLE =
  "text-[13px] font-bold uppercase tracking-wide text-[var(--text)]";
const FIELD_LABEL = "mb-1.5 block text-sm text-[var(--text-muted)]";
const SELECT_TRIGGER =
  "w-full flex items-center justify-between text-left rounded-xl px-4 py-3 text-sm transition-all " +
  "border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text)] " +
  "focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent";

export default function BetModal({
  sessionId,
  sessionTitle,
  participants,
  readOnly = false,
  onClose,
  onChanged,
}: {
  sessionId: string;
  sessionTitle?: string;
  participants: BetParticipant[];
  /** Buổi đã kết thúc: chỉ xem, không tạo/sửa trận */
  readOnly?: boolean;
  onClose: () => void;
  onChanged?: () => void;
}) {
  // ───────── hiển thị + animation mở/đóng ─────────
  const [visible, setVisible] = useState(false);
  const [vv, setVv] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const update = () => setVv({ top: v.offsetTop, height: v.height });
    update();
    v.addEventListener("resize", update);
    v.addEventListener("scroll", update);
    return () => {
      v.removeEventListener("resize", update);
      v.removeEventListener("scroll", update);
    };
  }, []);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const close = useCallback(() => {
    setVisible(false);
    setTimeout(onClose, 220);
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // ───────── dữ liệu ─────────
  const [data, setData] = useState<SessionBetsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>("players");
  const firstLoadRef = useRef(true);

  const load = useCallback(async () => {
    try {
      const { data: res } = await sessionBetsAdminApi.list(sessionId);
      setData(res);
      if (firstLoadRef.current) {
        firstLoadRef.current = false;
        // Chưa đủ người -> Người chơi; có trận đang chờ -> Trận đấu; buổi đã chốt -> Công nợ
        const approvedCount = res.players.filter((p) => p.status === "approved").length;
        if (readOnly) setTab(res.bets.length ? "debt" : "players");
        else if (res.pending_count > 0) setTab("matches");
        else if (approvedCount >= 4) setTab("pair");
        else setTab("players");
      }
    } catch {
      // interceptor của api đã toast lỗi
    } finally {
      setLoading(false);
    }
  }, [sessionId, readOnly]);

  useEffect(() => {
    load();
  }, [load]);

  // Làm mới âm thầm mỗi khi đổi tab (để thấy yêu cầu mới của member)
  useEffect(() => {
    if (!firstLoadRef.current) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const afterChange = async () => {
    await load();
    onChanged?.();
  };

  // ───────── danh sách người đánh độ ─────────
  const players = data?.players ?? [];
  const approvedPlayers: BetParticipant[] = players
    .filter((p) => p.status === "approved")
    .map((p) => ({
      registration_id: p.registration_id,
      full_name: p.full_name,
      avatar_url: p.avatar_url,
      is_guest: p.is_guest,
    }));
  const pendingPlayers = players.filter((p) => p.status === "pending");

  // ───────── form ghép cặp ─────────
  const [a1, setA1] = useState("");
  const [a2, setA2] = useState("");
  const [b1, setB1] = useState("");
  const [b2, setB2] = useState("");
  const [preset, setPreset] = useState<number | null>(5000);
  const [custom, setCustom] = useState("");
  const [creating, setCreating] = useState(false);

  const stake = custom ? parseMoney(custom) : (preset ?? 0);
  const stakeInvalid = stake < MIN_STAKE || stake > MAX_STAKE;
  const allPicked = Boolean(a1 && a2 && b1 && b2);
  const canCreate = allPicked && !stakeInvalid && !creating && !readOnly;

  const taken = [a1, a2, b1, b2];
  const optionsFor = (self: string) =>
    approvedPlayers
      .filter((p) => p.registration_id === self || !taken.includes(p.registration_id))
      .map((p) => ({
        value: p.registration_id,
        label: p.full_name,
        subLabel: p.is_guest ? "Khách" : undefined,
        imageUrl: p.avatar_url ?? null,
      }));

  const handleCreate = async () => {
    if (!canCreate) return;
    setCreating(true);
    try {
      await sessionBetsAdminApi.create(sessionId, {
        team_a_p1: a1,
        team_a_p2: a2,
        team_b_p1: b1,
        team_b_p2: b2,
        stake_per_player: stake,
      });
      toast.success("Đã ghép cặp và gửi thông báo cho 4 người chơi");
      setA1("");
      setA2("");
      setB1("");
      setB2("");
      await afterChange();
      setTab("matches");
    } catch {
      // toast lỗi do interceptor
    } finally {
      setCreating(false);
    }
  };

  // ───────── dẫn xuất ─────────
  const bets = data?.bets ?? [];
  const pendingBets = bets.filter((b) => b.status === "pending");
  const finishedBets = bets.filter((b) => b.status === "finished");

  const debtRows = useMemo(() => {
    const ledger = new Map((data?.ledger ?? []).map((r) => [r.registration_id, r]));
    const people = new Map<
      string,
      { id: string; name: string; avatar: string | null; pending: number }
    >();
    for (const b of bets) {
      for (const p of [...b.team_a, ...b.team_b]) {
        const cur = people.get(p.id) ?? {
          id: p.id,
          name: p.full_name,
          avatar: p.avatar_url,
          pending: 0,
        };
        if (b.status === "pending") cur.pending += 1;
        people.set(p.id, cur);
      }
    }
    return [...people.values()]
      .map((p) => {
        const l = ledger.get(p.id);
        return {
          ...p,
          won: l?.won ?? 0,
          lost: l?.lost ?? 0,
          net: l?.net ?? 0,
        };
      })
      .sort((x, y) => y.net - x.net || x.name.localeCompare(y.name, "vi"));
  }, [data, bets]);

  const tabIndex = TABS.findIndex((t) => t.key === tab);

  const goPair = () => setTab("pair");

  return createPortal(
    <div
      className="fixed inset-x-0 z-50 flex items-stretch justify-center transition-opacity duration-200 sm:items-center sm:p-4"
      style={{
        top: vv ? vv.top : 0,
        height: vv ? vv.height : "100%",
        background: "var(--overlay)",
        backdropFilter: "blur(2px)",
        opacity: visible ? 1 : 0,
      }}
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Đánh độ"
        onClick={(e) => e.stopPropagation()}
        className={`flex h-full w-full flex-col overflow-hidden bg-[var(--surface)] shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] sm:h-[92dvh] sm:max-w-5xl sm:rounded-2xl ${
          visible
            ? "translate-y-0 opacity-100 sm:scale-100"
            : "translate-y-8 opacity-0 sm:translate-y-3 sm:scale-95"
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <Swords className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-[var(--text)]">
                Đánh độ
              </h2>
              {sessionTitle && (
                <p className="truncate text-xs text-[var(--text-muted)]">
                  {sessionTitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Đóng"
            className="rounded-full p-1.5 text-[var(--text-faint)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)]"
          >
            <XCircle className="h-6 w-6" />
          </button>
        </div>

        {/* Thống kê nhanh */}
        <div className="grid grid-cols-3 gap-3 px-5 pt-4">
          <Stat label="Người đánh độ" value={approvedPlayers.length} />
          <Stat label="Tổng trận" value={bets.length} />
          <Stat
            label="Đã có kết quả"
            value={finishedBets.length}
            tone="success"
          />
        </div>

        {/* Tabs */}
        <div className="px-5 pt-4">
          <div
            role="tablist"
            className="relative grid rounded-xl bg-[var(--surface-muted)] p-1"
            style={{ gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))` }}
          >
            <span
              aria-hidden
              className="absolute inset-y-1 left-1 rounded-lg bg-[var(--surface)] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
              style={{
                width: `calc((100% - 0.5rem) / ${TABS.length})`,
                transform: `translateX(${tabIndex * 100}%)`,
              }}
            />
            {TABS.map((t) => {
              const active = t.key === tab;
              const badge =
                t.key === "matches"
                  ? pendingBets.length
                  : t.key === "players"
                    ? pendingPlayers.length
                    : 0;
              return (
                <button
                  key={t.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setTab(t.key)}
                  className={`relative z-10 flex h-9 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors duration-200 ${
                    active
                      ? "text-[var(--text)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {t.label}
                  {badge > 0 && (
                    <span className="rounded-full bg-[var(--warning-soft)] px-1.5 text-[11px] font-bold tabular-nums text-[var(--warning)]">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Panels trượt ngang */}
        <div className="relative mt-4 min-h-0 flex-1 overflow-hidden border-t border-[var(--border)]">
          <div
            className="flex h-full will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
            style={{ transform: `translateX(-${tabIndex * 100}%)` }}
          >
            {TABS.map((t) => {
              const active = t.key === tab;
              return (
                <section
                  key={t.key}
                  aria-hidden={!active}
                  ref={(el) => {
                    if (!el) return;
                    if (active) el.removeAttribute("inert");
                    else el.setAttribute("inert", "");
                  }}
                  className={`h-full w-full shrink-0 overflow-y-auto overscroll-contain px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-opacity duration-300 ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <div className="mx-auto w-full max-w-3xl">
                    {loading ? (
                      <div className="flex justify-center py-16 text-[var(--text-faint)]">
                        <Loader2 className="h-6 w-6 animate-spin" />
                      </div>
                    ) : t.key === "players" ? (
                      <PlayersPanel
                        sessionId={sessionId}
                        readOnly={readOnly}
                        candidates={participants}
                        players={players}
                        onChanged={afterChange}
                        onNext={() => setTab("pair")}
                      />
                    ) : t.key === "pair" ? (
                      <PairPanel
                        readOnly={readOnly}
                        participants={approvedPlayers}
                        onGoPlayers={() => setTab("players")}
                        a1={a1}
                        a2={a2}
                        b1={b1}
                        b2={b2}
                        setA1={setA1}
                        setA2={setA2}
                        setB1={setB1}
                        setB2={setB2}
                        optionsFor={optionsFor}
                        preset={preset}
                        setPreset={setPreset}
                        custom={custom}
                        setCustom={setCustom}
                        stake={stake}
                        stakeInvalid={stakeInvalid}
                        canCreate={canCreate}
                        creating={creating}
                        onCreate={handleCreate}
                      />
                    ) : t.key === "matches" ? (
                      <MatchesPanel
                        sessionId={sessionId}
                        readOnly={readOnly}
                        pending={pendingBets}
                        finished={finishedBets}
                        onChanged={afterChange}
                        onNew={goPair}
                      />
                    ) : (
                      <DebtPanel
                        rows={debtRows}
                        finishedCount={finishedBets.length}
                        pendingCount={pendingBets.length}
                        readOnly={readOnly}
                      />
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ───────────────────────── Sub components ───────────────────────── */

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "success";
}) {
  return (
    <div>
      <p
        className={`text-2xl font-bold tabular-nums ${
          tone === "success" ? "text-[var(--success)]" : "text-[var(--text)]"
        }`}
      >
        {value}
      </p>
      <p className="text-xs text-[var(--text-muted)]">{label}</p>
    </div>
  );
}

function PlayersPanel({
  sessionId,
  readOnly,
  candidates,
  players,
  onChanged,
  onNext,
}: {
  sessionId: string;
  readOnly: boolean;
  candidates: BetParticipant[];
  players: SessionBetPlayer[];
  onChanged: () => Promise<void>;
  onNext: () => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const inList = new Set(players.map((p) => p.registration_id));
  const available = candidates.filter((c) => !inList.has(c.registration_id));
  const q = normalizeText(query);
  const matched = q
    ? available.filter((c) => normalizeText(c.full_name).includes(q))
    : available;
  // Mặc định chỉ hiện 6 người đầu; gõ tìm kiếm thì lọc trên toàn bộ danh sách
  const PREVIEW = 6;
  const shown = q || expanded ? matched : matched.slice(0, PREVIEW);
  const hiddenCount = matched.length - shown.length;
  const pending = players.filter((p) => p.status === "pending");
  const approved = players.filter((p) => p.status === "approved");

  // bỏ những người không còn khả dụng (vừa được thêm / bị duyệt từ chỗ khác)
  const validSelected = [...selected].filter((id) =>
    available.some((c) => c.registration_id === id),
  );
  const allShownSelected =
    shown.length > 0 && shown.every((c) => selected.has(c.registration_id));

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAllShown = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allShownSelected) shown.forEach((c) => next.delete(c.registration_id));
      else shown.forEach((c) => next.add(c.registration_id));
      return next;
    });

  const run = async (key: string, fn: () => Promise<unknown>, okMsg: string) => {
    if (busyKey) return;
    setBusyKey(key);
    try {
      await fn();
      toast.success(okMsg);
      await onChanged();
    } catch {
      /* toast do interceptor */
    } finally {
      setBusyKey(null);
    }
  };

  const add = async () => {
    if (validSelected.length === 0) return;
    await run(
      "add",
      () => sessionBetsAdminApi.addPlayers(sessionId, validSelected),
      validSelected.length > 1
        ? `Đã thêm ${validSelected.length} người vào danh sách đánh độ`
        : "Đã thêm vào danh sách đánh độ",
    );
    setSelected(new Set());
  };

  return (
    <div className="space-y-6">
      {!readOnly && (
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className={SECTION_TITLE}>Chọn người đánh độ</h3>
            {shown.length > 0 && (
              <button
                type="button"
                onClick={toggleAllShown}
                className="text-xs font-semibold text-[var(--primary)] hover:underline"
              >
                {allShownSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
              </button>
            )}
          </div>

          {available.length > 0 && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3">
              <Search className="h-4 w-4 flex-shrink-0 text-[var(--text-faint)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo tên..."
                className="h-10 w-full min-w-0 bg-transparent text-sm text-[var(--text)] outline-none placeholder:text-[var(--text-faint)]"
              />
            </div>
          )}

          {available.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-[var(--border)] px-4 py-6 text-center text-xs text-[var(--text-muted)]">
              Không còn ai để thêm. Chỉ hiện người đã điểm danh có mặt.
            </p>
          ) : shown.length === 0 ? (
            <p className="mt-3 text-center text-xs text-[var(--text-muted)]">
              Không tìm thấy kết quả
            </p>
          ) : (
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {shown.map((c) => {
                const on = selected.has(c.registration_id);
                return (
                  <li key={c.registration_id}>
                    <label
                      className={`flex cursor-pointer select-none items-center gap-3 rounded-xl border px-3 py-2.5 transition-all duration-200 active:scale-[0.98] ${
                        on
                          ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                          : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => toggle(c.registration_id)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden
                        className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border-2 transition-all duration-200 ${
                          on
                            ? "scale-100 border-[var(--primary)] bg-[var(--primary)]"
                            : "scale-95 border-[var(--border-strong)] bg-transparent"
                        }`}
                      >
                        <Check
                          strokeWidth={3.5}
                          className={`h-3.5 w-3.5 text-white transition-all duration-200 ease-out ${
                            on ? "scale-100 opacity-100" : "scale-50 opacity-0"
                          }`}
                        />
                      </span>
                      <Avatar url={c.avatar_url ?? null} name={c.full_name} size={32} />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--text)]">
                        {c.full_name}
                        {c.is_guest && (
                          <span className="ml-1.5 rounded-full bg-[var(--surface-muted)] px-1.5 py-px text-[10px] font-medium text-[var(--text-muted)]">
                            Khách
                          </span>
                        )}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          {!q && hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="mt-2 w-full rounded-xl py-2 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)]"
            >
              Xem thêm {hiddenCount} người
            </button>
          )}
          {!q && expanded && matched.length > PREVIEW && (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="mt-2 w-full rounded-xl py-2 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
            >
              Thu gọn
            </button>
          )}

          <button
            type="button"
            onClick={add}
            disabled={validSelected.length === 0 || busyKey === "add"}
            className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] text-sm font-semibold text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busyKey === "add" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {validSelected.length > 0
              ? `Thêm ${validSelected.length} người`
              : "Thêm vào danh sách"}
          </button>
          <p className="mt-1.5 text-xs text-[var(--text-faint)]">
            Member cũng có thể tự bấm «Đánh độ» để gửi yêu cầu cho bạn duyệt.
          </p>
        </div>
      )}

      {pending.length > 0 && (
        <div>
          <div className="flex items-center justify-between">
            <h3 className={SECTION_TITLE}>Yêu cầu chờ duyệt</h3>
            <span className="rounded-full bg-[var(--warning-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--warning)]">
              {pending.length}
            </span>
          </div>
          <ul className="mt-3 space-y-2">
            {pending.map((p) => (
              <li
                key={p.registration_id}
                className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5"
              >
                <Avatar url={p.avatar_url} name={p.full_name} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[var(--text)]">
                    {p.full_name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {p.is_guest ? "Khách" : "Member"} tự xin tham gia
                  </p>
                </div>
                {!readOnly && (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={!!busyKey}
                      onClick={() =>
                        run(
                          `rej-${p.registration_id}`,
                          () => sessionBetsAdminApi.removePlayer(sessionId, p.registration_id),
                          "Đã từ chối yêu cầu",
                        )
                      }
                      className="h-9 rounded-lg bg-[var(--surface-muted)] px-3 text-xs font-semibold text-[var(--text-muted)] disabled:opacity-50"
                    >
                      Từ chối
                    </button>
                    <button
                      type="button"
                      disabled={!!busyKey}
                      onClick={() =>
                        run(
                          `ok-${p.registration_id}`,
                          () => sessionBetsAdminApi.approvePlayer(sessionId, p.registration_id),
                          "Đã duyệt",
                        )
                      }
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-[var(--primary)] px-3 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {busyKey === `ok-${p.registration_id}` ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      Duyệt
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between">
          <h3 className={SECTION_TITLE}>Danh sách đánh độ</h3>
          <span className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--primary)]">
            {approved.length} người
          </span>
        </div>
        {approved.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="Chưa có ai trong danh sách"
              text="Chọn người đánh độ ở trên hoặc duyệt yêu cầu từ member. Cần ít nhất 4 người để ghép trận."
            />
          </div>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {approved.map((p) => (
              <li
                key={p.registration_id}
                className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5"
              >
                <Avatar url={p.avatar_url} name={p.full_name} size={36} />
                <p className="min-w-0 flex-1 truncate text-sm font-bold text-[var(--text)]">
                  {p.full_name}
                  {p.is_guest && (
                    <span className="ml-1.5 rounded-full bg-[var(--surface-muted)] px-1.5 py-px text-[10px] font-medium text-[var(--text-muted)]">
                      Khách
                    </span>
                  )}
                </p>
                {!readOnly && (
                  <button
                    type="button"
                    aria-label={`Bỏ ${p.full_name} khỏi danh sách`}
                    disabled={!!busyKey}
                    onClick={() =>
                      run(
                        `rm-${p.registration_id}`,
                        () => sessionBetsAdminApi.removePlayer(sessionId, p.registration_id),
                        "Đã bỏ khỏi danh sách",
                      )
                    }
                    className="rounded-full p-1.5 text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--danger)] disabled:opacity-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {!readOnly && (
        <button
          type="button"
          onClick={onNext}
          disabled={approved.length < 4}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] text-[15px] font-semibold text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Tiếp tục ghép cặp
        </button>
      )}
    </div>
  );
}

function PairPanel(props: {
  readOnly: boolean;
  participants: BetParticipant[];
  onGoPlayers: () => void;
  a1: string;
  a2: string;
  b1: string;
  b2: string;
  setA1: (v: string) => void;
  setA2: (v: string) => void;
  setB1: (v: string) => void;
  setB2: (v: string) => void;
  optionsFor: (self: string) => {
    value: string;
    label: string;
    subLabel?: string;
    imageUrl: string | null;
  }[];
  preset: number | null;
  setPreset: (v: number | null) => void;
  custom: string;
  setCustom: (v: string) => void;
  stake: number;
  stakeInvalid: boolean;
  canCreate: boolean;
  creating: boolean;
  onCreate: () => void;
}) {
  const {
    readOnly,
    participants,
    optionsFor,
    preset,
    setPreset,
    custom,
    setCustom,
    stake,
    stakeInvalid,
  } = props;

  if (readOnly) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-6 w-6" />}
        title="Buổi đánh đã kết thúc"
        text="Không thể ghép thêm trận độ. Bạn vẫn xem được trận đấu và công nợ."
      />
    );
  }

  if (participants.length < 4) {
    return (
      <div className="space-y-3">
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Chưa đủ người để ghép độ"
          text={`Danh sách đánh độ mới có ${participants.length}/4 người. Hãy chọn thêm người chơi hoặc duyệt yêu cầu của member.`}
        />
        <button
          type="button"
          onClick={props.onGoPlayers}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--surface-muted)] text-sm font-semibold text-[var(--text)] active:scale-[0.98]"
        >
          <UserPlus className="h-4 w-4" /> Chọn người đánh độ
        </button>
      </div>
    );
  }

  const slot = (
    label: string,
    value: string,
    onChange: (v: string) => void,
  ) => (
    <div>
      <label className={FIELD_LABEL}>{label}</label>
      <CustomSelect
        searchable
        value={value}
        onChange={onChange}
        options={optionsFor(value)}
        placeholder="Chọn người chơi"
        searchPlaceholder="Tìm theo tên..."
        triggerClassName={SELECT_TRIGGER}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h3 className={SECTION_TITLE}>Đội A</h3>
          {slot("Người chơi 1", props.a1, props.setA1)}
          {slot("Người chơi 2", props.a2, props.setA2)}
        </div>
        <div className="space-y-3">
          <h3 className={SECTION_TITLE}>Đội B</h3>
          {slot("Người chơi 1", props.b1, props.setB1)}
          {slot("Người chơi 2", props.b2, props.setB2)}
        </div>
      </div>

      <div className="border-t border-[var(--border)] pt-5">
        <h3 className={SECTION_TITLE}>Thiết lập trận</h3>

        <label className={`${FIELD_LABEL} mt-3`}>Mức đánh mỗi người</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                className={`h-11 rounded-xl border text-sm font-semibold transition-all active:scale-[0.97] ${
                  active
                    ? "border-transparent bg-[var(--primary)] text-white shadow-sm"
                    : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {formatVnd(v)}
              </button>
            );
          })}
        </div>

        <div className="mt-2">
          <div
            className={`flex items-center gap-2 rounded-xl border px-4 transition-colors ${
              custom
                ? stakeInvalid
                  ? "border-[var(--danger)]"
                  : "border-[var(--primary)]"
                : "border-[var(--border)]"
            } bg-[var(--surface-muted)]`}
          >
            <input
              type="text"
              inputMode="numeric"
              value={fmtInput(parseMoney(custom))}
              onChange={(e) => {
                const raw = parseMoney(e.target.value);
                setCustom(raw ? String(raw) : "");
                if (raw) setPreset(null);
              }}
              placeholder="Hoặc nhập số tiền khác"
              className="h-11 w-full min-w-0 bg-transparent text-sm text-[var(--text)] outline-none placeholder:text-[var(--text-faint)]"
            />
            <span className="text-sm text-[var(--text-faint)]">đ</span>
          </div>
          {custom && stakeInvalid && (
            <p className="mt-1 text-xs text-[var(--danger)]">
              Mức đánh từ {formatVnd(MIN_STAKE)} đến {formatVnd(MAX_STAKE)}.
            </p>
          )}
        </div>

        <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Tổng tiền đối kháng trận này
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--text)]">
            {formatVnd(stakeInvalid ? 0 : stake * 4)}
          </p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {stakeInvalid
              ? "Chọn mức đánh để xem số tiền."
              : `Mỗi người thua trả thêm ${formatVnd(stake)}, mỗi người thắng được giảm ${formatVnd(stake)} trong hóa đơn.`}
          </p>
        </div>

        <button
          type="button"
          onClick={props.onCreate}
          disabled={!props.canCreate}
          className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] text-[15px] font-semibold text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {props.creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <PlusCircle className="h-4 w-4" />
          )}
          Xác nhận ghép cặp
        </button>
        <p className="mt-2 text-center text-xs text-[var(--text-faint)]">
          4 người chơi sẽ nhận được thông báo ngay khi ghép cặp.
        </p>
      </div>
    </div>
  );
}

function MatchesPanel({
  sessionId,
  readOnly,
  pending,
  finished,
  onChanged,
  onNew,
}: {
  sessionId: string;
  readOnly: boolean;
  pending: SessionBet[];
  finished: SessionBet[];
  onChanged: () => Promise<void>;
  onNew: () => void;
}) {
  const total = pending.length + finished.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className={SECTION_TITLE}>Danh sách trận đấu</h3>
        <span className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--primary)]">
          {total} trận
        </span>
      </div>

      {total === 0 && (
        <EmptyState
          icon={<Swords className="h-6 w-6" />}
          title="Chưa có trận độ nào"
          text="Ghép cặp để tạo trận đầu tiên cho buổi đánh."
        />
      )}

      {pending.map((b) => (
        <MatchCard
          key={b.id}
          bet={b}
          sessionId={sessionId}
          readOnly={readOnly}
          onChanged={onChanged}
        />
      ))}

      {finished.length > 0 && (
        <>
          <p className="pt-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-faint)]">
            Đã có kết quả
          </p>
          {finished.map((b) => (
            <MatchCard
              key={b.id}
              bet={b}
              sessionId={sessionId}
              readOnly={readOnly}
              onChanged={onChanged}
            />
          ))}
        </>
      )}

      {!readOnly && (
        <button
          type="button"
          onClick={onNew}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--surface-muted)] text-sm font-semibold text-[var(--text)] transition-all hover:brightness-95 active:scale-[0.98]"
        >
          <PlusCircle className="h-4 w-4" />
          Tạo trận mới
        </button>
      )}
    </div>
  );
}

function MatchCard({
  bet,
  sessionId,
  readOnly,
  onChanged,
}: {
  bet: SessionBet;
  sessionId: string;
  readOnly: boolean;
  onChanged: () => Promise<void>;
}) {
  const isFinished = bet.status === "finished";
  const [editing, setEditing] = useState(false);
  const [pick, setPick] = useState<"A" | "B" | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const nameA = bet.team_a.map((p) => p.full_name).join(" – ");
  const nameB = bet.team_b.map((p) => p.full_name).join(" – ");
  const showPicker = !readOnly && (!isFinished || editing);
  const changed = pick !== null && pick !== bet.winner;

  const submit = async () => {
    if (!pick || busy) return;
    setBusy(true);
    try {
      await sessionBetsAdminApi.setResult(sessionId, bet.id, pick);
      toast.success(
        isFinished ? "Đã sửa kết quả trận" : "Đã xác nhận kết quả trận",
      );
      setEditing(false);
      setPick(null);
      await onChanged();
    } catch {
      /* toast do interceptor */
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    setBusy(true);
    try {
      await sessionBetsAdminApi.cancel(sessionId, bet.id);
      toast.success(
        isFinished ? "Đã xoá trận và hoàn lại tiền độ" : "Đã xoá trận độ",
      );
      await onChanged();
    } catch {
      /* toast do interceptor */
    } finally {
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  const teamBlock = (side: "A" | "B", name: string) => {
    const won = isFinished && bet.winner === side;
    return (
      <div className="min-w-0">
        <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">
          Đội {side}
          {won && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--success-soft)] px-1.5 py-px text-[10px] normal-case tracking-normal text-[var(--success)]">
              <Trophy className="h-3 w-3" /> Thắng
            </span>
          )}
        </p>
        <p
          className={`mt-0.5 break-words text-[15px] font-bold ${
            isFinished && !won
              ? "text-[var(--text-muted)]"
              : "text-[var(--text)]"
          }`}
        >
          {name}
        </p>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold uppercase text-[var(--text)]">
          Trận #{String(bet.index).padStart(2, "0")}
        </p>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
            isFinished
              ? "bg-[var(--success-soft)] text-[var(--success)]"
              : "bg-[var(--warning-soft)] text-[var(--warning)]"
          }`}
        >
          {isFinished ? "Đã có kết quả" : "Chờ kết quả"}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        {teamBlock("A", nameA)}
        <span className="text-sm font-bold text-[var(--text-faint)]">VS</span>
        {teamBlock("B", nameB)}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3 text-sm">
        <span className="text-xs text-[var(--text-muted)]">Mức đánh</span>
        <span className="font-bold tabular-nums text-[var(--text)]">
          {formatVnd(bet.stake_per_player)}/người
        </span>
      </div>

      {!readOnly && (
        <div
          aria-hidden={!showPicker}
          ref={(el) => {
            if (!el) return;
            if (showPicker) el.removeAttribute("inert");
            else el.setAttribute("inert", "");
          }}
          className={`grid transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
            showPicker ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
        <div className="mt-4">
          <p className="mb-2 text-sm font-semibold text-[var(--text)]">
            Chọn đội thắng
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(["A", "B"] as const).map((side) => {
              const active = pick === side;
              return (
                <label
                  key={side}
                  className={`flex h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm font-medium transition-all active:scale-[0.98] ${
                    active
                      ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]"
                      : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)]"
                  }`}
                >
                  <input
                    type="radio"
                    name={`winner-${bet.id}`}
                    checked={active}
                    onChange={() => setPick(side)}
                    className="sr-only"
                  />
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                      active
                        ? "border-[var(--primary)]"
                        : "border-[var(--border-strong)]"
                    }`}
                  >
                    {active && (
                      <span className="h-2 w-2 rounded-full bg-[var(--primary)]" />
                    )}
                  </span>
                  Đội {side} thắng
                </label>
              );
            })}
          </div>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={submit}
              disabled={!pick || busy || (isFinished && !changed)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] text-sm font-semibold text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              {isFinished ? "Lưu kết quả mới" : "Xác nhận kết quả"}
            </button>
            {isFinished && (
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setPick(null);
                }}
                className="h-11 rounded-xl bg-[var(--surface-muted)] px-4 text-sm font-semibold text-[var(--text-muted)]"
              >
                Huỷ sửa
              </button>
            )}
          </div>
        </div>
          </div>
        </div>
      )}

      {!readOnly && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
              confirmDelete
                ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                : "text-[var(--text-faint)] hover:text-[var(--danger)]"
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {confirmDelete
              ? isFinished
                ? "Bấm lại để xoá & hoàn tiền độ"
                : "Bấm lại để xoá trận"
              : "Xoá trận"}
          </button>

          {isFinished && !editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                setPick(bet.winner);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-700 px-3.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-slate-600 active:scale-[0.97]"
            >
              <Pencil className="h-3.5 w-3.5" /> Sửa kết quả
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function DebtPanel({
  rows,
  finishedCount,
  pendingCount,
  readOnly,
}: {
  rows: {
    id: string;
    name: string;
    avatar: string | null;
    pending: number;
    won: number;
    lost: number;
    net: number;
  }[];
  finishedCount: number;
  pendingCount: number;
  readOnly: boolean;
}) {
  return (
    <div className="space-y-4">
      <h3 className={SECTION_TITLE}>Công nợ trong buổi</h3>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
        <p className="text-sm text-[var(--text-muted)]">
          Tổng kết đánh độ đã ghi nhận
        </p>
        <p className="mt-0.5 text-2xl font-bold text-[var(--text)]">
          {finishedCount} trận
        </p>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Chỉ tính những trận đã xác nhận kết quả.{" "}
          {!readOnly &&
            "Số tiền sẽ tự động cộng/trừ vào hóa đơn khi bạn kết thúc buổi."}
        </p>
      </div>

      {pendingCount > 0 && !readOnly && (
        <div className="flex items-start gap-2 rounded-xl bg-[var(--warning-soft)] px-3 py-2.5 text-xs text-[var(--warning)]">
          <AlertTriangle className="mt-px h-4 w-4 shrink-0" />
          <span>
            Còn {pendingCount} trận chưa có kết quả. Cần xác nhận hoặc huỷ
            trước khi kết thúc buổi.
          </span>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Chưa có ai đánh độ"
          text="Danh sách sẽ hiện sau khi bạn ghép cặp trận đầu tiên."
        />
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => {
            const owes = r.net > 0;
            const gets = r.net < 0;
            return (
              <li
                key={r.id}
                className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
              >
                <Avatar url={r.avatar} name={r.name} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold text-[var(--text)]">
                    {r.name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Thắng {r.won} · Thua {r.lost}
                    {r.pending > 0 && ` · ${r.pending} trận chờ`}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`text-lg font-bold tabular-nums ${
                      owes
                        ? "text-[var(--danger)]"
                        : gets
                          ? "text-[var(--success)]"
                          : "text-[var(--text-muted)]"
                    }`}
                  >
                    {owes ? "+" : gets ? "−" : ""}
                    {formatVnd(Math.abs(r.net))}
                  </p>
                  <p className="text-[11px] text-[var(--text-faint)]">
                    {owes
                      ? "Trả thêm vào hóa đơn"
                      : gets
                        ? "Được giảm vào hóa đơn"
                        : "Chưa phát sinh"}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function EmptyState({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-[var(--border)] px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-faint)]">
        {icon}
      </span>
      <p className="mt-3 text-sm font-semibold text-[var(--text)]">{title}</p>
      <p className="mt-1 max-w-xs text-xs text-[var(--text-muted)]">{text}</p>
    </div>
  );
}

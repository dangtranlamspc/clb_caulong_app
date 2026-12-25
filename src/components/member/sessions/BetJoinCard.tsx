"use client";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Hourglass, Loader2, Swords } from "lucide-react";
import toast from "react-hot-toast";
import { sessionBetsMemberApi, type MyBetStatus } from "@/lib/api";
import BetMatchModal from "@/components/member/sessions/BetMatchModal";

/**
 * Member bấm "Đánh độ" -> gửi yêu cầu cho admin duyệt.
 * Chỉ hiện khi buổi đang mở và member đã có đăng ký trong buổi.
 */
export default function BetJoinCard({
  sessionId,
  participationStatus,
}: {
  sessionId: string;
  /** Để load lại trạng thái khi vừa được điểm danh */
  participationStatus?: string;
}) {
  const [st, setSt] = useState<MyBetStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [showMatch, setShowMatch] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await sessionBetsMemberApi.me(sessionId);
      setSt(data);
    } catch {
      /* bỏ qua: không có quyền / lỗi mạng thì ẩn card */
    }
  }, [sessionId]);

  useEffect(() => {
    load();
  }, [load, participationStatus]);

  // Cập nhật trạng thái duyệt khi member quay lại app / định kỳ
  useEffect(() => {
    const onVis = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVis);
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 15000);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      clearInterval(t);
    };
  }, [load]);

  if (!st || !st.session_open) return null;

  const act = async (fn: () => Promise<unknown>, okMsg: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      toast.success(okMsg);
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Có lỗi xảy ra, thử lại nhé");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="bg-[var(--surface)] rounded-2xl p-4 shadow-sm"
      style={{ animation: "fadeSlideUp .3s ease both" }}
    >
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
          <Swords className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[var(--text)]">Giao hữu</p>
          <p className="text-xs text-[var(--text-muted)]">
            {st.status === "approved"
              ? "Admin đã duyệt. Bạn có thể tự tạo trận, chọn đội thắng và gửi admin duyệt."
              : st.status === "pending"
                ? "Đã gửi yêu cầu, đang chờ admin duyệt."
                : st.checked_in
                  ? "Muốn chơi giao hữu buổi này? Gửi yêu cầu để admin duyệt."
                  : "Cần được điểm danh có mặt để đăng ký giao hữu."}
          </p>
        </div>

        {st.status === "none" && (
          <button
            type="button"
            disabled={busy || !st.can_request}
            onClick={() =>
              act(
                () => sessionBetsMemberApi.request(sessionId),
                "Đã gửi yêu cầu giao hữu cho admin",
              )
            }
            className="inline-flex h-10 flex-shrink-0 items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-white transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Swords className="h-4 w-4" />}
            Giao hữu
          </button>
        )}

        {st.status === "pending" && (
          <div className="flex flex-shrink-0 flex-col items-end gap-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warning-soft)] px-2.5 py-1 text-xs font-medium text-[var(--warning)]">
              <Hourglass className="h-3 w-3" /> Chờ duyệt
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                act(() => sessionBetsMemberApi.cancel(sessionId), "Đã rút yêu cầu")
              }
              className="text-[11px] font-medium text-[var(--text-faint)] hover:text-[var(--danger)] disabled:opacity-50"
            >
              Rút yêu cầu
            </button>
          </div>
        )}

        {st.status === "approved" && (
          <div className="flex flex-shrink-0 flex-col items-end gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-soft)] px-2.5 py-1 text-xs font-medium text-[var(--success)]">
              <CheckCircle2 className="h-3 w-3" /> Đã duyệt
            </span>
            <button
              type="button"
              onClick={() => setShowMatch(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 text-xs font-semibold text-white transition-all active:scale-[0.97]"
            >
              <Swords className="h-3.5 w-3.5" /> Tạo trận
            </button>
          </div>
        )}
      </div>

      {showMatch && (
        <BetMatchModal sessionId={sessionId} onClose={() => setShowMatch(false)} />
      )}
    </div>
  );
}

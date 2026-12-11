"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Download, Share2, X } from "lucide-react";
import toast from "react-hot-toast";

interface Props {
  blob: Blob | null;
  fileName: string;
  title?: string;
  onClose: () => void;
}

/** Xem trước ảnh bill, sau đó admin có thể chia sẻ hoặc lưu về máy. */
export default function ReceiptPreviewModal({
  blob,
  fileName,
  title = "Biên lai thanh toán — BNB Badminton",
  onClose,
}: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const DURATION = 220;

  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);

  // Mở: mount ở trạng thái ẩn rồi bật visible ở frame kế tiếp để chạy transition
  useEffect(() => {
    if (!url) {
      setVisible(false);
      return;
    }
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setVisible(true)),
    );
    return () => cancelAnimationFrame(id);
  }, [url]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  // Đóng: chạy transition ẩn rồi mới báo cho cha unmount
  const requestClose = () => {
    if (closeTimer.current) return;
    setVisible(false);
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      onClose();
    }, DURATION);
  };

  if (!blob || !url || typeof document === "undefined") return null;

  const handleShare = async () => {
    const file = new File([blob], fileName, { type: "image/png" });
    try {
      if ((navigator as any).canShare?.({ files: [file] })) {
        await (navigator as any).share({ files: [file], title });
      } else {
        toast.error("Thiết bị không hỗ trợ chia sẻ, hãy dùng nút Lưu");
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") toast.error("Chia sẻ thất bại");
    }
  };

  const handleSave = () => {
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    toast.success("Đã lưu ảnh bill");
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-3 transition-opacity ease-out motion-reduce:transition-none"
      style={{ opacity: visible ? 1 : 0, transitionDuration: `${DURATION}ms` }}
      onClick={requestClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-[var(--surface)] shadow-xl transition-all ease-out motion-reduce:transition-none"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? "translateY(0) scale(1)" : "translateY(16px) scale(0.96)",
          transitionDuration: `${DURATION}ms`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <p className="text-sm font-bold text-[var(--text)]">Xem bill</p>
          <button
            type="button"
            onClick={requestClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div
          className="receipt-preview-scroll flex-1 overflow-y-auto bg-[var(--surface-muted)] p-3"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <style>{`.receipt-preview-scroll::-webkit-scrollbar{display:none;width:0;height:0}`}</style>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Bill" className="mx-auto w-full rounded-lg" />
        </div>
        <div className="flex gap-2 border-t border-[var(--border)] p-3">
          <button
            type="button"
            onClick={handleShare}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Share2 className="h-4 w-4" /> Chia sẻ
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--surface-muted)] px-3 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-[var(--border-strong)]"
          >
            <Download className="h-4 w-4" /> Lưu
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
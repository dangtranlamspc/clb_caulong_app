"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Tên cho trình đọc màn hình */
  label: string;
  header: ReactNode;
  children: ReactNode;
};

/** Bottom sheet kiểu iOS: trượt từ dưới lên, kéo phần đầu xuống để đóng. */
export default function BottomSheet({ open, onClose, label, header, children }: Props) {
  const drag = useDragControls();
  const reduceMotion = useReducedMotion();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Esc chỉ đóng sheet, không đóng luôn modal nằm bên dưới
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      closeRef.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  if (typeof document === "undefined") return null;

  const transition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.38, ease: [0.32, 0.72, 0, 1] as const };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div key="sheet" className="fixed inset-0 z-[10000] flex flex-col justify-end">
          <motion.div
            className="absolute inset-0"
            style={{ background: "var(--overlay)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduceMotion ? transition : { duration: 0.32, ease: "easeOut" }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="relative flex max-h-[82dvh] w-full flex-col rounded-t-2xl bg-[var(--surface)] shadow-2xl"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={transition}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 1 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 500) onClose();
            }}
          >
            {/* Vùng kéo: thanh grabber + tiêu đề */}
            <div
              className="shrink-0 cursor-grab touch-none select-none border-b border-[var(--border)] active:cursor-grabbing"
              onPointerDown={(e) => drag.start(e)}
            >
              <div className="flex justify-center pb-1 pt-2">
                <span className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
              </div>
              <div className="flex items-center gap-3 px-4 pb-3 pt-2.5">
                <div className="min-w-0 flex-1">{header}</div>
                <button
                  type="button"
                  autoFocus
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={onClose}
                  aria-label="Đóng"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] pt-3">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import {
  Download,
  Users,
  Eye,
  Pencil,
  Trash2,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  Check,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Plus,
  AlertTriangle,

  FilterX,
  Trophy,
  Swords,
  Flag,
  Home
} from "lucide-react";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
  isSameMonth,
  isBefore,
  startOfDay,
} from "date-fns";
import { vi } from "date-fns/locale";
import toast from "react-hot-toast";
import { eventsAdminApi, walletAdminApi } from "@/lib/api";
import { CustomSelect } from "@/components/admin/sessions/CustomSelect";
import { createPortal } from "react-dom";
import BackButton from "@/components/common/BackButton";



const PAYMENT_METHOD_LABEL: Record<string, string> = {
  wallet: "Ví BNB",
  transfer: "Chuyển khoản",
  cash: "Tiền mặt",
};

const HIDE_SCROLLBAR_CLASS =
  "[&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]";

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let startTime: number | null = null;
    let raf: number;

    const animate = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(animate);
      } else {
        setValue(target);
      }
    };

    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return value;
}

const LEVEL_COLORS: Record<string, { bg: string; text: string }> = {
  A: { bg: "#e6f7ee", text: "#1a9e5c" },
  "B+": { bg: "#efe7fd", text: "#7c3aed" },
  B: { bg: "#fff2df", text: "#c8790f" },
  C: { bg: "#e3f7fb", text: "#0f9db0" },
};


const MATCH_CONTENT_OPTIONS = [
  { value: "Đôi Nam", label: "Đôi Nam" },
  { value: "Đôi Nam - Nữ", label: "Đôi Nam - Nữ" },
  { value: "Đôi Nữ", label: "Đôi Nữ" },
  { value: "Đơn Nam", label: "Đơn Nam" },
  { value: "Đơn Nữ", label: "Đơn Nữ" },
  { value: "3vs3", label: "3vs3" },
];

const CONTENT_PLAYER_COUNT: Record<string, number> = {
  "Đôi Nam": 2,
  "Đôi Nam - Nữ": 2,
  "Đôi Nữ": 2,
  "Đơn Nam": 1,
  "Đơn Nữ": 1,
  "3vs3": 3,
};

function getContentPlayerCount(label: string) {
  return CONTENT_PLAYER_COUNT[label] ?? 2;
}

function getContentGenderRequirement(label: string): "nam" | "nu" | "mixed" | "any" {
  if (label === "Đôi Nam" || label === "Đơn Nam") return "nam";
  if (label === "Đôi Nữ" || label === "Đơn Nữ") return "nu";
  if (label === "Đôi Nam - Nữ") return "mixed";
  return "any";
}

function matchesContentRequirement(label: string, roles1: string[], roles2: string[]) {
  const required = getContentPlayerCount(label);
  if (roles1.length !== required || roles2.length !== required) return false;

  const countNam = (arr: string[]) => arr.filter((r) => r === "nam").length;
  const countNu = (arr: string[]) => arr.filter((r) => r === "nu").length;

  const genderReq = getContentGenderRequirement(label);
  const checkSide = (roles: string[]) => {
    if (genderReq === "nam") return countNam(roles) === required;
    if (genderReq === "nu") return countNu(roles) === required;
    if (genderReq === "mixed") return countNam(roles) === 1 && countNu(roles) === 1;
    return true;
  };

  return checkSide(roles1) && checkSide(roles2);
}

const MATCH_CONTENT_COLOR: Record<string, string> = {
  "Đôi Nam": "#1c3d5a",
  "Đôi Nam - Nữ": "#7c3aed",
  "Đôi Nữ": "#c2185b",
  "Đơn Nam": "#374151",
  "Đơn Nữ": "#db2777",
  "3vs3": "#0f766e",
};


const MATCH_CONTENT_LIGHT: Record<string, { bg: string; icon: string }> = {
  "Đôi Nam": { bg: "#eff6ff", icon: "🏸" },
  "Đôi Nam - Nữ": { bg: "#f5f3ff", icon: "🤝" },
  "Đôi Nữ": { bg: "#fdf2f8", icon: "🏸" },
  "Đơn Nam": { bg: "#eff6ff", icon: "🏸" },
  "Đơn Nữ": { bg: "#fdf2f8", icon: "🏸" },
  "3vs3": { bg: "#ecfdf5", icon: "👥" },
};

const genId = () => Math.random().toString(36).slice(2, 10);

const STATUS_LABEL: Record<string, string> = {
  draft: "Nháp",
  open: "Đang mở đăng ký",
  closed: "Đã đóng đăng ký",
  ongoing: "Đang diễn ra",
  completed: "Đã kết thúc",
  cancelled: "Đã huỷ",
};

const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  draft: { bg: "#f3f4f6", text: "#6b7280", border: "#e5e7eb" },
  open: { bg: "#e6f7ee", text: "#1a9e5c", border: "#c8ecd9" },
  closed: { bg: "#fff2df", text: "#c8790f", border: "#fbe3bb" },
  ongoing: { bg: "#e3f7fb", text: "#0f9db0", border: "#bfeef6" },
  completed: { bg: "#eef2ff", text: "#4f46e5", border: "#d6ddfb" },
  cancelled: { bg: "#fdecec", text: "#dc2626", border: "#f9cfcf" },
};

const WEEKDAYS_VI = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => ({
  value: String(i),
  label: String(i).padStart(2, "0"),
}));

const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, i) => ({
  value: String(i),
  label: String(i).padStart(2, "0"),
}));

const ROLES_OPTIONS = [
  { value: "", label: "Tất cả" },
  { value: "nam", label: "VĐV Nam" },
  { value: "nu", label: "VĐV Nữ" },
];


const LEVEL_OPTIONS = [
  { value: "", label: "Tất cả" },
  { value: "A", label: "Trình A" },
  { value: "B+", label: "Trình B+" },
  { value: "B", label: "Trình B" },
  { value: "C", label: "Trình C" },
];

const LEVEL_SELECT_OPTIONS = [
  { value: "A", label: "A" },
  { value: "B+", label: "B+" },
  { value: "B", label: "B" },
  { value: "C", label: "C" },
];

const PAYMENT_OPTIONS = [
  { value: "", label: "Tất cả" },
  { value: "confirmed", label: "Đã thanh toán" },
  { value: "pending", label: "Chưa thanh toán" },
];


const PAGE_SIZE = 8;

function levelPillStyle(level?: string | null) {
  const c = level ? LEVEL_COLORS[level] : null;
  return c
    ? { background: c.bg, color: c.text }
    : { background: "#f3f4f6", color: "#6b7280" };
}

function SkeletonStatCard() {
  return (
    <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm p-3 sm:p-4 animate-pulse">
      <div className="flex items-start justify-between mb-3">
        <div className="h-3 bg-[var(--surface-muted)] rounded w-16" />
        <div className="w-9 h-9 rounded-xl bg-[var(--surface-muted)]" />
      </div>
      <div className="h-7 bg-[var(--surface-muted)] rounded w-10 mb-2" />
      <div className="h-3 bg-[var(--surface-muted)] rounded w-12" />
    </div>
  );
}

function SkeletonTableRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-4 py-3.5">
        <div className="h-4 bg-[var(--surface-muted)] rounded w-4" />
      </td>
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[var(--surface-muted)] flex-shrink-0" />
          <div className="space-y-1.5">
            <div className="h-3.5 bg-[var(--surface-muted)] rounded w-28" />
            <div className="h-3 bg-[var(--surface-muted)] rounded w-20" />
          </div>
        </div>
      </td>
      <td className="px-4 py-3.5">
        <div className="h-3.5 bg-[var(--surface-muted)] rounded w-10" />
      </td>
      <td className="px-4 py-3.5">
        <div className="h-6 bg-[var(--surface-muted)] rounded-lg w-10" />
      </td>
      <td className="px-4 py-3.5">
        <div className="h-5 bg-[var(--surface-muted)] rounded-full w-16" />
      </td>
      <td className="px-4 py-3.5">
        <div className="h-3.5 bg-[var(--surface-muted)] rounded w-20" />
      </td>
      <td className="px-4 py-3.5">
        <div className="h-3.5 bg-[var(--surface-muted)] rounded w-24" />
      </td>
      <td className="px-4 py-3.5">
        <div className="h-6 bg-[var(--surface-muted)] rounded-full w-24" />
      </td>
      <td className="px-4 py-3.5 text-right">
        <div className="h-4 bg-[var(--surface-muted)] rounded w-16 ml-auto" />
      </td>
    </tr>
  );
}

function SkeletonFilterBar() {
  return (
    <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm p-3 sm:p-4 animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
        <div className="md:col-span-2 h-10 bg-[var(--surface-muted)] rounded-lg" />
        <div className="h-10 bg-[var(--surface-muted)] rounded-lg" />
        <div className="h-10 bg-[var(--surface-muted)] rounded-lg" />
        <div className="h-10 bg-[var(--surface-muted)] rounded-lg" />
        <div className="h-10 bg-[var(--surface-muted)] rounded-lg" />
      </div>
    </div>
  );
}

function SkeletonRightPanel() {
  return (
    <div className="space-y-4">
      <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm p-4 sm:p-5 animate-pulse space-y-3">
        <div className="h-4 bg-[var(--surface-muted)] rounded w-40" />
        <div className="h-3 bg-[var(--surface-muted)] rounded w-full" />
        <div className="h-3 bg-[var(--surface-muted)] rounded w-3/4" />
        <div className="space-y-2 pt-2">
          <div className="h-3 bg-[var(--surface-muted)] rounded w-32" />
          <div className="h-3 bg-[var(--surface-muted)] rounded w-28" />
          <div className="h-3 bg-[var(--surface-muted)] rounded w-36" />
        </div>
        <div className="h-10 bg-[var(--surface-muted)] rounded-lg mt-3" />
      </div>
      <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm p-4 sm:p-5 animate-pulse">
        <div className="h-4 bg-[var(--surface-muted)] rounded w-44 mb-4" />
        <div className="flex items-center gap-5">
          <div className="w-24 h-24 rounded-full bg-[var(--surface-muted)] flex-shrink-0" />
          <div className="space-y-2">
            <div className="h-3 bg-[var(--surface-muted)] rounded w-16" />
            <div className="h-3 bg-[var(--surface-muted)] rounded w-16" />
            <div className="h-3 bg-[var(--surface-muted)] rounded w-16" />
            <div className="h-3 bg-[var(--surface-muted)] rounded w-16" />
          </div>
        </div>
      </div>
    </div>
  );
}

function useModalTransition(onClose: () => void, duration = 180) {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleClose = () => {
    if (closing) return;
    setVisible(false);
    setClosing(true);
    setTimeout(onClose, duration);
  };

  return { visible, handleClose };
}

function AnimatedTableRow({
  removing,
  onCollapsed,
  children,
  className = "",
}: {
  removing: boolean;
  onCollapsed?: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const rowRef = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;

    if (removing) {
      const height = el.getBoundingClientRect().height;
      el.style.height = `${height}px`;
      el.style.overflow = "hidden";
      el.style.pointerEvents = "none";
      void el.offsetHeight; // force reflow
      requestAnimationFrame(() => {
        el.style.transition = "height 280ms ease, opacity 280ms ease";
        el.style.height = "0px";
        el.style.opacity = "0";
      });
      const t = setTimeout(() => onCollapsed?.(), 300);
      return () => clearTimeout(t);
    } else {
      el.style.transition = "";
      el.style.height = "";
      el.style.overflow = "";
      el.style.opacity = "";
      el.style.pointerEvents = "";
    }
  }, [removing]);

  return (
    <tr ref={rowRef} className={className}>
      {children}
    </tr>
  );
}

function CollapsibleItem({
  removing,
  onCollapsed,
  children,
}: {
  removing: boolean;
  onCollapsed?: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (removing) {
      const height = el.getBoundingClientRect().height;
      el.style.height = `${height}px`;
      el.style.overflow = "hidden";
      el.style.pointerEvents = "none";
      void el.offsetHeight;
      requestAnimationFrame(() => {
        el.style.transition = "height 280ms ease, opacity 280ms ease";
        el.style.height = "0px";
        el.style.opacity = "0";
      });
      const t = setTimeout(() => onCollapsed?.(), 300);
      return () => clearTimeout(t);
    } else {
      el.style.transition = "";
      el.style.height = "";
      el.style.overflow = "";
      el.style.opacity = "";
      el.style.pointerEvents = "";
    }
  }, [removing]);

  return <div ref={ref}>{children}</div>;
}

function FadeSwitch({
  children,
  transitionKey,
}: {
  children: React.ReactNode;
  transitionKey: string;
}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(false);
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [transitionKey]);
  return (
    <div
      className={`transition-all duration-200 ease-out ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
        }`}
    >
      {children}
    </div>
  );
}

function RegistrationDetailModal({
  reg,
  mode,
  editLevel,
  editRole,
  editNotes,
  onEditLevel,
  onEditRole,
  onEditNotes,
  onClose,
  onSave,
  onConfirmPayment,
}: {
  reg: any;
  mode: "view" | "edit";
  editLevel: string;
  editRole: string;
  editNotes: string;
  onEditLevel: (v: string) => void;
  onEditRole: (v: string) => void;
  onEditNotes: (v: string) => void;
  onClose: () => void;
  onSave: () => Promise<boolean>;
  onConfirmPayment: (id: string) => void;
}) {
  const { visible, handleClose } = useModalTransition(onClose);
  const [savingLocal, setSavingLocal] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const handleSaveClick = async () => {
    setSavingLocal(true);
    const success = await onSave();
    setSavingLocal(false);
    if (success) handleClose();
  };

  const currentRole = mode === "edit" ? editRole : reg.role;

  return (
    <div
      className={`fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"
        }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto transition-all duration-200 ease-out ${visible
          ? "opacity-100 scale-100 translate-y-0"
          : "opacity-0 scale-95 translate-y-2"
          }`}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[var(--border)]">
          <h3 className="font-bold text-[var(--text)]">
            {mode === "edit" ? "Chỉnh sửa đăng ký" : "Chi tiết đăng ký"}
          </h3>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)] transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          <div className="flex flex-col items-center text-center gap-2">
            <img
              src={
                reg.users?.avatar_url ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(reg.users?.full_name ?? "?")}`
              }
              className="w-20 h-20 rounded-full object-cover ring-4 ring-gray-50"
              alt=""
            />
            <div>
              <p className="font-semibold text-[var(--text)]">
                {reg.users?.full_name ?? reg.guest_full_name ?? "—"}
              </p>
              <p className="text-xs text-[var(--text-faint)]">
                {reg.users?.email ?? reg.guest_email ?? ""}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-[var(--text-faint)] mb-1">Vai trò</p>
              {mode === "edit" ? (
                <CustomSelect
                  value={editRole}
                  onChange={onEditRole}
                  options={ROLES_OPTIONS.filter((o) => o.value)}
                />
              ) : (
                <span
                  className={`inline-block text-xs font-semibold px-2 py-1 rounded-full ${reg.role === "nam"
                    ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                    : "bg-[var(--pink-soft)] text-[var(--pink)]"
                    }`}
                >
                  {reg.role === "nam" ? "VĐV Nam" : "VĐV Nữ"}
                </span>
              )}
            </div>
            <div>
              <p className="text-xs text-[var(--text-faint)] mb-1">Trình độ</p>
              {mode === "edit" ? (
                <CustomSelect
                  value={editLevel}
                  onChange={onEditLevel}
                  options={LEVEL_SELECT_OPTIONS}
                />
              ) : (
                <span
                  className="inline-block text-xs font-semibold rounded-lg px-2.5 py-1.5"
                  style={levelPillStyle(reg.level)}
                >
                  {reg.level ?? "—"}
                </span>
              )}
            </div>
            <div>
              <p className="text-xs text-[var(--text-faint)] mb-1">SĐT</p>
              <p className="text-[var(--text)]">
                {reg.users?.phone ?? reg.guest_phone ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-faint)] mb-1">Ngày đăng ký</p>
              <p className="text-[var(--text)]">
                {reg.created_at
                  ? format(new Date(reg.created_at), "dd/MM/yyyy HH:mm", { locale: vi })
                  : "—"}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-xs text-[var(--text-faint)] mb-1">Thanh toán</p>
              <button
                disabled={mode === "view"}
                onClick={() =>
                  reg.payment_status !== "confirmed" && onConfirmPayment(reg.id)
                }
                className={`text-xs font-semibold px-2.5 py-1.5 rounded-full transition-colors ${reg.payment_status === "confirmed"
                  ? "bg-[var(--success-soft)] text-[var(--success)]"
                  : "bg-[var(--warning-soft)] text-[var(--warning)] hover:bg-[var(--warning-soft)]"
                  } ${mode === "view" ? "cursor-default" : ""}`}
              >
                {reg.payment_status === "confirmed" ? "Đã thanh toán" : "Chưa thanh toán"}
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs text-[var(--text-faint)] mb-1">Ghi chú</p>
            {mode === "edit" ? (
              <textarea
                value={editNotes}
                onChange={(e) => onEditNotes(e.target.value)}
                rows={3}
                className="input-field w-full resize-none"
                placeholder="Ghi chú thêm..."
              />
            ) : (
              <p className="text-sm text-[var(--text)] whitespace-pre-wrap">
                {reg.notes || "Không có ghi chú"}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-4 sm:px-5 py-3.5 sm:py-4 border-t border-[var(--border)]">
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors"
          >
            {mode === "edit" ? "Huỷ" : "Đóng"}
          </button>
          {mode === "edit" && (
            <button
              onClick={handleSaveClick}
              disabled={savingLocal}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {savingLocal ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}


function HomeButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.push("/admin/events")}
      title="Về trang danh sách sự kiện"
      aria-label="Về trang danh sách sự kiện"
      className="w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)] hover:border-[color-mix(in_srgb,var(--primary)_30%,transparent)] transition-colors"
    >
      <Home className="w-4 h-4" />
    </button>
  );
}


function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-[var(--text)] mb-1">
        {label} {required && <span className="text-[var(--danger)]">*</span>}
      </label>
      {children}
    </div>
  );
}

function AdminAddTournamentRegistrationModal({
  activityId,
  onClose,
  onAdded,
}: {
  activityId: string;
  onClose: () => void;
  onAdded: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onClose);

  const [mode, setMode] = useState<"member" | "guest">("member");

  const [memberSearch, setMemberSearch] = useState("");
  const [memberResults, setMemberResults] = useState<any[]>([]);
  const [searchingMembers, setSearchingMembers] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any | null>(null);

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestGender, setGuestGender] = useState<"nam" | "nu">("nam");

  const [role, setRole] = useState<"nam" | "nu">("nam");
  const [level, setLevel] = useState<"A" | "B+" | "B" | "C">("A");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<"wallet" | "member_choice">("wallet");

  useEffect(() => {
    if (mode !== "member" || !memberSearch.trim()) {
      setMemberResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setSearchingMembers(true);
      try {
        const { data } = await walletAdminApi.listMembers({
          search: memberSearch,
          page: 1,
          limit: 8,
        });
        setMemberResults(data.data ?? []);
      } finally {
        setSearchingMembers(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [memberSearch, mode]);

  const handleSelectMember = (m: any) => {
    setSelectedMember(m);
    setMemberResults([]);
    setMemberSearch("");

    if (m.gender === "nam" || m.gender === "nu") {
      setRole(m.gender);
    }

    if (
      LEVEL_SELECT_OPTIONS.some((o) => o.value === m.suggested_tournament_level)
    ) {
      setLevel(m.suggested_tournament_level);
    }
  };

  const handleSubmit = async () => {
    if (mode === "member" && !selectedMember) {
      toast.error("Vui lòng chọn thành viên");
      return;
    }
    if (mode === "guest" && !guestName.trim()) {
      toast.error("Vui lòng nhập tên khách");
      return;
    }
    if (mode === "guest" && !guestEmail.trim()) {
      toast.error("Vui lòng nhập email để gửi hóa đơn thanh toán cho khách");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await eventsAdminApi.adminAddTournamentRegistration(activityId, {
        user_id: mode === "member" ? selectedMember.id : undefined,
        guest_full_name: mode === "guest" ? guestName : undefined,
        guest_phone: mode === "guest" ? guestPhone : undefined,
        guest_email: mode === "guest" ? guestEmail : undefined,
        guest_gender: mode === "guest" ? guestGender : undefined,
        role,
        level,
        notes: notes || undefined,
        payment_method: mode === "member" ? paymentMethod : undefined,
      });

      if (mode === "guest" && data.mail_sent === false) {
        toast.error(data.message ?? "Đã đăng ký nhưng gửi email thất bại");
      } else {
        toast.success(data.message ?? "Đã đăng ký thành công");
      }
      onAdded();
      handleClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Đăng ký thất bại");
    } finally {
      setSubmitting(false);
    }
  };



  return (
    <div
      className={`fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"
        }`}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-md overflow-hidden transition-all duration-200 ease-out ${visible
          ? "opacity-100 scale-100 translate-y-0"
          : "opacity-0 scale-95 translate-y-2"
          }`}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[var(--border)]">
          <h3 className="font-bold text-[var(--text)]">Thêm đăng ký thi đấu</h3>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)]"
          >
            ✕
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="relative flex rounded-lg border border-[var(--border)] overflow-hidden text-sm bg-[var(--surface-muted)] p-0.5">
            <div
              className="absolute top-0.5 bottom-0.5 w-[calc(50%-2px)] rounded-md bg-blue-600 shadow-sm transition-transform duration-300 ease-out"
              style={{
                transform: mode === "member" ? "translateX(0%)" : "translateX(calc(100% + 4px))",
              }}
            />
            <button
              type="button"
              onClick={() => setMode("member")}
              className={`relative z-10 flex-1 py-2 font-medium rounded-md transition-colors duration-300 text-xs sm:text-sm ${mode === "member" ? "text-white" : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
            >
              Thành viên (có tài khoản)
            </button>
            <button
              type="button"
              onClick={() => setMode("guest")}
              className={`relative z-10 flex-1 py-2 font-medium rounded-md transition-colors duration-300 text-xs sm:text-sm ${mode === "guest" ? "text-white" : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
            >
              Khách (không tài khoản)
            </button>
          </div>

          <FadeSwitch transitionKey={mode}>
            {mode === "member" ? (
              <div>
                <label className="block text-sm font-medium text-[var(--text)] mb-1">
                  Tìm thành viên
                </label>
                {selectedMember ? (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--primary-soft)]">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--text)] truncate">
                        {selectedMember.full_name}
                      </p>
                      <p className="text-xs text-[var(--text-faint)]">{selectedMember.phone}</p>
                    </div>
                    <button
                      onClick={() => setSelectedMember(null)}
                      className="text-xs text-[var(--primary)] hover:underline flex-shrink-0"
                    >
                      Đổi
                    </button>
                  </div>
                ) : (
                  <>
                    <input
                      className="input-field transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-[var(--primary)]"
                      placeholder="Nhập tên hoặc SĐT..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                    />
                    {searchingMembers && (
                      <p className="text-xs text-[var(--text-faint)] mt-1">Đang tìm...</p>
                    )}
                    {memberResults.length > 0 && (
                      <div className="mt-2 border border-[var(--border)] rounded-lg divide-y divide-[var(--border)] max-h-48 overflow-y-auto">
                        {memberResults.map((m: any) => (
                          <button
                            key={m.id}
                            onClick={() => handleSelectMember(m)}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[var(--surface-hover)]"
                          >
                            <span className="text-sm text-[var(--text)] truncate">{m.full_name}</span>
                            <span className="text-xs text-[var(--text-faint)] flex-shrink-0">{m.phone}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <Field label="Họ tên khách" required>
                  <input
                    className="input-field transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-[var(--primary)]"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                  />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="SĐT">
                    <input
                      className="input-field transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-[var(--primary)]"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                    />
                  </Field>
                  <Field label="Giới tính">
                    <CustomSelect
                      value={guestGender}
                      onChange={(v) => setGuestGender(v as "nam" | "nu")}
                      options={[
                        { value: "nam", label: "Nam" },
                        { value: "nu", label: "Nữ" },
                      ]}
                    />
                  </Field>
                </div>
                <Field label="Email (để gửi hóa đơn  thanh toán)" required>
                  <input
                    type="email"
                    className="input-field transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-[var(--primary)]"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                  />
                </Field>
              </div>
            )}
          </FadeSwitch>


          {mode === "member" && (
            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
                Phương thức thanh toán
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("wallet")}
                  className={`px-3 py-2.5 rounded-lg border text-sm font-medium text-left transition-colors ${paymentMethod === "wallet"
                    ? "border-blue-400 bg-[var(--primary-soft)] text-[var(--primary)]"
                    : "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                    }`}
                >
                  Ví BNB
                  <p className="text-[11px] font-normal text-[var(--text-faint)] mt-0.5">
                    Trừ ví ngay, xác nhận luôn
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("member_choice")}
                  className={`px-3 py-2.5 rounded-lg border text-sm font-medium text-left transition-colors ${paymentMethod === "member_choice"
                    ? "border-blue-400 bg-[var(--primary-soft)] text-[var(--primary)]"
                    : "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                    }`}
                >
                  Thành viên tự chọn
                  <p className="text-[11px] font-normal text-[var(--text-faint)] mt-0.5">
                    Gửi yêu cầu xác nhận
                  </p>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Vai trò" required>
              <CustomSelect
                value={role}
                onChange={(v) => setRole(v as "nam" | "nu")}
                options={[
                  { value: "nam", label: "VĐV Nam" },
                  { value: "nu", label: "VĐV Nữ" },
                ]}
              />
            </Field>
            <Field label="Trình độ" required>
              <CustomSelect
                value={level}
                onChange={(v) => setLevel(v as any)}
                options={[
                  { value: "A", label: "A" },
                  { value: "B+", label: "B+" },
                  { value: "B", label: "B" },
                  { value: "C", label: "C" },
                ]}
              />
            </Field>
          </div>

          <Field label="Ghi chú">
            <textarea
              className="input-field resize-none transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-[var(--primary)]"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
        </div>

        <div className="flex items-center justify-end gap-2 px-4 sm:px-5 py-3.5 sm:py-4 border-t border-[var(--border)]">
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
          >
            Huỷ
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold disabled:opacity-50"
          >
            {submitting
              ? "Đang lưu..."
              : mode === "guest"
                ? "Đăng ký & gửi email"
                : paymentMethod === "wallet"
                  ? "Đăng ký & trừ ví"
                  : "Gửi yêu cầu xác nhận"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TournamentRegistrationsPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();

  const [activity, setActivity] = useState<any>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [page, setPage] = useState(1);

  const [teamCount, setTeamCount] = useState("7");
  const [teamCountTouched, setTeamCountTouched] = useState(false);
  const [drawing, setDrawing] = useState(false);

  const [modalReg, setModalReg] = useState<any>(null);
  const [modalMode, setModalMode] = useState<"view" | "edit">("view");
  const [editLevel, setEditLevel] = useState("");
  const [editRole, setEditRole] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const [showTeamsModal, setShowTeamsModal] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);

  const [showStartTournamentModal, setShowStartTournamentModal] = useState(false);

  const [showResetResultsModal, setShowResetResultsModal] = useState(false);
  const [resettingResults, setResettingResults] = useState(false);

  const [teams, setTeams] = useState<any[]>([]);
  const [unassigned, setUnassigned] = useState<any[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(false);

  const [publicLinkOpen, setPublicLinkOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const [clearingTeams, setClearingTeams] = useState(false);
  const [exportingTeams, setExportingTeams] = useState(false);

  const [showDrawForm, setShowDrawForm] = useState(false);

  const [showDrawConfirm, setShowDrawConfirm] = useState(false);

  const [statModal, setStatModal] = useState<{ title: string; items: any[] } | null>(null);

  const [payingAction, setPayingAction] = useState<{ id: string; type: "confirm" | "reject" } | null>(null);

  const [deleteRegModal, setDeleteRegModal] = useState<{ id: string; isInTeam: boolean } | null>(null);
  const [removingRegId, setRemovingRegId] = useState<string | null>(null);

  const [reloading, setReloading] = useState(false);

  const publicLinkBtnRef = useRef<HTMLButtonElement>(null);
  const [publicLinkAnchor, setPublicLinkAnchor] = useState<{ top: number; left: number; right: number } | null>(null);

  const [confirmMethodModal, setConfirmMethodModal] = useState<{ id: string } | null>(null)
  type WizardStep = "round_robin_setup" | "team_list" | "schedule" | "playoff";
  const [wizardStack, setWizardStack] = useState<WizardStep[]>([]);
  const [restoringStep, setRestoringStep] = useState(true);
  const tournamentWizardStep: WizardStep | null =
    wizardStack.length > 0 ? wizardStack[wizardStack.length - 1] : null;
  const isEditingTournamentInfo =
    wizardStack.length > 1 && tournamentWizardStep === "round_robin_setup";
  const pushWizardStep = (step: WizardStep) => setWizardStack((prev) => [...prev, step]);
  const popWizardStep = () => setWizardStack((prev) => prev.slice(0, -1));
  const [generatingSchedule, setGeneratingSchedule] = useState(false);
  const [scheduleGenerated, setScheduleGenerated] = useState(false);

  const searchParams = useSearchParams();

  const [initialShowStandings] = useState(() => searchParams.get("view") === "standings");

  const [openStandingsOnEnter, setOpenStandingsOnEnter] = useState(false);

  const [confirmingSchedule, setConfirmingSchedule] = useState(false);
  const [confirmScheduleWarning, setConfirmScheduleWarning] = useState<{ unscheduled: number; total: number } | null>(null);

  const tournamentStarted = Boolean(activity?.started_at);
  const tournamentEnded = Boolean(activity?.ended_at);

  const skipAutoSchedule = searchParams.get("view") === "list";

  useEffect(() => {
    if (!activity) return;

    if (wizardStack.length === 0 && activity.started_at && !skipAutoSchedule) {
      const isEnded = !!activity.ended_at;
      const hasPendingPlayoff =
        !!activity.detail?.rules?.playoff_round_number && !isEnded;

      if (isEnded) setOpenStandingsOnEnter(true);

      setWizardStack(hasPendingPlayoff ? ["schedule", "playoff"] : ["schedule"]);
      if (searchParams.get("step") === "schedule") {
        router.replace(`/admin/events/${id}/registrations/tournament`);
      }
    }

    setRestoringStep(false);
  }, [activity]);

  const handleConfirmSchedule = async (force: boolean) => {
    if (!id) return;
    setConfirmingSchedule(true);
    try {
      const { data } = await eventsAdminApi.confirmTournamentSchedule(id, force);
      if (data.needs_confirmation) {
        setConfirmScheduleWarning({ unscheduled: data.unscheduled_count, total: data.total_count });
        return;
      }
      setConfirmScheduleWarning(null);
      toast.success(data.message ?? "Đã xác nhận lịch thi đấu");
      await load(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Xác nhận lịch thi đấu thất bại");
    } finally {
      setConfirmingSchedule(false);
    }
  };

  const handleTournamentEnded = async () => {
    setOpenStandingsOnEnter(true);
    await load(true);
  };

  const handleGenerateSchedule = async () => {
    if (!id) return;
    setGeneratingSchedule(true);
    try {
      await eventsAdminApi.generateTournamentSchedule(id);
      setScheduleGenerated(true);
      pushWizardStep("schedule");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Tạo lịch thi đấu thất bại");
    } finally {
      setGeneratingSchedule(false);
    }
  };

  const handleBackToSchedule = () => {
    pushWizardStep("schedule");
  };

  const [savingFormat, setSavingFormat] = useState(false);

  const handleReload = async () => {
    setReloading(true);
    try {
      await Promise.all([load(true), loadTeams()]);
      toast.success("Đã tải lại dữ liệu");
    } finally {
      setReloading(false);
    }
  };

  const publicLink = useMemo(() => {
    if (typeof window === "undefined" || !id) return "";
    return `${window.location.origin}/giai-dau/${id}`;
  }, [id]);

  const handleCopyPublicLink = async () => {
    if (!publicLink) return;
    try {
      await navigator.clipboard.writeText(publicLink);
      setLinkCopied(true);
      toast.success("Đã sao chép link đăng ký công khai");
      setTimeout(() => setLinkCopied(false), 1500);
    } catch {
      toast.error("Không thể sao chép, vui lòng copy thủ công");
    }
  };

  const compositionSlots: { role: "nam" | "nu"; level?: string | null; label?: string }[] =
    activity?.detail?.composition ?? [];

  const totalCapacity = useMemo(() => {
    const maxTeams = activity?.detail?.max_teams;
    if (!maxTeams || !compositionSlots.length) return null;
    return compositionSlots.length * maxTeams;
  }, [compositionSlots, activity?.detail?.max_teams]);

  const isFullyRegistered = useMemo(() => {
    if (totalCapacity == null) return false;
    if (registrations.length < totalCapacity) return false;
    return registrations.every((r) => r.payment_status === "confirmed");
  }, [registrations, totalCapacity]);

  const drawContent = useMemo<"nam" | "nu" | "mix">(() => {
    const hasNam = compositionSlots.some((c) => c.role === "nam");
    const hasNu = compositionSlots.some((c) => c.role === "nu");
    if (hasNam && hasNu) return "mix";
    if (hasNu) return "nu";
    return "nam";
  }, [compositionSlots]);


  const unpaidEligibleMembers = useMemo(() => {
    let elig = registrations;
    if (drawContent === "nam") elig = elig.filter((r) => r.role === "nam");
    else if (drawContent === "nu") elig = elig.filter((r) => r.role === "nu");
    return elig.filter((r) => r.payment_status !== "confirmed");
  }, [registrations, drawContent]);

  const unpaidEligibleCount = unpaidEligibleMembers.length;

  const getStatMembers = (key: string) => {
    switch (key) {
      case "total":
        return registrations;
      case "nam":
        return registrations.filter((r) => r.role === "nam");
      case "nu":
        return registrations.filter((r) => r.role === "nu");
      default:
        if (key.includes("-")) {
          const [role, level] = key.split("-");
          return registrations.filter((r) => r.role === role && r.level === level);
        }
        return [];
    }
  };

  const openStatModal = (key: string, title: string) => {
    setStatModal({ title, items: getStatMembers(key) });
  };

  const openModal = (r: any, mode: "view" | "edit") => {
    setModalReg(r);
    setModalMode(mode);
    setEditLevel(r.level ?? "");
    setEditRole(r.role ?? "nam");
    setEditNotes(r.notes ?? "");
  };

  const handleClearTeams = async () => {
    if (!id) return;
    if (
      !confirm(
        "Xoá toàn bộ kết quả chia đội hiện tại? Hành động này không thể hoàn tác.",
      )
    )
      return;
    setClearingTeams(true);
    try {
      await eventsAdminApi.clearTournamentTeams(id);
      toast.success("Đã xoá kết quả chia đội");
      setTeams([]);
      setUnassigned(registrations);
      setScheduleGenerated(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Xoá kết quả chia đội thất bại");
    } finally {
      setClearingTeams(false);
    }
  };

  const handleResetResults = async () => {
    if (!id) return;
    setResettingResults(true);
    try {
      await eventsAdminApi.resetTournamentResults(id);
      toast.success("Đã xoá toàn bộ kết quả thi đấu");
      setShowResetResultsModal(false);
      setOpenStandingsOnEnter(false);
      setWizardStack([]);
      await load(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Xoá kết quả thất bại");
    } finally {
      setResettingResults(false);
    }
  };


  const handleExportTeamsExcel = async () => {
    if (!id) return;
    setExportingTeams(true);
    try {
      const res = await eventsAdminApi.exportTournamentTeams(id);
      const blob = new Blob([res.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const disposition = res.headers?.["content-disposition"] as string | undefined;
      const match = disposition?.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)/i);
      const filename = match ? decodeURIComponent(match[1]) : "chia-doi.xlsx";

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Đã xuất file Excel");
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ?? "Xuất Excel thất bại, có thể chưa có dữ liệu chia đội",
      );
    } finally {
      setExportingTeams(false);
    }
  };

  const loadTeams = async () => {
    if (!id) return;
    setLoadingTeams(true);
    try {
      const { data } = await eventsAdminApi.getTournamentTeams(id);
      setTeams(data.teams ?? []);
      setUnassigned(data.unassigned ?? []);
    } catch {
    } finally {
      setLoadingTeams(false);
    }
  };

  const closeModal = () => setModalReg(null);

  const handleSaveEdit = async (): Promise<boolean> => {
    if (!modalReg) return false;
    if (!editLevel) {
      toast.error("Vui lòng chọn trình độ");
      return false;
    }

    const prevRegs = registrations;
    const nextLevel = editLevel;

    setRegistrations((prev) =>
      prev.map((r) =>
        r.id === modalReg.id
          ? { ...r, notes: editNotes, role: editRole, level: nextLevel }
          : r,
      ),
    );

    try {
      await eventsAdminApi.updateTournamentRegistration(modalReg.id, {
        role: editRole,
        level: nextLevel,
        notes: editNotes,
      });
      toast.success("Đã lưu thay đổi");
      return true;
    } catch (err: any) {
      setRegistrations(prevRegs);
      toast.error(err?.response?.data?.message ?? "Lưu thay đổi thất bại");
      return false;
    }
  };

  const load = async (silent = false) => {
    if (!id) return;
    if (!silent) setLoading(true);
    try {
      const [{ data: act }, { data: regData }] = await Promise.all([
        eventsAdminApi.get(id),
        eventsAdminApi.getRegistrations(id),
      ]);
      setActivity(act);
      setRegistrations(regData.registrations ?? []);
    } catch {
      toast.error("Không tải được dữ liệu đăng ký");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    load();
    loadTeams();
  }, [id]);

  useEffect(() => {
    if (!teamCountTouched && activity?.detail?.max_teams != null) {
      setTeamCount(String(activity.detail.max_teams));
    }
  }, [activity?.detail?.max_teams, teamCountTouched]);

  useEffect(() => {
    setPage(1);
  }, [search, genderFilter, levelFilter, roleFilter, paymentFilter]);

  const stats = useMemo(() => {
    const total = registrations.length;
    const nam = registrations.filter((r) => r.role === "nam").length;
    const nu = registrations.filter((r) => r.role === "nu").length;
    const byLevel = (lv: string) =>
      registrations.filter((r) => r.level === lv).length;
    const revenue = registrations
      .filter((r) => r.payment_status === "confirmed")
      .reduce((sum, r) => sum + (r.amount_override ?? 0), 0);
    return {
      total,
      nam,
      nu,
      namPct: total ? ((nam / total) * 100).toFixed(2) : "0.00",
      nuPct: total ? ((nu / total) * 100).toFixed(2) : "0.00",
      A: byLevel("A"),
      "B+": byLevel("B+"),
      B: byLevel("B"),
      C: byLevel("C"),
      revenue,
    };
  }, [registrations]);


  const genderLevelStats = useMemo(() => {
    const levels = ["A", "B+", "B", "C"];
    const roles: { value: "nam" | "nu"; label: string }[] = [
      { value: "nam", label: "Nam" },
      { value: "nu", label: "Nữ" },
    ];
    const result: { key: string; label: string; value: number; level: string }[] = [];
    for (const r of roles) {
      for (const lv of levels) {
        const count = registrations.filter((x) => x.role === r.value && x.level === lv).length;
        if (count > 0) {
          result.push({ key: `${r.value}-${lv}`, label: `${r.label} ${lv}`, value: count, level: lv });
        }
      }
    }
    return result;
  }, [registrations]);

  const levelPct = (count: number) =>
    stats.total ? ((count / stats.total) * 100).toFixed(2) : "0.00";

  const filtered = useMemo(() => {
    return registrations
      .filter((r) => {
        const name = (r.users?.full_name ?? r.guest_full_name ?? "").toLowerCase();
        const email = (r.users?.email ?? r.guest_email ?? "").toLowerCase();
        const phone = r.users?.phone ?? r.guest_phone ?? "";
        const q = search.trim().toLowerCase();
        if (q && !name.includes(q) && !email.includes(q) && !phone.includes(q))
          return false;
        if (genderFilter && r.role !== genderFilter) return false;
        if (levelFilter && r.level !== levelFilter) return false;
        if (roleFilter && r.role !== roleFilter) return false;
        if (paymentFilter && r.payment_status !== paymentFilter) return false;
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
  }, [
    registrations,
    search,
    genderFilter,
    levelFilter,
    roleFilter,
    paymentFilter,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const clearFilters = () => {
    setSearch("");
    setGenderFilter("");
    setLevelFilter("");
    setRoleFilter("");
    setPaymentFilter("");
  };

  const handleLevelChange = async (regId: string, level: string) => {
    const prevRegs = registrations;
    setRegistrations((prev) =>
      prev.map((r) => (r.id === regId ? { ...r, level } : r)),
    );
    try {
      await eventsAdminApi.updateTournamentRegistration(regId, { level });
      toast.success("Đã cập nhật trình độ");
    } catch (err: any) {
      setRegistrations(prevRegs);
      toast.error(err?.response?.data?.message ?? "Cập nhật trình độ thất bại");
    }
  };

  const handleConfirmPayment = async (regId: string, method?: "transfer" | "cash") => {
    const reg = registrations.find((r) => r.id === regId);

    if (!method && reg && !reg.user_id && !reg.payment_method) {
      setConfirmMethodModal({ id: regId });
      return;
    }

    setPayingAction({ id: regId, type: "confirm" });
    try {
      const { data } = await eventsAdminApi.confirmTournamentPayment(regId, method);
      setRegistrations((prev) =>
        prev.map((r) => (r.id === regId ? { ...r, ...data.registration } : r))
      );
      toast.success("Đã xác nhận thanh toán");
      setConfirmMethodModal(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Xác nhận thanh toán thất bại");
    } finally {
      setPayingAction(null);
    }
  };

  const handleRejectPayment = async (regId: string) => {
    setPayingAction({ id: regId, type: "reject" });
    try {
      const { data } = await eventsAdminApi.rejectTournamentPayment(regId);
      setRegistrations((prev) =>
        prev.map((r) => (r.id === regId ? { ...r, ...data.registration } : r))
      );
      toast.success("Đã từ chối yêu cầu thanh toán");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Từ chối thất bại");
    } finally {
      setPayingAction(null);
    }
  };

  const handleDrawTeams = async () => {
    if (!id) return;
    setDrawing(true);
    try {
      await eventsAdminApi.drawTeams(id, { content: drawContent, team_count: Number(teamCount) });
      toast.success("Đã chia đội thành công");
      setShowDrawForm(false);
      load();
      loadTeams();
    } catch {
    } finally {
      setDrawing(false);
    }
  };


  const handleCreateRoundRobinSchedule = async (
    matchContents: { id: string; label: string }[]
  ) => {
    if (!id || !activity) return;
    const courtsCount = matchContents.length;
    if (courtsCount < 1) {
      toast.error("Vui lòng cấu hình ít nhất 1 nội dung thi đấu trước khi tạo lịch");
      return;
    }
    setSavingFormat(true);
    try {
      await eventsAdminApi.update(id, {
        type: "tournament",
        title: activity.title,
        status: activity.status,
        detail: {
          ...activity.detail,
          format: "round_robin",
          courts_count: courtsCount,
          rules: {
            ...activity.detail?.rules,
            match_contents: matchContents,
          },
        },
      });
      await load(true);
      if (isEditingTournamentInfo) {
        popWizardStep();
      } else {
        pushWizardStep("team_list");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Lưu thiết lập thất bại");
    } finally {
      setSavingFormat(false);
    }
  };

  const handleRenameTournamentTeam = async (teamId: string, name: string) => {
    try {
      await eventsAdminApi.renameTournamentTeam(teamId, name);
      toast.success("Đã đổi tên đội");
      await loadTeams();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Đổi tên đội thất bại");
      throw err;
    }
  };

  const handleDeleteReg = (regId: string) => {
    const reg = registrations.find((r) => r.id === regId);
    setDeleteRegModal({ id: regId, isInTeam: Boolean(reg?.team_id) });
  };

  const confirmDeleteReg = () => {
    if (!deleteRegModal) return;
    const { id } = deleteRegModal;
    setDeleteRegModal(null);
    setRemovingRegId(id);
  };

  const handleRowCollapsed = async (id: string) => {
    try {
      const { data } = await eventsAdminApi.removeRegistration("tournament", id);

      await load(true);

      if (data.teams_cleared) {
        toast.success("Đã xoá đăng ký và xoá kết quả chia đội, vui lòng chia lại");
        await loadTeams();
      } else {
        toast.success("Đã xoá đăng ký");
        setTeams((prev) =>
          prev.map((t) => ({ ...t, members: t.members?.filter((m: any) => m.id !== id) }))
        );
        setUnassigned((prev) => prev.filter((m: any) => m.id !== id));
      }
    } catch {
      toast.error("Xoá đăng ký thất bại");
    } finally {
      setRemovingRegId(null);
    }
  };


  if (loading || restoringStep) {
    return (
      <div className="w-full p-4 sm:p-6 space-y-4 sm:space-y-5 bg-[var(--surface-muted)] min-h-screen">
        <div className="flex items-center gap-1.5 animate-pulse">
          <div className="h-3.5 bg-[var(--surface-muted)] rounded w-16" />
          <ChevronRight className="w-3.5 h-3.5 text-[var(--text-faint)]" />
          <div className="h-3.5 bg-[var(--surface-muted)] rounded w-32" />
          <ChevronRight className="w-3.5 h-3.5 text-[var(--text-faint)]" />
          <div className="h-3.5 bg-[var(--surface-muted)] rounded w-24" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="h-7 bg-[var(--surface-muted)] rounded w-56" />
            <div className="h-5 bg-[var(--surface-muted)] rounded-full w-24" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-9 bg-[var(--surface-muted)] rounded-lg w-32" />
            <div className="h-9 bg-[var(--surface-muted)] rounded-lg w-24" />
            <div className="h-9 bg-[var(--surface-muted)] rounded-lg w-40" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-2.5 sm:gap-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <SkeletonStatCard key={i} />
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-4 sm:gap-6">
          <div className="space-y-4 min-w-0">
            <SkeletonFilterBar />
            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--surface-muted)] text-[var(--text-muted)] text-xs uppercase">
                    <tr>
                      <th className="text-left px-4 py-3">STT</th>
                      <th className="text-left px-4 py-3">Vận động viên</th>
                      <th className="text-left px-4 py-3">Giới tính</th>
                      <th className="text-left px-4 py-3">Trình hiện tại</th>
                      <th className="text-left px-4 py-3">Vai trò</th>
                      <th className="text-left px-4 py-3">SĐT</th>
                      <th className="text-left px-4 py-3">Ngày đăng ký</th>
                      <th className="text-left px-4 py-3">Thanh toán</th>
                      <th className="text-right px-4 py-3">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <SkeletonTableRow key={i} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <SkeletonRightPanel />
        </div>
      </div>
    );
  }

  const isOpen = activity?.status === "open";
  const isClosed = activity?.status === "closed" || isFullyRegistered;
  const isOngoing = activity?.status === "ongoing";

  const statusLabel = isOngoing
    ? "Đang diễn ra"
    : isFullyRegistered
      ? "Đã đóng đăng ký"
      : isOpen
        ? "Đang mở"
        : activity?.status === "closed"
          ? "Đang đóng"
          : (STATUS_LABEL[activity?.status] ?? activity?.status);

  const hasActiveFilters = Boolean(
    search || genderFilter || levelFilter || roleFilter || paymentFilter
  );

  const handleDrawTeamsClick = () => {
    if (unpaidEligibleMembers.length > 0) {
      setShowDrawConfirm(true);
    } else {
      handleDrawTeams();
    }
  };

  return (
    <div className="w-full h-screen flex flex-col bg-[var(--surface-muted)]">
      <div
        className="flex-shrink-0 bg-[var(--surface-muted)] px-4 sm:px-6 pb-3 sm:pb-4 space-y-2 border-b border-[var(--border)]"
        style={{ paddingTop: "max(env(safe-area-inset-top), 1rem)" }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-3">
            <BackButton onClick={() => router.back()} aria-label="Quay lại" variant="icon" />
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text)] truncate">
              Vận động viên đăng ký
            </h1>
          </div>

          <div
            className={`flex items-center gap-2 overflow-x-auto sm:overflow-visible -mx-4 px-4 sm:mx-0 sm:px-0 justify-end ${HIDE_SCROLLBAR_CLASS}`}
          >
            <span
              className="text-xs font-semibold px-3 py-1.5 rounded-full border flex-shrink-0"
              style={{
                background: isFullyRegistered && !isOngoing
                  ? STATUS_COLORS.closed.bg
                  : STATUS_COLORS[activity?.status]?.bg ?? "#f3f4f6",
                color: isFullyRegistered && !isOngoing
                  ? STATUS_COLORS.closed.text
                  : STATUS_COLORS[activity?.status]?.text ?? "#6b7280",
                borderColor: isFullyRegistered && !isOngoing
                  ? STATUS_COLORS.closed.border
                  : STATUS_COLORS[activity?.status]?.border ?? "#e5e7eb",
              }}
            >
              {statusLabel}
            </span>

            {!isClosed && (
              <button
                title="Xuất danh sách"
                className="flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] transition-colors shadow-sm flex-shrink-0"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Xuất danh sách</span>
              </button>
            )}

            {!isClosed && !tournamentStarted && !isFullyRegistered && (
              <>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shadow-blue-200 transition-colors flex-shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Thêm đăng ký</span>
                </button>

                <div className="relative flex-shrink-0">
                  <button
                    ref={publicLinkBtnRef}
                    title="Tạo link công khai"
                    onClick={() => {
                      const rect = publicLinkBtnRef.current?.getBoundingClientRect();
                      if (rect) {
                        setPublicLinkAnchor({
                          top: rect.bottom + 8,
                          left: rect.left,
                          right: window.innerWidth - rect.right,
                        });
                      }
                      setPublicLinkOpen((v) => !v);
                    }}
                    className="flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--primary-soft)] text-sm font-medium text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors shadow-sm"
                  >
                    <Link2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Tạo link công khai</span>
                  </button>
                </div>
              </>
            )}

            <button
              onClick={handleReload}
              disabled={reloading}
              title="Tải lại dữ liệu"
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] transition-colors disabled:opacity-50 flex-shrink-0"
            >
              <RotateCcw className={`w-4 h-4 ${reloading ? "animate-spin" : ""}`} />
            </button>

            <HomeButton />
          </div>
        </div>

        <div className="flex justify-end">
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--success-soft)] border border-[color-mix(in_srgb,var(--success)_30%,transparent)] text-sm">
            <span className="text-[var(--success)] font-medium">Doanh thu:</span>
            <span className="text-[var(--success)] font-bold tabular-nums">
              {stats.revenue.toLocaleString("vi-VN")}đ
            </span>
          </div>
        </div>
      </div>

      <div
        className={`flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5 ${HIDE_SCROLLBAR_CLASS}`}
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <StatCard
            label="Tổng số đăng ký"
            value={stats.total}
            sub="vận động viên"
            iconBg="#eef2ff"
            icon="👥"
            onClick={() => openStatModal("total", "Tổng số đăng ký")}
          />
          {genderLevelStats.map((g) => (
            <StatCard
              key={g.key}
              label={g.label}
              value={g.value}
              subPercent={Number(((g.value / (stats.total || 1)) * 100).toFixed(2))}
              pillLevel={g.level}
              onClick={() => openStatModal(g.key, `Vận động viên ${g.label}`)}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-4 sm:gap-6">
          <div className="space-y-4 min-w-0">
            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm p-3 sm:p-4">
              <div className="flex flex-col md:flex-row gap-3 md:items-end">
                <div className="w-full md:flex-1 md:min-w-0 transition-all duration-300 ease-out">
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                    Tìm kiếm
                  </label>
                  <input
                    className="input-field w-full"
                    placeholder="Tên, SĐT, email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <div className="w-full md:w-[170px] md:flex-shrink-0">
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">Trình độ</label>
                  <CustomSelect value={levelFilter} onChange={setLevelFilter} options={LEVEL_OPTIONS} />
                </div>

                <div className="w-full md:w-[170px] md:flex-shrink-0">
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">Vai trò</label>
                  <CustomSelect value={roleFilter} onChange={setRoleFilter} options={ROLES_OPTIONS} />
                </div>

                <div className="w-full md:w-[170px] md:flex-shrink-0">
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">Thanh toán</label>
                  <CustomSelect value={paymentFilter} onChange={setPaymentFilter} options={PAYMENT_OPTIONS} />
                </div>

                <div
                  className={`overflow-hidden transition-all duration-300 ease-out md:flex-shrink-0 ${hasActiveFilters ? "w-full md:w-[140px] opacity-100" : "w-0 opacity-0"
                    }`}
                >
                  <button
                    onClick={clearFilters}
                    className="w-full h-[42px] flex items-center justify-center gap-1.5 px-3 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--primary)] hover:bg-[var(--primary-soft)] hover:border-[color-mix(in_srgb,var(--primary)_30%,transparent)] transition-colors whitespace-nowrap"
                  >
                    <FilterX className="w-4 h-4" /> Xoá bộ lọc
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden">
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--surface-muted)] text-[var(--text-muted)] text-[11px] uppercase tracking-wide">
                    <tr>
                      <th className="text-left px-4 py-3.5 font-semibold">STT</th>
                      <th className="text-left px-4 py-3.5 font-semibold">Vận động viên</th>
                      <th className="text-left px-4 py-3.5 font-semibold">Loại</th>
                      <th className="text-left px-4 py-3.5 font-semibold">Giới tính</th>
                      <th className="text-left px-4 py-3.5 font-semibold">Trình độ</th>
                      <th className="text-left px-4 py-3.5 font-semibold">Vai trò</th>
                      <th className="text-left px-4 py-3.5 font-semibold">SĐT</th>
                      <th className="text-left px-4 py-3.5 font-semibold">Ngày ĐK</th>
                      <th className="text-left px-4 py-3.5 font-semibold">Thanh toán</th>
                      <th className="text-right px-4 py-3.5 font-semibold">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {pageItems.map((r, i) => (
                      <AnimatedTableRow
                        key={r.id}
                        removing={removingRegId === r.id}
                        onCollapsed={() => handleRowCollapsed(r.id)}
                        className="hover:bg-[var(--surface-hover)] transition-colors"
                      >
                        <td className="px-4 py-3.5 text-[var(--text-faint)] align-middle">
                          {(page - 1) * PAGE_SIZE + i + 1}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex items-start gap-2.5">
                            <img
                              src={
                                r.users?.avatar_url ||
                                `https://ui-avatars.com/api/?name=${encodeURIComponent(r.users?.full_name ?? r.guest_full_name ?? "?")}`
                              }
                              className="w-9 h-9 rounded-full object-cover flex-shrink-0 ring-2 ring-gray-50 mt-0.5"
                              alt=""
                            />
                            <div className="min-w-0 max-w-[180px] lg:max-w-[220px]">
                              <p className="font-medium text-[var(--text)] break-words leading-snug">
                                {r.users?.full_name ?? r.guest_full_name ?? "—"}
                              </p>
                              <p className="text-xs text-[var(--text-faint)] break-words leading-snug">
                                {r.users?.email ?? r.guest_email ?? (r.user_id ? "" : "Khách")}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <span
                            className={`text-xs font-semibold px-2.5 py-1 rounded-full ${r.user_id
                              ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                              : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                              }`}
                          >
                            {r.user_id ? "Thành viên" : "Khách"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-[var(--text-muted)] align-middle">
                          {r.role === "nam" ? "Nam" : "Nữ"}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <div className="w-20">
                            <CustomSelect
                              value={r.level ?? ""}
                              onChange={(val) => handleLevelChange(r.id, val)}
                              options={LEVEL_SELECT_OPTIONS}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <span
                            className={`text-xs font-semibold px-2.5 py-1 rounded-full ${r.role === "nam"
                              ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                              : "bg-[var(--pink-soft)] text-[var(--pink)]"
                              }`}
                          >
                            {r.role === "nam" ? "VĐV Nam" : "VĐV Nữ"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-[var(--text-muted)] align-middle">
                          {r.users?.phone ?? r.guest_phone ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 text-[var(--text-muted)] align-middle">
                          {r.created_at
                            ? format(new Date(r.created_at), "dd/MM/yyyy HH:mm", { locale: vi })
                            : "—"}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          {r.payment_status === "confirmed" ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-semibold px-2.5 py-1.5 rounded-full bg-[var(--success-soft)] text-[var(--success)]">
                                Đã thanh toán
                              </span>
                              <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                                {PAYMENT_METHOD_LABEL[r.payment_method] ?? r.payment_method}
                              </span>
                            </div>
                          ) : r.payment_status === "rejected" ? (
                            <span className="text-xs font-semibold px-2.5 py-1.5 rounded-full bg-[var(--danger-soft)] text-[var(--danger)]">
                              Đã từ chối
                            </span>
                          ) : (r.payment_method || !r.user_id) ? (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleConfirmPayment(r.id)}
                                disabled={payingAction?.id === r.id}
                                className="flex items-center justify-center gap-1.5 min-w-[92px] px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors"
                              >
                                {payingAction && payingAction.id === r.id && payingAction.type === "confirm" ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  "Xác nhận"
                                )}
                              </button>
                              <button
                                onClick={() => handleRejectPayment(r.id)}
                                disabled={payingAction?.id === r.id}
                                className="flex items-center justify-center gap-1.5 min-w-[92px] px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 transition-colors"
                              >
                                {payingAction && payingAction.id === r.id && payingAction.type === "reject" ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  "Từ chối"
                                )}
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold px-2.5 py-1.5 rounded-full bg-[var(--warning-soft)] text-[var(--warning)]">
                                Chờ thanh toán
                              </span>
                              <button
                                onClick={() => handleRejectPayment(r.id)}
                                disabled={payingAction?.id === r.id}
                                className="flex items-center justify-center gap-1.5 min-w-[80px] px-3 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 transition-colors"
                              >
                                {payingAction && payingAction.id === r.id && payingAction.type === "reject" ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  "Từ chối"
                                )}
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openModal(r, "view")}
                              className="p-1.5 hover:bg-[var(--surface-hover)] rounded-lg text-[var(--text-faint)] hover:text-[var(--text-muted)] transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => openModal(r, "edit")}
                              className="p-1.5 hover:bg-[var(--surface-hover)] rounded-lg text-[var(--text-faint)] hover:text-[var(--primary)] transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteReg(r.id)}
                              className="p-1.5 hover:bg-[var(--danger-soft)] rounded-lg text-[var(--text-faint)] hover:text-[var(--danger)] transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </AnimatedTableRow>
                    ))}
                    {pageItems.length === 0 && (
                      <tr>
                        <td colSpan={10} className="text-center py-14 text-[var(--text-faint)]">
                          <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                          Không có vận động viên nào phù hợp bộ lọc
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden p-3 space-y-3">
                {pageItems.map((r, i) => (
                  <CollapsibleItem
                    key={r.id}
                    removing={removingRegId === r.id}
                    onCollapsed={() => handleRowCollapsed(r.id)}
                  >
                    <div
                      key={r.id}
                      className="p-4 space-y-3 rounded-2xl border border-[var(--border)] shadow-md bg-[var(--surface)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <img
                            src={
                              r.users?.avatar_url ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(r.users?.full_name ?? r.guest_full_name ?? "?")}`
                            }
                            className="w-10 h-10 rounded-full object-cover flex-shrink-0 ring-2 ring-gray-50 mt-0.5"
                            alt=""
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-[var(--text)] break-words leading-snug">
                              {r.users?.full_name ?? r.guest_full_name ?? "—"}
                            </p>
                            <p className="text-xs text-[var(--text-faint)] break-words leading-snug">
                              {r.users?.email ?? r.guest_email ?? (r.user_id ? "" : "Khách")}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-[var(--text-faint)] flex-shrink-0">
                          #{(page - 1) * PAGE_SIZE + i + 1}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs">
                        <div>
                          <p className="text-[var(--text-faint)] mb-0.5">Loại</p>
                          <span
                            className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${r.user_id
                              ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                              : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                              }`}
                          >
                            {r.user_id ? "Thành viên" : "Khách"}
                          </span>
                        </div>
                        <div>
                          <p className="text-[var(--text-faint)] mb-0.5">Giới tính</p>
                          <p className="text-[var(--text)] font-medium">
                            {r.role === "nam" ? "Nam" : "Nữ"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--text-faint)] mb-0.5">Vai trò</p>
                          <span
                            className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${r.role === "nam"
                              ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                              : "bg-[var(--pink-soft)] text-[var(--pink)]"
                              }`}
                          >
                            {r.role === "nam" ? "VĐV Nam" : "VĐV Nữ"}
                          </span>
                        </div>
                        <div>
                          <p className="text-[var(--text-faint)] mb-0.5">Trình độ</p>
                          <CustomSelect
                            value={r.level ?? ""}
                            onChange={(val) => handleLevelChange(r.id, val)}
                            options={LEVEL_SELECT_OPTIONS}
                          />
                        </div>
                        <div>
                          <p className="text-[var(--text-faint)] mb-0.5">SĐT</p>
                          <p className="text-[var(--text)]">{r.users?.phone ?? r.guest_phone ?? "—"}</p>
                        </div>
                        <div>
                          <p className="text-[var(--text-faint)] mb-0.5">Ngày ĐK</p>
                          <p className="text-[var(--text)]">
                            {r.created_at
                              ? format(new Date(r.created_at), "dd/MM/yyyy HH:mm", { locale: vi })
                              : "—"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--text-faint)] mb-0.5">Thanh toán</p>
                          {r.payment_status === "confirmed" ? (
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className="text-xs font-semibold px-2 py-1 rounded-full bg-[var(--success-soft)] text-[var(--success)]">
                                Đã thanh toán
                              </span>
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                                {PAYMENT_METHOD_LABEL[r.payment_method] ?? r.payment_method}
                              </span>
                            </div>
                          ) : r.payment_method ? (
                            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-[var(--warning-soft)] text-[var(--warning)]">
                              Chờ admin xác nhận
                            </span>
                          ) : (
                            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-[var(--warning-soft)] text-[var(--warning)]">
                              Chờ thanh toán
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border)]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {r.payment_status !== "confirmed" &&
                            r.payment_status !== "rejected" &&
                            (r.payment_method || !r.user_id) && (
                              <>
                                <button
                                  onClick={() => handleConfirmPayment(r.id)}
                                  disabled={payingAction?.id === r.id}
                                  className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors whitespace-nowrap"
                                >
                                  {payingAction && payingAction.id === r.id && payingAction.type === "confirm" ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    "Xác nhận"
                                  )}
                                </button>
                                <button
                                  onClick={() => handleRejectPayment(r.id)}
                                  disabled={payingAction?.id === r.id}
                                  className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-60 transition-colors whitespace-nowrap"
                                >
                                  {payingAction && payingAction.id === r.id && payingAction.type === "reject" ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    "Từ chối"
                                  )}
                                </button>
                              </>
                            )}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => openModal(r, "view")}
                            className="p-1.5 hover:bg-[var(--surface-hover)] rounded-lg text-[var(--text-faint)] hover:text-[var(--text-muted)] transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openModal(r, "edit")}
                            className="p-1.5 hover:bg-[var(--surface-hover)] rounded-lg text-[var(--text-faint)] hover:text-[var(--primary)] transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteReg(r.id)}
                            className="p-1.5 hover:bg-[var(--danger-soft)] rounded-lg text-[var(--text-faint)] hover:text-[var(--danger)] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </CollapsibleItem>
                ))}
                {pageItems.length === 0 && (
                  <div className="text-center py-14 text-[var(--text-faint)]">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    Không có vận động viên nào phù hợp bộ lọc
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-3 sm:py-3.5 border-t border-[var(--border)] text-xs sm:text-sm text-[var(--text-muted)]">
                <span>
                  Hiển thị {(page - 1) * PAGE_SIZE + 1} -{" "}
                  {Math.min(page * PAGE_SIZE, filtered.length)} trong tổng số{" "}
                  {filtered.length}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="p-1.5 rounded-lg border border-[var(--border)] disabled:opacity-40 hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: Math.min(totalPages, 4) }, (_, idx) => {
                    const p = idx + 1;
                    return (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${page === p
                          ? "bg-blue-600 text-white shadow-sm shadow-blue-200"
                          : "border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                          }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                  {totalPages > 4 && (
                    <span className="px-1 text-[var(--text-faint)]">…</span>
                  )}
                  {totalPages > 4 && (
                    <button
                      onClick={() => setPage(totalPages)}
                      className="w-8 h-8 rounded-lg text-sm font-medium border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors"
                    >
                      {totalPages}
                    </button>
                  )}
                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="p-1.5 rounded-lg border border-[var(--border)] disabled:opacity-40 hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-lg bg-[var(--success-soft)] flex items-center justify-center flex-shrink-0">
                  <Users className="w-4 h-4 text-[var(--success)]" />
                </div>
                <h3 className="font-bold text-[var(--text)]">Chia đội theo trình độ</h3>
              </div>

              {teams.length > 0 && !showDrawForm ? (
                <FadeSwitch transitionKey="summary">
                  <p className="text-xs text-[var(--text-muted)] mb-4 leading-relaxed">
                    Đã chia xong{" "}
                    <span className="font-semibold text-[var(--text)]">{teams.length} đội</span>
                    {unassigned.length > 0 && (
                      <>
                        {" "}
                        — còn{" "}
                        <span className="font-semibold text-[var(--warning)]">
                          {unassigned.length}
                        </span>{" "}
                        người chưa xếp đội
                      </>
                    )}
                    .
                  </p>
                  {!tournamentStarted && (
                    <button
                      onClick={() => setShowDrawForm(true)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold shadow-sm shadow-blue-200 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" /> Chia lại
                    </button>
                  )}
                </FadeSwitch>
              ) : (
                <FadeSwitch transitionKey="form">
                  <p className="text-xs text-[var(--text-faint)] mb-4 leading-relaxed">
                    Hệ thống sẽ tự động chia các vận động viên thành các đội cân bằng
                    theo trình độ đã chọn.
                  </p>

                  <label className="text-sm font-semibold text-[var(--text)] mb-2 block">
                    Thành phần chia đội
                  </label>
                  {compositionSlots.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mb-1.5">
                      {compositionSlots.map((slot, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-semibold px-2.5 py-1.5 rounded-full"
                          style={levelPillStyle(slot.level)}
                        >
                          {slot.label ?? (slot.role === "nu" ? `Nữ ${slot.level}` : `Nam ${slot.level}`)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--warning)] mb-1.5">
                      ⚠️ Giải đấu chưa cấu hình thành phần đội. Vui lòng chỉnh sửa giải đấu để thêm thành phần trước khi chia đội.
                    </p>
                  )}
                  <p className="text-xs text-[var(--text-faint)] mb-4 leading-relaxed">
                    Nội dung chia đội (Nam / Nữ / Mix) được hệ thống tự động xác định dựa trên thành phần đội đã cấu hình ở trên.
                  </p>

                  <label className="text-sm font-semibold text-[var(--text)] mb-1.5 block">
                    Số lượng đội
                  </label>
                  <div className="flex items-center gap-2 mb-4">
                    <input
                      type="number"
                      min={1}
                      className="input-field"
                      value={teamCount}
                      onChange={(e) => {
                        setTeamCount(e.target.value);
                        setTeamCountTouched(true);
                      }}
                    />
                    <span className="text-sm text-[var(--text-muted)] flex-shrink-0">đội</span>
                  </div>
                  {activity?.detail?.max_teams != null && (
                    <p className="text-xs text-[var(--text-faint)] -mt-3 mb-4">
                      Mặc định lấy theo "Số lượng đội tham gia" đã cấu hình ở giải đấu ({activity.detail.max_teams} đội). Bạn có thể sửa lại nếu cần.
                    </p>
                  )}

                  <button
                    disabled={drawing || compositionSlots.length === 0}
                    onClick={handleDrawTeamsClick}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold shadow-sm shadow-blue-200 disabled:opacity-50 transition-colors"
                  >
                    {compositionSlots.length === 0
                      ? "Chưa có thành phần đội"
                      : drawing
                        ? "Đang chia..."
                        : "Chia đội theo trình độ"}
                  </button>

                  {teams.length > 0 && (
                    <button
                      onClick={() => setShowDrawForm(false)}
                      className="w-full mt-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] text-[var(--text-muted)] text-sm font-medium hover:bg-[var(--surface-hover)] transition-colors"
                    >
                      Huỷ, quay lại
                    </button>
                  )}
                </FadeSwitch>
              )}

              <button
                onClick={() => setShowTeamsModal(true)}
                className="w-full mt-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] text-[var(--text)] text-sm font-semibold hover:bg-[var(--surface-hover)] transition-colors"
              >
                <Users className="w-4 h-4" /> Xem team
                {teams.length > 0 && (
                  <span className="text-xs text-[var(--text-faint)] font-normal">({teams.length} đội)</span>
                )}
              </button>

              {teams.length > 0 && (
                <button
                  onClick={() => {
                    if (tournamentStarted) {
                      if (tournamentEnded) {
                        setOpenStandingsOnEnter(true);
                      }
                      const hasPendingPlayoff =
                        !!activity?.detail?.rules?.playoff_round_number && !tournamentEnded;
                      setWizardStack(hasPendingPlayoff ? ["schedule", "playoff"] : ["schedule"]);
                    } else {
                      setShowStartTournamentModal(true);
                    }
                  }}
                  className="w-full mt-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-semibold shadow-sm shadow-emerald-200 transition-colors"
                >
                  <Trophy className="w-4 h-4" />
                  {tournamentEnded
                    ? "Xem kết quả"
                    : tournamentStarted
                      ? "Tiếp tục giải đấu"
                      : "Bắt đầu giải đấu"}
                </button>
              )}

              {tournamentEnded && (
                <button
                  onClick={() => setShowResetResultsModal(true)}
                  className="w-full mt-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] text-[var(--danger)] text-sm font-semibold hover:bg-[var(--danger-soft)] transition-colors"
                >
                  <Trash2 className="w-4 h-4" /> Xoá tất cả kết quả
                </button>
              )}
            </div>

            <LevelDonutCard stats={stats} />

            <div className="bg-[var(--primary-soft)] border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] rounded-2xl p-4 text-xs text-[var(--primary)] leading-relaxed">
              💡 Lưu ý: Hệ thống sẽ ưu tiên cân bằng số lượng và trình độ giữa các
              đội.
            </div>
          </div>
        </div>
      </div>

      {
        modalReg && createPortal(
          <RegistrationDetailModal
            reg={modalReg}
            mode={modalMode}
            editLevel={editLevel}
            editRole={editRole}
            editNotes={editNotes}
            onEditLevel={setEditLevel}
            onEditRole={setEditRole}
            onEditNotes={setEditNotes}
            onClose={closeModal}
            onSave={handleSaveEdit}
            onConfirmPayment={handleConfirmPayment}
          />,
          document.body
        )
      }

      {
        publicLinkOpen && createPortal(
          <PublicLinkPopover
            publicLink={publicLink}
            linkCopied={linkCopied}
            anchor={publicLinkAnchor}
            onCopy={handleCopyPublicLink}
            onClose={() => setPublicLinkOpen(false)}
          />,
          document.body
        )
      }

      {
        showAddModal && createPortal(
          <AdminAddTournamentRegistrationModal
            activityId={id!}
            onClose={() => setShowAddModal(false)}
            onAdded={() => load(true)}
          />,
          document.body
        )
      }

      {
        showTeamsModal && createPortal(
          <TeamsModal
            teams={teams}
            unassigned={unassigned}
            loading={loadingTeams}
            clearing={clearingTeams}
            exporting={exportingTeams}
            drawing={drawing}
            composition={compositionSlots}
            onClose={() => setShowTeamsModal(false)}
            onClear={handleClearTeams}
            onExport={handleExportTeamsExcel}
            onDrawTeams={handleDrawTeamsClick}
          />,
          document.body
        )
      }

      {
        statModal && createPortal(
          <StatMembersModal
            title={statModal.title}
            items={statModal.items}
            onClose={() => setStatModal(null)}
          />,
          document.body
        )
      }

      {deleteRegModal && (
        <ConfirmDeleteRegistrationModal
          isInTeam={deleteRegModal.isInTeam}
          onConfirm={confirmDeleteReg}
          onCancel={() => setDeleteRegModal(null)}
        />
      )}

      {confirmMethodModal && createPortal(
        <ConfirmGuestPaymentMethodModal
          submitting={payingAction?.id === confirmMethodModal.id}
          onSelect={(method) => handleConfirmPayment(confirmMethodModal.id, method)}
          onClose={() => setConfirmMethodModal(null)}
        />,
        document.body
      )}


      {showDrawConfirm && createPortal(
        <ConfirmDrawTeamsModal
          unpaidMembers={unpaidEligibleMembers}
          drawing={drawing}
          onConfirm={async () => {
            setShowDrawConfirm(false);
            await handleDrawTeams();
          }}
          onCancel={() => setShowDrawConfirm(false)}
        />,
        document.body
      )}

      {drawing && createPortal(<DrawingTeamsOverlay />, document.body)}


      {showStartTournamentModal && createPortal(
        <StartTournamentModal
          onClose={() => setShowStartTournamentModal(false)}
          onSelectRoundRobin={() => {
            setShowStartTournamentModal(false);
            setWizardStack(["round_robin_setup"]);
          }}
        />,
        document.body
      )}

      {showResetResultsModal && createPortal(
        <ConfirmResetResultsModal
          resetting={resettingResults}
          onConfirm={handleResetResults}
          onCancel={() => setShowResetResultsModal(false)}
        />,
        document.body
      )}

      {tournamentWizardStep === "round_robin_setup" && createPortal(
        <RoundRobinSetupScreen
          activity={activity}
          teamsCount={teams.length}
          matchContents={activity?.detail?.rules?.match_contents ?? []}
          saving={savingFormat}
          mode={isEditingTournamentInfo ? "edit" : "create"}
          onBack={popWizardStep}
          onCreateSchedule={handleCreateRoundRobinSchedule}
        />,
        document.body
      )}

      {tournamentWizardStep === "team_list" && createPortal(
        <TeamListRenameScreen
          teams={teams}
          onBack={popWizardStep}
          onRenameTeam={handleRenameTournamentTeam}
          onContinue={scheduleGenerated ? popWizardStep : handleGenerateSchedule}
          continuing={generatingSchedule}
          mode={scheduleGenerated ? "edit" : "create"}
        />,
        document.body
      )}

      {tournamentWizardStep === "schedule" && createPortal(
        <ScheduleScreen
          activityId={id!}
          teams={teams}
          matchContents={activity?.detail?.rules?.match_contents ?? []}
          playoffRoundNumber={activity?.detail?.rules?.playoff_round_number ?? null}
          onBack={popWizardStep}
          onEditInfo={() => pushWizardStep("round_robin_setup")}
          onEditTeamList={() => pushWizardStep("team_list")}
          tournamentStarted={tournamentStarted}
          ended={tournamentEnded}
          confirming={confirmingSchedule}
          onConfirmSchedule={() => handleConfirmSchedule(false)}
          onEnded={handleTournamentEnded}
          autoOpenStandings={initialShowStandings || (openStandingsOnEnter && tournamentEnded)}
          onOpenPlayoff={() => pushWizardStep("playoff")}
          onPlayoffReset={() => load(true)}
        />,
        document.body,
      )}


      {tournamentWizardStep === "playoff" && createPortal(
        <PlayoffWizardScreen
          activityId={id!}
          teams={teams}
          matchContents={activity?.detail?.rules?.match_contents ?? []}
          playoffRoundNumber={activity?.detail?.rules?.playoff_round_number ?? null}
          onBack={popWizardStep}
          onEnded={handleTournamentEnded}
        />,
        document.body,
      )}

      {confirmScheduleWarning && createPortal(
        <ConfirmScheduleWarningModal
          unscheduledCount={confirmScheduleWarning.unscheduled}
          totalCount={confirmScheduleWarning.total}
          confirming={confirmingSchedule}
          onCancel={() => setConfirmScheduleWarning(null)}
          onStillSave={() => handleConfirmSchedule(true)}
        />,
        document.body
      )}
    </div>
  );
}

const MONTHS_VI = [
  "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
  "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12",
];

function PickerFade({ children, pickerKey }: { children: React.ReactNode; pickerKey: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(false);
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [pickerKey]);
  return (
    <div
      className={`transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100" : "opacity-0 scale-[0.98]"
        }`}
    >
      {children}
    </div>
  );
}

function CustomDatePicker({
  selected,
  onSelect,
}: {
  selected: Date | null;
  onSelect: (d: Date) => void;
}) {
  const [viewMonth, setViewMonth] = useState(() => selected ?? new Date());
  const [mode, setMode] = useState<"days" | "months" | "years">("days");
  const [yearRangeStart, setYearRangeStart] = useState(() => {
    const base = (selected ?? new Date()).getFullYear();
    return base - 5;
  });

  const today = startOfDay(new Date());
  const selectedYear = selected?.getFullYear();
  const selectedMonthIdx = selected?.getMonth();
  const todayYear = today.getFullYear();
  const todayMonthIdx = today.getMonth();

  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const viewYear = viewMonth.getFullYear();
  const years = Array.from({ length: 12 }, (_, i) => yearRangeStart + i);

  const openMonths = () => {
    setYearRangeStart(viewYear - 5);
    setMode("months");
  };
  const openYears = () => {
    setYearRangeStart(viewYear - 5);
    setMode("years");
  };

  const goPrev = () => {
    if (mode === "days") setViewMonth((m) => subMonths(m, 1));
    else if (mode === "years") setYearRangeStart((s) => s - 12);
  };
  const goNext = () => {
    if (mode === "days") setViewMonth((m) => addMonths(m, 1));
    else if (mode === "years") setYearRangeStart((s) => s + 12);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={goPrev}
          className={`w-8 h-8 flex items-center justify-center rounded-lg text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] transition-colors ${mode === "months" ? "invisible" : ""
            }`}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {mode === "days" && (
          <button
            type="button"
            onClick={openMonths}
            className="text-sm font-semibold text-[var(--text)] capitalize px-2 py-1 rounded-lg hover:bg-[var(--surface-hover)] active:scale-95 transition-all"
          >
            {format(viewMonth, "MMMM yyyy", { locale: vi })}
          </button>
        )}
        {mode === "months" && (
          <button
            type="button"
            onClick={openYears}
            className="text-sm font-semibold text-[var(--text)] px-2 py-1 rounded-lg hover:bg-[var(--surface-hover)] active:scale-95 transition-all"
          >
            {viewYear}
          </button>
        )}
        {mode === "years" && (
          <p className="text-sm font-semibold text-[var(--text)]">
            {years[0]} - {years[years.length - 1]}
          </p>
        )}

        <button
          type="button"
          onClick={goNext}
          className={`w-8 h-8 flex items-center justify-center rounded-lg text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] transition-colors ${mode === "months" ? "invisible" : ""
            }`}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {mode === "days" && (
        <PickerFade pickerKey={`days-${format(viewMonth, "yyyy-MM")}`}>
          <div className="grid grid-cols-7 gap-1 mb-1">
            {WEEKDAYS_VI.map((w) => (
              <div key={w} className="text-center text-[11px] font-semibold text-[var(--text-faint)] py-1">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const inMonth = isSameMonth(d, viewMonth);
              const isSelected = selected && isSameDay(d, selected);
              const isTodayDay = isSameDay(d, today);
              const isPast = isBefore(d, today) && !isTodayDay;
              return (
                <button
                  type="button"
                  key={d.toISOString()}
                  onClick={() => onSelect(d)}
                  className={`h-9 rounded-lg text-sm font-medium transition-colors flex items-center justify-center
                      ${!inMonth || isPast ? "text-[var(--text-faint)]" : "text-[var(--text)]"}
                      ${isSelected ? "bg-blue-600 text-white hover:bg-blue-600" : "hover:bg-[var(--surface-hover)]"}
                      ${isTodayDay && !isSelected ? "border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] text-[var(--primary)] font-semibold" : ""}
                    `}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
        </PickerFade>
      )}

      {mode === "months" && (
        <PickerFade pickerKey={`months-${viewYear}`}>
          <div className="grid grid-cols-3 gap-2">
            {MONTHS_VI.map((label, idx) => {
              const isSelectedMonth = selectedYear === viewYear && selectedMonthIdx === idx;
              const isTodayMonth = todayYear === viewYear && todayMonthIdx === idx;
              return (
                <button
                  type="button"
                  key={label}
                  onClick={() => {
                    setViewMonth(new Date(viewYear, idx, 1));
                    setMode("days");
                  }}
                  className={`py-2.5 rounded-lg text-sm font-medium transition-colors
                      ${isSelectedMonth ? "bg-blue-600 text-white" : "text-[var(--text)] hover:bg-[var(--surface-hover)]"}
                      ${isTodayMonth && !isSelectedMonth ? "border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] text-[var(--primary)] font-semibold" : ""}
                    `}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </PickerFade>
      )}

      {mode === "years" && (
        <PickerFade pickerKey={`years-${yearRangeStart}`}>
          <div className="grid grid-cols-3 gap-2">
            {years.map((y) => {
              const isSelectedYear = y === selectedYear;
              const isTodayYear = y === todayYear;
              return (
                <button
                  type="button"
                  key={y}
                  onClick={() => {
                    setViewMonth(new Date(y, viewMonth.getMonth(), 1));
                    setMode("months");
                  }}
                  className={`py-2.5 rounded-lg text-sm font-medium transition-colors
                      ${isSelectedYear ? "bg-blue-600 text-white" : "text-[var(--text)] hover:bg-[var(--surface-hover)]"}
                      ${isTodayYear && !isSelectedYear ? "border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] text-[var(--primary)] font-semibold" : ""}
                    `}
                >
                  {y}
                </button>
              );
            })}
          </div>
        </PickerFade>
      )}
    </div>
  );
}

function EditMatchModal({
  initialValue,
  initialCourt,
  dateLocked = false,
  onClose,
  onSave,
}: {
  initialValue?: string | null;
  initialCourt?: number | null;
  dateLocked?: boolean;
  onClose: () => void;
  onSave: (value: string, courtNumber: number | null) => Promise<void>;
}) {
  const { visible, handleClose } = useModalTransition(onClose);

  const initialDate = initialValue ? new Date(initialValue) : null;

  const [selectedDay, setSelectedDay] = useState<Date | null>(initialDate);
  const [hour, setHour] = useState<string>(initialDate ? String(initialDate.getHours()) : "18");
  const [minute, setMinute] = useState<string>(initialDate ? String(initialDate.getMinutes()) : "0");
  const [courtNumber, setCourtNumber] = useState<string>(
    initialCourt != null ? String(initialCourt) : "",
  );
  const [saving, setSaving] = useState(false);

  const handleQuickPick = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    setSelectedDay(d);
  };

  const handleSave = async () => {
    if (!selectedDay) {
      toast.error("Vui lòng chọn ngày thi đấu");
      return;
    }
    const result = new Date(selectedDay);
    result.setHours(Number(hour), Number(minute), 0, 0);

    const trimmed = courtNumber.trim();
    let court: number | null = null;
    if (trimmed) {
      const parsed = Number(trimmed);
      if (!Number.isInteger(parsed) || parsed < 1) {
        toast.error("Số sân không hợp lệ");
        return;
      }
      court = parsed;
    }

    setSaving(true);
    try {
      await onSave(result.toISOString(), court);
      handleClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[230] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"}`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
          <h3 className="font-bold text-[var(--text)]">Sửa trận đấu</h3>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)]"
          >
            ✕
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
              Số sân thi đấu
            </label>
            <input
              type="number"
              min={1}
              className="input-field"
              placeholder="Ví dụ: 1"
              value={courtNumber}
              onChange={(e) => setCourtNumber(e.target.value)}
            />
          </div>

          {dateLocked && (
            <p className="text-xs text-[var(--warning)] bg-[var(--warning-soft)] border border-[color-mix(in_srgb,var(--warning)_30%,transparent)] rounded-xl px-3 py-2.5 leading-relaxed">
              ⚠️ Trận đấu đã bắt đầu thi đấu nên không thể đổi ngày/giờ. Chỉ có thể cập nhật số sân.
            </p>
          )}

          <div
            className={`space-y-4 transition-opacity ${dateLocked ? "opacity-50 pointer-events-none select-none" : ""}`}
            aria-disabled={dateLocked}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleQuickPick(0)}
                className="flex-1 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors"
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => handleQuickPick(1)}
                className="flex-1 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors"
              >
                Ngày mai
              </button>
            </div>

            <CustomDatePicker selected={selectedDay} onSelect={setSelectedDay} />

            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
                Giờ thi đấu
              </label>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <CustomSelect value={hour} onChange={setHour} options={HOUR_OPTIONS} />
                </div>
                <span className="text-[var(--text-faint)] font-semibold">:</span>
                <div className="flex-1">
                  <CustomSelect value={minute} onChange={setMinute} options={MINUTE_OPTIONS} />
                </div>
              </div>
            </div>

            {selectedDay && (
              <p className="text-xs text-[var(--text-faint)] text-center">
                Đã chọn:{" "}
                <span className="font-semibold text-[var(--text)]">
                  {format(selectedDay, "EEEE, dd/MM/yyyy", { locale: vi })} lúc{" "}
                  {hour.padStart(2, "0")}:{minute.padStart(2, "0")}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--border)]">
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
          >
            Huỷ
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !selectedDay}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {saving ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </div>
    </div>
  );
}


function SetScheduleModal({
  title,
  description,
  initialValue,
  onClose,
  onSave,
}: {
  title: string;
  description?: string;
  initialValue?: string | null;
  onClose: () => void;
  onSave: (value: string) => Promise<void>;
}) {
  const { visible, handleClose } = useModalTransition(onClose);

  const initialDate = initialValue ? new Date(initialValue) : null;

  const [selectedDay, setSelectedDay] = useState<Date | null>(initialDate);
  const [hour, setHour] = useState<string>(initialDate ? String(initialDate.getHours()) : "18");
  const [minute, setMinute] = useState<string>(initialDate ? String(initialDate.getMinutes()) : "0");
  const [saving, setSaving] = useState(false);

  const handleQuickPick = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    setSelectedDay(d);
  };

  const handleSave = async () => {
    if (!selectedDay) {
      toast.error("Vui lòng chọn ngày thi đấu");
      return;
    }
    const result = new Date(selectedDay);
    result.setHours(Number(hour), Number(minute), 0, 0);
    setSaving(true);
    try {
      await onSave(result.toISOString());
      handleClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[230] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"}`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
          <h3 className="font-bold text-[var(--text)]">{title}</h3>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)]"
          >
            ✕
          </button>
        </div>

        <div className="p-5 space-y-4">
          {description && (
            <p className="text-xs text-[var(--warning)] bg-[var(--warning-soft)] border border-[color-mix(in_srgb,var(--warning)_30%,transparent)] rounded-xl px-3 py-2.5 leading-relaxed">
              ⚠️ {description}
            </p>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleQuickPick(0)}
              className="flex-1 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors"
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => handleQuickPick(1)}
              className="flex-1 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors"
            >
              Ngày mai
            </button>
          </div>

          <CustomDatePicker selected={selectedDay} onSelect={setSelectedDay} />

          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
              Giờ thi đấu
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <CustomSelect value={hour} onChange={setHour} options={HOUR_OPTIONS} />
              </div>
              <span className="text-[var(--text-faint)] font-semibold">:</span>
              <div className="flex-1">
                <CustomSelect value={minute} onChange={setMinute} options={MINUTE_OPTIONS} />
              </div>
            </div>
          </div>

          {selectedDay && (
            <p className="text-xs text-[var(--text-faint)] text-center">
              Đã chọn:{" "}
              <span className="font-semibold text-[var(--text)]">
                {format(selectedDay, "EEEE, dd/MM/yyyy", { locale: vi })} lúc{" "}
                {hour.padStart(2, "0")}:{minute.padStart(2, "0")}
              </span>
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--border)]">
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
          >
            Huỷ
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !selectedDay}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {saving ? "Đang lưu..." : "Lưu giờ thi đấu"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmGuestPaymentMethodModal({
  submitting,
  onSelect,
  onClose,
}: {
  submitting: boolean;
  onSelect: (method: "transfer" | "cash") => void;
  onClose: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onClose);

  return (
    <div
      className={`fixed inset-0 z-[210] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"
        }`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"
          }`}
      >
        <div className="px-5 py-4 border-b border-[var(--border)]">
          <h3 className="font-bold text-[var(--text)]">Chọn phương thức thanh toán</h3>
          <p className="text-xs text-[var(--text-faint)] mt-1">Khách đã thanh toán bằng hình thức nào?</p>
        </div>
        <div className="p-5 grid grid-cols-2 gap-3">
          <button
            disabled={submitting}
            onClick={() => onSelect("transfer")}
            className="px-4 py-3 rounded-xl border border-[var(--border)] hover:border-[color-mix(in_srgb,var(--primary)_30%,transparent)] hover:bg-[var(--primary-soft)] text-sm font-semibold text-[var(--text)] disabled:opacity-50 transition-colors"
          >
            Chuyển khoản
          </button>
          <button
            disabled={submitting}
            onClick={() => onSelect("cash")}
            className="px-4 py-3 rounded-xl border border-[var(--border)] hover:border-[color-mix(in_srgb,var(--success)_30%,transparent)] hover:bg-[var(--success-soft)] text-sm font-semibold text-[var(--text)] disabled:opacity-50 transition-colors"
          >
            Tiền mặt
          </button>
        </div>
        <div className="flex justify-end px-5 py-3 border-t border-[var(--border)]">
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
          >
            Huỷ
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDeleteRegistrationModal({
  isInTeam,
  onConfirm,
  onCancel,
}: {
  isInTeam: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const handleCancel = () => {
    setVisible(false);
    setTimeout(onCancel, 200);
  };

  const handleConfirm = () => {
    setVisible(false);
    setTimeout(onConfirm, 200);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center px-4 transition-opacity"
      style={{
        background: "var(--overlay)",
        opacity: visible ? 1 : 0,
        transitionDuration: "200ms",
      }}
      onClick={(e) => e.target === e.currentTarget && handleCancel()}
    >
      <div
        className="w-full max-w-xs bg-[var(--surface)] rounded-2xl overflow-hidden transition-transform"
        style={{
          transform: visible ? "scale(1)" : "scale(0.92)",
          transitionDuration: "200ms",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col items-center text-center px-5 pt-6 pb-5">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${isInTeam ? "bg-[var(--warning-soft)]" : "bg-[var(--danger-soft)]"
              }`}
          >
            <AlertTriangle
              className={`w-5 h-5 ${isInTeam ? "text-[var(--warning)]" : "text-[var(--danger)]"}`}
            />
          </div>
          <p className="text-sm font-bold text-[var(--text)]">
            {isInTeam ? "VĐV đã được xếp vào đội" : "Xoá đăng ký này?"}
          </p>
          <p className="text-xs text-[var(--text-faint)] mt-1.5 leading-relaxed">
            {isInTeam
              ? "Xoá đăng ký sẽ xoá TOÀN BỘ kết quả chia đội hiện tại của giải đấu. Bạn sẽ cần chia lại đội từ đầu."
              : "Hành động này không thể hoàn tác."}
          </p>
        </div>
        <div className="flex border-t border-[var(--border)]">
          <button
            onClick={handleCancel}
            className="flex-1 py-3 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors border-r border-[var(--border)]"
          >
            Huỷ
          </button>
          <button
            onClick={handleConfirm}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${isInTeam
              ? "text-[var(--warning)] hover:bg-[var(--warning-soft)]"
              : "text-[var(--danger)] hover:bg-[var(--danger-soft)]"
              }`}
          >
            {isInTeam ? "Xoá & chia lại" : "Xoá đăng ký"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function ConfirmScheduleWarningModal({
  unscheduledCount,
  totalCount,
  confirming,
  onCancel,
  onStillSave,
}: {
  unscheduledCount: number;
  totalCount: number;
  confirming: boolean;
  onCancel: () => void;
  onStillSave: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onCancel);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[230] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"}`}
      >
        <div className="flex flex-col items-center text-center px-5 pt-6 pb-5">
          <div className="w-12 h-12 rounded-full bg-[var(--warning-soft)] flex items-center justify-center mb-3">
            <AlertTriangle className="w-5 h-5 text-[var(--warning)]" />
          </div>
          <p className="text-sm font-bold text-[var(--text)]">Còn lượt chưa đặt giờ</p>
          <p className="text-xs text-[var(--text-faint)] mt-1.5 leading-relaxed">
            Có <span className="font-semibold text-[var(--warning)]">{unscheduledCount}/{totalCount}</span> trận
            đấu chưa được đặt giờ thi đấu. Bạn vẫn có thể đặt giờ cho các trận này sau khi giải đấu đã bắt đầu.
          </p>
        </div>
        <div className="flex border-t border-[var(--border)]">
          <button
            onClick={handleClose}
            disabled={confirming}
            className="flex-1 py-3 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors border-r border-[var(--border)] disabled:opacity-50"
          >
            Đặt tiếp
          </button>
          <button
            onClick={onStillSave}
            disabled={confirming}
            className="flex-1 py-3 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors disabled:opacity-50"
          >
            {confirming ? "Đang lưu..." : "Vẫn bắt đầu"}
          </button>
        </div>
      </div>
    </div>
  );
}


function ConfirmDrawTeamsModal({
  unpaidMembers,
  drawing,
  onConfirm,
  onCancel,
}: {
  unpaidMembers: any[];
  drawing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onCancel);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[210] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"
        }`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm max-h-[85vh] overflow-hidden flex flex-col transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"
          }`}
      >
        <div className="flex flex-col items-center text-center px-5 pt-6 pb-4 flex-shrink-0">
          <div className="w-12 h-12 rounded-full bg-[var(--warning-soft)] flex items-center justify-center mb-3">
            <AlertTriangle className="w-5 h-5 text-[var(--warning)]" />
          </div>
          <p className="text-sm font-bold text-[var(--text)]">Xác nhận chia đội</p>
          <p className="text-xs text-[var(--text-faint)] mt-1.5 leading-relaxed">
            Có <span className="font-semibold text-[var(--warning)]">{unpaidMembers.length}</span> vận
            động viên <span className="font-semibold">chưa thanh toán</span> — những người
            này sẽ <span className="font-semibold">không được đưa vào chia đội</span> lần này.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 border-t border-[var(--border)] divide-y divide-[var(--border)]">
          {unpaidMembers.map((r: any) => (
            <div key={r.id} className="flex items-center gap-2.5 px-5 py-2.5">
              <img
                src={
                  r.users?.avatar_url ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(r.users?.full_name ?? r.guest_full_name ?? "?")}`
                }
                className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                alt=""
              />
              <span className="text-sm text-[var(--text)] truncate flex-1">
                {r.users?.full_name ?? r.guest_full_name ?? "—"}
              </span>
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0 ${r.role === "nam" ? "bg-[var(--primary-soft)] text-[var(--primary)]" : "bg-[var(--pink-soft)] text-[var(--pink)]"
                  }`}
              >
                {r.role === "nam" ? "Nam" : "Nữ"} {r.level ?? ""}
              </span>
            </div>
          ))}
        </div>

        <div className="flex border-t border-[var(--border)] flex-shrink-0">
          <button
            onClick={handleClose}
            disabled={drawing}
            className="flex-1 py-3 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors border-r border-[var(--border)] disabled:opacity-50"
          >
            Huỷ
          </button>
          <button
            onClick={onConfirm}
            disabled={drawing}
            className="flex-1 py-3 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors disabled:opacity-50"
          >
            Tiếp tục chia đội
          </button>
        </div>
      </div>
    </div>
  );
}


function ConfirmResetLineupModal({
  isOngoing,
  resetting,
  onConfirm,
  onCancel,
}: {
  isOngoing: boolean;
  resetting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onCancel);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[260] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"}`}
      >
        <div className="flex flex-col items-center text-center px-5 pt-6 pb-5">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${isOngoing ? "bg-[var(--warning-soft)]" : "bg-[var(--danger-soft)]"}`}>
            <AlertTriangle className={`w-5 h-5 ${isOngoing ? "text-[var(--warning)]" : "text-[var(--danger)]"}`} />
          </div>
          <p className="text-sm font-bold text-[var(--text)]">
            {isOngoing ? "Trận đấu đang diễn ra" : "Đặt lại đội hình?"}
          </p>
          <p className="text-xs text-[var(--text-faint)] mt-1.5 leading-relaxed">
            {isOngoing
              ? "Xoá đội hình đã ghép có thể ảnh hưởng đến trận đang thi đấu, trận sẽ được đưa về trạng thái Chưa thi đấu. Bạn có chắc muốn tiếp tục?"
              : "Xoá toàn bộ đội hình đã ghép của trận này? Bạn sẽ cần ghép lại từ đầu."}
          </p>
        </div>
        <div className="flex border-t border-[var(--border)]">
          <button
            onClick={handleClose}
            disabled={resetting}
            className="flex-1 py-3 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors border-r border-[var(--border)] disabled:opacity-50"
          >
            Huỷ
          </button>
          <button
            onClick={onConfirm}
            disabled={resetting}
            className={`flex-1 py-3 text-sm font-semibold transition-colors disabled:opacity-50 ${isOngoing ? "text-[var(--warning)] hover:bg-[var(--warning-soft)]" : "text-[var(--danger)] hover:bg-[var(--danger-soft)]"}`}
          >
            {resetting ? "Đang đặt lại..." : "Đặt lại đội hình"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmResetResultsModal({
  resetting,
  onConfirm,
  onCancel,
}: {
  resetting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onCancel);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[210] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"}`}
      >
        <div className="flex flex-col items-center text-center px-5 pt-6 pb-5">
          <div className="w-12 h-12 rounded-full bg-[var(--danger-soft)] flex items-center justify-center mb-3">
            <AlertTriangle className="w-5 h-5 text-[var(--danger)]" />
          </div>
          <p className="text-sm font-bold text-[var(--text)]">Xoá toàn bộ kết quả thi đấu?</p>
          <p className="text-xs text-[var(--text-faint)] mt-1.5 leading-relaxed">
            Toàn bộ tỉ số, lượt đấu, giờ và sân thi đấu sẽ bị xoá vĩnh viễn. Giải đấu sẽ quay lại trạng thái chưa bắt đầu — danh sách đội hiện tại vẫn được giữ nguyên. Hành động này không thể hoàn tác.
          </p>
        </div>
        <div className="flex border-t border-[var(--border)]">
          <button
            onClick={handleClose}
            disabled={resetting}
            className="flex-1 py-3 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors border-r border-[var(--border)] disabled:opacity-50"
          >
            Huỷ
          </button>
          <button
            onClick={onConfirm}
            disabled={resetting}
            className="flex-1 py-3 text-sm font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors disabled:opacity-50"
          >
            {resetting ? "Đang xoá..." : "Xoá kết quả"}
          </button>
        </div>
      </div>
    </div>
  );
}


function ConfirmResetPlayoffModal({
  resetting,
  onConfirm,
  onCancel,
}: {
  resetting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onCancel);

  return (
    <div
      className={`fixed inset-0 z-[270] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"}`}>
        <div className="flex flex-col items-center text-center px-5 pt-6 pb-5">
          <div className="w-12 h-12 rounded-full bg-[var(--warning-soft)] flex items-center justify-center mb-3">
            <AlertTriangle className="w-5 h-5 text-[var(--warning)]" />
          </div>
          <p className="text-sm font-bold text-[var(--text)]">Kết quả này làm thay đổi BXH</p>
          <p className="text-xs text-[var(--text-faint)] mt-1.5 leading-relaxed">
            Thay đổi này ảnh hưởng đến các đội tranh hạng Nhất - Nhì / Ba - Tư. Nếu tiếp tục,
            toàn bộ kết quả các trận tranh hạng sẽ bị xoá và giải đấu được mở lại. Bạn cần bấm
            kết thúc ở vòng tròn để chọn lại: tiếp tục tranh hạng với các đội mới hoặc kết thúc luôn.
          </p>
        </div>
        <div className="flex border-t border-[var(--border)]">
          <button onClick={handleClose} disabled={resetting} className="flex-1 py-3 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] border-r border-[var(--border)] disabled:opacity-50">
            Huỷ
          </button>
          <button onClick={onConfirm} disabled={resetting} className="flex-1 py-3 text-sm font-semibold text-[var(--warning)] hover:bg-[var(--warning-soft)] disabled:opacity-50">
            {resetting ? "Đang xử lý..." : "Lưu & xoá tranh hạng"}
          </button>
        </div>
      </div>
    </div>
  );
}

function StartTournamentModal({
  onClose,
  onSelectRoundRobin,
}: {
  onClose: () => void;
  onSelectRoundRobin: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onClose);

  return (
    <div
      className={`fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"
        }`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-md transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"
          }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
          <h3 className="font-bold text-[var(--text)]">Chọn thể thức thi đấu</h3>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)]"
          >
            ✕
          </button>
        </div>
        <div className="p-5 space-y-3">
          <button
            onClick={() => onSelectRoundRobin()}
            className="w-full text-left p-4 rounded-xl border-2 border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors"
          >
            <p className="font-semibold text-[var(--text)]">Vòng tròn</p>
            <p className="text-xs text-[var(--text-faint)] mt-1">
              Các đội lần lượt gặp nhau, mỗi đội thi đấu với tất cả các đội còn lại.
            </p>
          </button>
          <div className="w-full text-left p-4 rounded-xl border-2 border-[var(--border)] bg-[var(--surface-muted)] opacity-60 cursor-not-allowed relative">
            <span className="absolute top-3 right-3 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--warning-soft)] text-[var(--warning)]">
              Sắp ra mắt
            </span>
            <p className="font-semibold text-[var(--text-muted)]">Chia bảng</p>
            <p className="text-xs text-[var(--text-faint)] mt-1">
              Chia các đội thành nhiều bảng đấu vòng tròn nhỏ.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function AnimatedCheckbox({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-checked={checked}
      role="checkbox"
      className={`relative w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0
          transition-all duration-200 ease-out active:scale-75
          ${checked
          ? "bg-blue-600 border-blue-600 scale-100"
          : "bg-[var(--surface)] border-[var(--border-strong)] hover:border-[var(--primary)] scale-100"
        }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`w-3.5 h-3.5 transition-all duration-200 ease-out ${checked ? "scale-100 opacity-100" : "scale-50 opacity-0"
          }`}
      >
        <path
          d="M5 13l4 4L19 7"
          stroke="white"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={20}
          strokeDashoffset={checked ? 0 : 20}
          style={{ transition: "stroke-dashoffset 0.25s ease-out 0.05s" }}
        />
      </svg>
    </button>
  );
}

function AnimatedCourtsCount({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(value);
  const [pulsing, setPulsing] = useState(false);
  const prevRef = useRef(value);

  useEffect(() => {
    if (prevRef.current === value) return;
    prevRef.current = value;
    setPulsing(true);
    const t = setTimeout(() => setPulsing(false), 280);
    setDisplayValue(value);
    return () => clearTimeout(t);
  }, [value]);

  return (
    <div
      className={`w-12 h-12 rounded-xl bg-[var(--surface)] flex items-center justify-center text-xl font-bold text-[var(--success)] shadow-sm flex-shrink-0 transition-transform duration-200 ease-out ${pulsing ? "scale-125" : "scale-100"
        }`}
    >
      {displayValue}
    </div>
  );
}

function RoundRobinSetupScreen({
  activity,
  teamsCount,
  matchContents,
  saving,
  mode,
  onBack,
  onCreateSchedule,
}: {
  activity: any;
  teamsCount: number;
  matchContents: { id?: string; label: string }[];
  saving: boolean;
  mode: "create" | "edit";
  onBack: () => void;
  onCreateSchedule: (matchContents: { id: string; label: string }[]) => void;
}) {
  const courtsCount = matchContents.length;

  const [items, setItems] = useState<{ id: string; label: string; checked: boolean }[]>(() =>
    matchContents.map((c) => ({ id: c.id ?? genId(), label: c.label, checked: true })),
  );

  const activeCount = items.filter((it) => it.checked).length;

  const toggleChecked = (id: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, checked: !it.checked } : it)),
    );
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: genId(), label: MATCH_CONTENT_OPTIONS[0].value, checked: true },
    ]);
  };

  const updateItem = (id: string, label: string) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, label } : it)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleSubmit = () => {
    const kept = items.filter((it) => it.checked).map(({ id, label }) => ({ id, label }));
    onCreateSchedule(kept);
  };

  return (
    <div className="fixed inset-0 z-[220] bg-[var(--surface)] flex flex-col">
      <div
        className="flex-shrink-0 flex items-center gap-3 px-4 sm:px-6 pb-4 border-b border-[var(--border)]"
        style={{ paddingTop: "max(calc(env(safe-area-inset-top) + 1rem), 1.5rem)" }}
      >
        <BackButton onClick={onBack} variant="icon" />
        <div>
          <h2 className="text-lg font-bold text-[var(--text)] leading-tight">Thiết lập vòng tròn</h2>
          <p className="text-xs text-[var(--text-faint)] mt-0.5">Cấu hình lịch thi đấu trước khi tạo</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4 max-w-xl mx-auto w-full">
        <div className="bg-[var(--surface-muted)] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-[var(--text-muted)]">Tên giải đấu</span>
            <span className="font-semibold text-[var(--text)] text-right truncate max-w-[60%]">
              {activity?.title}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-[var(--text-muted)]">Số đội tham dự</span>
            <span className="font-semibold text-[var(--text)]">{teamsCount} đội</span>
          </div>
        </div>

        <div className="bg-[var(--success-soft)] border border-[color-mix(in_srgb,var(--success)_30%,transparent)] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-[var(--success)]">Số sân thi đấu</p>
            <p className="text-xs text-[var(--success)] mt-0.5 leading-relaxed">
              Tự động tính theo số nội dung thi đấu đang được chọn bên dưới
            </p>
          </div>
          <AnimatedCourtsCount value={activeCount} />
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
            Nội dung thi đấu
          </label>
          <p className="text-xs text-[var(--text-faint)] mb-2 leading-relaxed">
            Nội dung đang tick là đang áp dụng. Bỏ tick để đánh dấu xoá — thay đổi chỉ có hiệu lực khi bạn bấm {mode === "edit" ? "Lưu" : "Tạo lịch thi đấu"}.
          </p>

          {items.length === 0 && (
            <p className="text-xs text-[var(--warning)] bg-[var(--warning-soft)] border border-[color-mix(in_srgb,var(--warning)_30%,transparent)] rounded-xl px-3 py-2.5 leading-relaxed mb-2">
              ⚠️ Chưa có nội dung thi đấu nào. Vui lòng thêm ít nhất 1 nội dung trước khi tiếp tục.
            </p>
          )}

          <div className="space-y-2">
            {items.map((item) => {
              const color = MATCH_CONTENT_COLOR[item.label] ?? "#1c3d5a";
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-3 rounded-xl border p-3 transition-all duration-300 ease-out ${item.checked
                    ? "border-[var(--border)] bg-[var(--surface)]"
                    : "border-[var(--border)] bg-[var(--surface-muted)]"
                    }`}
                >
                  <AnimatedCheckbox
                    checked={item.checked}
                    onChange={() => toggleChecked(item.id)}
                  />
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white text-xs font-bold transition-all duration-300 ease-out"
                    style={{
                      background: color,
                      opacity: item.checked ? 1 : 0.45,
                      transform: item.checked ? "scale(1)" : "scale(0.92)",
                    }}
                  >
                    {item.label.slice(0, 1)}
                  </div>
                  <div
                    className={`flex-1 min-w-0 transition-all duration-300 ease-out ${item.checked ? "opacity-100" : "opacity-45"
                      }`}
                    style={{ textDecoration: item.checked ? "none" : "line-through" }}
                  >
                    <CustomSelect
                      value={item.label}
                      onChange={(v) => updateItem(item.id, v)}
                      options={MATCH_CONTENT_OPTIONS}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="p-1.5 text-[var(--text-faint)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] rounded-lg flex-shrink-0 transition-colors"
                    title="Xoá hẳn khỏi danh sách"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addItem}
            className="mt-3 w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-dashed border-[var(--border-strong)] text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:border-gray-400"
          >
            <Plus className="w-4 h-4" /> Thêm nội dung
          </button>
        </div>
      </div>

      <div
        className="flex-shrink-0 px-4 sm:px-6 pt-4 border-t border-[var(--border)] max-w-xl mx-auto w-full"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" }}
      >
        <button
          onClick={handleSubmit}
          disabled={saving || activeCount < 1}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold shadow-sm shadow-blue-200 disabled:opacity-50 transition-colors"
        >
          {mode === "edit"
            ? (saving ? "Đang lưu..." : "Lưu")
            : (saving ? "Đang tạo lịch..." : "Tạo lịch thi đấu")}
        </button>
      </div>
    </div>
  );
}

const TEAM_BADGE_COLORS = [
  "#2563eb", // blue
  "#dc2626", // red
  "#059669", // emerald
  "#d97706", // amber
  "#7c3aed", // violet
  "#db2777", // pink
  "#0891b2", // cyan
  "#65a30d", // lime
  "#ea580c", // orange
  "#4f46e5", // indigo
];

function TeamBadge({ index }: { index: number | undefined }) {
  if (index === undefined) {
    return (
      <span className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-[var(--text-muted)] bg-[var(--border-strong)] flex-shrink-0">
        ?
      </span>
    );
  }
  return (
    <span
      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
      style={{ background: TEAM_BADGE_COLORS[index % TEAM_BADGE_COLORS.length] }}
    >
      {index + 1}
    </span>
  );
}


type ConnectorSegment = {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: "stub" | "bar" | "bridge";
  color: string;
  dashed: boolean;
  label?: string;
  curveBias?: number;
  labelDY?: number;
  labelMaxX?: number;
};

type ConnectorPoint = { key: string; x: number; y: number; color: string };

function buildGroupLines(
  team1Ids: string[],
  team2Ids: string[],
  getPoint: (id: string, side: "left" | "right") => { x: number; y: number } | null,
  opts: {
    keyPrefix: string;
    color: string;
    dashed: boolean;
    label?: string;
    inset?: number;
    curveBias?: number;
    labelDY?: number;
    labelMaxX?: number;
    team1Side?: "left" | "right";
    team2Side?: "left" | "right";
    team1Direction?: 1 | -1;
    team2Direction?: 1 | -1;
  },
): { segments: ConnectorSegment[]; points: ConnectorPoint[] } {
  const segments: ConnectorSegment[] = [];
  const points: ConnectorPoint[] = [];

  const team1Side = opts.team1Side ?? "right";
  const team2Side = opts.team2Side ?? "left";
  const team1Direction = opts.team1Direction ?? 1;
  const team2Direction = opts.team2Direction ?? -1;

  const p1 = team1Ids
    .map((id) => ({ id, pt: getPoint(id, team1Side) }))
    .filter((x) => x.pt) as { id: string; pt: { x: number; y: number } }[];
  const p2 = team2Ids
    .map((id) => ({ id, pt: getPoint(id, team2Side) }))
    .filter((x) => x.pt) as { id: string; pt: { x: number; y: number } }[];

  p1.forEach(({ id, pt }) =>
    points.push({ key: `${opts.keyPrefix}-p1-${id}`, x: pt.x, y: pt.y, color: opts.color }),
  );
  p2.forEach(({ id, pt }) =>
    points.push({ key: `${opts.keyPrefix}-p2-${id}`, x: pt.x, y: pt.y, color: opts.color }),
  );

  if (p1.length === 0 && p2.length === 0) return { segments, points };

  const inset = opts.inset ?? 22;

  const buildSide = (pts: { x: number; y: number }[], direction: 1 | -1, sidePrefix: string) => {
    if (pts.length === 0) return null;

    const barX = pts[0].x + direction * inset;
    const ys = pts.map((p) => p.y);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const midY = (minY + maxY) / 2;

    pts.forEach((pt, i) => {
      segments.push({
        key: `${opts.keyPrefix}-${sidePrefix}-stub-${i}`,
        x1: pt.x, y1: pt.y, x2: barX, y2: pt.y,
        kind: "stub", color: opts.color, dashed: opts.dashed,
      });
    });

    if (pts.length > 1) {
      segments.push({
        key: `${opts.keyPrefix}-${sidePrefix}-bar`,
        x1: barX, y1: minY, x2: barX, y2: maxY,
        kind: "bar", color: opts.color, dashed: opts.dashed,
      });
    }

    return { barX, midY };
  };

  const side1 = buildSide(p1.map((x) => x.pt), team1Direction, "t1");
  const side2 = buildSide(p2.map((x) => x.pt), team2Direction, "t2");

  if (side1 && side2) {
    segments.push({
      key: `${opts.keyPrefix}-bridge`,
      x1: side1.barX, y1: side1.midY, x2: side2.barX, y2: side2.midY,
      kind: "bridge", color: opts.color, dashed: opts.dashed,
      label: opts.label,
      curveBias: opts.curveBias ?? 0,
      labelDY: opts.labelDY ?? 0,
      labelMaxX: opts.labelMaxX,
    });
  }

  return { segments, points };
}

function ConnectorSegmentLine({ segment }: { segment: ConnectorSegment }) {
  if (segment.kind === "stub") {
    return (
      <line
        x1={segment.x1} y1={segment.y1} x2={segment.x2} y2={segment.y2}
        stroke={segment.color}
        strokeWidth={2}
        strokeDasharray={segment.dashed ? "4 4" : undefined}
        strokeLinecap="round"
        opacity={0.9}
      />
    );
  }

  if (segment.kind === "bar") {
    return (
      <line
        x1={segment.x1} y1={segment.y1} x2={segment.x2} y2={segment.y2}
        stroke={segment.color}
        strokeWidth={3}
        strokeDasharray={segment.dashed ? "6 4" : undefined}
        strokeLinecap="round"
      />
    );
  }

  // bridge — nối 2 thanh dọc của 2 đội, dùng đường cong nhẹ + nhãn nội dung
  const dx = segment.x2 - segment.x1;
  const bias = (segment.curveBias ?? 0) * Math.min(24, Math.abs(dx) * 0.3);
  const midX = (segment.x1 + segment.x2) / 2 + bias;
  const path = `M ${segment.x1} ${segment.y1} C ${midX} ${segment.y1}, ${midX} ${segment.y2}, ${segment.x2} ${segment.y2}`;

  const rawLabelY = (segment.y1 + segment.y2) / 2 + (segment.labelDY ?? 0);

  // Ước lượng chiều rộng badge — ký tự có dấu tiếng Việt rộng hơn Latin thường
  const charWidth = 7.2;
  const paddingX = 8;
  const rectHalfWidth = segment.label ? (segment.label.length * charWidth) / 2 + paddingX : 0;

  let labelX = midX;
  if (segment.labelMaxX != null && segment.label) {
    const minAllowed = rectHalfWidth + 6;
    const maxAllowed = segment.labelMaxX - rectHalfWidth - 6;
    labelX = Math.min(Math.max(midX, minAllowed), Math.max(minAllowed, maxAllowed));
  }

  return (
    <g>
      <path d={path} fill="none" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" />
      <path
        d={path}
        fill="none"
        stroke={segment.color}
        strokeWidth={2.5}
        strokeDasharray={segment.dashed ? "6 5" : undefined}
        strokeLinecap="round"
      />
      {segment.label && (
        <g transform={`translate(${labelX}, ${rawLabelY})`}>
          <rect
            x={-rectHalfWidth}
            y={-9}
            width={rectHalfWidth * 2}
            height={18}
            rx={9}
            fill={segment.color}
          />
          <text
            x={0}
            y={4}
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            fill="#ffffff"
          >
            {segment.label}
          </text>
        </g>
      )}
    </g>
  );
}

function TeamListRenameScreen({
  teams,
  onBack,
  onRenameTeam,
  onContinue,
  continuing,
  mode = "create",
}: {
  teams: any[];
  onBack: () => void;
  onRenameTeam: (teamId: string, name: string) => Promise<void>;
  onContinue: () => void;
  continuing: boolean;
  mode?: "create" | "edit";
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  const startEdit = (team: any) => {
    setEditingId(team.id);
    setEditValue(team.name);
  };

  const saveEdit = async (teamId: string) => {
    if (!editValue.trim()) {
      toast.error("Tên đội không được để trống");
      return;
    }
    setSavingId(teamId);
    try {
      await onRenameTeam(teamId, editValue.trim());
      setEditingId(null);
    } catch {
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[220] bg-[var(--surface)] flex flex-col">
      <div
        className="flex-shrink-0 flex items-center gap-3 px-4 sm:px-6 pb-4 border-b border-[var(--border)]"
        style={{ paddingTop: "max(calc(env(safe-area-inset-top) + 1rem), 1.5rem)" }}
      >
        <BackButton onClick={onBack} variant="icon" />
        <h2 className="text-lg font-bold text-[var(--text)]">Danh sách đội</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 max-w-xl mx-auto w-full space-y-2.5">
        <p className="text-xs text-[var(--text-faint)] mb-2">
          Bạn có thể đổi tên các đội trước khi tạo lịch thi đấu chính thức.
        </p>
        {teams.map((t, idx) => (
          <div
            key={t.id}
            className="flex items-center gap-2 px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm"
          >
            <TeamBadge index={idx} />
            {editingId === t.id ? (
              <>
                <input
                  autoFocus
                  className="input-field flex-1"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && saveEdit(t.id)}
                />
                <button
                  onClick={() => saveEdit(t.id)}
                  disabled={savingId === t.id}
                  className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {savingId === t.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                </button>
                <button
                  onClick={() => setEditingId(null)}
                  className="p-2 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                >
                  ✕
                </button>
              </>
            ) : (
              <>
                <span className="flex-1 font-semibold text-[var(--text)]">{t.name}</span>
                <span className="text-xs text-[var(--text-faint)]">{t.members?.length ?? 0} người</span>
                <button
                  onClick={() => startEdit(t)}
                  className="p-2 rounded-lg text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--primary)]"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      <div
        className="flex-shrink-0 px-4 sm:px-6 pt-4 border-t border-[var(--border)] max-w-xl mx-auto w-full"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" }}
      >
        <button
          onClick={onContinue}
          disabled={continuing}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
        >
          {mode === "edit"
            ? (continuing ? "Đang lưu..." : "Lưu")
            : (continuing ? "Đang chuyển trang..." : "Tiếp tục")}
        </button>
      </div>
    </div>
  );
}

function getMatchStatus(m: any): "completed" | "ongoing" | "pending" {
  if (m.status === "completed") return "completed";
  if (m.status === "ongoing") return "ongoing";
  return "pending";
}

function roundStats(matches: any[]) {
  const total = matches.length;
  const completed = matches.filter((m: any) => m.status === "completed").length;
  const ongoing = matches.filter((m: any) => getMatchStatus(m) === "ongoing").length;
  return { total, completed, ongoing };
}


function ScheduleScreen({
  activityId,
  teams,
  matchContents,
  playoffRoundNumber,
  onBack,
  onEditInfo,
  onEditTeamList,
  tournamentStarted,
  ended,
  confirming,
  onConfirmSchedule,
  onEnded,
  autoOpenStandings,
  onOpenPlayoff,
  onPlayoffReset,
}: {
  activityId: string;
  teams: any[];
  matchContents: { id: string; label: string }[];
  playoffRoundNumber: number | null;
  onBack: () => void;
  onEditInfo: () => void;
  onEditTeamList: () => void;
  tournamentStarted: boolean;
  ended: boolean;
  confirming: boolean;
  onConfirmSchedule: () => void;
  onEnded: () => Promise<void>;
  autoOpenStandings?: boolean;
  onOpenPlayoff: () => void;
  onPlayoffReset: () => Promise<void>;
}) {
  const [tab, setTab] = useState<"all" | "pending" | "round_robin" | "playoff">("all");

  const [rounds, setRounds] = useState<any[]>([]);
  const [adjustments, setAdjustments] = useState<any[]>([]);

  const mainRounds = useMemo(
    () =>
      playoffRoundNumber
        ? rounds.filter((r) => r.round_number !== playoffRoundNumber)
        : rounds,
    [rounds, playoffRoundNumber],
  );

  const playoffRound = useMemo(
    () =>
      playoffRoundNumber
        ? rounds.find((r) => r.round_number === playoffRoundNumber) ?? null
        : null,
    [rounds, playoffRoundNumber],
  );

  const playoffMatches = useMemo(
    () => playoffRoundNumber ? getPlayoffMatches(rounds, playoffRoundNumber, teams, adjustments) : [],
    [rounds, playoffRoundNumber, teams, adjustments],
  );

  const isMatchReady = (m: any) => {
    if (!matchContents.length) return true;
    const matched: string[] = m.lineup_content_ids ?? [];
    return matchContents.every((c) => matched.includes(c.id));
  };

  const hasPlayoff = !!playoffRoundNumber && ended;

  const [loading, setLoading] = useState(true);
  const [scheduleModal, setScheduleModal] = useState<
    | { type: "round"; roundNumber: number; currentValue?: string | null }
    | {
      type: "match";
      matchId: string;
      currentValue?: string | null;
      currentCourt?: number | null;
      currentStatus?: "completed" | "ongoing" | "pending";
    }
    | null
  >(null);

  const [showForceScheduleModal, setShowForceScheduleModal] = useState(false);
  const [forceSaving, setForceSaving] = useState(false);

  const [roundDetail, setRoundDetail] = useState<any | null>(null);

  const [scoreEntryMatch, setScoreEntryMatch] = useState<any | null>(null);


  const [startingMatchId, setStartingMatchId] = useState<string | null>(null);

  const [resettingMatchId, setResettingMatchId] = useState<string | null>(null);

  const [confirmResetModal, setConfirmResetModal] = useState<{ matchId: string; isOngoing: boolean } | null>(null);

  const [showStandings, setShowStandings] = useState(false);
  const [endingTournament, setEndingTournament] = useState(false);

  const [membersModalMatch, setMembersModalMatch] = useState<{ matchId: string; team1: any; team2: any } | null>(null);

  const [continuingRound, setContinuingRound] = useState(false);

  const [pendingResultChange, setPendingResultChange] = useState<{
    matchId: string;
    contentScores: { content_id: string; label: string; score1: number; score2: number }[];
    team1Score: number;
    team2Score: number;
  } | null>(null);
  const [resettingPlayoff, setResettingPlayoff] = useState(false);


  useEffect(() => {
    if (autoOpenStandings) {
      setShowStandings(true);
    }
  }, [autoOpenStandings]);

  useEffect(() => {
    if (hasPlayoff) {
      setTab((prev) => (prev === "playoff" ? prev : "round_robin"));
    } else {
      setTab("all");
    }
  }, [hasPlayoff]);

  const teamById = useMemo(() => {
    const map = new Map<string, any>();
    (teams ?? []).forEach((t) => map.set(t.id, t));
    return map;
  }, [teams]);

  const openMembersModal = (m: any) => {
    setMembersModalMatch({
      matchId: m.id,
      team1: teamById.get(m.team1?.id) ?? m.team1,
      team2: teamById.get(m.team2?.id) ?? m.team2,
    });
  };

  const handleLineupsChange = (matchId: string, lineups: any[]) => {
    const contentIds = lineups.map((l: any) => l.content_id);

    setRounds((prev) =>
      prev.map((r: any) => ({
        ...r,
        matches: (r.matches ?? []).map((m: any) =>
          m.id === matchId ? { ...m, lineup_content_ids: contentIds } : m,
        ),
      })),
    );

    setRoundDetail((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        matches: (prev.matches ?? []).map((m: any) =>
          m.id === matchId ? { ...m, lineup_content_ids: contentIds } : m,
        ),
      };
    });
  };

  const teamIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    (teams ?? []).forEach((t, idx) => map.set(t.id, idx));
    return map;
  }, [teams]);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [{ data }, { data: adjData }] = await Promise.all([
        eventsAdminApi.getTournamentSchedule(activityId),
        eventsAdminApi.getPointAdjustments(activityId),
      ]);
      setRounds(data.rounds ?? []);
      setAdjustments(adjData.adjustments ?? []);
    } catch {
      toast.error("Không tải được lịch thi đấu");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleAddAdjustment = async (teamId: string, delta: number, reason: string) => {
    try {
      await eventsAdminApi.addPointAdjustment(activityId, { team_id: teamId, delta, reason });
      toast.success("Đã điều chỉnh điểm");
      await load(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Điều chỉnh điểm thất bại");
      throw err;
    }
  };

  const handleRemoveAdjustment = async (adjId: string) => {
    const adj = adjustments.find((a) => a.id === adjId);
    try {
      await eventsAdminApi.removePointAdjustment(adjId);
      if (adj) {
        const teamName = teams.find((t) => t.id === adj.team_id)?.name ?? "đội";
        toast.success(
          adj.delta < 0
            ? `Đã hoàn lại ${Math.abs(adj.delta)} điểm cho ${teamName}`
            : `Đã thu hồi ${adj.delta} điểm đã cộng cho ${teamName}`,
        );
      } else {
        toast.success("Đã xoá điều chỉnh");
      }
      await load(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Xoá điều chỉnh thất bại");
      throw err;
    }
  };

  useEffect(() => {
    load();
  }, [activityId]);

  const hasAnySchedule = useMemo(
    () => mainRounds.some((r) => (r.matches ?? []).some((m: any) => m.scheduled_at)),
    [mainRounds],
  );

  const hasAnyCompletedMatch = useMemo(
    () => mainRounds.some((r) => (r.matches ?? []).some((m: any) => m.status === "completed")),
    [mainRounds],
  );

  const allMatchesCompleted = useMemo(() => {
    const allMatches = mainRounds.flatMap((r: any) => r.matches ?? []);
    return allMatches.length > 0 && allMatches.every((m: any) => m.status === "completed");
  }, [mainRounds]);

  const displayRounds =
    tab === "pending"
      ? mainRounds
        .map((r) => ({
          ...r,
          matches: r.matches.filter((m: any) => m.status !== "completed"),
        }))
        .filter((r) => r.matches.length > 0)
      : mainRounds;

  const handleSaveRoundSchedule = async (roundNumber: number, value: string) => {
    try {
      await eventsAdminApi.setRoundSchedule(activityId, roundNumber, value);
      toast.success(`Đã đặt giờ cho lượt ${roundNumber}`);
      load(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Đặt giờ thất bại");
    }
  };

  const handleStartMatch = async (matchId: string) => {
    setStartingMatchId(matchId);
    try {
      await eventsAdminApi.startMatch(matchId);
      const { data } = await eventsAdminApi.getTournamentSchedule(activityId);
      setRounds(data.rounds ?? []);
      setRoundDetail((prev: any) => {
        if (!prev) return prev;
        return (data.rounds ?? []).find((r: any) => r.round_number === prev.round_number) ?? prev;
      });
      toast.success("Đã bắt đầu trận đấu");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Bắt đầu trận đấu thất bại");
    } finally {
      setStartingMatchId(null);
    }
  };

  const handleSaveMatchSchedule = async (matchId: string, value: string, courtNumber: number | null) => {
    try {
      await eventsAdminApi.setMatchSchedule(matchId, value, courtNumber);
      toast.success("Đã cập nhật thông tin trận đấu");
      load(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Cập nhật thất bại");
    }
  };

  const handleForceInitialSchedule = async (value: string) => {
    const targetRound = rounds[0]?.round_number ?? 1;
    setForceSaving(true);
    try {
      await eventsAdminApi.setRoundSchedule(activityId, targetRound, value);
      toast.success(`Đã đặt giờ cho lượt ${targetRound}`);
      await load(true);
      setShowForceScheduleModal(false);
      onConfirmSchedule();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Đặt giờ thất bại");
    } finally {
      setForceSaving(false);
    }
  };

  const handleConfirmClick = () => {
    if (!hasAnySchedule) {
      setShowForceScheduleModal(true);
      return;
    }
    onConfirmSchedule();
  };

  const playoffPairSignature = (rs: any[]) => {
    const ids = computeStandings(teams, rs, adjustments).map((t) => t.id);
    const a = ids.slice(0, 2).sort().join("|");
    const b = ids.slice(2, 4).sort().join("|");
    return `${a}#${b}`;
  };

  const handleSaveMatchResult = async (
    matchId: string,
    contentScores: { content_id: string; label: string; score1: number; score2: number }[],
    team1Score: number,
    team2Score: number,
  ): Promise<void | "deferred"> => {
    const isMainMatch = mainRounds.some((r) => (r.matches ?? []).some((m: any) => m.id === matchId));
    if (ended && playoffRoundNumber && isMainMatch) {
      const simulated = mainRounds.map((r) => ({
        ...r,
        matches: (r.matches ?? []).map((m: any) =>
          m.id === matchId
            ? { ...m, status: "completed", team1_score: team1Score, team2_score: team2Score }
            : m,
        ),
      }));
      if (playoffPairSignature(mainRounds) !== playoffPairSignature(simulated)) {
        setPendingResultChange({ matchId, contentScores, team1Score, team2Score });
        return "deferred";
      }
    }

    await eventsAdminApi.markMatchResult(matchId, {
      team1_score: team1Score,
      team2_score: team2Score,
      content_scores: contentScores,
    });
    const { data } = await eventsAdminApi.getTournamentSchedule(activityId);
    setRounds(data.rounds ?? []);
    setRoundDetail((prev: any) => {
      if (!prev) return prev;
      return (data.rounds ?? []).find((r: any) => r.round_number === prev.round_number) ?? prev;
    });
  };

  const confirmPlayoffReset = async () => {
    if (!pendingResultChange) return;
    setResettingPlayoff(true);
    try {
      await eventsAdminApi.markMatchResult(pendingResultChange.matchId, {
        team1_score: pendingResultChange.team1Score,
        team2_score: pendingResultChange.team2Score,
        content_scores: pendingResultChange.contentScores,
        reset_playoff: true,
      });
      toast.success("Đã lưu kết quả và xoá các trận tranh hạng. Vui lòng kết thúc lại từ vòng tròn");
      setPendingResultChange(null);
      setScoreEntryMatch(null);
      setRoundDetail(null);
      await onPlayoffReset();
      await load(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Lưu kết quả thất bại");
    } finally {
      setResettingPlayoff(false);
    }
  };


  const handleEndTournament = async () => {
    setEndingTournament(true);
    try {
      await eventsAdminApi.endTournament(activityId);
      toast.success("Đã kết thúc giải đấu");
      await onEnded();
      await load(true);
      setShowStandings(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Kết thúc giải đấu thất bại");
    } finally {
      setEndingTournament(false);
    }
  };


  const handleContinueTournament = async () => {
    setContinuingRound(true);
    try {
      const { data } = await eventsAdminApi.generateNextRoundMatches(activityId);
      toast.success(data.message ?? "Đã tạo trận đấu tiếp theo");

      await onEnded();
      setShowStandings(false);
      onOpenPlayoff();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Tạo trận đấu tiếp theo thất bại");
    } finally {
      setContinuingRound(false);
    }
  };


  const statusBlock = ended ? (
    <span className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2.5 rounded-xl bg-[var(--surface-muted)] text-[var(--text-muted)] border border-[var(--border)] whitespace-nowrap">
      <Check className="w-3.5 h-3.5" /> Đã kết thúc
    </span>
  ) : tournamentStarted ? (
    <span className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2.5 rounded-xl bg-[var(--success-soft)] text-[var(--success)] border border-[color-mix(in_srgb,var(--success)_30%,transparent)] whitespace-nowrap">
      <Trophy className="w-3.5 h-3.5" /> Đã bắt đầu thi đấu
    </span>
  ) : hasAnySchedule ? (
    <button
      onClick={onConfirmSchedule}
      disabled={confirming}
      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-semibold shadow-sm shadow-emerald-200 disabled:opacity-50 transition-colors whitespace-nowrap"
    >
      {confirming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
      Xác nhận lịch thi đấu
    </button>
  ) : (
    <span className="text-xs text-[var(--text-faint)] italic whitespace-nowrap px-1">
      Đặt giờ ít nhất 1 lượt để xác nhận lịch
    </span>
  );


  const getLiveMatchStatus = (matchId: string): "completed" | "ongoing" | "pending" => {
    for (const r of rounds) {
      const m = (r.matches ?? []).find((x: any) => x.id === matchId);
      if (m) return getMatchStatus(m);
    }
    return "pending";
  };


  const handleResetLineup = (matchId: string) => {
    const isOngoing = rounds.some((r) =>
      (r.matches ?? []).some((m: any) => m.id === matchId && getMatchStatus(m) === "ongoing"),
    );
    setConfirmResetModal({ matchId, isOngoing });
  };

  const confirmResetLineup = async () => {
    if (!confirmResetModal) return;
    const { matchId } = confirmResetModal;

    setResettingMatchId(matchId);
    try {
      let contentIds: string[] = [];
      for (const r of rounds) {
        const found = (r.matches ?? []).find((m: any) => m.id === matchId);
        if (found) {
          contentIds = found.lineup_content_ids ?? [];
          break;
        }
      }

      let resetToPending = false;
      for (const cid of contentIds) {
        const { data } = await eventsAdminApi.removeMatchLineup(matchId, cid);
        if (data?.match_reset_to_pending) resetToPending = true;
      }

      toast.success(
        resetToPending
          ? "Đã đặt lại đội hình và đưa trận về trạng thái Chưa thi đấu"
          : "Đã đặt lại đội hình, vui lòng ghép lại",
      );

      setRounds((prev) =>
        prev.map((r: any) => ({
          ...r,
          matches: (r.matches ?? []).map((m: any) =>
            m.id === matchId
              ? { ...m, lineup_content_ids: [], status: resetToPending ? "pending" : m.status }
              : m,
          ),
        })),
      );
      setRoundDetail((prev: any) => {
        if (!prev) return prev;
        return {
          ...prev,
          matches: (prev.matches ?? []).map((m: any) =>
            m.id === matchId
              ? { ...m, lineup_content_ids: [], status: resetToPending ? "pending" : m.status }
              : m,
          ),
        };
      });

      setConfirmResetModal(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Đặt lại đội hình thất bại");
    } finally {
      setResettingMatchId(null);
    }
  };

  const updateMatchStatusLocal = (matchId: string, status: "pending" | "ongoing" | "completed") => {
    setRounds((prev) =>
      prev.map((r: any) => ({
        ...r,
        matches: (r.matches ?? []).map((m: any) =>
          m.id === matchId ? { ...m, status } : m,
        ),
      })),
    );
    setRoundDetail((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        matches: (prev.matches ?? []).map((m: any) =>
          m.id === matchId ? { ...m, status } : m,
        ),
      };
    });
  };



  return (
    <div className="fixed inset-0 z-[220] bg-[var(--surface)] flex flex-col">
      <div
        className="flex-shrink-0 flex items-center gap-3 px-4 sm:px-6 pb-3 border-b border-[var(--border)]"
        style={{ paddingTop: "max(calc(env(safe-area-inset-top) + 1rem), 1.5rem)" }}
      >
        <BackButton onClick={onBack} variant="icon" />
        <h2 className="text-lg font-bold text-[var(--text)] flex-1">Lịch thi đấu</h2>
        <button
          onClick={() => setShowStandings(true)}
          className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl border border-[var(--border)] text-xs sm:text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors flex-shrink-0"
        >
          <Trophy className="w-4 h-4" />
          <span className="hidden sm:inline">Bảng xếp hạng</span>
          <span className="sm:hidden">BXH</span>
        </button>

        <HomeButton />
      </div>

      <div className="flex-shrink-0 flex flex-col items-end sm:flex-row sm:items-center sm:justify-end gap-2 px-4 sm:px-6 py-3 border-t border-[var(--border)]">
        {ended ? (
          <div className="flex items-center justify-end gap-2 flex-wrap">
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold shadow-sm shadow-blue-200 transition-colors"
            >
              Về trang hoạt động
            </button>
            {statusBlock}
          </div>
        ) : allMatchesCompleted ? (
          <div className="flex items-center justify-end gap-2 flex-wrap">
            <button
              onClick={() => setShowStandings(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold shadow-sm shadow-blue-200 transition-colors"
            >
              <Flag className="w-4 h-4" />
              Kết thúc
            </button>
            {statusBlock}
          </div>
        ) : hasAnyCompletedMatch ? (
          <div className="flex items-center justify-end gap-2 flex-wrap">
            <button
              onClick={onEditTeamList}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors"
            >
              <Users className="w-4 h-4" /> Sửa danh sách đội
            </button>
            {statusBlock}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={onEditInfo}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors"
              >
                <Pencil className="w-4 h-4" /> Sửa thông tin giải đấu
              </button>
              <button
                onClick={onEditTeamList}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors"
              >
                <Users className="w-4 h-4" /> Sửa danh sách đội
              </button>
            </div>

            <div className="flex justify-end">{statusBlock}</div>
          </>
        )}
      </div>

      <div className="flex-shrink-0 px-4 sm:px-6 pt-3">
        <div className="max-w-6xl mx-auto w-full">
          {(() => {
            const TABS = hasPlayoff
              ? ([
                { key: "round_robin", label: "Vòng tròn" },
                { key: "playoff", label: "Tranh hạng" },
              ] as const)
              : ([
                { key: "all", label: "Tất cả các lượt" },
                { key: "pending", label: "Chưa đấu" },
              ] as const);
            const activeIdx = Math.max(
              0,
              TABS.findIndex((t) => t.key === tab),
            );

            return (
              <div className="relative flex rounded-lg border border-[var(--border)] overflow-hidden text-sm bg-[var(--surface-muted)] p-0.5 max-w-md sm:mx-auto">
                <div
                  className="absolute top-0.5 bottom-0.5 left-0.5 rounded-md bg-blue-600 shadow-sm transition-transform duration-300 ease-out"
                  style={{
                    width: "calc((100% - 4px) / 2)",
                    transform: `translateX(${activeIdx * 100}%)`,
                  }}
                />
                {TABS.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setTab(t.key)}
                    className={`relative z-10 flex-1 py-2 font-medium rounded-md transition-colors whitespace-nowrap ${tab === t.key ? "text-white" : "text-[var(--text-muted)]"
                      }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            );
          })()}
        </div>
      </div>

      <div className={`flex-1 overflow-y-auto px-4 sm:px-6 py-4 ${HIDE_SCROLLBAR_CLASS}`}>
        <div className="max-w-6xl mx-auto w-full">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-[var(--text-faint)] text-sm gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Đang tải...
            </div>
          ) : tab === "playoff" ? (
            playoffMatches.length === 0 ? (
              <p className="text-sm text-[var(--text-faint)] text-center py-14">
                Chưa có trận tranh hạng
              </p>
            ) : (
              <div className="max-w-2xl mx-auto w-full space-y-5">
                {playoffMatches.map((m: any) => (
                  <div key={m.id}>
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className="text-xs font-bold px-2.5 py-1 rounded-full text-white"
                        style={{ background: MATCH_CONTENT_COLOR["3vs3"] }}
                      >
                        {m.label}
                      </span>
                    </div>

                    <MatchCard
                      m={m}
                      onStart={handleStartMatch}
                      onEnterScore={(match) => setScoreEntryMatch(match)}
                      onViewMembers={openMembersModal}
                      starting={startingMatchId === m.id}
                      readyToStart={isMatchReady(m)}
                      readOnlyResult={ended}
                    />

                    {!ended && m.status !== "completed" && (
                      <button
                        onClick={() =>
                          setScheduleModal({
                            type: "match",
                            matchId: m.id,
                            currentValue: m.scheduled_at,
                            currentCourt: m.court_number,
                            currentStatus: getMatchStatus(m),
                          })
                        }
                        className="w-full mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--surface)] text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors"
                      >
                        🕒 {m.scheduled_at ? "Sửa giờ / sân" : "Đặt giờ / sân"}
                      </button>
                    )}

                    {m.scheduled_at && (
                      <p className="text-xs text-[var(--text-muted)] mt-1.5 text-center">
                        {format(new Date(m.scheduled_at), "HH:mm, dd/MM/yyyy", { locale: vi })}
                        {m.court_number ? ` · Sân ${m.court_number}` : ""}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : displayRounds.length === 0 ? (
            <p className="text-sm text-[var(--text-faint)] text-center py-14">
              {tab === "pending"
                ? "Không còn lượt nào chưa đấu"
                : tab === "round_robin"
                  ? "Chưa có lịch vòng tròn"
                  : "Chưa có lịch thi đấu"}
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
              {displayRounds.map((r) => {
                const roundHasSchedule = r.matches.some((m: any) => m.scheduled_at);
                const roundFullyCompleted =
                  r.matches.length > 0 && r.matches.every((m: any) => m.status === "completed");
                const roundLocked = tournamentStarted && roundHasSchedule && roundFullyCompleted;
                const roundStarted = r.matches.some((m: any) => getMatchStatus(m) !== "pending");
                return (
                  <div
                    key={r.round_number}
                    className="bg-[var(--surface-muted)] border border-[var(--border)] rounded-2xl p-3 sm:p-4 h-fit"
                  >
                    <div className="flex items-center justify-between mb-3 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className="font-bold text-[var(--text)] text-sm flex-shrink-0">
                          Lượt {r.round_number}
                        </h3>
                        {r.bye_team_name && (
                          <span className="text-xs text-[var(--text-faint)] truncate">
                            Nghỉ: <span className="font-medium text-[var(--text-muted)]">{r.bye_team_name}</span>
                          </span>
                        )}
                      </div>
                      {!ended && !roundStarted && (
                        <button
                          onClick={() =>
                            setScheduleModal({
                              type: "round",
                              roundNumber: r.round_number,
                              currentValue: r.matches.find((m: any) => m.scheduled_at)?.scheduled_at ?? null,
                            })
                          }
                          className="flex-shrink-0 flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--surface)] text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors"
                        >
                          🕒 {roundHasSchedule ? "Đặt lại cả lượt" : "Đặt giờ cả lượt"}
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {r.matches.map((m: any) => {
                        const st = getMatchStatus(m);
                        const isCompleted = st === "completed";
                        const team1Won = isCompleted && m.team1_score > m.team2_score;
                        const team2Won = isCompleted && m.team2_score > m.team1_score;
                        const winnerName = team1Won ? m.team1?.name : team2Won ? m.team2?.name : null;

                        return (
                          <div key={m.id} className="px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm space-y-2">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2 min-w-0 flex-1 pt-1">
                                <TeamBadge index={teamIndexMap.get(m.team1?.id)} />
                                <span
                                  className={`font-medium truncate ${team1Won ? "text-[var(--success)]" : team2Won ? "text-[var(--danger)]" : "text-[var(--text)]"
                                    }`}
                                >
                                  {m.team1?.name}
                                </span>
                                <span className="text-[var(--text-faint)] flex-shrink-0">vs</span>
                                <TeamBadge index={teamIndexMap.get(m.team2?.id)} />
                                <span
                                  className={`font-medium truncate ${team2Won ? "text-[var(--success)]" : team1Won ? "text-[var(--danger)]" : "text-[var(--text)]"
                                    }`}
                                >
                                  {m.team2?.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                {m.court_number && (
                                  <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                                    Sân {m.court_number}
                                  </span>
                                )}
                                {isCompleted ? (
                                  <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-[var(--surface-muted)]">
                                    <span className={team1Won ? "text-[var(--success)]" : "text-[var(--danger)]"}>
                                      {m.team1_score}
                                    </span>
                                    <span className="text-[var(--text-faint)] mx-0.5">-</span>
                                    <span className={team2Won ? "text-[var(--success)]" : "text-[var(--danger)]"}>
                                      {m.team2_score}
                                    </span>
                                  </span>
                                ) : (
                                  <span
                                    className={`text-[10px] font-semibold px-2 py-1 rounded-full ${st === "ongoing" ? "bg-[var(--primary-soft)] text-[var(--primary)] animate-pulse" : "bg-[var(--warning-soft)] text-[var(--warning)]"
                                      }`}
                                  >
                                    {st === "ongoing" ? "Đang thi đấu" : "Chưa đấu"}
                                  </span>
                                )}
                              </div>
                            </div>

                            {winnerName && (
                              <p className="flex items-center gap-1 text-xs font-semibold text-[var(--success)]">
                                <Trophy className="w-3.5 h-3.5" /> {winnerName} thắng
                              </p>
                            )}

                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                                🕒{" "}
                                {m.scheduled_at ? (
                                  <span className="font-medium text-[var(--text)]">
                                    {format(new Date(m.scheduled_at), "HH:mm, dd/MM/yyyy", { locale: vi })}
                                  </span>
                                ) : (
                                  <span className="italic text-[var(--text-faint)]">Chưa đặt giờ</span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                {!ended && !roundLocked && (
                                  <button
                                    onClick={() =>
                                      setScheduleModal({
                                        type: "match",
                                        matchId: m.id,
                                        currentValue: m.scheduled_at,
                                        currentCourt: m.court_number,
                                        currentStatus: st,
                                      })
                                    }
                                    className="flex items-center gap-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 px-2.5 py-1.5 rounded-lg transition-colors"
                                  >
                                    <Pencil className="w-3 h-3" /> Sửa
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {(tournamentStarted || ended) && roundHasSchedule && (
                      <button
                        onClick={() => setRoundDetail(r)}
                        className="w-full mt-3 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--surface)] text-[var(--primary)] text-sm font-semibold hover:bg-[var(--primary-soft)] transition-colors"
                      >
                        Chi tiết lượt {r.round_number}
                        {roundStats(r.matches).ongoing > 0 && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] animate-pulse ml-1">
                            Đang thi đấu
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {scheduleModal?.type === "round" &&
        createPortal(
          <SetScheduleModal
            key={`round-${scheduleModal.roundNumber}`}
            title={`Đặt giờ cho Lượt ${scheduleModal.roundNumber}`}
            initialValue={scheduleModal.currentValue}
            onClose={() => setScheduleModal(null)}
            onSave={(value) => handleSaveRoundSchedule(scheduleModal.roundNumber, value)}
          />,
          document.body,
        )}

      {scheduleModal?.type === "match" &&
        createPortal(
          <EditMatchModal
            key={`match-${scheduleModal.matchId}`}
            initialValue={scheduleModal.currentValue}
            initialCourt={scheduleModal.currentCourt}
            dateLocked={scheduleModal.currentStatus != null && scheduleModal.currentStatus !== "pending"}
            onClose={() => setScheduleModal(null)}
            onSave={(value, court) => handleSaveMatchSchedule(scheduleModal.matchId, value, court)}
          />,
          document.body,
        )}

      {showForceScheduleModal &&
        createPortal(
          <SetScheduleModal
            key="force-initial-schedule"
            title={`Đặt giờ cho Lượt ${rounds[0]?.round_number ?? 1}`}
            description="Bạn cần đặt giờ cho ít nhất 1 lượt đấu trước khi xác nhận lịch thi đấu. Các lượt khác có thể đặt giờ sau."
            onClose={() => setShowForceScheduleModal(false)}
            onSave={handleForceInitialSchedule}
          />,
          document.body,
        )}

      {roundDetail &&
        createPortal(
          <RoundDetailScreen
            round={roundDetail}
            onClose={() => setRoundDetail(null)}
            onOpenMatch={(matchId) => {
              const m = roundDetail.matches.find((x: any) => x.id === matchId);
              if (m) setScoreEntryMatch(m);
            }}
            onStartMatch={handleStartMatch}
            startingMatchId={startingMatchId}
            onOpenMembers={openMembersModal}
            matchContents={matchContents}
            onResetLineup={handleResetLineup}
            resettingMatchId={resettingMatchId}
            lockResults={ended}
          />,
          document.body,
        )}

      {confirmResetModal &&
        createPortal(
          <ConfirmResetLineupModal
            isOngoing={confirmResetModal.isOngoing}
            resetting={resettingMatchId === confirmResetModal.matchId}
            onConfirm={confirmResetLineup}
            onCancel={() => setConfirmResetModal(null)}
          />,
          document.body,
        )}

      {pendingResultChange &&
        createPortal(
          <ConfirmResetPlayoffModal
            resetting={resettingPlayoff}
            onConfirm={confirmPlayoffReset}
            onCancel={() => setPendingResultChange(null)}
          />,
          document.body,
        )}


      {scoreEntryMatch &&
        createPortal(
          <MatchScoreEntryScreen
            match={scoreEntryMatch}
            round={(() => {
              const r = rounds.find((r: any) => r.matches.some((m: any) => m.id === scoreEntryMatch.id));
              return r?.round_number === playoffRoundNumber ? undefined : r;
            })()}
            matchContents={matchContents}
            onClose={() => setScoreEntryMatch(null)}
            onSaved={handleSaveMatchResult}
          />,
          document.body,
        )}

      {showStandings &&
        createPortal(
          <TournamentStandingsScreen
            teams={teams}
            rounds={rounds}
            playoffRoundNumber={playoffRoundNumber}
            adjustments={adjustments}
            onAddAdjustment={handleAddAdjustment}
            onRemoveAdjustment={handleRemoveAdjustment}
            ended={ended}
            choiceMode={!ended && allMatchesCompleted}
            onClose={() => setShowStandings(false)}
            onBackToActivity={onBack}
            onEndTournament={handleEndTournament}
            endingTournament={endingTournament}
            onContinueTournament={handleContinueTournament}
            continuingTournament={continuingRound}
          />,
          document.body,
        )}

      {membersModalMatch && createPortal(
        <MatchMembersModal
          matchId={membersModalMatch.matchId}
          team1={membersModalMatch.team1}
          team2={membersModalMatch.team2}
          matchContents={matchContents}
          matchStatus={getLiveMatchStatus(membersModalMatch.matchId)}
          onLineupsChange={handleLineupsChange}
          onMatchStatusChanged={updateMatchStatusLocal}
          onClose={() => setMembersModalMatch(null)}
        />,
        document.body,
      )}
    </div>
  );
}

function PlayoffScreen({
  matches,
  matchContents,
  onBack,
  onEndTournament,
  endingTournament
}: {
  matches: any[];
  matchContents: { id: string; label: string }[];
  onBack: () => void;
  onEndTournament: () => void;
  endingTournament: boolean;
}) {
  const [localMatches, setLocalMatches] = useState<any[]>(matches);
  const [scheduleModal, setScheduleModal] = useState<{
    matchId: string;
    currentValue?: string | null;
    currentCourt?: number | null;
    currentStatus?: "completed" | "ongoing" | "pending";
  } | null>(null);
  const [startingMatchId, setStartingMatchId] = useState<string | null>(null);
  const [scoreEntryMatch, setScoreEntryMatch] = useState<any | null>(null);
  const [membersModalMatch, setMembersModalMatch] = useState<{
    matchId: string;
    team1: any;
    team2: any;
  } | null>(null);

  const isMatchReady = (m: any) => {
    if (!matchContents.length) return true;
    const matched: string[] = m.lineup_content_ids ?? [];
    return matchContents.every((c) => matched.includes(c.id));
  };

  const updateMatch = (matchId: string, patch: Partial<any>) => {
    setLocalMatches((prev) =>
      prev.map((m) => (m.id === matchId ? { ...m, ...patch } : m)),
    );
  };

  const handleSaveSchedule = async (
    matchId: string,
    value: string,
    courtNumber: number | null,
  ) => {
    try {
      await eventsAdminApi.setMatchSchedule(matchId, value, courtNumber);
      updateMatch(matchId, { scheduled_at: value, court_number: courtNumber });
      toast.success("Đã cập nhật thông tin trận đấu");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Cập nhật thất bại");
    }
  };

  const handleStartMatch = async (matchId: string) => {
    setStartingMatchId(matchId);
    try {
      await eventsAdminApi.startMatch(matchId);
      updateMatch(matchId, { status: "ongoing" });
      toast.success("Đã bắt đầu trận đấu");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Bắt đầu trận đấu thất bại");
    } finally {
      setStartingMatchId(null);
    }
  };

  const handleSaveMatchResult = async (
    matchId: string,
    contentScores: { content_id: string; label: string; score1: number; score2: number }[],
    team1Score: number,
    team2Score: number,
  ) => {
    await eventsAdminApi.markMatchResult(matchId, {
      team1_score: team1Score,
      team2_score: team2Score,
      content_scores: contentScores,
    });
    updateMatch(matchId, {
      status: "completed",
      team1_score: team1Score,
      team2_score: team2Score,
      content_scores: contentScores,
    });
  };

  const handleLineupsChange = (matchId: string, lineups: any[]) => {
    updateMatch(matchId, { lineup_content_ids: lineups.map((l: any) => l.content_id) });
  };

  const handleMatchStatusChanged = (
    matchId: string,
    status: "pending" | "ongoing" | "completed",
  ) => {
    updateMatch(matchId, { status });
  };

  const allCompleted = localMatches.length > 0 && localMatches.every((m) => m.status === "completed");

  return (
    <div className="fixed inset-0 z-[230] bg-[var(--surface-muted)] flex flex-col">
      <div
        className="flex-shrink-0 bg-[var(--surface)] flex items-center gap-3 px-4 sm:px-6 pb-4 border-b border-[var(--border)]"
        style={{ paddingTop: "max(calc(env(safe-area-inset-top) + 1rem), 1.5rem)" }}
      >
        <BackButton onClick={onBack} variant="icon" />
        <div>
          <h2 className="text-lg font-bold text-[var(--text)] leading-tight flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[var(--warning)]" /> Trận tranh hạng
          </h2>
          <p className="text-xs text-[var(--text-faint)] mt-0.5">
            {allCompleted
              ? "Cả 2 trận đã hoàn thành"
              : "Đặt giờ, bắt đầu và nhập kết quả cho từng trận"}
          </p>
        </div>
      </div>

      <div className={`flex-1 overflow-y-auto px-4 sm:px-6 py-5 max-w-2xl mx-auto w-full space-y-5 ${HIDE_SCROLLBAR_CLASS}`}>
        {localMatches.map((m) => (
          <div key={m.id}>
            <div className="flex items-center gap-2 mb-2">
              <span
                className="text-xs font-bold px-2.5 py-1 rounded-full text-white"
                style={{ background: MATCH_CONTENT_COLOR["3vs3"] }}
              >
                {m.label}
              </span>
            </div>
            <MatchCard
              m={m}
              onStart={handleStartMatch}
              onEnterScore={(match) => setScoreEntryMatch(match)}
              onViewMembers={(match) =>
                setMembersModalMatch({ matchId: match.id, team1: match.team1, team2: match.team2 })
              }
              starting={startingMatchId === m.id}
              readyToStart={isMatchReady(m)}
            />
            {m.status !== "completed" && (
              <button
                onClick={() =>
                  setScheduleModal({
                    matchId: m.id,
                    currentValue: m.scheduled_at,
                    currentCourt: m.court_number,
                    currentStatus: m.status,
                  })
                }
                className="w-full mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--surface)] text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors"
              >
                🕒 {m.scheduled_at ? "Sửa giờ / sân" : "Đặt giờ / sân"}
              </button>
            )}
            {m.scheduled_at && (
              <p className="text-xs text-[var(--text-muted)] mt-1.5 text-center">
                {format(new Date(m.scheduled_at), "HH:mm, dd/MM/yyyy", { locale: vi })}
                {m.court_number ? ` · Sân ${m.court_number}` : ""}
              </p>
            )}
          </div>
        ))}
      </div>

      <div
        className="flex-shrink-0 px-4 sm:px-6 pt-4 border-t border-[var(--border)] bg-[var(--surface)] max-w-2xl mx-auto w-full flex items-center gap-2"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" }}
      >
        <BackButton onClick={onBack} label="Trở về" className="flex-1" />
        {allCompleted && (
          <button
            onClick={onEndTournament}
            disabled={endingTournament}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold shadow-sm shadow-blue-200 disabled:opacity-50 transition-colors"
          >
            {endingTournament ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flag className="w-4 h-4" />}
            Kết thúc giải đấu
          </button>
        )}
      </div>

      {scheduleModal &&
        createPortal(
          <EditMatchModal
            key={`playoff-match-${scheduleModal.matchId}`}
            initialValue={scheduleModal.currentValue}
            initialCourt={scheduleModal.currentCourt}
            dateLocked={scheduleModal.currentStatus != null && scheduleModal.currentStatus !== "pending"}
            onClose={() => setScheduleModal(null)}
            onSave={(value, court) => handleSaveSchedule(scheduleModal.matchId, value, court)}
          />,
          document.body,
        )}

      {scoreEntryMatch &&
        createPortal(
          <MatchScoreEntryScreen
            match={scoreEntryMatch}
            matchContents={matchContents}
            onClose={() => setScoreEntryMatch(null)}
            onSaved={handleSaveMatchResult}
          />,
          document.body,
        )}

      {membersModalMatch &&
        createPortal(
          <MatchMembersModal
            matchId={membersModalMatch.matchId}
            team1={membersModalMatch.team1}
            team2={membersModalMatch.team2}
            matchContents={matchContents}
            matchStatus={
              localMatches.find((m) => m.id === membersModalMatch.matchId)?.status ?? "pending"
            }
            onLineupsChange={handleLineupsChange}
            onMatchStatusChanged={handleMatchStatusChanged}
            onClose={() => setMembersModalMatch(null)}
          />,
          document.body,
        )}
    </div>
  );
}


function PlayoffWizardScreen({
  activityId,
  teams,
  matchContents,
  playoffRoundNumber,
  onBack,
  onEnded,
}: {
  activityId: string;
  teams: any[];
  matchContents: { id: string; label: string }[];
  playoffRoundNumber: number | null;
  onBack: () => void;
  onEnded: () => Promise<void>;
}) {
  const [matches, setMatches] = useState<any[] | null>(null);
  const [endingTournament, setEndingTournament] = useState(false);

  useEffect(() => {
    if (!playoffRoundNumber) {
      onBack();
      return;
    }
    (async () => {
      const [{ data }, { data: adjData }] = await Promise.all([
        eventsAdminApi.getTournamentSchedule(activityId),
        eventsAdminApi.getPointAdjustments(activityId),
      ]);
      const rounds = data.rounds ?? [];
      const found = getPlayoffMatches(data.rounds ?? [], playoffRoundNumber, teams, adjData.adjustments ?? []);
      setMatches(found);
    })();
  }, [activityId, playoffRoundNumber, teams]);

  const handleEndTournament = async () => {
    setEndingTournament(true);
    try {
      await eventsAdminApi.endTournament(activityId);
      toast.success("Đã kết thúc giải đấu");
      await onEnded();
      onBack();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Kết thúc giải đấu thất bại");
    } finally {
      setEndingTournament(false);
    }
  };

  if (matches === null) {
    return (
      <div className="fixed inset-0 z-[230] bg-[var(--surface)] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--text-faint)]" />
      </div>
    );
  }

  return (
    <PlayoffScreen
      matches={matches}
      matchContents={matchContents}
      onBack={onBack}
      onEndTournament={handleEndTournament}
      endingTournament={endingTournament}
    />
  );
}

function AdjustPointsModal({
  team,
  history,
  locked,
  onClose,
  onSubmit,
  onRemove,
}: {
  team: any;
  history: any[];
  locked: boolean;
  onClose: () => void;
  onSubmit: (delta: number, reason: string) => Promise<void>;
  onRemove: (adjId: string) => Promise<void>;
}) {
  const { visible, handleClose } = useModalTransition(onClose);
  const [sign, setSign] = useState<1 | -1>(1);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const handleSubmit = async () => {
    const n = Number(amount);
    if (!Number.isInteger(n) || n < 1) {
      toast.error("Số điểm phải là số nguyên lớn hơn 0");
      return;
    }
    if (!reason.trim()) {
      toast.error("Vui lòng nhập lý do");
      return;
    }
    setSaving(true);
    try {
      await onSubmit(sign * n, reason.trim());
      setAmount("");
      setReason("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[270] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm max-h-[88vh] overflow-hidden flex flex-col transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"}`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] flex-shrink-0">
          <div className="min-w-0">
            <h3 className="font-bold text-[var(--text)] truncate">Điều chỉnh điểm · {team.name}</h3>
            <p className="text-xs text-[var(--text-faint)] mt-0.5">
              Điểm ghi được {team.pointsFor}
              {team.adjustment !== 0 && (
                <span className={team.adjustment > 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}>
                  {" "}{team.adjustment > 0 ? "+" : ""}{team.adjustment}
                </span>
              )}
              {" "}= <span className="font-semibold text-[var(--text)]">{team.total}</span>
            </p>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)]"
          >
            ✕
          </button>
        </div>

        <div className={`flex-1 min-h-0 overflow-y-auto p-5 space-y-4 ${HIDE_SCROLLBAR_CLASS}`}>
          {locked ? (
            <p className="text-xs text-[var(--warning)] bg-[var(--warning-soft)] border border-[color-mix(in_srgb,var(--warning)_30%,transparent)] rounded-xl px-3 py-2.5 leading-relaxed">
              ⚠️ Đã có trận tranh hạng nên không thể điều chỉnh điểm. Muốn điều chỉnh, hãy xoá kết quả tranh hạng trước.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSign(1)}
                  className={`py-2.5 rounded-xl border text-sm font-semibold transition-colors ${sign === 1 ? "border-emerald-400 bg-[var(--success-soft)] text-[var(--success)]" : "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"}`}
                >
                  + Cộng điểm
                </button>
                <button
                  type="button"
                  onClick={() => setSign(-1)}
                  className={`py-2.5 rounded-xl border text-sm font-semibold transition-colors ${sign === -1 ? "border-red-400 bg-[var(--danger-soft)] text-[var(--danger)]" : "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"}`}
                >
                  − Trừ điểm
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Số điểm</label>
                <input
                  type="text"
                  inputMode="numeric"
                  className="input-field"
                  placeholder="Ví dụ: 2"
                  value={amount}
                  onChange={(e) => /^\d*$/.test(e.target.value) && setAmount(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
                  Lý do <span className="text-[var(--danger)]">*</span>
                </label>
                <textarea
                  rows={2}
                  className="input-field resize-none"
                  placeholder="Ví dụ: Đội đến trễ 15 phút"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>

              <button
                onClick={handleSubmit}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Lưu điều chỉnh
              </button>
            </>
          )}

          <div>
            <p className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wide mb-2">
              Lịch sử điều chỉnh ({history.length})
            </p>
            {history.length === 0 ? (
              <p className="text-xs text-[var(--text-faint)] text-center py-5 border border-dashed border-[var(--border)] rounded-xl">
                Chưa có điều chỉnh nào
              </p>
            ) : (
              <div className="space-y-2">
                {history.map((h) => (
                  <div key={h.id} className="flex items-start gap-3 rounded-xl border border-[var(--border)] px-3.5 py-2.5">
                    <span className={`text-base font-bold tabular-nums flex-shrink-0 ${h.delta > 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
                      {h.delta > 0 ? "+" : ""}{h.delta}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-[var(--text)] break-words">{h.reason}</p>
                      <p className="text-[10px] text-[var(--text-faint)] mt-0.5">
                        {format(new Date(h.created_at), "HH:mm, dd/MM/yyyy", { locale: vi })}
                      </p>
                    </div>
                    {!locked && (
                      <button
                        onClick={async () => {
                          setRemovingId(h.id);
                          try { await onRemove(h.id); } finally { setRemovingId(null); }
                        }}
                        disabled={removingId === h.id}
                        title={
                          h.delta < 0
                            ? `Xoá và hoàn lại ${Math.abs(h.delta)} điểm cho đội`
                            : `Xoá và thu hồi ${h.delta} điểm đã cộng`
                        }
                        className="p-1.5 rounded-lg text-[var(--text-faint)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] disabled:opacity-50 flex-shrink-0"
                      >
                        {removingId === h.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}


function MatchStatusBadge({ status }: { status: "completed" | "ongoing" | "pending" }) {
  const config = {
    completed: { bg: "bg-emerald-500", border: "border-emerald-600", label: "Đã xong" },
    ongoing: { bg: "bg-amber-500", border: "border-amber-600", label: "Đang thi đấu" },
    pending: { bg: "bg-gray-400", border: "border-gray-500", label: "Chưa thi đấu" },
  }[status];

  return (
    <span
      className={`text-[10px] font-semibold text-white px-2.5 py-1 rounded-full border ${config.bg} ${config.border}`}
    >
      {config.label}
    </span>
  );
}

const COURT_BORDER_COLORS = ["#8b5cf6", "#ec4899", "#3b82f6", "#10b981", "#f59e0b", "#06b6d4"];


function MatchCard({
  m,
  onStart,
  onEnterScore,
  onViewMembers,
  onReset,
  resetting,
  starting,
  readyToStart,
  readOnlyResult = false,
  editMode = false,
}: {
  m: any;
  onStart: (matchId: string) => void;
  onEnterScore: (m: any) => void;
  onViewMembers: (m: any) => void;
  onReset?: (matchId: string) => void;
  resetting?: boolean;
  starting: boolean;
  readyToStart: boolean;
  readOnlyResult?: boolean;
  editMode?: boolean;
}) {
  const st = getMatchStatus(m);
  const isCompleted = st === "completed";
  const team1Won = isCompleted && m.team1_score > m.team2_score;
  const team2Won = isCompleted && m.team2_score > m.team1_score;
  const winnerName = team1Won ? m.team1?.name : team2Won ? m.team2?.name : null;
  const hasLineup = (m.lineup_content_ids?.length ?? 0) > 0;
  const editing = editMode && isCompleted;

  return (
    <div
      onClick={editing ? () => onEnterScore(m) : undefined}
      className={`bg-[var(--surface)] rounded-xl shadow-[0_8px_24px_-6px_rgba(0,0,0,0.15)] border border-[var(--border)] px-3.5 pt-3.5 pb-3.5 md:p-6 transition-all ${editing ? "cursor-pointer ring-2 ring-blue-300 hover:ring-blue-500 active:scale-[0.99]" : ""
        }`}
    >
      <div className="flex justify-end mb-1.5">
        <MatchStatusBadge status={st} />
      </div>

      <div className="text-center">
        <p className="text-base md:text-2xl font-semibold leading-snug">
          <span className={team1Won ? "text-[var(--success)]" : team2Won ? "text-[var(--danger)]" : "text-[var(--text)]"}>
            {m.team1?.name}
          </span>
          <span className="text-[var(--text-faint)] font-normal mx-1.5">vs</span>
          <span className={team2Won ? "text-[var(--success)]" : team1Won ? "text-[var(--danger)]" : "text-[var(--text)]"}>
            {m.team2?.name}
          </span>
        </p>

        {isCompleted && (
          <>
            <p className="text-2xl md:text-5xl font-bold tabular-nums mt-2 md:mt-3">
              <span className={team1Won ? "text-[var(--success)]" : "text-[var(--danger)]"}>{m.team1_score}</span>
              <span className="text-[var(--text-faint)] mx-1.5">-</span>
              <span className={team2Won ? "text-[var(--success)]" : "text-[var(--danger)]"}>{m.team2_score}</span>
            </p>
            {winnerName && (
              <p className="flex items-center justify-center gap-1 text-xs md:text-base font-semibold text-[var(--success)] mt-1.5 md:mt-3">
                <Trophy className="w-3.5 h-3.5" /> {winnerName} thắng
              </p>
            )}
          </>
        )}
      </div>

      {st === "pending" && !readyToStart && (
        <p className="mt-2.5 text-[11px] text-[var(--warning)] bg-[var(--warning-soft)] border border-[color-mix(in_srgb,var(--warning)_30%,transparent)] rounded-lg px-2.5 py-1.5 leading-relaxed text-center">
          ⚠️ Cần ghép đủ đội hình cho tất cả nội dung thi đấu trước khi bắt đầu
        </p>
      )}

      {editing ? (
        <p className="mt-3 text-center text-xs font-semibold text-[var(--primary)]">
          Bấm để sửa tỉ số trận này
        </p>
      ) : (
        <div className="mt-3 flex items-center gap-2">
          {st !== "completed" && onReset && (
            <button
              onClick={() => hasLineup && onReset(m.id)}
              disabled={resetting || !hasLineup}
              title={hasLineup ? "Xoá đội hình đã ghép để ghép lại" : "Chưa ghép đội hình nào"}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] hover:border-[color-mix(in_srgb,var(--danger)_30%,transparent)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-xs font-semibold whitespace-nowrap"
            >
              {resetting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
              Đặt lại
            </button>
          )}
          <button
            onClick={() => onViewMembers(m)}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] text-xs md:py-3 md:text-base font-semibold transition-colors"
          >
            <Users className="w-3.5 h-3.5" /> Xem danh sách
          </button>
          {!(st === "completed" && readOnlyResult) && (
            <div className="flex-1">
              {st === "pending" && (
                <button
                  onClick={() => readyToStart && onStart(m.id)}
                  disabled={starting || !readyToStart}
                  title={!readyToStart ? "Cần ghép đủ đội hình cho tất cả nội dung thi đấu trước" : undefined}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs md:py-3 md:text-base font-semibold disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-blue-600 transition-colors"
                >
                  {starting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Swords className="w-3.5 h-3.5" />}
                  Bắt đầu
                </button>
              )}
              {st === "ongoing" && (
                <button
                  onClick={() => onEnterScore(m)}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs md:py-3 md:text-base font-semibold transition-colors"
                >
                  📝 Nhập tỉ số
                </button>
              )}
              {st === "completed" && (
                <button
                  onClick={() => onEnterScore(m)}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] text-xs md:py-3 md:text-base font-semibold transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" /> Sửa kết quả
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RoundDetailScreen({
  round,
  onClose,
  onOpenMatch,
  onStartMatch,
  startingMatchId,
  onOpenMembers,
  matchContents,
  onResetLineup,
  resettingMatchId,
  lockResults = false,
}: {
  round: any;
  onClose: () => void;
  onOpenMatch: (matchId: string) => void;
  onStartMatch: (matchId: string) => void;
  startingMatchId: string | null;
  onOpenMembers: (m: any) => void;
  matchContents: { id: string; label: string }[];
  onResetLineup: (matchId: string) => void;
  resettingMatchId: string | null;
  lockResults?: boolean;
}) {
  const [editMode, setEditMode] = useState(false);
  const isMatchReady = (m: any) => {
    if (!matchContents.length) return true;
    const matched: string[] = m.lineup_content_ids ?? [];
    return matchContents.every((c) => matched.includes(c.id));
  };

  const stats = roundStats(round.matches);
  const byCourtMap = new Map<number, any[]>();
  const noCourt: any[] = [];
  for (const m of round.matches as any[]) {
    if (m.court_number) {
      if (!byCourtMap.has(m.court_number)) byCourtMap.set(m.court_number, []);
      byCourtMap.get(m.court_number)!.push(m);
    } else {
      noCourt.push(m);
    }
  }
  const courtGroups = [...byCourtMap.entries()].sort((a, b) => a[0] - b[0]);

  const roundDateLabel = round.matches.find((m: any) => m.scheduled_at)?.scheduled_at
    ? format(new Date(round.matches.find((m: any) => m.scheduled_at).scheduled_at), "EEEE, dd/MM/yyyy", { locale: vi })
    : null;

  return (
    <div className="fixed inset-0 z-[240] bg-[var(--surface-muted)] flex flex-col">
      <div
        className="flex-shrink-0 bg-[var(--surface)] flex items-center gap-3 px-4 pb-4 border-b border-[var(--border)]"
        style={{ paddingTop: "max(calc(env(safe-area-inset-top) + 1rem), 1.5rem)" }}
      >
        <BackButton onClick={onClose} variant="icon" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-[var(--text)] leading-tight truncate">
            Chi tiết lượt {round.round_number}
          </h2>
          {roundDateLabel && (
            <p className="text-xs text-[var(--text-faint)] mt-0.5 capitalize">{roundDateLabel}</p>
          )}
        </div>

        {lockResults && (
          <button
            onClick={() => setEditMode((v) => !v)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs md:py-3 md:text-base font-semibold transition-colors ${editMode
              ? "bg-blue-600 text-white hover:bg-blue-700"
              : "border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-hover)]"
              }`}
          >
            {editMode ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
            {editMode ? "Xong" : "Sửa kết quả"}
          </button>
        )}
      </div>

      <div className={`flex-1 overflow-y-auto px-4 py-4 max-w-md mx-auto w-full md:max-w-5xl md:py-6 space-y-4 ${HIDE_SCROLLBAR_CLASS}`}>
        {stats.ongoing > 0 ? (
          <div className="rounded-2xl bg-[var(--warning-soft)] border border-[color-mix(in_srgb,var(--warning)_30%,transparent)] p-4 text-center">
            <p className="inline-flex items-center gap-1.5 text-[var(--warning)] font-bold text-sm md:text-lg">
              <Swords className="w-4 h-4" /> Đang thi đấu
            </p>
            <p className="text-xs text-[var(--warning)] mt-1 md:text-base">
              {stats.completed}/{stats.total} trận hoàn thành
            </p>
          </div>
        ) : stats.completed === stats.total ? (
          <div className="rounded-2xl bg-[var(--success-soft)] border border-[color-mix(in_srgb,var(--success)_30%,transparent)] p-4 text-center">
            <p className="inline-flex items-center gap-1.5 text-[var(--success)] font-bold text-sm md:text-lg">
              <Check className="w-4 h-4" /> Đã hoàn thành
            </p>
            <p className="text-xs text-[var(--success)] mt-1 md:text-base">
              {stats.completed}/{stats.total} trận hoàn thành
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] p-4 text-center">
            <p className="text-[var(--text-muted)] font-semibold text-sm md:text-lg">Chưa bắt đầu</p>
            <p className="text-xs text-[var(--text-faint)] mt-1 md:text-base">
              {stats.completed}/{stats.total} trận hoàn thành
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {courtGroups.map(([courtNumber, matches], idx) => (
            <div key={courtNumber}>
              <p className="text-xs md:text-base font-semibold text-[var(--text-muted)] mb-2 px-1">Sân {courtNumber}</p>
              <div className="space-y-2">
                {matches.map((m: any) => (
                  <MatchCard
                    key={m.id}
                    m={m}
                    onStart={onStartMatch}
                    onEnterScore={(match) => onOpenMatch(match.id)}
                    onViewMembers={onOpenMembers}
                    onReset={onResetLineup}
                    resetting={resettingMatchId === m.id}
                    readyToStart={isMatchReady(m)}
                    starting={startingMatchId === m.id}
                    readOnlyResult={lockResults}
                    editMode={editMode}
                  />
                ))}
              </div>
            </div>
          ))}

          {noCourt.length > 0 && (
            <div className="col-span-full">
              <p className="text-xs md:text-base font-semibold text-[var(--text-muted)] mb-2 px-1">Chưa xếp sân</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4 items-start">
                {noCourt.map((m: any) => (
                  <MatchCard
                    key={m.id}
                    m={m}
                    onStart={onStartMatch}
                    onEnterScore={(match) => onOpenMatch(match.id)}
                    onViewMembers={onOpenMembers}
                    onReset={onResetLineup}
                    resetting={resettingMatchId === m.id}
                    readyToStart={isMatchReady(m)}
                    starting={startingMatchId === m.id}
                    readOnlyResult={lockResults}
                    editMode={editMode}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


function ScoreStepper({
  value,
  onChange,
  color,
}: {
  value: number;
  onChange: (v: number) => void;
  color: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className="w-12 h-12 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface-hover)] active:scale-90 transition-all"
      >
        <Plus className="w-5 h-5" />
      </button>
      <div
        className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl font-bold tabular-nums shadow-sm"
        style={{ background: `${color}14`, color }}
      >
        {value}
      </div>
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        disabled={value <= 0}
        className="w-12 h-12 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface-hover)] active:scale-90 transition-all disabled:opacity-30"
      >
        <span className="text-xl font-bold leading-none">−</span>
      </button>
    </div>
  );
}

function ScoreInput({
  value,
  onChange,
  status = "neutral",
}: {
  value: number;
  onChange: (v: number) => void;
  status?: "win" | "lose" | "neutral";
}) {
  const [raw, setRaw] = useState(String(value));

  useEffect(() => {
    setRaw(String(value));
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (v === "" || /^\d+$/.test(v)) {
      setRaw(v);
      if (v !== "") {
        onChange(parseInt(v, 10));
      }
    }
  };

  const handleBlur = () => {
    if (raw === "") {
      setRaw("0");
      onChange(0);
    }
  };

  const colorClass =
    status === "win"
      ? "text-[var(--success)]"
      : status === "lose"
        ? "text-[var(--danger)]"
        : "text-[var(--text)]";

  return (
    <input
      type="text"
      inputMode="numeric"
      value={raw}
      onChange={handleChange}
      onBlur={handleBlur}
      onFocus={(e) => e.target.select()}
      className={`w-16 h-14 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-center text-2xl font-bold outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_25%,transparent)] transition-all ${colorClass}`}
    />
  );
}

function ContentScoreCard({
  label,
  score1,
  score2,
  onChange1,
  onChange2,
}: {
  label: string;
  score1: number;
  score2: number;
  onChange1: (v: number) => void;
  onChange2: (v: number) => void;
}) {
  const color = MATCH_CONTENT_COLOR[label] ?? "#1c3d5a";
  const light = MATCH_CONTENT_LIGHT[label] ?? { bg: "#f3f4f6", icon: "🏆" };

  const status1 = score1 > score2 ? "win" : score1 < score2 ? "lose" : "neutral";
  const status2 = score2 > score1 ? "win" : score2 < score1 ? "lose" : "neutral";

  return (
    <div
      className="rounded-2xl p-4 border"
      style={{ background: light.bg, borderColor: `${color}22` }}
    >
      <div className="flex items-center gap-2 mb-3">
        <span className="text-base">{light.icon}</span>
        <p className="text-sm font-bold" style={{ color }}>
          {label}
        </p>
      </div>
      <div className="flex items-center justify-center gap-4">
        <ScoreInput value={score1} onChange={onChange1} status={status1} />
        <span className="text-[var(--text-faint)] font-bold text-lg">-</span>
        <ScoreInput value={score2} onChange={onChange2} status={status2} />
      </div>
    </div>
  );
}

function MatchScoreEntryScreen({
  match,
  round,
  matchContents,
  onClose,
  onSaved,
}: {
  match: any;
  round?: { round_number: number };
  matchContents: { id: string; label: string }[];
  onClose: () => void;
  onSaved: (
    matchId: string,
    contentScores: { content_id: string; label: string; score1: number; score2: number }[],
    team1Score: number,
    team2Score: number,
  ) => Promise<void | "deferred">;
}) {
  const { visible, handleClose } = useModalTransition(onClose);
  const [saving, setSaving] = useState(false);

  const initialScores: Record<string, { score1: number; score2: number }> = {};
  for (const c of matchContents) {
    const existing = (match.content_scores ?? []).find((s: any) => s.content_id === c.id);
    initialScores[c.id] = {
      score1: existing?.score1 ?? 0,
      score2: existing?.score2 ?? 0,
    };
  }
  const [scores, setScores] = useState(initialScores);

  const setScore = (contentId: string, side: "score1" | "score2", value: number) => {
    setScores((prev) => ({
      ...prev,
      [contentId]: { ...prev[contentId], [side]: value },
    }));
  };

  const total1 = Object.values(scores).reduce((s, v) => s + (v.score1 ?? 0), 0);
  const total2 = Object.values(scores).reduce((s, v) => s + (v.score2 ?? 0), 0);

  const isEditingResult = match.status === "completed";

  const handleSave = async () => {
    if (total1 === total2) {
      toast.error("Tổng điểm không được hoà, vui lòng nhập lại");
      return;
    }
    setSaving(true);
    try {
      const contentScores = matchContents.map((c) => ({
        content_id: c.id,
        label: c.label,
        score1: scores[c.id]?.score1 ?? 0,
        score2: scores[c.id]?.score2 ?? 0,
      }));
      const res = await onSaved(match.id, contentScores, total1, total2);
      if (res === "deferred") return;
      toast.success("Đã lưu kết quả trận đấu");
      handleClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Lưu kết quả thất bại");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[250] bg-[var(--surface)] flex flex-col transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"
        }`}
    >
      <div
        className="flex-shrink-0 flex items-center gap-3 px-4 pb-4 border-b border-[var(--border)]"
        style={{ paddingTop: "max(calc(env(safe-area-inset-top) + 1rem), 1.5rem)" }}
      >
        <BackButton onClick={handleClose} variant="icon" />
        <h2 className="text-base font-bold text-[var(--text)]">
          {isEditingResult ? "Sửa điểm trận đấu" : "Nhập điểm trận đấu"}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-5 max-w-md mx-auto w-full space-y-4">
        <div className="text-center">
          <p className="text-base font-bold text-[var(--text)]">
            {match.team1?.name} <span className="text-[var(--text-faint)] font-normal mx-1">vs</span>{" "}
            {match.team2?.name}
          </p>
          <p className="text-xs text-[var(--text-faint)] mt-1">
            {round ? `Lượt ${round.round_number}` : ""}
            {match.court_number ? ` · Sân ${match.court_number}` : ""}
          </p>
        </div>

        {matchContents.map((c) => (
          <ContentScoreCard
            key={c.id}
            label={c.label}
            score1={scores[c.id]?.score1 ?? 0}
            score2={scores[c.id]?.score2 ?? 0}
            onChange1={(v) => setScore(c.id, "score1", v)}
            onChange2={(v) => setScore(c.id, "score2", v)}
          />
        ))}

        {(() => {
          const total1Status = total1 > total2 ? "win" : total1 < total2 ? "lose" : "neutral";
          const total2Status = total2 > total1 ? "win" : total2 < total1 ? "lose" : "neutral";
          const totalColorClass = (s: "win" | "lose" | "neutral") =>
            s === "win" ? "text-[var(--success)]" : s === "lose" ? "text-[var(--danger)]" : "text-[var(--text)]";

          return (
            <div className="rounded-2xl p-4 bg-[var(--surface-muted)] border border-[var(--border)]">
              <p className="text-sm font-bold text-[var(--text)] mb-3">Tổng điểm</p>
              <div className="flex items-center justify-center gap-4">
                <div
                  className={`w-16 h-14 rounded-xl bg-[var(--surface)] flex items-center justify-center text-2xl font-bold shadow-sm ${totalColorClass(total1Status)}`}
                >
                  {total1}
                </div>
                <span className="text-[var(--text-faint)] font-bold text-lg">-</span>
                <div
                  className={`w-16 h-14 rounded-xl bg-[var(--surface)] flex items-center justify-center text-2xl font-bold shadow-sm ${totalColorClass(total2Status)}`}
                >
                  {total2}
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      <div
        className="flex-shrink-0 px-4 pt-4 border-t border-[var(--border)] max-w-md mx-auto w-full"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" }}
      >
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-semibold shadow-sm shadow-emerald-200 disabled:opacity-60 transition-colors"
        >
          {saving ? "Đang lưu..." : "Lưu kết quả"}
        </button>
      </div>
    </div>
  );
}


function StatMembersModal({
  title,
  items,
  onClose,
}: {
  title: string;
  items: any[];
  onClose: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onClose);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"
        }`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-hidden flex flex-col transition-all duration-200 ease-out ${visible
          ? "opacity-100 scale-100 translate-y-0"
          : "opacity-0 scale-95 translate-y-2"
          }`}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[var(--border)] flex-shrink-0">
          <h3 className="font-bold text-[var(--text)]">
            {title} <span className="text-[var(--text-faint)] font-normal">({items.length})</span>
          </h3>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)]"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto flex-1 min-h-0 divide-y divide-[var(--border)]">
          {items.length === 0 ? (
            <p className="text-sm text-[var(--text-faint)] text-center py-10">
              Không có vận động viên nào
            </p>
          ) : (
            items.map((r) => (
              <div key={r.id} className="flex items-center gap-3 px-4 sm:px-5 py-3">
                <img
                  src={
                    r.users?.avatar_url ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      r.users?.full_name ?? r.guest_full_name ?? "?"
                    )}`
                  }
                  className="w-9 h-9 rounded-full object-cover flex-shrink-0 ring-2 ring-gray-50"
                  alt=""
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[var(--text)] truncate text-sm">
                    {r.users?.full_name ?? r.guest_full_name ?? "—"}
                  </p>
                  <p className="text-xs text-[var(--text-faint)] truncate">
                    {r.users?.phone ?? r.guest_phone ?? "—"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${r.role === "nam"
                      ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                      : "bg-[var(--pink-soft)] text-[var(--pink)]"
                      }`}
                  >
                    {r.role === "nam" ? "Nam" : "Nữ"}
                  </span>
                  <span
                    className="text-[10px] font-semibold rounded-full px-1.5 py-0.5"
                    style={levelPillStyle(r.level)}
                  >
                    {r.level ?? "—"}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${r.payment_status === "confirmed"
                      ? "bg-[var(--success-soft)] text-[var(--success)]"
                      : "bg-[var(--warning-soft)] text-[var(--warning)]"
                      }`}
                  >
                    {r.payment_status === "confirmed" ? "Đã TT" : "Chưa TT"}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-end px-4 sm:px-5 py-3 sm:py-3.5 border-t border-[var(--border)] flex-shrink-0">
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

function DrawingTeamsOverlay() {
  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-gray-900/60 backdrop-blur-[2px]">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-10 h-10 text-white animate-spin" />
        <p className="text-white font-semibold text-sm tracking-wide animate-pulse">
          Đang chia đội...
        </p>
      </div>
    </div>
  );
}

function PublicLinkPopover({
  publicLink,
  linkCopied,
  anchor,
  onCopy,
  onClose,
}: {
  publicLink: string;
  linkCopied: boolean;
  anchor: { top: number; left: number; right: number } | null;
  onCopy: () => void;
  onClose: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onClose);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <div
        className="fixed inset-0 z-[200]"
        onMouseDown={handleClose}
      />
      <div
        className={`fixed z-[201] w-[calc(100vw-2rem)] max-w-80 bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-xl p-4 transition-all duration-200 ease-out ${visible
          ? "opacity-100 scale-100 translate-y-0"
          : "opacity-0 scale-95 -translate-y-1"
          }`}
        style={
          anchor
            ? { top: anchor.top, right: anchor.right }
            : { top: 16, right: 16 }
        }
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-bold text-[var(--text)]">Link đăng ký công khai</p>
          <button
            onClick={handleClose}
            className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)]"
          >
            ✕
          </button>
        </div>
        <p className="text-xs text-[var(--text-faint)] mb-3 leading-relaxed">
          Chia sẻ link này để người chưa có tài khoản CLB cũng tự đăng ký thi đấu được.
        </p>
        <div className="flex items-center gap-2 bg-[var(--surface-muted)] border border-[var(--border)] rounded-xl px-3 py-2 mb-3">
          <span className="text-xs text-[var(--text)] truncate flex-1">{publicLink}</span>
          <button onClick={onCopy} title="Sao chép link" className="flex-shrink-0 text-[var(--primary)] hover:text-[var(--primary)]">
            {linkCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onCopy}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
          >
            {linkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            Sao chép
          </button>
          <a
            href={publicLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] text-xs font-semibold transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Mở trang
          </a>
        </div>
      </div >
    </>
  );
}

function TeamsModal({
  teams,
  unassigned,
  loading,
  clearing,
  exporting,
  drawing,
  composition,
  onClose,
  onClear,
  onExport,
  onDrawTeams,
}: {
  teams: any[];
  unassigned: any[];
  loading: boolean;
  clearing: boolean;
  exporting: boolean;
  drawing: boolean;
  composition: { role: "nam" | "nu"; level?: string | null; label?: string }[];
  onClose: () => void;
  onClear: () => void;
  onExport: () => void;
  onDrawTeams: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onClose);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const hasData = teams.length > 0 || unassigned.length > 0;

  const compositionOrder = useMemo(() => {
    const order = new Map<string, number>();
    (composition ?? []).forEach((c, idx) => {
      const key = `${c.role}_${c.level ?? "x"}`;
      if (!order.has(key)) order.set(key, idx);
    });
    return order;
  }, [composition]);

  const sortByComposition = (members: any[]) => {
    return [...(members ?? [])].sort((a, b) => {
      const rankA = compositionOrder.get(`${a.role}_${a.level ?? "x"}`) ?? 999;
      const rankB = compositionOrder.get(`${b.role}_${b.level ?? "x"}`) ?? 999;
      return rankA - rankB;
    });
  };

  return (
    <div
      className={`fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"
        }`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-3xl max-h-[88vh] overflow-hidden flex flex-col transition-all duration-200 ease-out ${visible
          ? "opacity-100 scale-100 translate-y-0"
          : "opacity-0 scale-95 translate-y-2"
          }`}
      >
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[var(--border)] flex-shrink-0">
          <h3 className="font-bold text-[var(--text)] text-sm sm:text-base truncate">
            Kết quả chia đội {teams.length > 0 && `(${teams.length} đội)`}
          </h3>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={onDrawTeams}
              disabled={drawing}
              title="Chia lại theo trình độ"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {drawing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Chia theo trình độ</span>
            </button>
            <button
              onClick={onExport}
              disabled={!hasData || exporting}
              title="Xuất Excel"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Xuất Excel</span>
            </button>
            <button
              onClick={handleClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)]"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-[var(--text-faint)] text-sm gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Đang tải...
            </div>
          ) : teams.length === 0 ? (
            <p className="text-sm text-[var(--text-faint)] text-center py-10">
              Chưa có đội nào được chia
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
              {teams.map((t: any) => (
                <div key={t.id} className="border border-[var(--border)] rounded-xl overflow-hidden">
                  <div className="flex items-center justify-between px-3.5 py-2.5 bg-[var(--surface-muted)]">
                    <p className="font-semibold text-[var(--text)] text-sm">{t.name}</p>
                    <span className="text-xs text-[var(--text-faint)]">{t.members?.length ?? 0} người</span>
                  </div>
                  <div className="divide-y divide-[var(--border)]">
                    {sortByComposition(t.members).map((m: any) => (
                      <div key={m.id} className="px-3.5 py-2.5 text-sm">
                        <div className="flex items-center gap-2 min-w-0 mb-1.5">
                          <img
                            src={
                              m.users?.avatar_url ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(m.users?.full_name ?? m.guest_full_name ?? "?")}`
                            }
                            className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                            alt=""
                          />
                          <span className="text-[var(--text)] font-medium truncate">
                            {m.users?.full_name ?? m.guest_full_name ?? "—"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap pl-9">
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${m.user_id
                              ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                              : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                              }`}
                          >
                            {m.user_id ? "Thành viên" : "Khách"}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${m.role === "nam" ? "bg-[var(--primary-soft)] text-[var(--primary)]" : "bg-[var(--pink-soft)] text-[var(--pink)]"
                              }`}
                          >
                            {m.role === "nam" ? "Nam" : "Nữ"}
                          </span>
                          <span
                            className="text-[10px] font-semibold rounded-full px-1.5 py-0.5"
                            style={levelPillStyle(m.level)}
                          >
                            {m.level ?? "—"}
                          </span>
                        </div>
                      </div>
                    ))}
                    {(t.members ?? []).length === 0 && (
                      <p className="text-xs text-[var(--text-faint)] text-center py-3">Chưa có thành viên</p>
                    )}
                  </div>
                </div>
              ))}

              {unassigned.length > 0 && (
                <div className="border border-[color-mix(in_srgb,var(--warning)_30%,transparent)] bg-[var(--warning-soft)] rounded-xl overflow-hidden sm:col-span-2">
                  <div className="px-3.5 py-2.5 bg-[var(--warning-soft)]">
                    <p className="font-semibold text-[var(--warning)] text-sm">
                      Chưa xếp đội ({unassigned.length})
                    </p>
                  </div>
                  <div className="divide-y divide-amber-50">
                    {sortByComposition(unassigned).map((m: any) => (
                      <div key={m.id} className="px-3.5 py-2.5 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[var(--text)] truncate">
                            {m.users?.full_name ?? m.guest_full_name ?? "—"}
                          </span>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${m.user_id
                                ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                                : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                                }`}
                            >
                              {m.user_id ? "Thành viên" : "Khách"}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${m.role === "nam" ? "bg-[var(--primary-soft)] text-[var(--primary)]" : "bg-[var(--pink-soft)] text-[var(--pink)]"
                                }`}
                            >
                              {m.role === "nam" ? "Nam" : "Nữ"}
                            </span>
                            <span
                              className="text-[10px] font-semibold rounded-full px-1.5 py-0.5"
                              style={levelPillStyle(m.level)}
                            >
                              {m.level ?? "—"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 sm:py-3.5 border-t border-[var(--border)] flex-shrink-0">
          <button
            onClick={onClear}
            disabled={clearing || !hasData}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] text-sm font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {clearing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            Xoá đội
          </button>
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}


function TeamMembersColumn({
  team,
  selectable = false,
  selectedIds = [],
  disabledIds,
  onToggle,
  registerRef,
  colorsMap,
}: {
  team: any;
  selectable?: boolean;
  selectedIds?: string[];
  disabledIds?: Set<string>;
  onToggle?: (memberId: string) => void;
  registerRef?: (memberId: string, el: HTMLButtonElement | null) => void;
  colorsMap?: Record<string, { color: string; label: string }[]>;
}) {
  return (
    <div className="bg-transparent">
      <div className="px-3.5 py-2.5 bg-[var(--surface-muted)] border border-[var(--border)] rounded-xl mb-2.5">
        <p className="font-semibold text-[var(--text)] text-sm truncate">{team?.name ?? "—"}</p>
        <p className="text-xs text-[var(--text-faint)]">{team?.members?.length ?? 0} người</p>
      </div>

      <div className="space-y-2.5">
        {(team?.members ?? []).map((m: any) => {
          const isSelected = selectedIds.includes(m.id);
          const isDisabled = !isSelected && (disabledIds?.has(m.id) ?? false);
          const memberColors = colorsMap?.[m.id] ?? [];
          const primaryColor = memberColors[0]?.color;

          return (
            <button
              type="button"
              key={m.id}
              ref={(el) => registerRef?.(m.id, el)}
              disabled={!selectable || isDisabled}
              onClick={() => selectable && !isDisabled && onToggle?.(m.id)}
              title={isDisabled ? "Không khớp vai trò/trình độ với lựa chọn bên đội kia" : undefined}
              style={
                !isSelected && !isDisabled && primaryColor
                  ? {
                    borderColor: primaryColor,
                    boxShadow: `0 2px 10px -3px ${primaryColor}66, 0 1px 2px rgba(0,0,0,0.04)`,
                  }
                  : undefined
              }
              className={`relative z-10 w-[78%] sm:w-full text-left px-3.5 py-3 rounded-xl border-2 text-sm transition-all duration-200 ease-out
                bg-[var(--surface)] flex items-center gap-2.5
                ${!primaryColor && !isSelected && !isDisabled ? "shadow-[0_2px_8px_-2px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)]" : ""}
                ${selectable && !isDisabled ? "cursor-pointer hover:shadow-[0_6px_16px_-4px_rgba(0,0,0,0.12)] hover:-translate-y-0.5" : ""}
                ${isDisabled ? "opacity-40 grayscale cursor-not-allowed" : ""}
                ${isSelected
                  ? "border-blue-400 bg-[var(--primary-soft)] shadow-[0_4px_14px_-2px_rgba(37,99,235,0.3)] -translate-y-0.5"
                  : primaryColor && !isDisabled
                    ? ""
                    : "border-[var(--border)]"
                }`}
            >
              {selectable && (
                <span
                  className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${isSelected ? "bg-blue-600 border-blue-600" : "border-[var(--border-strong)]"
                    }`}
                >
                  {isSelected && <Check className="w-2.5 h-2.5 text-white" />}
                </span>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0 mb-1.5">
                  <img
                    src={
                      m.users?.avatar_url ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(m.users?.full_name ?? m.guest_full_name ?? "?")}`
                    }
                    className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                    alt=""
                  />
                  <span className="text-[var(--text)] font-medium break-words leading-snug min-w-0">
                    {m.users?.full_name ?? m.guest_full_name ?? "—"}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap pl-9">
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${m.user_id ? "bg-[var(--primary-soft)] text-[var(--primary)]" : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                      }`}
                  >
                    {m.user_id ? "Thành viên" : "Khách"}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${m.role === "nam" ? "bg-[var(--primary-soft)] text-[var(--primary)]" : "bg-[var(--pink-soft)] text-[var(--pink)]"
                      }`}
                  >
                    {m.role === "nam" ? "Nam" : "Nữ"}
                  </span>
                  <span className="text-[10px] font-semibold rounded-full px-1.5 py-0.5" style={levelPillStyle(m.level)}>
                    {m.level ?? "—"}
                  </span>
                </div>

                {memberColors.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap mt-1.5 pl-9">
                    {memberColors.map((c, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 text-[9px] font-semibold px-1.5 py-0.5 rounded-full text-white"
                        style={{ background: c.color }}
                      >
                        {c.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </button>
          );
        })}
        {(team?.members ?? []).length === 0 && (
          <p className="text-xs text-[var(--text-faint)] text-center py-3">Chưa có thành viên</p>
        )}
      </div>
    </div>
  );
}

function sortMembersByLineupOrder(
  members: any[],
  lineups: any[],
  side: "team1" | "team2",
) {
  const orderMap = new Map<string, number>();
  let idx = 0;
  for (const l of lineups) {
    const ids: string[] = side === "team1" ? (l.team1_player_ids ?? []) : (l.team2_player_ids ?? []);
    for (const id of ids) {
      if (!orderMap.has(id)) orderMap.set(id, idx++);
    }
  }
  return [...members].sort((a, b) => {
    const ai = orderMap.has(a.id) ? orderMap.get(a.id)! : Infinity;
    const bi = orderMap.has(b.id) ? orderMap.get(b.id)! : Infinity;
    return ai - bi;
  });
}

type ConnectorLine = { id: string; x1: number; y1: number; x2: number; y2: number };

function MatchMembersModal({
  matchId,
  team1,
  team2,
  matchContents,
  matchStatus = "pending",
  onLineupsChange,
  onMatchStatusChanged,
  onClose,
}: {
  matchId: string;
  team1: any;
  team2: any;
  matchContents: { id: string; label: string }[];
  matchStatus?: "completed" | "ongoing" | "pending";
  onLineupsChange?: (matchId: string, lineups: any[]) => void;
  onMatchStatusChanged?: (matchId: string, status: "pending" | "ongoing" | "completed") => void;
  onClose: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onClose);

  const canEditLineup = matchStatus !== "completed";

  const [lineups, setLineups] = useState<any[]>([]);
  const [loadingLineups, setLoadingLineups] = useState(true);
  const [removingContentId, setRemovingContentId] = useState<string | null>(null);

  const [selectedTeam1, setSelectedTeam1] = useState<string[]>([]);
  const [selectedTeam2, setSelectedTeam2] = useState<string[]>([]);
  const [showContentModal, setShowContentModal] = useState(false);

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const [connectors, setConnectors] = useState<{ segments: ConnectorSegment[]; points: ConnectorPoint[] }>({
    segments: [],
    points: [],
  });

  const rolesOf = (team: any, ids: string[]) =>
    ids
      .map((id) => (team?.members ?? []).find((m: any) => m.id === id)?.role)
      .filter(Boolean) as string[];

  // iPad / tablet xoay ngang và desktop: 2 cột
  const [isWide, setIsWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px) and (min-height: 600px) and (orientation: landscape)");
    const update = () => setIsWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const gridRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const memberElRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const registerMemberRef = (id: string, el: HTMLButtonElement | null) => {
    if (el) memberElRefs.current.set(id, el);
    else memberElRefs.current.delete(id);
  };

  const recalcLines = () => {
    const container = gridRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();

    const getPoint = (id: string, side: "left" | "right") => {
      const el = memberElRefs.current.get(id);
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      return {
        x: (side === "right" ? rect.right : rect.left) - containerRect.left,
        y: rect.top + rect.height / 2 - containerRect.top,
      };
    };

    const allSegments: ConnectorSegment[] = [];
    const allPoints: ConnectorPoint[] = [];

    const sideOpts = isMobile
      ? { team1Side: "right" as const, team2Side: "right" as const, team1Direction: 1 as const, team2Direction: 1 as const }
      : { team1Side: "right" as const, team2Side: "left" as const, team1Direction: 1 as const, team2Direction: -1 as const };

    const labelMaxX = containerRect.width;

    lineups.forEach((l, idx) => {
      const color = MATCH_CONTENT_COLOR[l.content_label] ?? "#1c3d5a";
      const inset = 22 + idx * (isMobile ? 12 : 16);
      const curveBias = idx % 2 === 0 ? -1 : 1;

      const labelDY = (idx - (lineups.length - 1) / 2) * 22;
      const { segments, points } = buildGroupLines(
        l.team1_player_ids ?? [],
        l.team2_player_ids ?? [],
        getPoint,
        {
          keyPrefix: `saved-${l.content_id}`,
          color,
          dashed: false,
          label: l.content_label,
          inset,
          curveBias,
          labelDY,
          labelMaxX,
          ...sideOpts,
        },
      );
      allSegments.push(...segments);
      allPoints.push(...points);
    });

    if (selectedTeam1.length > 0 || selectedTeam2.length > 0) {
      const { segments, points } = buildGroupLines(selectedTeam1, selectedTeam2, getPoint, {
        keyPrefix: "live",
        color: "#2563eb",
        dashed: true,
        inset: 22,
        curveBias: 0,
        labelMaxX,
        ...sideOpts,
      });
      allSegments.push(...segments);
      allPoints.push(...points);
    }

    setConnectors({ segments: allSegments, points: allPoints });
  };

  useEffect(() => {
    const raf = requestAnimationFrame(recalcLines);
    return () => cancelAnimationFrame(raf);
  }, [selectedTeam1, selectedTeam2, lineups, isMobile]);

  useEffect(() => {
    const onUpdate = () => recalcLines();
    window.addEventListener("resize", onUpdate);
    const scrollEl = scrollRef.current;
    scrollEl?.addEventListener("scroll", onUpdate, { passive: true });
    return () => {
      window.removeEventListener("resize", onUpdate);
      scrollEl?.removeEventListener("scroll", onUpdate);
    };
  }, [selectedTeam1, selectedTeam2, lineups, isMobile]);

  // Vẽ lại đường nối khi sơ đồ đổi kích thước (xoay máy, đổi bố cục)
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => recalcLines());
    observer.observe(el);
    return () => observer.disconnect();
  }, [selectedTeam1, selectedTeam2, lineups, isMobile, isWide]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const loadLineups = async () => {
    setLoadingLineups(true);
    try {
      const { data } = await eventsAdminApi.getMatchLineups(matchId);
      const fetched = data.lineups ?? [];
      setLineups(fetched);
      onLineupsChange?.(matchId, fetched);
    } catch {
      toast.error("Không tải được đội hình thi đấu");
    } finally {
      setLoadingLineups(false);
    }
  };

  useEffect(() => {
    loadLineups();
  }, [matchId]);

  const toggleTeam1 = (id: string) =>
    setSelectedTeam1((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleTeam2 = (id: string) =>
    setSelectedTeam2((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const clearSelection = () => {
    setSelectedTeam1([]);
    setSelectedTeam2([]);
  };

  const sortedTeam1 = useMemo(() => {
    if (!team1) return team1;
    return { ...team1, members: sortMembersByLineupOrder(team1.members ?? [], lineups, "team1") };
  }, [team1, lineups]);

  const sortedTeam2 = useMemo(() => {
    if (!team2) return team2;
    return { ...team2, members: sortMembersByLineupOrder(team2.members ?? [], lineups, "team2") };
  }, [team2, lineups]);

  const handleSelectContent = async (content: { id: string; label: string }) => {
    try {
      await eventsAdminApi.upsertMatchLineup(matchId, {
        content_id: content.id,
        content_label: content.label,
        team1_player_ids: selectedTeam1,
        team2_player_ids: selectedTeam2,
      });
      toast.success(`Đã ghép đội hình cho nội dung "${content.label}"`);
      setShowContentModal(false);
      clearSelection();
      await loadLineups();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Ghép đội hình thất bại");
    }
  };

  const handleRemoveLineup = async (contentId: string) => {
    setRemovingContentId(contentId);
    try {
      const { data } = await eventsAdminApi.removeMatchLineup(matchId, contentId);
      toast.success("Đã xoá đội hình");
      if (data?.match_reset_to_pending) {
        onMatchStatusChanged?.(matchId, "pending");
      }
      await loadLineups();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Xoá đội hình thất bại");
    } finally {
      setRemovingContentId(null);
    }
  };

  const memberName = (team: any, id: string) => {
    const m = (team?.members ?? []).find((x: any) => x.id === id);
    return m?.users?.full_name ?? m?.guest_full_name ?? "—";
  };

  const hasSelection = selectedTeam1.length > 0 || selectedTeam2.length > 0;

  const memberColorMap = useMemo(() => {
    const map: Record<string, { color: string; label: string }[]> = {};
    for (const l of lineups) {
      const color = MATCH_CONTENT_COLOR[l.content_label] ?? "#1c3d5a";
      for (const id of l.team1_player_ids ?? []) {
        if (!map[id]) map[id] = [];
        map[id].push({ color, label: l.content_label });
      }
      for (const id of l.team2_player_ids ?? []) {
        if (!map[id]) map[id] = [];
        map[id].push({ color, label: l.content_label });
      }
    }
    return map;
  }, [lineups]);

  const allContentsMatched = useMemo(
    () =>
      matchContents.length > 0 &&
      matchContents.every((c) => lineups.some((l) => l.content_id === c.id)),
    [matchContents, lineups],
  );

  const roleLevelKey = (m: any) => `${m.role}_${m.level ?? "x"}`;

  const countsByKey = (team: any, ids: string[]) => {
    const map = new Map<string, number>();
    for (const id of ids) {
      const m = (team?.members ?? []).find((x: any) => x.id === id);
      if (!m) continue;
      const k = roleLevelKey(m);
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return map;
  };

  // Tính danh sách id bị khoá ở "thisTeam" dựa theo tổ hợp vai trò+trình độ mà "otherTeam" đã chọn
  function computeDisabledIds(
    otherTeamCounts: Map<string, number>,
    thisTeam: any,
    thisSelectedIds: string[],
    otherSelectedLength: number,
  ) {
    if (otherSelectedLength === 0) return new Set<string>();
    const disabled = new Set<string>();
    for (const m of thisTeam?.members ?? []) {
      if (thisSelectedIds.includes(m.id)) continue; // đã chọn thì vẫn cho bấm để bỏ chọn
      const k = roleLevelKey(m);
      const needed = otherTeamCounts.get(k) ?? 0;
      const alreadySelectedSameKey = thisSelectedIds.filter((id) => {
        const mm = (thisTeam?.members ?? []).find((x: any) => x.id === id);
        return mm && roleLevelKey(mm) === k;
      }).length;
      if (alreadySelectedSameKey >= needed) disabled.add(m.id);
    }
    return disabled;
  }

  const team1Counts = useMemo(
    () => countsByKey(team1, selectedTeam1),
    [team1, selectedTeam1],
  );
  const team2Counts = useMemo(
    () => countsByKey(team2, selectedTeam2),
    [team2, selectedTeam2],
  );

  const isSinglesContext = selectedTeam1.length <= 1 && selectedTeam2.length <= 1;

  const disabledTeam1Ids = useMemo(
    () =>
      isSinglesContext
        ? computeDisabledIds(team2Counts, team1, selectedTeam1, selectedTeam2.length)
        : new Set<string>(),
    [isSinglesContext, team2Counts, team1, selectedTeam1, selectedTeam2.length],
  );
  const disabledTeam2Ids = useMemo(
    () =>
      isSinglesContext
        ? computeDisabledIds(team1Counts, team2, selectedTeam2, selectedTeam1.length)
        : new Set<string>(),
    [isSinglesContext, team1Counts, team2, selectedTeam2, selectedTeam1.length],
  );


  return (
    <>
      <style>{`
        @media (pointer: coarse) and (min-width: 900px) and (min-height: 600px) and (orientation: landscape) {
          .mm-big.mm-big { max-width: 96vw; max-height: 94vh; }
          .mm-big [class~="text-[9px]"] { font-size: 12px; }
          .mm-big [class~="text-[10px]"] { font-size: 14px; }
          .mm-big [class~="text-[11px]"] { font-size: 15px; }
          .mm-big .text-xs { font-size: 15px; line-height: 1.5; }
          .mm-big .text-sm, .mm-big [class~="sm:text-base"] { font-size: 18px; line-height: 1.4; }
          .mm-big img.w-7 { width: 2.5rem; height: 2.5rem; }
          .mm-big svg text { font-size: 11px; }
        }
      `}</style>
      <div
        className={`fixed inset-0 z-[240] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
        onMouseDown={(e) => e.target === e.currentTarget}
      >
        <div
          className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full ${isWide ? "mm-big max-w-6xl" : "max-w-3xl"} max-h-[88vh] overflow-hidden flex flex-col transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"
            }`}
        >
          <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[var(--border)] flex-shrink-0">
            <h3 className="font-bold text-[var(--text)] text-sm sm:text-base truncate">
              {team1?.name} <span className="text-[var(--text-faint)] font-normal mx-1.5">vs</span> {team2?.name}
            </h3>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {(selectedTeam1.length > 0 || selectedTeam2.length > 0) && (
                <button
                  onClick={clearSelection}
                  title="Đặt lại lựa chọn"
                  className="flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-hover)] px-2.5 py-1.5 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Đặt lại
                </button>
              )}
              <button onClick={handleClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)]">
                ✕
              </button>
            </div>
          </div>

          <div ref={scrollRef} className={`p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 ${isWide ? "grid grid-cols-[minmax(0,1fr)_minmax(280px,360px)] gap-5 content-start items-start" : "space-y-5"} ${HIDE_SCROLLBAR_CLASS}`}>
            {matchContents.length > 0 && (
              !canEditLineup ? (
                <div className="bg-[var(--surface-muted)] border border-[var(--border)] rounded-xl p-3 col-span-full">
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 text-[var(--text-faint)]" />
                    Trận đấu đã bắt đầu / đã có kết quả nên không thể chỉnh sửa đội hình. Chỉ có thể xem lại.
                  </p>
                </div>
              ) : allContentsMatched ? (
                <div className="bg-[var(--success-soft)] border border-[color-mix(in_srgb,var(--success)_30%,transparent)] rounded-xl p-3 col-span-full">
                  <p className="text-xs text-[var(--success)] leading-relaxed flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 flex-shrink-0" />
                    Đã ghép đội hình đủ cho tất cả nội dung thi đấu. Xoá một đội hình bên dưới nếu muốn ghép lại.
                  </p>
                </div>
              ) : (
                <div className="bg-[var(--primary-soft)] border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] rounded-xl p-3 col-span-full">
                  <p className="text-xs text-[var(--primary)] leading-relaxed">
                    💡 Chọn vận động viên ở mỗi đội — người cùng đội sẽ tự nối cụm với nhau, rồi nối sang cụm đội kia. Đường{" "}
                    <span className="font-semibold">nét đứt xanh</span> là đang chọn tạm, đường{" "}
                    <span className="font-semibold">nét liền</span> là đội hình đã lưu.
                  </p>
                </div>
              )
            )}

            <div ref={gridRef} className={`relative grid items-start ${isWide ? "col-start-1 row-start-2 grid-cols-[repeat(2,minmax(0,260px))] justify-center gap-[clamp(130px,14vw,220px)]" : "grid-cols-1 sm:grid-cols-2 gap-10 sm:gap-[220px]"}`}>
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{ overflow: "visible", zIndex: 5 }}
              >
                {connectors.segments.map((s) => (
                  <ConnectorSegmentLine key={s.key} segment={s} />
                ))}
                {connectors.points.map((p) => (
                  <circle key={p.key} cx={p.x} cy={p.y} r={3.5} fill={p.color} />
                ))}
              </svg>

              <div className={isWide ? "w-full min-w-0" : "w-full sm:w-[220px] sm:ml-auto"}>
                <TeamMembersColumn
                  team={sortedTeam1}
                  selectable={canEditLineup && matchContents.length > 0 && !allContentsMatched}
                  selectedIds={selectedTeam1}
                  disabledIds={disabledTeam1Ids}
                  onToggle={toggleTeam1}
                  registerRef={registerMemberRef}
                  colorsMap={memberColorMap}
                />
              </div>
              <div className={isWide ? "w-full min-w-0" : "w-full sm:w-[220px] sm:mr-auto"}>
                <TeamMembersColumn
                  team={sortedTeam2}
                  selectable={canEditLineup && matchContents.length > 0 && !allContentsMatched}
                  selectedIds={selectedTeam2}
                  disabledIds={disabledTeam2Ids}
                  onToggle={toggleTeam2}
                  registerRef={registerMemberRef}
                  colorsMap={memberColorMap}
                />
              </div>
            </div>

            <div className={isWide ? "col-start-2 row-start-2 min-w-0" : ""}>
              <div className="flex flex-wrap items-center justify-between mb-2 gap-2">
                <h4 className="text-sm font-bold text-[var(--text)]">Đội hình đã ghép</h4>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <MatchStatusBadge status={matchStatus} />
                  {matchContents.length > 0 && (
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${allContentsMatched ? "bg-[var(--success-soft)] text-[var(--success)]" : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                        }`}
                    >
                      {lineups.length}/{matchContents.length} nội dung
                    </span>
                  )}
                </div>
              </div>

              {loadingLineups ? (
                <div className="flex items-center gap-2 text-sm text-[var(--text-faint)] py-4">
                  <Loader2 className="w-4 h-4 animate-spin" /> Đang tải...
                </div>
              ) : lineups.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-1.5 py-8 border border-dashed border-[var(--border)] rounded-xl">
                  <Users className="w-6 h-6 text-[var(--text-faint)]" />
                  <p className="text-xs text-[var(--text-faint)]">Chưa ghép đội hình cho nội dung nào</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {lineups.map((l) => {
                    const color = MATCH_CONTENT_COLOR[l.content_label] ?? "#1c3d5a";
                    const light = MATCH_CONTENT_LIGHT[l.content_label] ?? { bg: "#f3f4f6", icon: "🏆" };
                    return (
                      <div
                        key={l.content_id}
                        className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)]"
                      >
                        <div className="absolute left-0 top-0 bottom-0 w-1" style={{ background: color }} />
                        <div className="pl-4 pr-3.5 py-3">
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span
                              className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full text-white"
                              style={{ background: color }}
                            >
                              <span className="text-[11px]">{light.icon}</span>
                              {l.content_label}
                            </span>
                            {canEditLineup && (
                              <button
                                onClick={() => handleRemoveLineup(l.content_id)}
                                disabled={removingContentId === l.content_id}
                                className="p-1.5 hover:bg-[var(--danger-soft)] rounded-lg text-[var(--text-faint)] hover:text-[var(--danger)] transition-colors flex-shrink-0 disabled:opacity-50"
                              >
                                {removingContentId === l.content_id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-start gap-2">
                              <span className="text-[10px] font-semibold text-[var(--text-faint)] mt-1 w-14 flex-shrink-0 truncate">
                                {team1?.name}
                              </span>
                              <div className="flex flex-wrap gap-1 flex-1 min-w-0">
                                {l.team1_player_ids.map((id: string) => (
                                  <span
                                    key={id}
                                    className="text-[11px] font-medium text-[var(--text)] bg-[var(--surface-muted)] border border-[var(--border)] rounded-md px-1.5 py-0.5"
                                  >
                                    {memberName(team1, id)}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <div className="flex items-start gap-2">
                              <span className="text-[10px] font-semibold text-[var(--text-faint)] mt-1 w-14 flex-shrink-0 truncate">
                                {team2?.name}
                              </span>
                              <div className="flex flex-wrap gap-1 flex-1 min-w-0">
                                {l.team2_player_ids.map((id: string) => (
                                  <span
                                    key={id}
                                    className="text-[11px] font-medium text-[var(--text)] bg-[var(--surface-muted)] border border-[var(--border)] rounded-md px-1.5 py-0.5"
                                  >
                                    {memberName(team2, id)}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 sm:py-3.5 border-t border-[var(--border)] flex-shrink-0">
            {canEditLineup && hasSelection ? (
              <>
                <button onClick={clearSelection} className="px-3 py-2 rounded-lg text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)]">
                  Bỏ chọn ({selectedTeam1.length + selectedTeam2.length})
                </button>
                <button
                  onClick={() => setShowContentModal(true)}
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold transition-colors"
                >
                  Ghép nội dung thi đấu ({selectedTeam1.length} + {selectedTeam2.length})
                </button>
              </>
            ) : (
              <>
                <span />
                <button onClick={handleClose} className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)]">
                  Đóng
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {showContentModal && (
        <SelectMatchContentModal
          matchContents={matchContents}
          team1Name={team1?.name ?? "Đội 1"}
          team2Name={team2?.name ?? "Đội 2"}
          roles1={rolesOf(team1, selectedTeam1)}
          roles2={rolesOf(team2, selectedTeam2)}
          onClose={() => setShowContentModal(false)}
          onSelect={handleSelectContent}
        />
      )}
    </>
  );
}

function describeComposition(namCount: number, nuCount: number) {
  const parts: string[] = [];
  if (namCount > 0) parts.push(`${namCount} Nam`);
  if (nuCount > 0) parts.push(`${nuCount} Nữ`);
  return parts.length ? parts.join(" - ") : "chưa chọn ai";
}

function SelectMatchContentModal({
  matchContents,
  team1Name,
  team2Name,
  roles1,
  roles2,
  onClose,
  onSelect,
}: {
  matchContents: { id: string; label: string }[];
  team1Name: string;
  team2Name: string;
  roles1: string[];
  roles2: string[];
  onClose: () => void;
  onSelect: (content: { id: string; label: string }) => void;
}) {
  const { visible, handleClose } = useModalTransition(onClose);

  const namCount1 = roles1.filter((r) => r === "nam").length;
  const nuCount1 = roles1.filter((r) => r === "nu").length;
  const namCount2 = roles2.filter((r) => r === "nam").length;
  const nuCount2 = roles2.filter((r) => r === "nu").length;

  const hasSelection1 = roles1.length > 0;
  const hasSelection2 = roles2.length > 0;

  const shapeMismatch =
    hasSelection1 &&
    hasSelection2 &&
    (namCount1 !== namCount2 || nuCount1 !== nuCount2);

  const anyMatched = matchContents.some((c) =>
    matchesContentRequirement(c.label, roles1, roles2),
  );

  return (
    <div
      className={`fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"}`}
      >
        <div className="px-5 py-4 border-b border-[var(--border)]">
          <h3 className="font-bold text-[var(--text)]">Chọn nội dung thi đấu</h3>
          <p className="text-xs text-[var(--text-faint)] mt-1">
            {team1Name}: {namCount1} Nam · {nuCount1} Nữ &nbsp;·&nbsp; {team2Name}: {namCount2} Nam · {nuCount2} Nữ
          </p>
        </div>

        {shapeMismatch && !anyMatched && (
          <div className="mx-5 mt-4 flex items-start gap-2 rounded-xl border border-[color-mix(in_srgb,var(--warning)_30%,transparent)] bg-[var(--warning-soft)] px-3.5 py-3">
            <AlertTriangle className="w-4 h-4 text-[var(--warning)] flex-shrink-0 mt-0.5" />
            <p className="text-xs text-[var(--warning)] leading-relaxed">
              Thành phần 2 đội đang lệch nhau: <span className="font-semibold">{team1Name}</span> chọn{" "}
              <span className="font-semibold">{describeComposition(namCount1, nuCount1)}</span>,{" "}
              <span className="font-semibold">{team2Name}</span> chọn{" "}
              <span className="font-semibold">{describeComposition(namCount2, nuCount2)}</span>. Hai đội cần chọn
              cùng thành phần (cùng số Nam, cùng số Nữ) mới ghép được vào một nội dung thi đấu.
            </p>
          </div>
        )}

        <div className="p-3 space-y-1.5 max-h-[60vh] overflow-y-auto">
          {matchContents.map((c) => {
            const required = getContentPlayerCount(c.label);
            const genderReq = getContentGenderRequirement(c.label);
            const matched = matchesContentRequirement(c.label, roles1, roles2);
            const color = MATCH_CONTENT_COLOR[c.label] ?? "#1c3d5a";

            const requirementText =
              genderReq === "nam"
                ? `Cần ${required} Nam / đội`
                : genderReq === "nu"
                  ? `Cần ${required} Nữ / đội`
                  : genderReq === "mixed"
                    ? `Cần 1 Nam + 1 Nữ / đội`
                    : `Cần ${required} người / đội`;

            return (
              <button
                key={c.id}
                disabled={!matched}
                onClick={() => matched && onSelect(c)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl border text-left transition-colors ${matched
                  ? "border-[var(--border)] hover:border-[color-mix(in_srgb,var(--primary)_30%,transparent)] hover:bg-[var(--primary-soft)]"
                  : "border-[var(--border)] bg-[var(--surface-muted)] opacity-50 cursor-not-allowed"
                  }`}
              >
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ background: color }}
                >
                  {c.label.slice(0, 1)}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-[var(--text)]">{c.label}</span>
                  <span className="block text-xs text-[var(--text-faint)]">{requirementText}</span>
                </span>
              </button>
            );
          })}
          {matchContents.length === 0 && (
            <p className="text-sm text-[var(--text-faint)] text-center py-8">
              Giải đấu chưa cấu hình nội dung thi đấu
            </p>
          )}
        </div>
        <div className="flex justify-end px-5 py-3 border-t border-[var(--border)]">
          <button onClick={handleClose} className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm text-[var(--text-muted)] hover:bg-[var(--surface-hover)]">
            Huỷ
          </button>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  subPercent,
  icon,
  iconBg,
  pillLevel,
  onClick,
}: {
  label: string;
  value: number;
  sub?: string;
  subPercent?: number;
  icon?: string;
  iconBg?: string;
  pillLevel?: string;
  onClick?: () => void;
}) {
  const pill = pillLevel ? LEVEL_COLORS[pillLevel] : null;
  const animatedValue = useCountUp(value);
  const animatedPercent = useCountUp(subPercent ?? 0);

  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left w-full bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm p-3 sm:p-4 hover:shadow-md hover:border-[color-mix(in_srgb,var(--primary)_30%,transparent)] transition-all cursor-pointer"
    >
      <div className="flex items-start justify-between mb-2 sm:mb-2.5">
        <p className="text-[11px] sm:text-xs text-[var(--text-faint)] font-medium truncate pr-1">
          {label}
        </p>
        {pill ? (
          <span
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{ background: pill.bg, color: pill.text }}
          >
            {pillLevel}
          </span>
        ) : (
          <span
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center text-sm sm:text-base flex-shrink-0"
            style={{ background: iconBg }}
          >
            {icon}
          </span>
        )}
      </div>
      <p className="text-xl sm:text-2xl font-bold text-[var(--text)] tabular-nums">
        {Math.round(animatedValue)}
      </p>
      <p className="text-[11px] sm:text-xs text-[var(--text-faint)] mt-0.5 tabular-nums">
        {subPercent !== undefined ? `(${animatedPercent.toFixed(2)}%)` : sub}
      </p>
    </button>
  );
}

function LevelDonutCard({ stats }: { stats: any }) {
  const segments = [
    { key: "A", value: stats.A, color: "#1a9e5c" },
    { key: "B+", value: stats["B+"], color: "#7c3aed" },
    { key: "B", value: stats.B, color: "#f0a83e" },
    { key: "C", value: stats.C, color: "#0f9db0" },
  ];
  const total = stats.total || 1;
  let acc = 0;
  const radius = 40;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm p-4 sm:p-5">
      <h3 className="font-bold text-[var(--text)] mb-4 text-sm">
        Thống kê phân bố trình độ
      </h3>
      <div className="flex items-center gap-5">
        <svg
          viewBox="0 0 100 100"
          className="w-24 h-24 -rotate-90 flex-shrink-0"
        >
          {segments.map((s) => {
            const fraction = s.value / total;
            const dash = fraction * circumference;
            const offset = acc * circumference;
            acc += fraction;
            return (
              <circle
                key={s.key}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={s.color}
                strokeWidth="14"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
              />
            );
          })}
          <text
            x="50"
            y="46"
            textAnchor="middle"
            style={{ transform: "rotate(90deg)", transformOrigin: "50px 50px" }}
            fontSize="16"
            fontWeight="bold"
            fill="#111827"
          >
            {stats.total}
          </text>
          <text
            x="50"
            y="60"
            textAnchor="middle"
            style={{ transform: "rotate(90deg)", transformOrigin: "50px 50px" }}
            fontSize="8"
            fill="#9ca3af"
          >
            tổng
          </text>
        </svg>
        <div className="space-y-1.5 text-xs">
          {segments.map((s) => (
            <div key={s.key} className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: s.color }}
              />
              <span className="text-[var(--text-muted)]">
                {s.key} ({total ? ((s.value / total) * 100).toFixed(2) : "0.00"}
                %)
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function computeStandings(teams: any[], rounds: any[], adjustments: any[] = []) {
  const statsMap = new Map<string, {
    id: string; name: string; played: number; wins: number; losses: number;
    pointsFor: number; pointsAgainst: number; adjustment: number;
  }>();

  for (const t of teams ?? []) {
    statsMap.set(t.id, {
      id: t.id, name: t.name, played: 0, wins: 0, losses: 0,
      pointsFor: 0, pointsAgainst: 0, adjustment: 0,
    });
  }

  for (const r of rounds ?? []) {
    for (const m of r.matches ?? []) {
      if (m.status !== "completed") continue;
      const t1 = statsMap.get(m.team1?.id);
      const t2 = statsMap.get(m.team2?.id);
      if (!t1 || !t2) continue;

      t1.played += 1;
      t2.played += 1;
      t1.pointsFor += m.team1_score ?? 0;
      t1.pointsAgainst += m.team2_score ?? 0;
      t2.pointsFor += m.team2_score ?? 0;
      t2.pointsAgainst += m.team1_score ?? 0;

      if (m.team1_score > m.team2_score) {
        t1.wins += 1;
        t2.losses += 1;
      } else if (m.team2_score > m.team1_score) {
        t2.wins += 1;
        t1.losses += 1;
      }
    }
  }

  for (const a of adjustments ?? []) {
    const s = statsMap.get(a.team_id);
    if (s) s.adjustment += a.delta;
  }

  return Array.from(statsMap.values())
    .map((t) => ({
      ...t,
      total: t.pointsFor + t.adjustment,
      diff: t.pointsFor - t.pointsAgainst,
    }))
    .sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total;
      if (b.diff !== a.diff) return b.diff - a.diff;
      return b.wins - a.wins;
    });
}

function getPlayoffMatches(rounds: any[], playoffRoundNumber: number, teams: any[], adjustments: any[] = []) {
  const playoffRoundData = rounds.find((r) => r.round_number === playoffRoundNumber);
  if (!playoffRoundData) return [];

  const priorRounds = rounds.filter((r) => r.round_number < playoffRoundNumber);
  const standings = computeStandings(teams, priorRounds, adjustments);
  const rank1 = standings[0]?.id;
  const rank2 = standings[1]?.id;
  const rank3 = standings[2]?.id;
  const rank4 = standings[3]?.id;

  const teamById = new Map((teams ?? []).map((t: any) => [t.id, t]));

  const LABEL_ORDER: Record<string, number> = {
    "Tranh hạng Nhất - Nhì": 0,
    "Tranh hạng Ba - Tư": 1,
  };

  return (playoffRoundData.matches ?? [])
    .map((m: any) => {
      const t1Id = m.team1?.id;
      const t2Id = m.team2?.id;
      const pairIds = [t1Id, t2Id];
      let label = "Trận tranh hạng";
      if (pairIds.includes(rank1) && pairIds.includes(rank2)) label = "Tranh hạng Nhất - Nhì";
      else if (pairIds.includes(rank3) && pairIds.includes(rank4)) label = "Tranh hạng Ba - Tư";
      return {
        ...m,
        label,
        team1: teamById.get(t1Id) ?? m.team1,
        team2: teamById.get(t2Id) ?? m.team2,
      };
    })
    .sort((a: any, b: any) => (LABEL_ORDER[a.label] ?? 99) - (LABEL_ORDER[b.label] ?? 99));
}

function RankBadge({ rank }: { rank: number }) {
  const topStyles: Record<number, string> = {
    1: "bg-amber-400 text-white",
    2: "bg-gray-300 text-white",
    3: "bg-orange-400 text-white",
  };
  return (
    <span
      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${topStyles[rank] ?? "bg-[var(--surface-muted)] text-[var(--text-muted)]"
        }`}
    >
      {rank}
    </span>
  );
}


function TeamStatsModal({
  team,
  rank,
  rounds,
  playoffRoundNumber,
  onClose,
}: {
  team: any;
  rank: number;
  rounds: any[];
  playoffRoundNumber?: number | null;
  onClose: () => void;
}) {
  const { visible, handleClose } = useModalTransition(onClose);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const teamMatches = useMemo(() => {
    const list: any[] = [];
    for (const r of rounds ?? []) {
      for (const m of r.matches ?? []) {
        if (m.status !== "completed") continue;
        const isT1 = m.team1?.id === team.id;
        const isT2 = m.team2?.id === team.id;
        if (!isT1 && !isT2) continue;

        const own = (isT1 ? m.team1_score : m.team2_score) ?? 0;
        const opp = (isT1 ? m.team2_score : m.team1_score) ?? 0;

        const contentScores = (m.content_scores ?? []).map((c: any) => ({
          label: c.label,
          own: (isT1 ? c.score1 : c.score2) ?? 0,
          opp: (isT1 ? c.score2 : c.score1) ?? 0,
        }));

        list.push({
          id: m.id,
          roundNumber: r.round_number,
          isPlayoff: playoffRoundNumber != null && r.round_number === playoffRoundNumber,
          opponentName: (isT1 ? m.team2?.name : m.team1?.name) ?? "—",
          own,
          opp,
          result: own > opp ? "win" : own < opp ? "lose" : "draw",
          contentScores,
        });
      }
    }
    return list.sort((a, b) => a.roundNumber - b.roundNumber);
  }, [rounds, team.id, playoffRoundNumber]);

  const rows = [
    { label: "Trận đã đấu", value: team.played, color: "text-[var(--text)]" },
    { label: "Thắng", value: team.wins, color: "text-[var(--success)]" },
    { label: "Thua", value: team.losses, color: "text-[var(--danger)]" },
    { label: "Điểm ghi được", value: team.pointsFor, color: "text-[var(--primary)]" },
    ...(team.adjustment !== 0
      ? [{
        label: "Điều chỉnh",
        value: team.adjustment > 0 ? `+${team.adjustment}` : team.adjustment,
        color: team.adjustment > 0 ? "text-[var(--success)]" : "text-[var(--danger)]",
      }]
      : []),
    { label: "Tổng điểm", value: team.total, color: "text-[var(--text)]" },
  ];

  const sideColor = (a: number, b: number) =>
    a > b ? "text-[var(--success)]" : a < b ? "text-[var(--danger)]" : "text-[var(--text-muted)]";

  return (
    <div
      className={`fixed inset-0 z-[260] flex items-center justify-center p-4 bg-black/40 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={`bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-sm md:max-w-4xl max-h-[88vh] overflow-hidden flex flex-col transition-all duration-200 ease-out ${visible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2"
          }`}
      >
        <div className="px-5 pt-5 pb-4 text-center border-b border-[var(--border)] relative flex-shrink-0">
          <button
            onClick={handleClose}
            className="absolute right-3 top-3 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)]"
          >
            ✕
          </button>
          <div className="flex items-center justify-center gap-2">
            <RankBadge rank={rank} />
            <h3 className="font-black text-[var(--text)] text-lg md:text-2xl truncate">{team.name}</h3>
          </div>
        </div>

        <div className={`flex-1 min-h-0 overflow-y-auto p-4 md:p-6 space-y-4 md:space-y-0 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-5 md:items-start ${HIDE_SCROLLBAR_CLASS}`}>
          <div className="space-y-2 md:sticky md:top-0">
            {rows.map((r) => (
              <div key={r.label} className="flex items-center justify-between px-4 py-2.5 md:py-3.5 rounded-xl bg-[var(--surface-muted)]">
                <span className="text-sm md:text-base text-[var(--text-muted)]">{r.label}</span>
                <span className={`text-base md:text-2xl font-bold tabular-nums ${r.color}`}>{r.value}</span>
              </div>
            ))}
          </div>

          <div>
            <p className="text-xs md:text-sm font-bold text-[var(--text-muted)] uppercase tracking-wide mb-2 px-1">
              Các trận đã đấu ({teamMatches.length})
            </p>

            {teamMatches.length === 0 ? (
              <p className="text-xs text-[var(--text-faint)] text-center py-6 border border-dashed border-[var(--border)] rounded-xl">
                Chưa có trận nào hoàn thành
              </p>
            ) : (
              <div className="space-y-2">
                {teamMatches.map((m) => (
                  <div key={m.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] md:text-sm font-semibold text-[var(--text-faint)] uppercase">
                        {m.isPlayoff ? "Tranh hạng" : `Lượt ${m.roundNumber}`}
                      </span>
                      <span
                        className={`text-[10px] md:text-sm font-semibold px-2 md:px-3 py-0.5 md:py-1 rounded-full ${m.result === "win"
                          ? "bg-[var(--success-soft)] text-[var(--success)]"
                          : m.result === "lose"
                            ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                            : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                          }`}
                      >
                        {m.result === "win" ? "Thắng" : m.result === "lose" ? "Thua" : "Hoà"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 mt-1.5">
                      <p className="text-sm md:text-lg truncate min-w-0">
                        <span className="text-[var(--text-faint)]">vs </span>
                        <span className={`font-semibold ${sideColor(m.opp, m.own)}`}>{m.opponentName}</span>
                      </p>
                      <p className="text-lg md:text-2xl font-bold tabular-nums flex-shrink-0">
                        <span className={sideColor(m.own, m.opp)}>{m.own}</span>
                        <span className="text-[var(--text-faint)] mx-1">-</span>
                        <span className={sideColor(m.opp, m.own)}>{m.opp}</span>
                      </p>
                    </div>

                    {m.contentScores.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {m.contentScores.map((c: any, i: number) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 text-[10px] md:text-sm font-semibold px-1.5 md:px-2.5 py-0.5 md:py-1 rounded-md bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text-muted)]"
                          >
                            {c.label}
                            <span className="tabular-nums">
                              <span className={sideColor(c.own, c.opp)}>{c.own}</span>
                              <span className="text-[var(--text-faint)]">-</span>
                              <span className={sideColor(c.opp, c.own)}>{c.opp}</span>
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 pb-5 pt-3 border-t border-[var(--border)] flex-shrink-0">
          <button
            onClick={handleClose}
            className="w-full py-2.5 md:py-3 rounded-xl border border-[var(--border)] text-sm md:text-base font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

const RANK_ROW_STYLE: Record<number, { card: string }> = {
  1: {
    card: "border-[color-mix(in_srgb,var(--warning)_30%,transparent)] bg-gradient-to-r from-amber-50 to-white",
  },
  2: {
    card: "border-[var(--border)] bg-gradient-to-r from-gray-50 to-white",
  },
  3: {
    card: "border-[color-mix(in_srgb,var(--warning)_30%,transparent)] bg-gradient-to-r from-orange-50 to-white",
  },
};


function TournamentStandingsScreen({
  teams, rounds, playoffRoundNumber = null,
  adjustments = [], adjustLocked = false,
  onAddAdjustment, onRemoveAdjustment,
  ended, choiceMode, onClose, onBackToActivity,
  onEndTournament, endingTournament, onContinueTournament, continuingTournament,
}: {
  teams: any[];
  rounds: any[];
  playoffRoundNumber?: number | null;
  adjustments?: any[];
  adjustLocked?: boolean;
  onAddAdjustment?: (teamId: string, delta: number, reason: string) => Promise<void>;
  onRemoveAdjustment?: (adjId: string) => Promise<void>;
  ended?: boolean;
  choiceMode?: boolean;
  onClose: () => void;
  onBackToActivity?: () => void;
  onEndTournament?: () => void;
  endingTournament?: boolean;
  onContinueTournament?: () => void;
  continuingTournament?: boolean;
}) {
  const standings = useMemo(() => computeStandings(teams, rounds, adjustments), [teams, rounds, adjustments]);
  const totalPlayed = useMemo(
    () => standings.reduce((sum, t) => sum + t.played, 0) / 2,
    [standings],
  );
  const [selectedTeam, setSelectedTeam] = useState<{ team: any; rank: number } | null>(null);
  const [adjustTeamId, setAdjustTeamId] = useState<string | null>(null);
  const adjustTeam = standings.find((t) => t.id === adjustTeamId) ?? null;

  return (
    <div className="fixed inset-0 z-[225] bg-[var(--surface)] flex flex-col">
      <div
        className="flex-shrink-0 flex items-center gap-3 px-4 sm:px-6 pb-4 border-b border-[var(--border)]"
        style={{ paddingTop: "max(calc(env(safe-area-inset-top) + 1rem), 1.5rem)" }}
      >
        <BackButton onClick={onClose} variant="icon" />
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-[var(--text)] leading-tight">Bảng xếp hạng</h2>
          <p className="text-xs text-[var(--text-faint)] mt-0.5">
            {totalPlayed > 0 ? `Đã tính ${totalPlayed} trận đấu` : "Chưa có trận nào hoàn thành"}
          </p>
        </div>
        <HomeButton />
      </div>


      {choiceMode && (
        <div
          className="flex-shrink-0 flex flex-col gap-2 px-4 sm:px-6 pt-4 border-t border-[var(--border)] max-w-2xl mx-auto w-full"
          style={{ paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" }}
        >
          <p className="text-xs text-[var(--text-faint)] text-center mb-1">
            Tất cả các trận vòng tròn đã hoàn thành. Bạn muốn kết thúc giải đấu hay tiếp tục thi đấu tranh hạng?
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={onContinueTournament}
              disabled={continuingTournament || endingTournament}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--primary-soft)] text-[var(--primary)] text-sm font-semibold hover:bg-[var(--primary-soft)] disabled:opacity-50 transition-colors"
            >
              {continuingTournament ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Swords className="w-4 h-4" />
              )}
              Tiếp tục giải đấu
            </button>
            <button
              onClick={onEndTournament}
              disabled={continuingTournament || endingTournament}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold shadow-sm shadow-blue-200 disabled:opacity-50 transition-colors"
            >
              {endingTournament ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Flag className="w-4 h-4" />
              )}
              Kết thúc giải đấu
            </button>
          </div>
        </div>
      )}


      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 max-w-2xl mx-auto w-full">
        {standings.length === 0 ? (
          <p className="text-sm text-[var(--text-faint)] text-center py-14">Chưa có đội nào</p>
        ) : (
          <div className="space-y-2.5">
            {standings.map((t, idx) => {
              const rank = idx + 1;

              return (
                <div
                  key={t.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedTeam({ team: t, rank })}
                  onKeyDown={(e) =>
                    e.key === "Enter" && setSelectedTeam({ team: t, rank })
                  }
                  className={`flex items-center gap-3 px-3.5 py-3.5 rounded-2xl border shadow-sm cursor-pointer hover:shadow-md active:scale-[0.99] transition-all ${RANK_ROW_STYLE[rank] ?? "border-[var(--border)] bg-[var(--surface)] hover:border-[color-mix(in_srgb,var(--primary)_30%,transparent)]"
                    }`}
                >
                  <RankBadge rank={rank} />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[var(--text)] truncate">{t.name}</p>
                      <div className="flex items-baseline gap-1.5 flex-shrink-0">
                        {t.adjustment !== 0 && (
                          <span
                            className={`text-[11px] font-semibold ${t.adjustment > 0 ? "text-[var(--success)]" : "text-[var(--danger)]"
                              }`}
                          >
                            {t.adjustment > 0 ? "+" : ""}
                            {t.adjustment}
                          </span>
                        )}
                        <span className="text-lg font-black text-[var(--primary)] tabular-nums">
                          {t.total}
                        </span>
                        <span className="text-[10px] text-[var(--text-faint)]">điểm</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[var(--text-faint)] mt-1">
                      {t.played} trận ·{" "}
                      <span className="text-[var(--success)] font-medium">{t.wins} thắng</span> ·{" "}
                      <span className="text-[var(--danger)] font-medium">{t.losses} thua</span>
                    </p>
                  </div>

                  {onAddAdjustment && (
                    <button
                      type="button"
                      title="Cộng / trừ điểm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAdjustTeamId(t.id);
                      }}
                      className="w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-faint)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)] hover:border-[color-mix(in_srgb,var(--primary)_30%,transparent)] transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {ended && !choiceMode && (
        <div
          className="flex-shrink-0 flex items-center gap-2 px-4 sm:px-6 pt-4 border-t border-[var(--border)] max-w-2xl mx-auto w-full"
          style={{ paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" }}
        >
          <button
            onClick={onClose}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[var(--border)] text-[var(--text)] text-sm font-semibold hover:bg-[var(--surface-hover)] transition-colors"
          >
            <RotateCcw className="w-4 h-4" /> Xem lịch sử
          </button>
          <button
            onClick={onBackToActivity ?? onClose}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-slate-900 to-blue-900 hover:from-slate-800 hover:to-blue-800 text-white text-sm font-semibold shadow-sm shadow-blue-200 transition-colors"
          >
            Về trang hoạt động
          </button>
        </div>
      )}

      {selectedTeam &&
        createPortal(
          <TeamStatsModal
            team={selectedTeam.team}
            rank={selectedTeam.rank}
            rounds={rounds}
            playoffRoundNumber={playoffRoundNumber}
            onClose={() => setSelectedTeam(null)}
          />,
          document.body,
        )}

      {adjustTeam &&
        createPortal(
          <AdjustPointsModal
            team={adjustTeam}
            history={adjustments.filter((a) => a.team_id === adjustTeam.id)}
            locked={adjustLocked}
            onClose={() => setAdjustTeamId(null)}
            onSubmit={(delta, reason) => onAddAdjustment!(adjustTeam.id, delta, reason)}
            onRemove={(id) => onRemoveAdjustment!(id)}
          />,
          document.body,
        )}
    </div>
  );
}
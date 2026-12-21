import type { ReactNode } from "react";
import type { Tone } from "@/components/admin/sessions/session-ui";

// Badge trạng thái phía member: nền đậm, chữ trắng
const SOLID: Record<string, string> = {
    primary: "bg-blue-600",
    success: "bg-emerald-700",
    warning: "bg-amber-700",
    danger: "bg-red-600",
    neutral: "bg-slate-600",
};

export function Chip({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
    return (
        <span
            className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white ${SOLID[tone] ?? SOLID.neutral}`}
        >
            {children}
        </span>
    );
}

"use client";
import { Flower2, Moon, Sun } from "lucide-react";
import { changeThemeAnimated, useThemeStore } from "@/lib/theme";
import { useTetFx } from "@/components/common/TetEffects";

const OPTIONS = [
    { value: "light", label: "Sáng", Icon: Sun },
    { value: "dark", label: "Tối", Icon: Moon },
    { value: "tet", label: "Tết", Icon: Flower2 },
] as const;

export function ThemePicker() {
    const resolved = useThemeStore((s) => s.resolved);

    const fx = useTetFx();

    return (
        <div className="space-y-2">
        <div role="group" aria-label="Chọn giao diện" className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
            {OPTIONS.map(({ value, label, Icon }) => {
                const active = resolved === value;
                return (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        onClick={(e) => {
                            const r = e.currentTarget.getBoundingClientRect();
                            changeThemeAnimated(value, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
                        }}
                        className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-colors ${active
                            ? "bg-[var(--surface)] text-[var(--primary)] shadow-sm"
                            : "text-[var(--text-muted)]"
                            }`}
                    >
                        <Icon className="h-4 w-4" />
                        {label}
                    </button>
                );
            })}
        </div>
        {resolved === "tet" && (
            <label className="flex cursor-pointer items-center justify-between px-1 text-sm text-[var(--text-muted)]">
                Hiệu ứng hoa rơi, đèn lồng, pháo hoa
                <input type="checkbox" checked={fx.on} onChange={(e) => fx.set(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
            </label>
        )}
        </div>
    );
}

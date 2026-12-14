"use client";

export type BetSize = 1 | 2 | 3;

const OPTIONS: BetSize[] = [1, 2, 3];

/**
 * Tab chọn thể thức 1v1 / 2v2 / 3v3 (dùng chung cho admin và member).
 * `available` = số người đã điểm danh; thể thức cần quá số này bị khoá.
 */
export default function BetFormatTabs({
  value,
  onChange,
  available,
}: {
  value: BetSize;
  onChange: (v: BetSize) => void;
  available: number;
}) {
  const index = OPTIONS.indexOf(value);
  return (
    <div>
      <div
        role="tablist"
        aria-label="Thể thức"
        className="relative grid grid-cols-3 rounded-xl bg-[var(--surface-muted)] p-1"
      >
        <span
          aria-hidden
          className="absolute bottom-1 left-1 top-1 rounded-lg bg-[var(--surface)] shadow-sm transition-transform duration-300 ease-out"
          style={{
            width: "calc((100% - 0.5rem) / 3)",
            transform: `translateX(${index * 100}%)`,
          }}
        />
        {OPTIONS.map((n) => {
          const active = value === n;
          const disabled = n * 2 > available;
          return (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={disabled}
              onClick={() => onChange(n)}
              className={`relative z-10 h-10 rounded-lg text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                active ? "text-[var(--primary)]" : "text-[var(--text-muted)]"
              }`}
            >
              {n} vs {n}
            </button>
          );
        })}
      </div>
      {available < 6 && (
        <p className="mt-1.5 text-xs text-[var(--text-faint)]">
          Đã điểm danh {available} người · 2v2 cần 4, 3v3 cần 6.
        </p>
      )}
    </div>
  );
}

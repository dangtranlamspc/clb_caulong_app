"use client";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { useThemeStore } from "@/lib/theme";

const KEY = "bnb-tet-fx";

/** Người dùng có thể tắt riêng hiệu ứng mà vẫn giữ màu Tết. */
export const useTetFx = create<{ on: boolean; set: (on: boolean) => void; load: () => void }>((set) => ({
    on: true,
    set: (on) => {
        try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { }
        set({ on });
    },
    load: () => {
        try { set({ on: localStorage.getItem(KEY) !== "0" }); } catch { }
    },
}));

/* Vị trí cố định (không random) để không bị nhảy khi render lại. Mỗi bông chỉ rơi một lượt. */
const FLOWERS = Array.from({ length: 18 }, (_, i) => ({
    left: (i * 61 + 4) % 94,
    size: 18 + ((i * 5) % 11),
    fall: 5 + ((i * 7) % 4),
    delay: ((i * 13) % 18) * 0.2,
    mai: i % 2 === 0,
}));
/** Bông rơi lâu nhất xong thì gỡ hẳn khỏi trang */
const FALL_MS = Math.max(...FLOWERS.map((f) => f.fall + f.delay)) * 1000 + 200;

/* Hoa mai: 5 cánh tròn màu vàng. Hoa đào: 5 cánh hồng có khía ở đầu cánh. */
const MAI_PETAL = "M20 20C12 17 9 9 13 4C17 0 23 0 27 4C31 9 28 17 20 20Z";
const DAO_PETAL = "M20 20C13 17 9 9 13 3C16 1 19 3 20 6C21 3 24 1 27 3C31 9 27 17 20 20Z";

function Flower({ mai, size }: { mai: boolean; size: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 40 40">
            {[0, 72, 144, 216, 288].map((a) => (
                <path
                    key={a}
                    d={mai ? MAI_PETAL : DAO_PETAL}
                    transform={`rotate(${a} 20 20)`}
                    fill={mai ? "#ffcb1f" : "#ff86ad"}
                    stroke={mai ? "#e59a00" : "#e0457c"}
                    strokeWidth="1"
                />
            ))}
            <circle cx="20" cy="20" r="4" fill={mai ? "#e8690b" : "#c2185b"} />
            {[36, 108, 180, 252, 324].map((a) => (
                <circle key={a} cx="20" cy="13.5" r="1.3" transform={`rotate(${a} 20 20)`} fill={mai ? "#c2410c" : "#ffe066"} />
            ))}
        </svg>
    );
}

function FallingFlowers() {
    const [done, setDone] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setDone(true), FALL_MS);
        return () => clearTimeout(t);
    }, []);

    if (done) return null;

    return (
        <div className="tet-motion">
            {FLOWERS.map((f, i) => (
                <span key={i} className="tet-fall" style={{ left: `${f.left}%`, animationDuration: `${f.fall}s`, animationDelay: `${f.delay}s` }}>
                    <span className="tet-flutter">
                        <Flower mai={f.mai} size={f.size} />
                    </span>
                </span>
            ))}
        </div>
    );
}

function Lantern({ side, delay }: { side: "left" | "right"; delay: number }) {
    return (
        <div className="tet-lantern" style={{ [side]: 2, animationDelay: `${delay}s` }}>
            <svg width="22" height="54" viewBox="0 0 22 54">
                <path d="M11 0V9" stroke="#d99a00" strokeWidth="1.2" />
                <rect x="6" y="8" width="10" height="4" rx="1" fill="#f2b632" />
                <ellipse cx="11" cy="23" rx="10.5" ry="12" fill="#d7141f" />
                <ellipse cx="11" cy="23" rx="5" ry="12" fill="none" stroke="#ffd666" strokeWidth=".8" />
                <path d="M11 11V35" stroke="#ffd666" strokeWidth=".8" />
                <rect x="6" y="34" width="10" height="4" rx="1" fill="#f2b632" />
                <path d="M8 38v12M11 38v15M14 38v12" stroke="#d99a00" strokeWidth="1.2" />
            </svg>
        </div>
    );
}

function Fireworks() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.scale(dpr, dpr);

        const colors = ["#d7141f", "#f2b632", "#ff6b81", "#ff8a00"];
        // 5 quả nổ lệch nhịp, mỗi quả 44 tia
        const bursts = [[0.3, 0.28], [0.72, 0.2], [0.5, 0.42], [0.2, 0.16], [0.8, 0.38]].map(([x, y], i) => ({
            x: x * w,
            y: y * h,
            at: 500 + i * 320,
            color: colors[i % colors.length],
            sparks: Array.from({ length: 44 }, (_, k) => ({
                a: (k / 44) * Math.PI * 2,
                v: 50 + Math.random() * 80,
            })),
        }));

        let raf = 0;
        // Đang có splash (~2.7s) thì đợi splash xong mới bắn, không vẽ đè lên splash
        const splashLeft = document.documentElement.hasAttribute("data-nosplash")
            ? 0
            : Math.max(0, 2700 - performance.now());
        const start = performance.now() + splashLeft;
        const frame = (now: number) => {
            const t = now - start;
            ctx.clearRect(0, 0, w, h);
            for (const b of bursts) {
                const p = (t - b.at) / 1200;
                if (p < 0 || p > 1) continue;
                const spread = 1 - Math.pow(1 - p, 3);
                ctx.globalAlpha = 1 - p * p;
                ctx.fillStyle = b.color;
                for (const s of b.sparks) {
                    for (let tail = 0; tail < 3; tail++) {
                        const d = s.v * Math.max(0, spread - tail * 0.06);
                        ctx.beginPath();
                        ctx.arc(b.x + Math.cos(s.a) * d, b.y + Math.sin(s.a) * d + 40 * p * p, 2.4 - tail * 0.7, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }
            if (t < 3200) raf = requestAnimationFrame(frame);
            else ctx.clearRect(0, 0, w, h);
        };
        raf = requestAnimationFrame(frame);
        return () => cancelAnimationFrame(raf);
    }, []);

    return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[10002] h-full w-full" />;
}

export function TetEffects() {
    const tet = useThemeStore((s) => s.resolved === "tet");
    const { on, load } = useTetFx();

    useEffect(() => load(), [load]);

    if (!tet || !on) return null;

    return (
        <>
            {/* Pháo hoa bắn một lượt mỗi khi mở app hoặc bật theme Tết */}
            <div className="tet-motion"><Fireworks /></div>
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
                <Lantern side="left" delay={0} />
                <Lantern side="right" delay={-1.6} />
                <FallingFlowers />
            </div>
        </>
    );
}

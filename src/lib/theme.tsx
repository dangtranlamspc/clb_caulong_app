"use client";
import { useEffect } from "react";
import { create } from "zustand";
import { Moon, Sun, Monitor } from "lucide-react";
import { flushSync } from "react-dom";

export const lightTokens = {
    bg: "#f4f6fa",
    surface: "#ffffff",
    surfaceMuted: "#f3f4f6",
    surfaceHover: "#eef1f6",
    border: "#e5e7eb",
    borderStrong: "#d1d5db",

    text: "#111827",
    textMuted: "#4b5563",
    textFaint: "#9ca3af",
    textOnBrand: "#ffffff",

    primary: "#2563eb",
    primarySoft: "#dbeafe",
    accent: "#06b6d4",
    success: "#059669",
    successSoft: "#d1fae5",
    warning: "#d97706",
    warningSoft: "#fef3c7",
    danger: "#ef4444",
    dangerSoft: "#fee2e2",
    pink: "#ec4899",
    pinkSoft: "#fce7f3",

    purple: "#7c3aed",
    purpleSoft: "#ede9fe",

    shimmer: "rgba(255,255,255,0.6)",


    headerBg: "#ffffff",
    headerBorder: "#e5e7eb",
    headerText: "#10192f",
    headerTextMuted: "#6b7280",
    headerBtnBg: "rgba(16,25,47,0.05)",
    headerBtnBorder: "rgba(16,25,47,0.10)",
    headerBtnText: "#374151",
    logoFilter: "brightness(0)",

    navBg: "#ffffff",
    navBorder: "#e5e7eb",
    navShadow: "0 8px 24px rgba(16,25,47,0.14)",
    navIcon: "#9ca3af",
    navIconActive: "#2563eb",
    navIconActiveBg: "#dbeafe",
    navLabel: "#9ca3af",
    navLabelActive: "#2563eb",
    navDotBorder: "#ffffff",

    fabBg: "#ffffff",
    fabBorder: "#e5e7eb",
    fabText: "#2563eb",
    fabShadow: "0 8px 24px -6px rgba(16,25,47,0.28)",
    fabPulse: "radial-gradient(circle,rgba(37,99,235,0.14),transparent 65%)",

    brandGradient:
        "linear-gradient(135deg,#183153 0%,#102744 40%,#10192f 70%,#1a1035 100%)",
    heroGradient: "linear-gradient(135deg,#2563eb 0%,#1d4ed8 50%,#0d9488 100%)",

    overlay: "rgba(15,23,42,0.5)",
    shadow: "0 4px 16px rgba(16,25,47,0.10)",
    shadowStrong: "0 10px 24px rgba(16,25,47,0.35)",
} as const;

export type ThemeTokens = { [K in keyof typeof lightTokens]: string };

export const darkTokens: ThemeTokens = {
    bg: "#0b1220",
    surface: "#131c2e",
    surfaceMuted: "#1b2638",
    surfaceHover: "#222f45",
    border: "#25324a",
    borderStrong: "#34445f",

    text: "#e8edf6",
    textMuted: "#aab6cb",
    textFaint: "#6b7a93",
    textOnBrand: "#ffffff",

    primary: "#60a5fa",
    primarySoft: "#1e3a6e",
    accent: "#22d3ee",
    success: "#34d399",
    successSoft: "#124034",
    warning: "#fbbf24",
    warningSoft: "#4a3410",
    danger: "#f87171",
    dangerSoft: "#3a1717",
    pink: "#f472b6",
    pinkSoft: "#3a1730",

    purple: "#a78bfa",
    purpleSoft: "#33245f",

    shimmer: "rgba(255,255,255,0.07)",

    headerBg: "linear-gradient(135deg,#101f38 0%,#0a1a30 40%,#080f1f 70%,#120b26 100%)",
    headerBorder: "rgba(255,255,255,0.08)",
    headerText: "#ffffff",
    headerTextMuted: "rgba(255,255,255,0.5)",
    headerBtnBg: "rgba(255,255,255,0.07)",
    headerBtnBorder: "rgba(255,255,255,0.12)",
    headerBtnText: "rgba(255,255,255,0.75)",
    logoFilter: "none",

    navBg: "linear-gradient(135deg,#183153 0%,#102744 40%,#10192f 70%,#1a1035 100%)",
    navBorder: "rgba(255,255,255,0.08)",
    navShadow: "0 10px 24px rgba(0,0,0,0.6)",
    navIcon: "rgba(255,255,255,0.5)",
    navIconActive: "#ffffff",
    navIconActiveBg: "rgba(255,255,255,0.16)",
    navLabel: "rgba(255,255,255,0.4)",
    navLabelActive: "#ffffff",
    navDotBorder: "#10192f",

    fabBg: "linear-gradient(135deg,#1d3a5f,#12283f)",
    fabBorder: "rgba(255,255,255,0.15)",
    fabText: "#ffffff",
    fabShadow: "0 8px 24px -6px rgba(0,0,0,0.5)",
    fabPulse: "radial-gradient(circle,rgba(255,255,255,0.18),transparent 65%)",

    brandGradient:
        "linear-gradient(135deg,#101f38 0%,#0a1a30 40%,#080f1f 70%,#120b26 100%)",
    heroGradient: "linear-gradient(135deg,#1e3a8a 0%,#1e40af 50%,#0f766e 100%)",

    overlay: "rgba(0,0,0,0.65)",
    shadow: "0 4px 16px rgba(0,0,0,0.45)",
    shadowStrong: "0 10px 24px rgba(0,0,0,0.6)",
};

// Giao diện Tết: nền sáng, đỏ may mắn + vàng mai. Chỉ ghi đè những token khác giao diện sáng.
const HOA_MAI =
    "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%20160%2064%27%20fill%3D%27%23ffd666%27%20opacity%3D%27.3%27%3E%3Cg%20transform%3D%27translate%28132%2014%29%20scale%281.2%29%27%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%280%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%2872%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28144%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28216%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28288%29%27/%3E%3Ccircle%20r%3D%273%27%20fill%3D%27%23e8590c%27/%3E%3C/g%3E%3Cg%20transform%3D%27translate%28104%2048%29%20scale%280.8%29%27%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%280%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%2872%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28144%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28216%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28288%29%27/%3E%3Ccircle%20r%3D%273%27%20fill%3D%27%23e8590c%27/%3E%3C/g%3E%3Cg%20transform%3D%27translate%28150%2050%29%20scale%280.6%29%27%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%280%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%2872%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28144%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28216%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28288%29%27/%3E%3Ccircle%20r%3D%273%27%20fill%3D%27%23e8590c%27/%3E%3C/g%3E%3Cg%20transform%3D%27translate%2872%208%29%20scale%280.5%29%27%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%280%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%2872%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28144%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28216%29%27/%3E%3Cellipse%20cy%3D%27-7%27%20rx%3D%275%27%20ry%3D%277%27%20transform%3D%27rotate%28288%29%27/%3E%3Ccircle%20r%3D%273%27%20fill%3D%27%23e8590c%27/%3E%3C/g%3E%3C/svg%3E\")";
const TET_RED = "linear-gradient(135deg,#d7141f 0%,#b10f1a 55%,#8a0b16 100%)";

export const tetTokens: ThemeTokens = {
    ...lightTokens,
    bg: "#fdf4e7",
    surface: "#fffdf9",
    surfaceMuted: "#fbefdf",
    surfaceHover: "#f8e7d0",
    border: "#f0dcc0",
    borderStrong: "#e3c497",
    text: "#3d1210",
    textMuted: "#73403a",
    textFaint: "#a9827a",

    primary: "#c4101c",
    primarySoft: "#ffe3de",
    accent: "#d99a00",
    purple: "#b4530a",
    purpleSoft: "#ffedd0",

    headerBg: `${HOA_MAI} right center / auto 100% no-repeat, ${TET_RED}`,
    headerBorder: "#f2b632",
    headerText: "#ffe7a3",
    headerTextMuted: "rgba(255,240,205,0.75)",
    headerBtnBg: "rgba(255,231,163,0.14)",
    headerBtnBorder: "rgba(255,231,163,0.35)",
    headerBtnText: "#ffe7a3",
    logoFilter: "none",

    navBg: TET_RED,
    navBorder: "#f2b632",
    navShadow: "0 10px 24px rgba(138,11,22,0.35)",
    navIcon: "rgba(255,236,190,0.65)",
    navIconActive: "#8a0b16",
    navIconActiveBg: "#ffd666",
    navLabel: "rgba(255,236,190,0.7)",
    navLabelActive: "#8a0b16",
    navDotBorder: "#b10f1a",

    fabBg: TET_RED,
    fabBorder: "#f2b632",
    fabText: "#ffe7a3",
    fabShadow: "0 8px 24px -6px rgba(138,11,22,0.5)",
    fabPulse: "radial-gradient(circle,rgba(242,182,50,0.3),transparent 65%)",

    brandGradient: TET_RED,
    heroGradient: "linear-gradient(135deg,#d7141f 0%,#c2250f 55%,#b45309 100%)",

    overlay: "rgba(61,18,16,0.55)",
    shadow: "0 4px 16px rgba(138,11,22,0.10)",
    shadowStrong: "0 10px 24px rgba(138,11,22,0.3)",
};

/* Nhiều nút/khối đang dùng thẳng class xanh, tím của Tailwind: đổi sang đỏ/vàng khi chọn Tết */
const TET_SHADES: Record<number, string> = {
    50: "#fff3f0", 100: "#ffe3de", 200: "#ffc9c0", 300: "#ffa99c", 400: "#f0665c",
    500: "#d7141f", 600: "#c4101c", 700: "#a50d17", 800: "#8a0b16", 900: "#6d0811",
};

const tetOverrides = () =>
    ["blue", "sky", "indigo", "violet", "cyan"]
        .flatMap((hue) =>
            Object.entries(TET_SHADES).map(([n, v]) => {
                const k = `${hue}-${n}`;
                return (
                    `.tet .bg-${k},.tet .hover\\:bg-${k}:hover{background-color:${v}}` +
                    `.tet .text-${k}{color:${v}}` +
                    `.tet .border-${k}{border-color:${v}}` +
                    `.tet .ring-${k}{--tw-ring-color:${v}}` +
                    `.tet .from-${k}{--tw-gradient-from:${v} var(--tw-gradient-from-position)}` +
                    `.tet .via-${k}{--tw-gradient-stops:var(--tw-gradient-from),${v} var(--tw-gradient-via-position),var(--tw-gradient-to)}` +
                    `.tet .to-${k},.tet .hover\\:to-${k}:hover{--tw-gradient-to:${v} var(--tw-gradient-to-position)}`
                );
            }),
        )
        .join("");

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());

const toVars = (t: ThemeTokens) =>
    Object.entries(t)
        .map(([k, v]) => `--${kebab(k)}:${v};`)
        .join("");

export const THEME_CSS = `
:root{${toVars(lightTokens)}color-scheme:light;}
.dark{${toVars(darkTokens)}color-scheme:dark;}
.tet{${toVars(tetTokens)}--tet-hero:${TET_RED};--tet-splash:${HOA_MAI} right top / min(90vw,420px) no-repeat, ${TET_RED};color-scheme:light;}
${tetOverrides()}
body{background:var(--bg);color:var(--text);}
`;

export const c = Object.fromEntries(
    Object.keys(lightTokens).map((k) => [k, `var(--${kebab(k)})`]),
) as ThemeTokens;

export const alpha = (token: keyof ThemeTokens, percent: number) =>
    `color-mix(in srgb, var(--${kebab(token)}) ${percent}%, transparent)`;


export type ThemeMode = "light" | "dark" | "system" | "tet";
type ResolvedTheme = "light" | "dark" | "tet";

const THEME_COLOR: Record<ResolvedTheme, string> = { light: "#183153", dark: "#080f1f", tet: "#b10f1a" };
const STORAGE_KEY = "bnb-theme";

const systemPrefersDark = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

const resolve = (mode: ThemeMode): ResolvedTheme =>
    mode === "system" ? (systemPrefersDark() ? "dark" : "light") : mode;

function applyToDom(resolved: ResolvedTheme) {
    const root = document.documentElement;
    root.classList.toggle("dark", resolved === "dark");
    root.classList.toggle("tet", resolved === "tet");
    root.style.colorScheme = resolved === "dark" ? "dark" : "light";
    document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", THEME_COLOR[resolved]);
}

type ThemeState = {
    mode: ThemeMode;
    resolved: ResolvedTheme;
    setMode: (m: ThemeMode) => void;
    toggle: () => void;
    hydrate: () => void;
};

export const useThemeStore = create<ThemeState>((set, get) => ({
    mode: "system",
    resolved: "light",
    setMode: (mode) => {
        try {
            localStorage.setItem(STORAGE_KEY, mode);
        } catch { }
        const resolved = resolve(mode);
        applyToDom(resolved);
        set({ mode, resolved });
    },
    toggle: () => get().setMode(get().resolved === "dark" ? "light" : "dark"),
    hydrate: () => {
        let mode: ThemeMode = "system";
        try {
            const saved = localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
            if (saved === "light" || saved === "dark" || saved === "system" || saved === "tet") {
                mode = saved;
            }
        } catch { }
        const resolved = resolve(mode);
        applyToDom(resolved);
        set({ mode, resolved });
    },
}));

export const THEME_INIT_SCRIPT = `
(function(){try{
  var m=localStorage.getItem("${STORAGE_KEY}")||"system";
  var d=m==="dark"||(m==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);
  var r=document.documentElement;
  if(d){r.classList.add("dark");}
  if(m==="tet"){r.classList.add("tet");}
  r.style.colorScheme=d?"dark":"light";
}catch(e){}})();
`;

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const hydrate = useThemeStore((s) => s.hydrate);
    const mode = useThemeStore((s) => s.mode);

    useEffect(() => {
        hydrate();
    }, [hydrate]);

    useEffect(() => {
        if (mode !== "system") return;
        const mq = window.matchMedia("(prefers-color-scheme: dark)");
        const onChange = () => useThemeStore.getState().setMode("system");
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, [mode]);

    return <>{children}</>;
}

export const useTheme = () => useThemeStore();

export function ThemeToggle({ className = "" }: { className?: string }) {
    const { mode, setMode } = useThemeStore();
    const next: Record<ThemeMode, ThemeMode> = {
        light: "dark",
        dark: "system",
        system: "tet",
        tet: "light",
    };
    const Icon = mode === "light" ? Sun : mode === "dark" ? Moon : Monitor;
    const label =
        mode === "light" ? "Giao diện sáng" : mode === "dark" ? "Giao diện tối" : mode === "tet" ? "Giao diện Tết" : "Theo hệ thống";

    return (
        <button
            type="button"
            onClick={() => setMode(next[mode])}
            title={label}
            aria-label={label}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${className}`}
            style={{
                background: "rgba(255,255,255,0.07)",
                border: "0.5px solid rgba(255,255,255,0.12)",
                color: "rgba(255,255,255,0.75)",
            }}
        >
            <Icon className="w-4 h-4" />
        </button>
    );
}


/** Đổi theme với hiệu ứng lan tròn từ điểm origin (toạ độ màn hình). */
export function changeThemeAnimated(
    mode: ThemeMode,
    origin?: { x: number; y: number },
) {
    const { setMode } = useThemeStore.getState();
    const doc = document as Document & {
        startViewTransition?: (cb: () => void) => {
            ready: Promise<void>;
            finished: Promise<void>;
        };
    };
    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!doc.startViewTransition || reduceMotion || !origin) {
        setMode(mode);
        return;
    }

    const { x, y } = origin;
    // Bán kính đủ lớn để phủ tới góc xa nhất của màn hình
    const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
    );

    const root = document.documentElement;
    root.classList.add("theme-switching");

    const transition = doc.startViewTransition(() => {
        // flushSync để React cập nhật xong trước khi trình duyệt chụp giao diện mới
        flushSync(() => setMode(mode));
    });

    transition.ready.then(() => {
        root.animate(
            {
                clipPath: [
                    `circle(0px at ${x}px ${y}px)`,
                    `circle(${radius}px at ${x}px ${y}px)`,
                ],
            },
            {
                duration: 650,
                easing: "cubic-bezier(0.4, 0, 0.2, 1)",
                pseudoElement: "::view-transition-new(root)",
            },
        );
    });

    transition.finished.finally(() => root.classList.remove("theme-switching"));
}
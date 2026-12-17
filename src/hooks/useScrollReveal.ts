import { useCallback, useEffect, useRef } from "react";

/**
 * Thanh cuộn tự ẩn: chỉ hiện khi đang cuộn, ngừng cuộn một lúc thì ẩn lại.
 * Dùng cùng class `scroll-autohide` (globals.css). Chỉ đổi data attribute trên DOM
 * nên không gây re-render.
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(hideAfterMs = 900) {
    const ref = useRef<T>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const onScroll = useCallback(() => {
        const el = ref.current;
        if (!el) return;
        el.dataset.scrolling = "true";
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            delete el.dataset.scrolling;
        }, hideAfterMs);
    }, [hideAfterMs]);

    useEffect(
        () => () => {
            if (timer.current) clearTimeout(timer.current);
        },
        [],
    );

    return { ref, onScroll };
}
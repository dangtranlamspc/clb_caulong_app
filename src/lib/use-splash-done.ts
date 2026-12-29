import { useEffect, useState } from "react";

/**
 * true khi splash đã chạy xong (hoặc không có splash).
 * Dùng để chưa tạo ô mật khẩu khi splash còn che màn hình: iOS thấy ô này trong DOM
 * là bật tự điền / Face ID ngay, kể cả khi nó đang bị che.
 */
export function useSplashDone() {
    const [done, setDone] = useState(false);

    useEffect(() => {
        const el = document.querySelector<HTMLElement>(".bnb-splash");
        const style = el && getComputedStyle(el);
        if (!el || style?.display === "none" || style?.visibility === "hidden") {
            setDone(true);
            return;
        }
        const onEnd = (e: AnimationEvent) => {
            // bỏ qua animation của các mảnh logo nổi bọt lên
            if (e.target === el && e.animationName === "bnbSplashOut") setDone(true);
        };
        el.addEventListener("animationend", onEnd);
        // phòng khi trình duyệt không bắn animationend (vd. app bị đưa xuống nền)
        const fallback = setTimeout(() => setDone(true), 4000);
        return () => {
            el.removeEventListener("animationend", onEnd);
            clearTimeout(fallback);
        };
    }, []);

    return done;
}
import { SPLASH_PIECES, SPLASH_RATIO } from "./splash-pieces";
import { TetGoat } from "@/components/common/TetGoat";

/* Splash "logo assembly": thuần CSS, render sẵn từ server nên hiện ngay trước khi JS chạy
   và tự ẩn sau ~2.7s. Mỗi phiên mở app chỉ hiện một lần. */

// [x, y, góc xoay, scale] lúc bắt đầu, thời điểm bắt đầu (s), thời lượng (s)
const MOTION: Record<string, [string, string, number, number, number, number]> = {
    cupL: ["-70vw", "30px", -40, 1, 0.05, 0.65],
    cupR: ["70vw", "30px", 40, 1, 0.05, 0.65],
    corkL: ["-40px", "160px", -90, 0.6, 0.4, 0.5],
    corkR: ["40px", "160px", 90, 0.6, 0.45, 0.5],
    foamL: ["-20px", "-140px", -12, 0.5, 0.65, 0.5],
    foamR: ["20px", "-140px", 12, 0.5, 0.75, 0.5],
    drop1: ["0px", "40px", 0, 0, 1.15, 0.35],
    drop2: ["-18px", "34px", 0, 0, 1.2, 0.35],
    drop3: ["-34px", "22px", 0, 0, 1.25, 0.35],
    sub: ["0px", "10px", 0, 1, 1.55, 0.4],
};

const CSS = `
.bnb-splash{position:fixed;inset:0;z-index:1000000;display:flex;align-items:center;justify-content:center;overflow:hidden;
  background:var(--tet-hero,linear-gradient(135deg,#183153 0%,#102744 40%,#10192f 70%,#1a1035 100%));
  animation:bnbSplashOut .35s ease-in 2.35s forwards}
html[data-nosplash] .bnb-splash{display:none}
.bnb-splash-logo{position:relative;width:min(64vw,260px);animation:bnbClink .3s ease-out 1.1s}
.bnb-splash-logo img{position:absolute;max-width:none;opacity:0;animation:bnbPiece var(--d) cubic-bezier(.2,.9,.3,1.25) var(--t) both}
@keyframes bnbPiece{from{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(var(--s))}30%{opacity:1}to{opacity:1;transform:none}}
@keyframes bnbClink{35%{transform:scale(1.07)}70%{transform:scale(.98)}}
@keyframes bnbSplashOut{to{opacity:0;visibility:hidden}}
@media (prefers-reduced-motion:reduce){
  .bnb-splash{animation-delay:.8s}
  .bnb-splash-logo,.bnb-splash-logo img{animation:none;opacity:1}
}
`;

// Đặt trong <head>: các lần tải lại trong cùng phiên (vd. đăng xuất) sẽ bỏ qua splash.
export const SPLASH_INIT_SCRIPT = `try{if(sessionStorage.getItem("bnb_splash"))document.documentElement.setAttribute("data-nosplash","");else sessionStorage.setItem("bnb_splash","1")}catch(e){}`;

export function SplashScreen() {
    return (
        <div className="bnb-splash" aria-hidden="true">
            <style dangerouslySetInnerHTML={{ __html: CSS }} />
            <div className="bnb-splash-logo" style={{ aspectRatio: SPLASH_RATIO }}>
                {SPLASH_PIECES.map((p) => {
                    // chữ "TEAM BNB" (t1..t7) nảy lên lần lượt
                    const [x, y, r, s, t, d] =
                        MOTION[p.id] ?? ["0px", "28px", 0, 0.6, 1.1 + Number(p.id.slice(1)) * 0.06, 0.4];
                    return (
                        <img
                            key={p.id}
                            src={p.src}
                            alt=""
                            style={{
                                left: `${p.left}%`,
                                top: `${p.top}%`,
                                width: `${p.width}%`,
                                "--x": x,
                                "--y": y,
                                "--r": `${r}deg`,
                                "--s": s,
                                "--t": `${t}s`,
                                "--d": `${d}s`,
                            } as React.CSSProperties}
                        />
                    );
                })}
            </div>
            <TetGoat run />
        </div>
    );
}

export async function ensureReceiptFonts() {
    try {
        if (!document.querySelector("link[data-receipt-fonts]")) {
            await new Promise<void>((resolve) => {
                const l = document.createElement("link");
                l.rel = "stylesheet";
                l.setAttribute("data-receipt-fonts", "1");
                l.href =
                    "https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Semi+Condensed:wght@500;600&family=Barlow+Condensed:wght@600;700&display=swap";
                l.onload = () => resolve();
                l.onerror = () => resolve();
                document.head.appendChild(l);
                setTimeout(resolve, 3000);
            });
        }
        const sample =
            "Biên lai giao dịch Sao kê ví Số dư hiện tại ĐđẾỂỄ Tiền sân cầu Tổng cộng QUÉT MÃ Lịch sử 0123456789.đ";
        await Promise.race([
            Promise.all([
                document.fonts.load("500 20px 'Barlow'", sample),
                document.fonts.load("600 20px 'Barlow'", sample),
                document.fonts.load("500 18px 'Barlow Semi Condensed'", sample),
                document.fonts.load("700 52px 'Barlow Condensed'", sample),
            ]),
            new Promise((r) => setTimeout(r, 3000)),
        ]);
    } catch {
    }
}

export function drawReceiptBackground(
    ctx: CanvasRenderingContext2D,
    bgImg: HTMLImageElement | null,
    W: number,
    H: number,
) {
    const base = ctx.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, "#f6f8fb");
    base.addColorStop(1, "#e7edf5");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    if (!bgImg) return;

    const iw = bgImg.naturalWidth;
    const ih = bgImg.naturalHeight;
    const k = W / iw;
    const fullH = ih * k;
    ctx.imageSmoothingQuality = "high";

    if (H <= fullH) {
        ctx.drawImage(bgImg, 0, 0, W, fullH);
        return;
    }

    const A = 0.55;
    const B = 0.68;
    const topH = ih * A * k;
    const botH = ih * (1 - B) * k;
    const bandH = ih * (B - A) * k;
    const midH = H - topH - botH;

    if (midH <= bandH * 4) {
        ctx.drawImage(bgImg, 0, ih * A, iw, ih * (B - A), 0, topH - 1, W, midH + 2);
    } else {
        let y = topH;
        let flip = false;
        while (y < topH + midH) {
            const h = Math.min(bandH, topH + midH - y);
            const srcH = h / k;
            if (!flip) {
                ctx.drawImage(bgImg, 0, ih * A, iw, srcH, 0, y - 0.5, W, h + 1);
            } else {
                ctx.save();
                ctx.translate(0, y);
                ctx.scale(1, -1);
                ctx.drawImage(bgImg, 0, ih * B - srcH, iw, srcH, 0, -h - 0.5, W, h + 1);
                ctx.restore();
            }
            y += h;
            flip = !flip;
        }
    }
    ctx.drawImage(bgImg, 0, 0, iw, ih * A, 0, 0, W, topH);
    ctx.drawImage(bgImg, 0, ih * B, iw, ih * (1 - B), 0, H - botH, W, botH);
}

/** Nền biên lai mẫu mới: gradient, hoa văn và logo chìm (theo sáng/tối) */
export function drawPatternBackground(
    ctx: CanvasRenderingContext2D,
    logoImg: HTMLImageElement | null,
    W: number,
    H: number,
    dark: boolean,
) {
    // ── nền: hoa văn kiểu biên lai ngân hàng + logo chìm ──
    const baseGrad = ctx.createLinearGradient(0, 0, W, H);
    baseGrad.addColorStop(0, dark ? "#0b1426" : "#f7faff");
    baseGrad.addColorStop(0.55, dark ? "#101d36" : "#eef4fd");
    baseGrad.addColorStop(1, dark ? "#0c1a33" : "#e2ecfb");
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = dark ? "rgba(122,184,255,0.10)" : "rgba(20,99,184,0.10)";
    // dải sóng mảnh ở đầu và cuối biên lai
    for (const base of [56, H - 70]) {
        for (let i = 0; i < 14; i++) {
            ctx.beginPath();
            for (let x = 0; x <= W; x += 3) {
                const y = base + i * 5 + Math.sin(x / 46 + i * 0.32) * 18;
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
    }
    // hoa thị (guilloche) ở hai góc
    for (const [cx, cy] of [[W, H * 0.3], [0, H * 0.72]]) {
        for (let k = 0; k < 18; k++) {
            ctx.beginPath();
            ctx.ellipse(cx, cy, 130, 46, (k * Math.PI) / 18, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    ctx.restore();

    // logo gốc màu trắng -> tô lại màu rồi in chìm giữa biên lai
    if (logoImg) {
        const mark = document.createElement("canvas");
        mark.width = logoImg.naturalWidth;
        mark.height = logoImg.naturalHeight;
        const m = mark.getContext("2d")!;
        m.drawImage(logoImg, 0, 0);
        m.globalCompositeOperation = "source-in";
        m.fillStyle = dark ? "#7ab8ff" : "#1463b8";
        m.fillRect(0, 0, mark.width, mark.height);
        const size = 310;
        ctx.save();
        ctx.globalAlpha = 0.07;
        ctx.drawImage(mark, (W - size) / 2, Math.max(230, H * 0.45 - size / 2), size, size);
        ctx.restore();
    }
}

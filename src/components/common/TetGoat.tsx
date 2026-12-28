/* Dê Tết (Đinh Mùi): SVG + CSS thuần nên chạy được trên splash trước khi JS tải xong. Chỉ hiện ở theme Tết.
   Không dùng gradient có id vì splash và màn chờ có thể cùng nằm trên một trang. */
const LINE = "#8a5a2b";
const WOOL = "#fff6e3";
const SHADE = "#f1ddb8";
const GOLD = "#ffd666";

const Leg = ({ x, alt, back }: { x: number; alt?: boolean; back?: boolean }) => (
    <g className={alt ? "tet-goat-leg alt" : "tet-goat-leg"}>
        <path d={`M${x} 122h14l-1 28h-12z`} fill={back ? SHADE : WOOL} stroke={LINE} strokeWidth="1.6" />
        {/* móng chẻ đôi */}
        <path d={`M${x} 148h14l2 9q-1 3-4 3h-10q-4 0-3-4z`} fill="#6b3f1d" stroke="#3d1f0b" strokeWidth="1.4" />
        <path d={`M${x + 7} 152v8`} stroke="#3d1f0b" strokeWidth="1.4" />
    </g>
);

/* Sừng cong ra sau, có các khía vân */
const Horn = () => (
    <g>
        <path d="M128 42C124 14 100 2 78 14C72 18 70 26 74 30C76 24 82 20 90 20C104 20 112 32 114 48Z" fill="#f2b632" stroke={LINE} strokeWidth="1.8" />
        <path d="M124 36C118 20 102 10 86 14" stroke="#ffe7a3" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M117 22l-9 9M105 14l-6 9M92 12l-3 9M80 16l2 7M123 33l-11 5" stroke="#b57d00" strokeWidth="1.6" strokeLinecap="round" />
    </g>
);

const Mai = ({ x, y, s }: { x: number; y: number; s: number }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
        {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cy="-6" rx="4.6" ry="6" transform={`rotate(${a})`} fill="#ffcb1f" stroke="#e08e00" strokeWidth=".8" />
        ))}
        <circle r="3" fill="#e8590c" />
    </g>
);

export function TetGoat({ run = false }: { run?: boolean }) {
    return (
        <div className={run ? "tet-goat run" : "tet-goat"} aria-hidden="true">
            <svg viewBox="0 0 200 180">
                {/* mây lành dưới chân */}
                <g fill="#ffe7a3" stroke={GOLD} strokeWidth="1.5" opacity=".9">
                    <path d="M22 174q-10-12 6-15q4-12 18-6q14-8 22 3q14-2 12 10q-2 8-14 8z" />
                    <path d="M118 174q-6-12 10-13q8-12 22-3q16-6 20 6q14 3 6 10z" />
                </g>
                <g className="tet-goat-body">
                    {/* đuôi xù */}
                    <path d="M46 98Q26 94 24 76q10 4 13 1q0 8 8 9q6 0 10 6z" fill={WOOL} stroke={LINE} strokeWidth="1.8" />
                    <Leg x={56} back />
                    <Leg x={112} alt back />
                    {/* thân lông xù */}
                    <path
                        d="M42 108q-8-12 5-18q0-14 16-12q7-12 21-5q11-10 24-1q14-6 21 7q15 1 13 16q10 9 0 19q1 15-16 16q-8 12-22 5q-12 10-25 1q-15 7-23-5q-16 1-13-12q-8-4-1-11z"
                        fill={WOOL} stroke={LINE} strokeWidth="2"
                    />
                    <path d="M52 112q6 8 14 3M62 92q5-7 12-2M118 122q8 3 12-5M60 126q8 6 16 0" stroke="#d9b98a" strokeWidth="2" fill="none" strokeLinecap="round" />
                    {/* áo gấm đỏ viền vàng, chữ Phúc cách điệu bằng hoa mai */}
                    <path d="M70 78Q94 70 116 80L120 118Q96 132 68 120Z" fill="#d7141f" stroke={GOLD} strokeWidth="3" />
                    <path d="M75 84Q94 78 111 85L114 113Q95 123 74 115Z" fill="none" stroke={GOLD} strokeWidth="1" strokeDasharray="3 3" />
                    <Mai x={93} y={100} s={1.25} />
                    {[72, 82, 92, 102, 112].map((x, i) => (
                        <path key={x} d={`M${x} ${i === 0 || i === 4 ? 121 : 125}v9`} stroke={GOLD} strokeWidth="2.5" strokeLinecap="round" />
                    ))}
                    <Leg x={76} alt />
                    <Leg x={130} />
                    <g className="tet-goat-head">
                        <g transform="translate(20 -2)">
                            <Horn />
                        </g>
                        {/* tai sau */}
                        <path d="M166 52Q190 40 198 52Q186 68 166 64Z" fill={SHADE} stroke={LINE} strokeWidth="1.8" />
                        {/* đầu */}
                        <path d="M110 72Q108 36 142 34Q172 32 176 62Q188 72 186 86Q184 102 162 104Q138 108 122 98Q110 90 110 72Z" fill={WOOL} stroke={LINE} strokeWidth="2" />
                        <Horn />
                        {/* mõm */}
                        <path d="M152 84Q154 70 170 72Q186 76 185 87Q182 100 166 100Q151 98 152 84Z" fill="#ffeccb" />
                        <ellipse cx="171" cy="80" rx="5.5" ry="3.8" fill="#e8798f" />
                        <path d="M171 84v5M162 89q5 6 9 0q4 6 10 0" stroke="#5a2b12" strokeWidth="1.8" fill="none" strokeLinecap="round" />
                        {/* mắt long lanh, chớp mắt */}
                        <g className="tet-goat-eyes">
                            {[138, 163].map((x) => (
                                <g key={x}>
                                    <ellipse cx={x} cy="63" rx="6.5" ry="8.5" fill="#3d1a0c" />
                                    <circle cx={x + 2} cy="59.5" r="2.6" fill="#fff" />
                                    <circle cx={x - 2.2} cy="67" r="1.3" fill="#fff" />
                                </g>
                            ))}
                        </g>
                        <path d="M131 55l-5-3M133 52l-3-5M170 55l5-3M168 52l3-5" stroke="#3d1a0c" strokeWidth="1.6" strokeLinecap="round" />
                        {/* má hồng */}
                        <ellipse cx="128" cy="80" rx="7.5" ry="4.5" fill="#ff8fa8" opacity=".65" />
                        <ellipse cx="180" cy="74" rx="4" ry="3.5" fill="#ff8fa8" opacity=".65" />
                        {/* tai trước */}
                        <path d="M122 56Q92 46 82 64Q98 82 124 70Z" fill={WOOL} stroke={LINE} strokeWidth="1.8" />
                        <path d="M117 60Q100 55 91 64Q103 74 119 67Z" fill="#ffb3c1" />
                        {/* chỏm lông, hoa mai cài đầu */}
                        <path d="M132 40q-2-12 10-9q4-10 13-1q12-4 10 9q-8-4-12 1q-7-7-12 0q-4-3-9 0z" fill={WOOL} stroke={LINE} strokeWidth="1.6" />
                        <Mai x={130} y={40} s={1.1} />
                        {/* râu */}
                        <path d="M154 102q4 12-3 24q-3-8-7-7q1 6-3 9q-7-12-3-24z" fill={WOOL} stroke={LINE} strokeWidth="1.6" />
                        {/* vòng cổ đỏ + chuông vàng */}
                        <path d="M116 92Q134 112 162 105L160 113Q132 121 112 100Z" fill="#d7141f" stroke={GOLD} strokeWidth="1.8" />
                        <circle cx="132" cy="119" r="9" fill={GOLD} stroke="#b57d00" strokeWidth="1.8" />
                        <path d="M124 119h16M132 121v6" stroke="#b57d00" strokeWidth="1.6" />
                        <circle cx="129" cy="115" r="2" fill="#fff" opacity=".8" />
                    </g>
                </g>
                {/* lấp lánh */}
                <g fill="#fff3bf">
                    {[[22, 40, 1], [52, 22, 0.7], [194, 120, 0.8]].map(([x, y, s], i) => (
                        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
                            <path className="tet-goat-spark" style={{ animationDelay: `${i * 0.4}s` }} d="M0-9Q1-1 9 0Q1 1 0 9Q-1 1-9 0Q-1-1 0-9Z" />
                        </g>
                    ))}
                </g>
            </svg>
        </div>
    );
}

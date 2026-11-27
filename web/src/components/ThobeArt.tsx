type Props = {
  color?: string | null;
  collar?: string;
  placket?: string;
  pocket?: string;
  sleeve?: string;
  sederi?: string;
  className?: string;
  title?: string;
  /** Zoom on a detail, e.g. "collar" for option thumbnails. */
  focus?: "collar" | "placket" | "pocket" | "sleeve" | "sederi";
};

const VIEWBOX = { collar: "62 14 76 56", placket: "60 30 80 130", pocket: "90 64 76 64", sleeve: "140 150 60 60", sederi: "30 20 140 230" } as const;

const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
/** Lighten (pct > 0) or darken (pct < 0) a #RRGGBB colour. */
export const shade = (hex: string, pct: number) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  const n = parseInt(m ? m[1] : "f4f1ea", 16);
  const f = (c: number) => clamp(pct < 0 ? c * (1 + pct) : c + (255 - c) * pct);
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, "0")).join("")}`;
};

/**
 * Stylised front view of a thobe. Used as a placeholder when no photo exists and as the live
 * preview in the designer (collar / placket / pocket / sleeve / sederi codes match the CMS seed).
 */
export default function ThobeArt({ color, collar = "classic-royal", placket = "hidden-buttons", pocket = "classic", sleeve = "plain", sederi = "none", className, title, focus }: Props) {
  const base = /^#[0-9a-f]{6}$/i.test(color || "") ? (color as string) : "#F4F1EA";
  const line = shade(base, -0.32);
  const deep = shade(base, -0.12);
  const id = `g${base.slice(1)}`;
  return (
    <svg viewBox={focus ? VIEWBOX[focus] : "0 0 200 360"} className={className} role="img" aria-label={title || "thobe"}>
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor={deep} />
          <stop offset=".45" stopColor={base} />
          <stop offset=".55" stopColor={base} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      </defs>
      {/* body + sleeves */}
      <path d="M72 32 Q100 42 128 32 L163 52 Q178 110 190 188 L170 195 L150 100 L157 350 L43 350 L50 100 L30 195 L10 188 Q22 110 37 52 Z"
        fill={`url(#${id})`} stroke={line} strokeWidth="1.6" strokeLinejoin="round" />
      {/* side seams */}
      <path d="M52 105 L46 345 M148 105 L154 345" stroke={line} strokeOpacity=".25" fill="none" />

      {/* cuffs */}
      {sleeve === "cufflinks" && (<g fill={deep} stroke={line} strokeWidth="1.2"><path d="M10 188 L30 195 L27 207 L7 200 Z" /><path d="M190 188 L170 195 L173 207 L193 200 Z" /><circle cx="18" cy="198" r="2" fill="#C6A355" /><circle cx="182" cy="198" r="2" fill="#C6A355" /></g>)}
      {sleeve === "square-cuff" && (<g fill={deep} stroke={line} strokeWidth="1.2"><path d="M11 182 L31 189 L30 196 L10 189 Z" /><path d="M189 182 L169 189 L170 196 L190 189 Z" /></g>)}
      {sleeve === "round-cuff" && (<g fill="none" stroke={line} strokeWidth="1.4"><path d="M11 183 Q20 190 31 189" /><path d="M189 183 Q180 190 169 189" /></g>)}

      {/* sederi (vest) */}
      {sederi && sederi !== "none" && (
        <path d="M60 40 L84 46 L94 150 L90 236 L56 236 L52 104 Q48 70 60 40 Z M140 40 L116 46 L106 150 L110 236 L144 236 L148 104 Q152 70 140 40 Z"
          fill="#12284A" stroke="#C6A355" strokeWidth="1.4" strokeLinejoin="round" />
      )}

      {/* placket */}
      {placket === "zipper" && <line x1="100" y1="50" x2="100" y2="150" stroke={line} strokeWidth="1.4" strokeDasharray="2 2" />}
      {placket !== "zipper" && <path d="M95 48 L95 150 L105 150 L105 48" fill="none" stroke={line} strokeWidth="1.2" />}
      {placket === "visible-buttons" && [66, 84, 102, 120, 138].map((y) => <circle key={y} cx="100" cy={y} r="2.2" fill={line} />)}

      {/* chest pocket (wearer's left) */}
      {pocket === "classic" && <path d="M120 88 L142 88 L142 110 L120 110 Z" fill="none" stroke={line} strokeWidth="1.3" />}
      {pocket === "hidden" && <line x1="121" y1="90" x2="141" y2="90" stroke={line} strokeWidth="1.5" />}

      {/* collar */}
      {collar === "classic-royal" && <path d="M78 30 Q100 22 122 30 L120 40 L104 52 L100 46 L96 52 L80 40 Z" fill={base} stroke={line} strokeWidth="1.5" strokeLinejoin="round" />}
      {collar === "modern-open" && <path d="M78 30 Q100 24 122 30 L118 42 L100 60 L82 42 Z" fill={base} stroke={line} strokeWidth="1.5" strokeLinejoin="round" />}
      {collar === "french" && <path d="M76 30 Q100 21 124 30 L126 42 L106 50 L100 46 L94 50 L74 42 Z" fill={base} stroke={line} strokeWidth="1.5" strokeLinejoin="round" />}
      {collar === "round" && <path d="M78 31 Q100 24 122 31 L121 38 Q100 46 79 38 Z" fill={base} stroke={line} strokeWidth="1.5" />}
      {collar === "square" && <path d="M78 30 L122 30 L122 40 L104 44 L104 50 L96 50 L96 44 L78 40 Z" fill={base} stroke={line} strokeWidth="1.5" strokeLinejoin="round" />}
    </svg>
  );
}

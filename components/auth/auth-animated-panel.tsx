import { APP_NAME, APP_TAGLINE } from "@/config/app"

function WireframeComposition({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 560 380"
      className={compact ? "h-full w-full max-w-[520px]" : "h-auto w-full max-w-[560px]"}
      fill="none"
      aria-hidden="true"
    >
      {/* Browser frame */}
      <rect
        className="auth-kf-frame"
        x="24"
        y="14"
        width="512"
        height="336"
        rx="14"
        stroke="#C2B190"
        strokeOpacity="0.65"
        strokeWidth="1.5"
        pathLength="1"
      />
      <line className="auth-kf-frame" x1="24" y1="50" x2="536" y2="50" stroke="#C2B190" strokeOpacity="0.4" pathLength="1" />
      <circle className="auth-kf-nav" cx="46" cy="32" r="3.5" fill="#C2B190" opacity="0.6" />
      <circle className="auth-kf-nav" cx="60" cy="32" r="3.5" fill="#C2B190" opacity="0.45" />
      <circle className="auth-kf-nav" cx="74" cy="32" r="3.5" fill="#C2B190" opacity="0.3" />

      {/* Nav */}
      <g className="auth-kf-nav" stroke="#F3EEE5" strokeOpacity="0.55" strokeWidth="1.2">
        <rect x="48" y="68" width="52" height="10" rx="2" />
        <line x1="360" y1="73" x2="392" y2="73" />
        <line x1="408" y1="73" x2="432" y2="73" />
        <line x1="448" y1="73" x2="472" y2="73" />
      </g>

      {/* Hero headline lines */}
      <g className="auth-kf-hero">
        <rect x="48" y="106" width="248" height="22" rx="3" stroke="#F3EEE5" strokeOpacity="0.7" strokeWidth="1.2" />
        <rect x="48" y="138" width="186" height="22" rx="3" stroke="#F3EEE5" strokeOpacity="0.55" strokeWidth="1.2" />
        <rect x="48" y="171" width="150" height="8" rx="2" fill="#F3EEE5" fillOpacity="0.22" />
        <rect x="48" y="187" width="120" height="8" rx="2" fill="#F3EEE5" fillOpacity="0.14" />
        {/* Hero visual placeholder */}
        <rect x="332" y="98" width="164" height="112" rx="10" stroke="#C2B190" strokeOpacity="0.5" strokeWidth="1" strokeDasharray="4 5" />
        <line x1="332" y1="98" x2="496" y2="210" stroke="#C2B190" strokeOpacity="0.18" />
        <line x1="496" y1="98" x2="332" y2="210" stroke="#C2B190" strokeOpacity="0.18" />
      </g>

      {/* CTA button */}
      <g className="auth-kf-btn">
        <rect
          className="auth-kf-btn-fill"
          x="48"
          y="212"
          width="126"
          height="32"
          rx="8"
          stroke="#5B76FF"
          strokeOpacity="0.85"
          strokeWidth="1.2"
        />
        <text className="auth-kf-btn-label" x="111" y="232" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="500" letterSpacing="0.08em">
          GET STARTED
        </text>
      </g>

      {/* Feature cards */}
      <g className="auth-kf-cards">
        {[48, 214, 380].map((x, i) => (
          <g key={x}>
            <rect x={x} y="268" width="132" height="58" rx="8" stroke="#F3EEE5" strokeOpacity="0.4" strokeWidth="1.1" />
            <circle cx={x + 18} cy="286" r="6" stroke="#C2B190" strokeOpacity="0.6" strokeWidth="1" />
            <line x1={x + 32} y1="286" x2={x + 78} y2="286" stroke="#F3EEE5" strokeOpacity="0.4" strokeWidth="1" />
            <line x1={x + 16} y1="302" x2={x + 108} y2="302" stroke="#F3EEE5" strokeOpacity="0.2" strokeWidth="1" />
            <line x1={x + 16} y1="312" x2={x + 84} y2="312" stroke="#F3EEE5" strokeOpacity="0.14" strokeWidth="1" />
            {i === 1 && (
              <g className="auth-kf-pin">
                <path d="M276 262 C276 251 284 244 294 244 C304 244 312 251 312 262 C312 275 294 291 294 291 C294 291 276 275 276 262 Z" fill="#2B4BFF" />
                <circle cx="294" cy="261" r="4" fill="#FFFFFF" />
                <g transform="translate(318 234)">
                  <rect width="128" height="34" rx="8" fill="#1B1B1E" stroke="#34343A" />
                  <text x="12" y="15" fill="#FAF7F2" fontSize="9" fontWeight="400">Love this section</text>
                  <text x="12" y="26" fill="#C2B190" fontSize="8">Client · just now</text>
                </g>
              </g>
            )}
          </g>
        ))}
      </g>

      {/* Footer */}
      <g className="auth-kf-footer" stroke="#F3EEE5" strokeOpacity="0.28" strokeWidth="1">
        <line x1="48" y1="340" x2="536" y2="340" strokeOpacity="0.2" />
        <line x1="48" y1="340" x2="48" y2="354" stroke="none" />
        <line x1="48" y1="340" x2="104" y2="340" strokeOpacity="0" />
      </g>

      {/* Cursor + Client tag */}
      <g className="auth-kf-cursor">
        <path d="M394 190 L394 220 L402 213 L408 228 L414 225 L408 210 L419 209 Z" fill="#FAF7F2" stroke="#141416" strokeWidth="1.2" />
        <g transform="translate(418 222)">
          <rect width="54" height="22" rx="6" fill="#2B4BFF" />
          <text x="27" y="14.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="500" letterSpacing="0.04em">
            Client
          </text>
        </g>
      </g>
    </svg>
  )
}

export function AuthAnimatedPanel() {
  return (
    <div className="relative flex h-[220px] shrink-0 overflow-hidden bg-charcoal-950 lg:h-auto lg:w-[55%]">
      <div className="auth-grid pointer-events-none absolute inset-0 opacity-90" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(27,27,30,0.2) 0%, rgba(20,20,22,0.55) 55%, #141416 100%)",
        }}
      />

      <div className="relative z-10 flex h-full w-full flex-col justify-between p-6 lg:p-12">
        <div className="hidden items-center justify-between lg:flex">
          <span className="label-caps text-sand-400">01 — Blueprint</span>
          <span className="label-caps text-sand-400">{APP_NAME}</span>
        </div>

        <div className="flex flex-1 items-center justify-center lg:py-8">
          <div className="relative w-full">
            <div className="absolute -top-14 right-0 w-[62%] opacity-70 lg:static lg:w-full lg:opacity-100">
              <WireframeComposition compact />
            </div>
            <div className="relative mt-auto pt-16 lg:pt-10">
              <h1 className="max-w-[560px] font-display text-[34px] leading-[1.05] font-light tracking-[-0.02em] text-sand-100 lg:text-[64px] xl:text-[76px]">
                Show it{" "}
                <em className="font-light text-electric-400 italic">before</em>{" "}
                you build it.
              </h1>
              <p className="mt-3 max-w-[380px] text-[13px] leading-relaxed text-sand-400 lg:mt-5 lg:text-[15px]">
                Mockups, flows and client reviews, in minutes.
              </p>
            </div>
          </div>
        </div>

        <div className="hidden items-end justify-between lg:flex">
          <span className="text-[11px] font-normal tracking-[0.32em] text-sand-400 uppercase">
            {APP_NAME}
          </span>
          <div className="flex items-center gap-5 text-[10px] font-normal tracking-[0.14em] uppercase">
            <span className="auth-step-1 text-sand-400">01 / Describe</span>
            <span className="auth-step-2 text-sand-400">02 / Refine</span>
            <span className="auth-step-3 text-sand-400">03 / Share</span>
          </div>
        </div>
      </div>

      {/* Vertical divider + travelling electric dot */}
      <div className="absolute top-0 right-0 hidden h-full w-px bg-sand-300/15 lg:block">
        <span className="auth-vertical-dot absolute -left-[3px] top-0 h-1.5 w-1.5 rounded-full bg-electric-400 shadow-[0_0_12px_2px_rgba(91,118,255,0.7)]" />
      </div>
      <span className="sr-only">{APP_TAGLINE}</span>
    </div>
  )
}

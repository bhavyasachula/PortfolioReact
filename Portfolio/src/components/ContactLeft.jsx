import { useEffect, useRef, useState } from "react";

// Font: change both lines together.
const FONT = "'Tektur', sans-serif";
const FONT_URL = "https://fonts.googleapis.com/css2?family=Tektur:wght@400;700&display=swap";

const DEFAULT_DESCRIPTION =
  "Light takes 8 minutes to get here from the sun. I'll reply faster than that.";

const KNOB = 36;
const PAD = 4;
const THRESHOLD = 0.85;

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const rand = () => CHARS[Math.floor(Math.random() * CHARS.length)];

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function ContactLeft({
  description = DEFAULT_DESCRIPTION,
  location = "Ahmedabad, India",
  email = "bhavyasachula07@email.com",
  className = "",
}) {
  const [status, setStatus] = useState("idle"); // idle | copied | failed
  const [shown, setShown] = useState(email);

  const trackRef = useRef(null);
  const knobRef = useRef(null);
  const fillRef = useRef(null);
  const darkRef = useRef(null);

  const statusRef = useRef("idle");
  const xRef = useRef(0);
  const maxRef = useRef(0);
  const widthRef = useRef(0);
  const startX = useRef(0);
  const dragging = useRef(false);
  const timers = useRef([]);

  useEffect(() => setShown(email), [email]);
  useEffect(
    () => () => timers.current.forEach((t) => (clearInterval(t), clearTimeout(t))),
    []
  );

  const measure = () => {
    const w = trackRef.current?.clientWidth || 0;
    widthRef.current = w;
    maxRef.current = w - KNOB - PAD * 2;
  };

  // Writes straight to the DOM so dragging never triggers a React render.
  const apply = (x) => {
    xRef.current = x;
    const w = widthRef.current;
    const edge = x + PAD + KNOB / 2; // where the white fill ends
    if (knobRef.current) knobRef.current.style.transform = `translate3d(${x}px,0,0)`;
    if (fillRef.current)
      fillRef.current.style.transform = `translate3d(${edge - PAD - (w - PAD)}px,0,0)`;
    if (darkRef.current)
      darkRef.current.style.clipPath = `inset(0 ${Math.max(0, w - edge)}px 0 0)`;
    if (trackRef.current)
      trackRef.current.dataset.ready = x >= maxRef.current * THRESHOLD && x > 0 ? "1" : "0";
  };

  const setDrag = (on) => {
    dragging.current = on;
    if (trackRef.current) trackRef.current.dataset.drag = on ? "1" : "0";
  };

  const scramble = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const total = 22;
    let frame = 0;
    const id = setInterval(() => {
      frame++;
      const resolved = Math.floor((frame / total) * email.length);
      setShown(
        email
          .split("")
          .map((c, i) => (i < resolved || c === "@" || c === "." ? c : rand()))
          .join("")
      );
      if (frame >= total) {
        clearInterval(id);
        setShown(email);
      }
    }, 28);
    timers.current.push(id);
  };

  const setStat = (s) => {
    statusRef.current = s;
    setStatus(s);
  };

  const commit = async () => {
    if (statusRef.current !== "idle") return;
    measure();
    apply(maxRef.current);
    const ok = await copyText(email);
    if (ok) {
      setStat("copied");
      scramble();
    } else {
      setStat("failed");
      apply(0);
    }
    const t = setTimeout(() => {
      setStat("idle");
      apply(0);
    }, 2200);
    timers.current.push(t);
  };

  const onPointerDown = (e) => {
    if (statusRef.current !== "idle") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    measure();
    startX.current = e.clientX - xRef.current;
    setDrag(true);
  };

  const onPointerMove = (e) => {
    if (!dragging.current) return;
    apply(Math.max(0, Math.min(maxRef.current, e.clientX - startX.current)));
  };

  const onPointerUp = () => {
    if (!dragging.current) return;
    setDrag(false);
    if (maxRef.current > 0 && xRef.current >= maxRef.current * THRESHOLD) commit();
    else apply(0);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
      e.preventDefault();
      commit();
    }
  };

  const at = shown.indexOf("@");
  const user = at === -1 ? shown : shown.slice(0, at + 1);
  const domain = at === -1 ? "" : shown.slice(at + 1);

  const copied = status === "copied";
  const failed = status === "failed";
  const done = copied || failed;

  const labelText = copied ? "COPIED" : failed ? "SELECT EMAIL" : "SWIPE TO COPY";
  const labelStyle = {
    paddingLeft: done ? 0 : KNOB + PAD,
    paddingRight: done ? KNOB + PAD : 0,
  };
  const labelCls =
    "pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] font-bold tracking-[0.2em]";

  return (
    <div
      className={`pointer-events-auto w-full max-w-[420px] text-white ${className}`}
      style={{ fontFamily: FONT, textShadow: "0 1px 8px rgba(0,0,0,.9)" }}
    >
      <style>{`
        @import url('${FONT_URL}');
        .cc-track{position:relative;height:44px;width:236px;border-radius:9999px;overflow:hidden;user-select:none;touch-action:none;
          background:transparent;border:1px solid #fff}
        .cc-fill{position:absolute;top:0;bottom:0;left:${PAD}px;right:0;border-radius:9999px;background:#fff;
          transform:translate3d(calc(-100% + ${KNOB / 2}px),0,0);will-change:transform;
          transition:transform .5s cubic-bezier(.22,1,.36,1)}
        .cc-done{position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .35s ease}
        .cc-track[data-status="copied"] .cc-done{opacity:1}
        .cc-light{color:#fff;text-shadow:none}
        .cc-dark{color:#000;text-shadow:none;clip-path:inset(0 100% 0 0);transition:clip-path .5s cubic-bezier(.22,1,.36,1)}
        .cc-track[data-status="copied"] .cc-light{opacity:0}
        .cc-track[data-status="copied"] .cc-dark{clip-path:inset(0 0 0 0) !important}
        .cc-track[data-drag="1"] .cc-fill,.cc-track[data-drag="1"] .cc-dark,.cc-track[data-drag="1"] .cc-knob{transition:none}
        .cc-knob{position:absolute;left:${PAD}px;top:${PAD}px;width:${KNOB}px;height:${KNOB}px;border-radius:50%;display:grid;place-items:center;
          cursor:grab;will-change:transform;touch-action:none;background:#000;color:#fff;box-shadow:0 0 0 1.5px #fff;
          transition:transform .5s cubic-bezier(.22,1,.36,1)}
        .cc-knob:active{cursor:grabbing}
        .cc-ic{display:grid;place-items:center;transition:transform .25s cubic-bezier(.22,1,.36,1)}
        .cc-track[data-ready="1"] .cc-ic{transform:scale(1.18)}
        .cc-arrow{animation:cc-nudge 1.8s ease-in-out infinite}
        .cc-track[data-drag="1"] .cc-arrow,.cc-track[data-ready="1"] .cc-arrow{animation:none}
        @keyframes cc-nudge{0%,100%{transform:translateX(-1.5px)}50%{transform:translateX(2px)}}
        @keyframes cc-check{from{stroke-dashoffset:24}to{stroke-dashoffset:0}}
        .cc-check{stroke-dasharray:24;animation:cc-check .4s ease-out .1s both}
        @media (prefers-reduced-motion:reduce){.cc-arrow{animation:none}}
      `}</style>

      <p className="m-0 text-[13px] leading-[1.9] tracking-[0.02em]">{description}</p>

      <p className="mt-3 flex items-center gap-1.5 text-[12px] tracking-[0.08em]">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        {location}
      </p>

      <p
        className="m-0 mt-7 select-all text-[clamp(20px,2.4vw,32px)] font-bold leading-[1.2] tracking-[0.02em]"
        aria-label={email}
      >
        {user}
        <br />
        {domain}
      </p>

      <div ref={trackRef} className="cc-track mt-6" data-drag="0" data-ready="0" data-status={status}>
        <div ref={fillRef} className="cc-fill" />
        <div className="cc-done" />

        {/* white text on black, and the same text in black, revealed only where the fill is */}
        <div className={`cc-light ${labelCls}`} style={labelStyle}>{labelText}</div>
        <div ref={darkRef} className={`cc-dark ${labelCls}`} style={labelStyle}>{labelText}</div>

        <div
          ref={knobRef}
          role="button"
          tabIndex={0}
          aria-label="Swipe right to copy email, or press Enter"
          className="cc-knob focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        >
          <span className="cc-ic">
            {copied ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path className="cc-check" pathLength="24" d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            ) : (
              <svg className="cc-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
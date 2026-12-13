import { useEffect, useRef, useState } from "react";

const DEFAULT_DESCRIPTION =
  "Light takes 8 minutes to get here from the sun. I'll reply faster than that.";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const rand = () => CHARS[Math.floor(Math.random() * CHARS.length)];

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy copy */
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
  const timers = useRef([]);

  useEffect(() => setShown(email), [email]);
  useEffect(
    () => () => timers.current.forEach((t) => clearInterval(t) || clearTimeout(t)),
    []
  );

  const scramble = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const total = 20;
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

  const onCopy = async () => {
    const ok = await copyText(email);
    if (ok) {
      setStatus("copied");
      scramble();
    } else {
      setStatus("failed");
    }
    const t = setTimeout(() => setStatus("idle"), 1800);
    timers.current.push(t);
  };

  const at = shown.indexOf("@");
  const user = at === -1 ? shown : shown.slice(0, at + 1);
  const domain = at === -1 ? "" : shown.slice(at + 1);

  const copied = status === "copied";
  const failed = status === "failed";

  return (
    <div
      className={`pointer-events-auto w-full max-w-[420px] ${className}`}
      style={{ fontFamily: "'Syncopate', sans-serif" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syncopate:wght@400;700&display=swap');
        @keyframes cc-check { from { stroke-dashoffset: 24 } to { stroke-dashoffset: 0 } }
        @keyframes cc-pop { 0% { transform: scale(.94) } 60% { transform: scale(1.04) } 100% { transform: scale(1) } }
        .cc-check { stroke-dasharray: 24; animation: cc-check .35s ease-out forwards }
        .cc-pop { animation: cc-pop .3s ease-out }
      `}</style>

      <p className="m-0 text-[11px] leading-[2.1] tracking-[0.05em] text-white/60">
        {description}
      </p>

      <p className="mt-3 flex items-center gap-1.5 text-[10px] tracking-[0.12em] text-white/40">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        {location}
      </p>

      <p
        className="m-0 mt-7 select-all text-[clamp(17px,2vw,26px)] font-bold leading-[1.25] tracking-[0.03em] text-white"
        aria-label={email}
      >
        {user}
        <br />
        {domain}
      </p>

      <button
        type="button"
        onClick={onCopy}
        aria-label="Copy email"
        className={`mt-5 inline-flex min-w-[118px] items-center justify-center gap-2 rounded-full border px-4 py-2 text-[10px] tracking-[0.18em] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 ${
          copied
            ? "cc-pop border-white bg-white text-black"
            : failed
            ? "border-white/40 bg-transparent text-white"
            : "border-white/25 bg-transparent text-white/75 hover:border-white/60 hover:text-white"
        }`}
      >
        {copied ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path className="cc-check" pathLength="24" d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15V6a2 2 0 0 1 2-2h9" />
          </svg>
        )}
        <span aria-live="polite">{copied ? "COPIED" : failed ? "SELECT EMAIL" : "COPY"}</span>
      </button>
    </div>
  );
}
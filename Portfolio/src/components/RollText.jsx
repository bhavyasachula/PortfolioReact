import { useMemo } from "react";

const CHARS = "!<>-_/[]{}=+*^?#$%&01";
// !<>-_/[]{}=+*^?#$%&01 ▛ ▘▜ ▞ 
const STEPS = 2; // random chars rolled through before landing

export default function RollText({ text }) {
  const cols = useMemo(
    () =>
      text.split("").map((ch) => [
        ch,
        ...Array.from({ length: STEPS }, () => CHARS[Math.floor(Math.random() * CHARS.length)]),
        ch,
      ]),
    [text]
  );

  return (
    <span className="roll-text" aria-label={text}>
      {cols.map((col, i) => (
        <span className="roll-char" key={i} aria-hidden="true">
          <span className="roll-sizer">{col[0] === " " ? "\u00A0" : col[0]}</span>
          <span className="roll-col" style={{ "--n": STEPS + 1, "--d": `${i * 45}ms` }}>
            {col.map((c, j) => (
              <span key={j}>{c === " " ? "\u00A0" : c}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
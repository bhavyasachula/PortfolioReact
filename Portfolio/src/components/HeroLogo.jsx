import { useEffect, useRef } from "react";
import "./HeroLogo.css";
import textImg from "../assets/Headingimg.png";
import spikesImg from "../assets/spikes.png";
import starsImg from "../assets/stars.png";

const u = (src) => ({ "--img": `url(${src})` });

export default function HeroLogo({ parallax = true, float = false, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!parallax) return;
    if (window.matchMedia("(pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    let raf;
    const move = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--px", e.clientX / window.innerWidth - 0.5);
        el.style.setProperty("--py", e.clientY / window.innerHeight - 0.5);
      });
    };
    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, [parallax]);

  return (
    <div
      ref={ref}
      role="img"
      aria-label="Hi, I'm Bhavya"
      className={`hl ${float ? "hl--float" : ""} ${className}`}
    >
      <div className="hl-float" aria-hidden="true">
        <div className="hl-in hl-in--spikes">
          <div className="hl-par hl-par--spikes" style={u(spikesImg)}>
            <div className="hl-img" />
            <div className="hl-shine" />
          </div>
        </div>
        <div className="hl-in hl-in--text">
          <div className="hl-par hl-par--text" style={u(textImg)}>
            <div className="hl-img" />
            <div className="hl-shine" />
          </div>
        </div>
        <div className="hl-in hl-in--stars">
          <div className="hl-par hl-par--stars" style={u(starsImg)}>
            <div className="hl-star hl-star--a" />
            <div className="hl-star hl-star--b" />
            <div className="hl-star hl-star--c" />
            <div className="hl-star hl-star--d" />
          </div>
        </div>
      </div>
    </div>
  );
}
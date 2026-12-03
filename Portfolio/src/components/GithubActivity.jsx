import { useEffect, useRef, useState } from "react";
import { GitHubContributionGraph } from "github-contrib-graph/react";
import "github-contrib-graph/styles.css";
import "./GithubActivity.css";

const USER = "bhavyasachula";
const CELL = 21;
const GAP = 4;
const STEP_MS = 20;
const PULSE_COUNT = 12;

const isBright = (el) => {
  const cs = getComputedStyle(el);
  return (cs.backgroundColor + cs.fill).replace(/\s/g, "").includes("rgb(251,68,184)");
};

function CountUp({ value, go }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!go || !ref.current) return;
    let raf;
    const dur = 2400;
    const t0 = setTimeout(() => {
      const start = performance.now();
      const tick = (t) => {
        const p = Math.min((t - start) / dur, 1);
        ref.current.textContent = Math.round(value * (1 - Math.pow(1 - p, 3))).toLocaleString();
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, 300);
    return () => {
      clearTimeout(t0);
      cancelAnimationFrame(raf);
    };
  }, [go, value]);
  return <span ref={ref}>0</span>;
}

export default function GithubActivity() {
  const sectionRef = useRef(null);
  const graphRef = useRef(null);
  const [total, setTotal] = useState(null);
  const [go, setGo] = useState(false);

  useEffect(() => {
    fetch(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`)
      .then((r) => r.json())
      .then((d) => setTotal(d.contributions.reduce((s, x) => s + x.count, 0)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const graph = graphRef.current;
    const section = sectionRef.current;
    const loops = [];
    let mo, ioPause, ioPlay, glowTimer, cancelled = false;
    let played = false;

    const findCells = () => {
      let nodes = [...graph.querySelectorAll("rect")];
      if (nodes.length < 100) nodes = [...graph.querySelectorAll("*")];
      return nodes.filter((el) => {
        const r = el.getBoundingClientRect();
        return Math.abs(r.width - CELL) < 1.5 && Math.abs(r.height - CELL) < 1.5;
      });
    };

    const run = (cells) => {
      // READ pass
      const rects = cells.map((c) => c.getBoundingClientRect());
      const bright = cells.map(isBright);
      const minLeft = Math.min(...rects.map((r) => r.left));
      const minTop = Math.min(...rects.map((r) => r.top));

      // WRITE pass
      let maxDelay = 0;
      cells.forEach((c, i) => {
        const col = Math.round((rects[i].left - minLeft) / (CELL + GAP));
        const row = Math.round((rects[i].top - minTop) / (CELL + GAP));
        const delay = col * STEP_MS + row * 8;
        maxDelay = Math.max(maxDelay, delay);
        c.style.transformBox = "fill-box";
        c.style.transformOrigin = "center";
        c.animate(
          [
            { opacity: 0, transform: "scale(0.2)" },
            { opacity: 1, transform: "scale(1.15)", offset: 0.6 },
            { opacity: 1, transform: "scale(1)" },
          ],
          { duration: 600, delay, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }
        );
      });

      // glow after reveal is fully done
      glowTimer = setTimeout(() => {
        if (cancelled) return;
        const brights = cells.filter((_, i) => bright[i]);
        brights.forEach((c) => (c.style.filter = "drop-shadow(0 0 6px rgba(251,68,184,.7))"));
        brights
          .sort(() => Math.random() - 0.5)
          .slice(0, PULSE_COUNT)
          .forEach((c) => {
            loops.push(
              c.animate([{ opacity: 1 }, { opacity: 0.55 }, { opacity: 1 }], {
                duration: 2200 + Math.random() * 2000,
                delay: Math.random() * 2000,
                iterations: Infinity,
                easing: "ease-in-out",
              })
            );
          });

        // pause pulses when section is off-screen
        ioPause = new IntersectionObserver(([e]) => {
          loops.forEach((a) => (e.isIntersecting ? a.play() : a.pause()));
        });
        ioPause.observe(section);
      }, maxDelay + 650);
    };

    const play = () => {
      setGo(true);
      const tryRun = () => {
        const cells = findCells();
        if (cells.length < 100) return false;
        mo?.disconnect();
        run(cells);
        return true;
      };
      if (tryRun()) return;
      let raf;
      mo = new MutationObserver(() => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tryRun);
      });
      mo.observe(graph, { childList: true, subtree: true });
    };

    ioPlay = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !played) {
          played = true;
          ioPlay.disconnect();
          play();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px 300px 0px" }
    );
    ioPlay.observe(section);

    return () => {
      cancelled = true;
      ioPlay?.disconnect();
      ioPause?.disconnect();
      mo?.disconnect();
      clearTimeout(glowTimer);
      loops.forEach((a) => a.cancel());
    };
  }, []);

  return (
    <section id="activity" className="activity-section" ref={sectionRef}>
      <div className="activity-graph-wrap">
        <div className="activity-ghost">COMMITS</div>

        <div className="github-activity">
          <div className="github-activity-inner" ref={graphRef}>
            <GitHubContributionGraph
              username={USER}
              theme={{
                bgColor: "transparent",
                textColor: "#a1a1aa",
                inactiveTextColor: "#52525b",
                cellLevel0: "#281526",
                cellLevel1: "#4f0f40",
                cellLevel2: "#88236f",
                cellLevel3: "#b62d8d",
                cellLevel4: "#fb44b8",
                cellSize: CELL,
                cellGap: GAP,
                cellRadius: 5,
                cellBorderColor: "transparent",
                cellOutlineColor: "transparent",
                borderColor: "transparent",
                borderWidth: 0,
                cardPadding: 0,
                cardPaddingBlock: 0,
                cardRadius: 0,
                canvasPaddingTop: 4,
                canvasMarginInline: 0,
                fontFamily: "Inter, sans-serif",
              }}
              showHeader={false}
              showFooter={false}
              showThumbnail={false}
              showMonthLabels={true}
              showWeekdayLabels={true}
              showTooltips={true}
            />
          </div>
        </div>
      </div>

      {total !== null && (
        <p className="activity-count">
          <b><CountUp value={total} go={go} /></b> contributions
        </p>
      )}
    </section>
  );
}
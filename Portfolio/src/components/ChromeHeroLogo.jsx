export default function ChromeHeroLogo({
  mainText = "BHAVYA",
  subText = "PORTFOLIO",
}) {
  return (
    <div className="w-full max-w-4xl mx-auto select-none">
      <svg
        viewBox="0 0 1200 520"
        className="w-full h-auto overflow-visible"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* 1. Liquid Chrome + Magenta Horizon Gradient */}
          <linearGradient id="chromeMain" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="14%" stopColor="#f472b6" />
            <stop offset="28%" stopColor="#a855f7" />
            <stop offset="46%" stopColor="#1e1b4b" />
            <stop offset="50%" stopColor="#090314" />
            <stop offset="54%" stopColor="#fdf4ff" />
            <stop offset="68%" stopColor="#c084fc" />
            <stop offset="85%" stopColor="#4c1d95" />
            <stop offset="100%" stopColor="#f5d0fe" />
          </linearGradient>

          {/* 2. Metallic Rim Stroke Gradient */}
          <linearGradient id="chromeStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="30%" stopColor="#f0abfc" />
            <stop offset="50%" stopColor="#3b0764" />
            <stop offset="75%" stopColor="#e879f9" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>

          {/* 3. Magenta Flare Gradient */}
          <linearGradient id="flareGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ec4899" stopOpacity="0" />
            <stop offset="35%" stopColor="#d946ef" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="65%" stopColor="#d946ef" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ec4899" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="flareVert" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ec4899" stopOpacity="0" />
            <stop offset="50%" stopColor="#f5d0fe" stopOpacity="1" />
            <stop offset="100%" stopColor="#ec4899" stopOpacity="0" />
          </linearGradient>

          {/* 4. 3D Chrome Bevel + Specular Highlight Filter */}
          <filter id="chromeBevel" x="-20%" y="-20%" width="140%" height="140%">
            {/* Outer Magenta Glow */}
            <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="blurGlow" />
            <feFlood floodColor="#d946ef" floodOpacity="0.65" result="glowColor" />
            <feComposite in="glowColor" in2="blurGlow" operator="in" result="outerGlow" />

            {/* Bevel Heightmap */}
            <feGaussianBlur in="SourceAlpha" stdDeviation="3.5" result="blurBevel" />
            <feSpecularLighting
              in="blurBevel"
              surfaceScale="6"
              specularConstant="1.35"
              specularExponent="28"
              lightingColor="#ffffff"
              result="specOut"
            >
              <fePointLight x="600" y="-120" z="220" />
            </feSpecularLighting>
            <feComposite
              in="specOut"
              in2="SourceAlpha"
              operator="in"
              result="specClipped"
            />

            {/* Hard Dark Extrusion */}
            <feOffset in="SourceAlpha" dx="0" dy="7" result="offsetShadow" />
            <feFlood floodColor="#05010a" floodOpacity="0.95" result="shadowColor" />
            <feComposite in="shadowColor" in2="offsetShadow" operator="in" result="dropShadow" />

            {/* Merge All Layers */}
            <feMerge>
              <feMergeNode in="outerGlow" />
              <feMergeNode in="dropShadow" />
              <feMergeNode in="SourceGraphic" />
              <feMergeNode in="specClipped" />
            </feMerge>
          </filter>

          {/* 5. Star Glow Filter */}
          <filter id="starGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* BACKGROUND CROSSED MAGENTA SPIKES (Matching Reference X-Bursts) */}
        <g filter="url(#starGlow)" opacity="0.92">
          {/* Upper Left Long Spike */}
          <polygon
            points="60,55 570,245 550,262"
            fill="url(#flareGrad)"
          />
          {/* Upper Right Long Spike */}
          <polygon
            points="1140,55 630,245 650,262"
            fill="url(#flareGrad)"
          />
          {/* Inner Upper Cross Spikes */}
          <polygon
            points="310,95 605,248 592,258"
            fill="url(#flareGrad)"
          />
          <polygon
            points="890,95 595,248 608,258"
            fill="url(#flareGrad)"
          />

          {/* Lower Left & Right Spikes */}
          <polygon
            points="155,445 565,280 550,268"
            fill="url(#flareGrad)"
          />
          <polygon
            points="1045,445 635,280 650,268"
            fill="url(#flareGrad)"
          />
          <polygon
            points="350,420 595,285 585,275"
            fill="url(#flareGrad)"
          />
          <polygon
            points="850,420 605,285 615,275"
            fill="url(#flareGrad)"
          />

          {/* Top 4-Point Y2K Sparkle */}
          <path
            d="M600,115 Q603,168 665,172 Q603,176 600,225 Q597,176 535,172 Q597,168 600,115 Z"
            fill="#f0abfc"
            stroke="#ec4899"
            strokeWidth="1.5"
          />

          {/* Bottom 4-Point Y2K Sparkle */}
          <path
            d="M600,320 Q603,365 660,368 Q603,371 600,415 Q597,371 540,368 Q597,365 600,320 Z"
            fill="#f0abfc"
            stroke="#ec4899"
            strokeWidth="1.5"
          />
        </g>

        {/* FOREGROUND CHROME WORDMARK */}
        <g
          filter="url(#chromeBevel)"
          transform="translate(600, 255) skewX(-18) scale(1.28, 0.88) translate(-600, -255)"
        >
          {/* Main Hero Line */}
          <text
            x="600"
            y="255"
            textAnchor="middle"
            fill="url(#chromeMain)"
            stroke="url(#chromeStroke)"
            strokeWidth="3.5"
            strokeLinejoin="round"
            style={{
              fontFamily: "'Orbitron', 'Arial Black', Impact, sans-serif",
              fontWeight: 900,
              fontSize: "118px",
              letterSpacing: "-0.03em",
            }}
          >
            {mainText}
          </text>

          {/* Secondary Racing Sub-Line */}
          {subText && (
            <text
              x="615"
              y="322"
              textAnchor="middle"
              fill="url(#chromeMain)"
              stroke="url(#chromeStroke)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              style={{
                fontFamily: "'Orbitron', 'Arial Black', Impact, sans-serif",
                fontWeight: 900,
                fontSize: "62px",
                letterSpacing: "0.06em",
              }}
            >
              {subText}
            </text>
          )}
        </g>
      </svg>
    </div>
  );
}
<script setup lang="ts">
import { onMounted, ref } from 'vue'

const ready = ref(false)

onMounted(() => {
  // Trigger the CSS reveal after the component has entered the DOM.
  requestAnimationFrame(() => {
    ready.value = true
  })
})
</script>

<template>
  <section
    class="hero-display"
    :class="{ 'is-ready': ready }"
    aria-label="Aircraft technical display"
  >
    <div class="hero-layout">
      <div class="aircraft-study reveal-aircraft" aria-label="Aircraft plan view study">
        <div class="study-heading">
          <span>FLIGHT SYSTEMS / 01</span>
          <span>GENERAL ARRANGEMENT</span>
        </div>
        <svg
          class="aircraft-diagram"
          viewBox="0 0 520 430"
          role="img"
          aria-labelledby="aircraft-title aircraft-description"
        >
          <title id="aircraft-title">Aircraft study</title>
          <desc id="aircraft-description">
            A technical plan view of a light aircraft, with its wings, elevator, and rudder labeled.
          </desc>
          <defs>
            <pattern id="home-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="currentColor"
                stroke-width=".5"
                opacity=".15"
              />
            </pattern>
            <pattern
              id="home-hatching"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(35)"
            >
              <path d="M 0 0 V 6" stroke="currentColor" stroke-width="1" opacity=".16" />
            </pattern>
          </defs>
          <rect x="20" y="20" width="480" height="384" fill="url(#home-grid)" />
          <g class="airframe-lines" fill="none" stroke="currentColor">
            <circle
              cx="260"
              cy="216"
              r="169"
              stroke-width=".6"
              stroke-dasharray="3 7"
              opacity=".5"
            />
            <path
              d="M260 28V399 M40 216H480"
              stroke-width=".7"
              stroke-dasharray="7 5"
              opacity=".4"
            />
            <g stroke-width="1.7" stroke-linejoin="round">
              <path
                d="M244 164 65 183 58 230 245 218 M276 164 455 183 462 230 275 218"
                fill="url(#home-hatching)"
              />
              <path
                d="M249 316 181 335 179 354 253 345 M271 316 339 335 341 354 267 345"
                fill="url(#home-hatching)"
              />
              <path
                d="M260 65C241 72 240 131 241 183L250 300 256 358H264L270 300 279 183C280 131 279 72 260 65Z"
                fill="url(#home-hatching)"
              />
              <path
                d="M249 132Q260 124 271 132L274 162H246Z M246 169H274L271 197H249Z"
                fill="url(#home-hatching)"
              />
              <path
                d="M260 292V358 M251 311H269 M63 212 242 202 M278 202 458 212 M190 342 251 334 M269 334 330 342"
              />
              <path d="M222 90H298 M260 77V98" stroke-width="2.5" />
              <path d="M183 225V240 M337 225V240" stroke-width="5" />
            </g>
            <path
              d="M393 198 427 128H477 M260 314 171 384H86 M263 347 349 384H434"
              stroke-width=".8"
            />
            <path
              d="M81 259V280H439V259 M81 273 89 280 81 287 M439 273 431 280 439 287"
              stroke-width=".7"
            />
          </g>
          <g
            class="aircraft-labels"
            fill="currentColor"
            font-family="ui-monospace, monospace"
            font-size="10"
            letter-spacing="1"
          >
            <text x="431" y="120">WING</text>
            <text x="161" y="377" text-anchor="end">RUDDER</text>
            <text x="359" y="377">ELEVATOR</text>
            <text x="260" y="52" text-anchor="middle">NOSE</text>
          </g>
          <text
            x="260"
            y="283"
            text-anchor="middle"
            fill="currentColor"
            stroke="var(--pfd-paper, #0b1013)"
            stroke-width="3"
            stroke-linejoin="round"
            paint-order="stroke"
            font-family="ui-monospace, monospace"
            font-size="9"
            letter-spacing="2"
          >
            WINGSPAN
          </text>
        </svg>
        <div class="study-footer">
          <span>TOP VIEW / SCHEMATIC</span>
          <span>FIG. 001</span>
        </div>
      </div>

      <div class="pfd-panel">
        <div class="study-heading pfd-heading">
          <span>FLIGHT SYSTEMS / 02</span>
          <span>PRIMARY FLIGHT DISPLAY</span>
        </div>
        <div class="pfd-shell">
          <svg
            class="pfd"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 620 620"
            role="img"
            aria-label="Monochrome aircraft primary flight display"
          >
            <defs>
              <clipPath id="speed-clip"><rect x="35" y="85" width="75" height="420" /></clipPath>
              <clipPath id="alt-clip"><rect x="440" y="85" width="85" height="420" /></clipPath>
              <filter id="soft-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g class="reveal reveal-top">
              <rect x="130" y="15" width="320" height="45" class="stroke" />
              <line x1="236" y1="15" x2="236" y2="60" class="stroke" />
              <line x1="343" y1="15" x2="343" y2="60" class="stroke" />
              <text x="166" y="43" class="mono" font-size="18">SPD</text>
              <text x="252" y="43" class="mono" font-size="18">HDGHOLD</text>
              <text x="380" y="43" class="mono" font-size="18">ALT</text>
              <text x="45" y="75" class="mono" font-size="24">000</text>
              <text x="460" y="75" class="mono" font-size="26">0</text>
              <text x="480" y="75" class="mono" font-size="18">000</text>
            </g>

            <g transform="translate(380, 108)">
              <g class="reveal reveal-detail" id="mini-dial">
                <circle cx="0" cy="0" r="22" class="thin" stroke-dasharray="2 8" />
                <path d="M -3,-24 L 3,-24 L 0,-19 Z" class="stroke" />
                <text x="-18" y="5" class="mono" font-size="14">0</text>
              </g>
            </g>

            <!-- Airspeed tape -->
            <g class="reveal reveal-left" id="airspeed-tape">
              <rect x="35" y="85" width="75" height="420" class="stroke" />
              <g clip-path="url(#speed-clip)">
                <line x1="98" y1="90" x2="110" y2="90" class="stroke" />
                <text x="58" y="94" class="mono" font-size="14">060</text>
                <line x1="98" y1="130" x2="110" y2="130" class="stroke" />
                <line x1="98" y1="170" x2="110" y2="170" class="stroke" />
                <text x="58" y="175" class="mono" font-size="15">040</text>
                <line x1="98" y1="210" x2="110" y2="210" class="stroke" />
                <line x1="98" y1="250" x2="110" y2="250" class="stroke" />
                <line x1="98" y1="290" x2="110" y2="290" class="stroke" />
              </g>
              <polygon points="35,262 85,262 85,283 96,290 85,297 85,318 35,318" class="stroke" />
              <text x="70" y="274" class="mono" font-size="13">1</text>
              <text x="69" y="296" class="mono" font-size="22">0</text>
              <text x="70" y="315" class="mono" font-size="13">9</text>
              <polygon points="96,290 108,283 130,283 130,297 108,297" class="stroke" />
              <rect x="35" y="505" width="75" height="35" class="stroke" />
              <text x="48" y="529" class="mono" font-size="18">.000</text>
            </g>

            <!-- Central attitude indicator -->
            <g class="reveal reveal-center" id="attitude-indicator">
              <text x="250" y="128" class="mono" font-size="17">LAND3</text>
              <line x1="110" y1="290" x2="440" y2="290" class="stroke" />
              <path d="M 185,180 A 150,150 0 0,1 365,180" class="thin" />
              <line x1="145" y1="215" x2="136" y2="210" class="stroke" />
              <line x1="170" y1="184" x2="164" y2="178" class="stroke" />
              <line x1="200" y1="160" x2="195" y2="152" class="stroke" />
              <line x1="224" y1="148" x2="221" y2="141" class="stroke" />
              <line x1="250" y1="142" x2="248" y2="135" class="stroke" />
              <polygon points="275,140 267,154 283,154" class="stroke" />
              <polygon points="267,156 283,156 286,162 264,162" class="stroke" />
              <line x1="300" y1="142" x2="302" y2="135" class="stroke" />
              <line x1="326" y1="148" x2="329" y2="141" class="stroke" />
              <line x1="350" y1="160" x2="355" y2="152" class="stroke" />
              <line x1="380" y1="184" x2="386" y2="178" class="stroke" />
              <line x1="405" y1="215" x2="414" y2="210" class="stroke" />
              <line x1="230" y1="170" x2="320" y2="170" class="stroke" />
              <text x="204" y="175" class="mono" font-size="14">20</text>
              <text x="328" y="175" class="mono" font-size="14">20</text>
              <line x1="265" y1="185" x2="285" y2="185" class="stroke" />
              <line x1="255" y1="200" x2="295" y2="200" class="stroke" />
              <line x1="265" y1="215" x2="285" y2="215" class="stroke" />
              <line x1="230" y1="230" x2="320" y2="230" class="stroke" />
              <text x="204" y="235" class="mono" font-size="14">10</text>
              <text x="328" y="235" class="mono" font-size="14">10</text>
              <line x1="265" y1="245" x2="285" y2="245" class="stroke" />
              <line x1="255" y1="260" x2="295" y2="260" class="stroke" />
              <line x1="265" y1="275" x2="285" y2="275" class="stroke" />
              <line x1="265" y1="305" x2="285" y2="305" class="stroke" />
              <line x1="255" y1="320" x2="295" y2="320" class="stroke" />
              <line x1="265" y1="335" x2="285" y2="335" class="stroke" />
              <line x1="230" y1="350" x2="320" y2="350" class="stroke" />
              <text x="204" y="355" class="mono" font-size="14">10</text>
              <text x="328" y="355" class="mono" font-size="14">10</text>
              <line x1="265" y1="365" x2="285" y2="365" class="stroke" />
              <line x1="255" y1="380" x2="295" y2="380" class="stroke" />
              <line x1="265" y1="395" x2="285" y2="395" class="stroke" />
              <line x1="230" y1="410" x2="320" y2="410" class="stroke" />
              <text x="204" y="415" class="mono" font-size="14">20</text>
              <text x="328" y="415" class="mono" font-size="14">20</text>
              <g class="stroke">
                <line x1="205" y1="196" x2="232" y2="196" />
                <line x1="210" y1="196" x2="216" y2="186" />
                <line x1="216" y1="196" x2="222" y2="186" />
                <line x1="222" y1="196" x2="228" y2="186" />
              </g>
              <g class="stroke">
                <line x1="318" y1="196" x2="345" y2="196" />
                <line x1="322" y1="196" x2="328" y2="186" />
                <line x1="328" y1="196" x2="334" y2="186" />
                <line x1="334" y1="196" x2="340" y2="186" />
              </g>
              <rect x="270" y="285" width="10" height="10" class="thick" />
              <polygon points="155,287 222,287 222,306 216,306 216,293 155,293" class="thick" />
              <polygon points="395,287 328,287 328,306 334,306 334,293 395,293" class="thick" />
            </g>

            <!-- Altitude tape -->
            <g class="reveal reveal-right" id="altitude-tape">
              <rect x="440" y="85" width="85" height="420" class="stroke" />
              <g clip-path="url(#alt-clip)">
                <line x1="440" y1="90" x2="452" y2="90" class="stroke" />
                <text x="476" y="94" class="mono" font-size="14">400</text>
                <line x1="440" y1="140" x2="452" y2="140" class="stroke" />
                <line x1="440" y1="190" x2="452" y2="190" class="stroke" />
                <text x="476" y="195" class="mono" font-size="15">200</text>
                <line x1="440" y1="240" x2="452" y2="240" class="stroke" />
                <line x1="440" y1="290" x2="452" y2="290" class="stroke" />
              </g>
              <path
                d="M 432,265 L 462,265 L 462,280 L 450,290 L 462,300 L 462,315 L 432,315 Z"
                class="stroke"
              />
              <polygon
                points="462,262 538,262 538,318 462,318 462,298 450,290 462,282"
                class="stroke"
              />
              <rect x="468" y="276" width="12" height="26" class="fill" />
              <text x="483" y="298" class="mono" font-size="24">0</text>
              <text x="510" y="276" class="mono" font-size="14">20</text>
              <text x="502" y="296" class="mono" font-size="15">000</text>
              <text x="510" y="316" class="mono" font-size="14">80</text>
              <rect x="440" y="505" width="85" height="35" class="stroke" />
              <text x="444" y="529" class="mono" font-size="15">1013</text>
              <text x="492" y="529" class="mono" font-size="14">HPA</text>
            </g>

            <!-- VSI and glideslope -->
            <g class="reveal reveal-detail" id="vsi-tape">
              <polygon points="535,155 562,155 572,185 572,395 562,425 535,425" class="stroke" />
              <text x="542" y="175" class="mono" font-size="13">6</text>
              <line x1="554" y1="170" x2="562" y2="170" class="stroke" />
              <text x="542" y="200" class="mono" font-size="13">2</text>
              <line x1="554" y1="195" x2="562" y2="195" class="stroke" />
              <line x1="556" y1="220" x2="562" y2="220" class="stroke" />
              <text x="542" y="248" class="mono" font-size="13">1</text>
              <line x1="554" y1="243" x2="562" y2="243" class="stroke" />
              <line x1="556" y1="268" x2="562" y2="268" class="stroke" />
              <line x1="548" y1="290" x2="562" y2="290" class="stroke" />
              <line x1="556" y1="312" x2="562" y2="312" class="stroke" />
              <text x="542" y="340" class="mono" font-size="13">1</text>
              <line x1="554" y1="335" x2="562" y2="335" class="stroke" />
              <line x1="556" y1="360" x2="562" y2="360" class="stroke" />
              <text x="542" y="388" class="mono" font-size="13">2</text>
              <line x1="554" y1="383" x2="562" y2="383" class="stroke" />
              <text x="542" y="413" class="mono" font-size="13">6</text>
              <line x1="554" y1="408" x2="562" y2="408" class="stroke" />
            </g>
            <g class="reveal reveal-detail" id="glideslope-scale">
              <circle cx="595" cy="212" r="4.5" class="stroke" />
              <circle cx="595" cy="251" r="4.5" class="stroke" />
              <line x1="585" y1="290" x2="605" y2="290" class="stroke" />
              <polygon points="595,283 602,290 595,297 588,290" class="fill" />
              <circle cx="595" cy="329" r="4.5" class="stroke" />
              <circle cx="595" cy="368" r="4.5" class="stroke" />
            </g>

            <!-- Heading and localiser -->
            <g class="reveal reveal-bottom" id="heading-arc">
              <line x1="275" y1="485" x2="275" y2="565" class="stroke" />
              <line x1="270" y1="555" x2="280" y2="555" class="stroke" />
              <path d="M 150,555 A 150,150 0 0,1 400,555" class="stroke" />
              <line x1="168" y1="538" x2="174" y2="544" class="stroke" />
              <text x="155" y="534" class="mono" font-size="14" transform="rotate(-35 160,530)">
                6
              </text>
              <line x1="186" y1="523" x2="190" y2="528" class="stroke" />
              <line x1="205" y1="511" x2="209" y2="519" class="stroke" />
              <text x="198" y="505" class="mono" font-size="14" transform="rotate(-22 200,502)">
                7
              </text>
              <line x1="227" y1="503" x2="229" y2="509" class="stroke" />
              <line x1="248" y1="497" x2="250" y2="505" class="stroke" />
              <text x="242" y="490" class="mono" font-size="14" transform="rotate(-10 245,488)">
                8
              </text>
              <line x1="292" y1="497" x2="290" y2="505" class="stroke" />
              <text x="288" y="490" class="mono" font-size="14" transform="rotate(8 290,488)">
                9
              </text>
              <line x1="315" y1="502" x2="313" y2="508" class="stroke" />
              <line x1="338" y1="510" x2="334" y2="518" class="stroke" />
              <text x="332" y="503" class="mono" font-size="14" transform="rotate(20 336,500)">
                10
              </text>
              <line x1="358" y1="521" x2="354" y2="526" class="stroke" />
              <line x1="378" y1="535" x2="372" y2="542" class="stroke" />
              <text x="374" y="528" class="mono" font-size="14" transform="rotate(34 378,525)">
                11
              </text>
              <line x1="394" y1="550" x2="389" y2="554" class="stroke" />
              <polygon points="134,548 144,544 148,554 138,558" class="stroke" />
              <text x="208" y="562" class="mono" font-size="16">000</text>
              <text x="322" y="562" class="mono" font-size="16">MAG</text>
            </g>
            <g class="reveal reveal-bottom reveal-late" id="localizer-scale">
              <circle cx="195" cy="595" r="4.5" class="stroke" />
              <circle cx="235" cy="595" r="4.5" class="stroke" />
              <line x1="275" y1="585" x2="275" y2="605" class="stroke" />
              <polygon points="275,588 282,595 275,602 268,595" class="fill" />
              <circle cx="315" cy="595" r="4.5" class="stroke" />
              <circle cx="355" cy="595" r="4.5" class="stroke" />
            </g>
          </svg>
          <div class="scanline" aria-hidden="true"></div>
        </div>
        <div class="study-footer pfd-footer">
          <span>FLIGHT INSTRUMENT / SCHEMATIC</span>
          <span>FIG. 002</span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero-display {
  --pfd-ink: rgb(var(--color-secondary) / 0.82);
  --pfd-muted: rgb(var(--color-secondary) / 0.48);
  --pfd-rule: rgb(var(--color-secondary) / 0.16);
  --pfd-paper: rgb(var(--color-simBackground));
  width: 100%;
  min-width: 0;
  color: var(--pfd-ink);
  container-type: inline-size;
}
:global(.home-dark) .hero-display {
  --pfd-ink: rgba(231, 239, 242, 0.82);
  --pfd-muted: rgba(231, 239, 242, 0.48);
  --pfd-rule: rgba(231, 239, 242, 0.16);
  --pfd-paper: #0d0e13;
  background: radial-gradient(ellipse at 50% 48%, rgba(50, 69, 76, 0.2), transparent 58%);
}
.hero-layout {
  width: 100%;
  display: grid;
  /* Width ratio matches the SVGs' aspect ratios (520:430 and 620:620),
     so both diagrams render at the same height. */
  grid-template-columns: minmax(0, 1.2093fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(1rem, 2.4vw, 2rem);
}
.aircraft-study {
  min-width: 0;
  color: var(--pfd-ink);
  opacity: 0;
  transform: translateY(22px) scale(0.97);
  filter: blur(7px);
  transition:
    opacity 900ms ease,
    transform 1200ms cubic-bezier(0.16, 1, 0.3, 1),
    filter 1200ms ease;
  transition-delay: 250ms;
}
.study-heading,
.study-footer {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  color: var(--pfd-muted);
  font:
    9px/1.4 'Courier New',
    monospace;
  letter-spacing: 0.13em;
  white-space: nowrap;
}
.study-heading {
  padding: 0 0.2rem 0.75rem;
  border-bottom: 1px solid var(--pfd-rule);
}
.study-footer {
  padding: 0.75rem 0.2rem 0;
  border-top: 1px solid var(--pfd-rule);
}
.aircraft-diagram {
  display: block;
  width: 100%;
  height: auto;
  color: var(--pfd-ink);
}
.airframe-lines {
  stroke-dasharray: 900;
  stroke-dashoffset: 900;
  transition: stroke-dashoffset 2200ms cubic-bezier(0.65, 0, 0.35, 1);
  transition-delay: 550ms;
}
.aircraft-labels {
  opacity: 0;
  transition: opacity 700ms ease;
  transition-delay: 1900ms;
}
.pfd-shell {
  position: relative;
  width: 100%;
  min-width: 0;
  opacity: 0;
  transform: translateY(18px) scale(0.975);
  filter: blur(9px) brightness(0.35);
  transition:
    opacity 900ms ease,
    transform 1200ms cubic-bezier(0.2, 0.7, 0.15, 1),
    filter 1400ms ease;
}
.pfd {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
  color: var(--pfd-ink);
}
.stroke,
.thin,
.thick {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.stroke {
  stroke-width: 1.5;
}
.thin {
  stroke-width: 1;
}
.thick {
  stroke-width: 2.2;
}
.fill {
  fill: currentColor;
  stroke: currentColor;
  stroke-width: 1.5;
}
.mono {
  fill: currentColor;
  font-family: 'Courier New', Courier, monospace;
  font-weight: 700;
}
/* Each instrument group has its own entrance, while the shell fades in. */
.reveal {
  opacity: 0;
  transition:
    opacity 700ms ease,
    transform 1000ms cubic-bezier(0.16, 1, 0.3, 1);
  will-change: opacity, transform;
}
.reveal-top {
  transform: translateY(-10px);
  transition-delay: 180ms;
}
.reveal-left {
  transform: translateX(-15px);
  transition-delay: 520ms;
}
.reveal-center {
  transform: scale(0.965);
  transform-box: fill-box;
  transform-origin: center;
  transition-delay: 720ms;
}
.reveal-right {
  transform: translateX(15px);
  transition-delay: 620ms;
}
.reveal-detail {
  transform: scale(0.96);
  transform-box: fill-box;
  transform-origin: center;
  transition-delay: 1050ms;
}
.reveal-bottom {
  transform: translateY(14px);
  transition-delay: 1250ms;
}
.reveal-late {
  transition-delay: 1500ms;
}
.is-ready .pfd-shell {
  opacity: 1;
  transform: translateY(0) scale(1);
  filter: blur(0) brightness(1);
}
.is-ready .aircraft-study {
  opacity: 1;
  transform: none;
  filter: blur(0);
}
.is-ready .airframe-lines {
  stroke-dashoffset: 0;
}
.is-ready .aircraft-labels {
  opacity: 1;
}
.is-ready .reveal {
  opacity: 1;
  transform: none;
}
.scanline {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  overflow: hidden;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(220, 245, 255, 0.055) 48%,
    rgba(220, 245, 255, 0.12) 50%,
    transparent 52%,
    transparent 100%
  );
  transform: translateY(-110%);
}
.is-ready .scanline {
  animation: scan-in 1250ms ease-out 250ms both;
}
@keyframes scan-in {
  0% {
    opacity: 0;
    transform: translateY(-110%);
  }
  15% {
    opacity: 0.8;
  }
  85% {
    opacity: 0.45;
  }
  100% {
    opacity: 0;
    transform: translateY(110%);
  }
}
@container (max-width: 560px) {
  .study-heading,
  .study-footer {
    gap: 0.5rem;
    font-size: 8px;
    letter-spacing: 0.09em;
  }
}
@container (max-width: 460px) {
  .hero-layout {
    grid-template-columns: 1fr;
    gap: 1.75rem;
    width: min(100%, 420px);
    margin-inline: auto;
  }
}
@media (max-width: 420px) {
  .study-heading,
  .study-footer {
    font-size: 8px;
    letter-spacing: 0.09em;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pfd-shell,
  .aircraft-study,
  .airframe-lines,
  .aircraft-labels,
  .reveal {
    transition: none !important;
    opacity: 1 !important;
    transform: none !important;
    filter: none !important;
  }
  .airframe-lines {
    stroke-dashoffset: 0 !important;
  }
  .scanline {
    display: none;
  }
}
</style>

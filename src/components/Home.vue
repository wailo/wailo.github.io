<script setup lang="ts">
import { ref, watch } from 'vue'
import HomeHeroDisplay from './HomeHeroDisplay.vue'

const savedTheme = localStorage.getItem('theme')
const currentYear = new Date().getFullYear()
const featureGroups = [
  {
    title: 'Simulation',
    items: [
      'C++ engine / WebAssembly',
      'Aircraft and environment parameters',
      '3D Airport Environment',
      'Visual performance at up to 120 Hz',
    ],
  },
  {
    title: 'Cockpit & instruments',
    items: ['Primary flight display', 'Six-pack instruments', 'Navigation Display'],
  },
  {
    title: 'Analysis',
    items: ['Live flight data', 'Airflow visualizations'],
  },
  {
    title: 'Lessons & scripts',
    items: [
      'AI enabled learning modules',
      'Script editor',
      'Scenario configuration',
      'Practice and assessment questions',
      'Scripted checkpoints and progress',
    ],
  },
  {
    title: 'Classroom',
    items: [
      'Instructor and student sessions',
      'Lesson assignment and controls',
      'Progress history',
      'Shared whiteboard',
    ],
  },
]
// Dark is the app default, matching the simulator's `|| 'dark'`. Only an explicit
// light choice is remembered; the OS preference no longer seeds the theme.
const isDark = ref(savedTheme !== 'light')
watch(
  isDark,
  (dark) => {
    document.documentElement.classList.toggle('light', !dark)
    localStorage.setItem('theme', dark ? 'dark' : 'light')
    window.dispatchEvent(new Event('theme-change'))
  },
  { immediate: true },
)
</script>

<template>
  <div class="home-page" :class="{ 'home-dark': isDark }">
    <div class="page-frame">
      <header class="masthead">
        <span class="wordmark"><span aria-hidden="true">✳</span> FLIGHT SIMULATOR</span>
        <div class="header-tools">
          <span class="edition">AN INTERACTIVE FLIGHT LAB</span>
          <div class="theme-controls" role="group" aria-label="Color theme">
            <button type="button" :aria-pressed="!isDark" @click="isDark = false">Light</button>
            <button type="button" :aria-pressed="isDark" @click="isDark = true">Dark</button>
          </div>
        </div>
      </header>

      <main>
        <section class="hero" aria-labelledby="home-title">
          <div class="hero-copy">
            <p class="eyebrow">BROWSER-BASED FLIGHT SIMULATION</p>
            <h1 id="home-title">Flight simulation.</h1>
            <p class="introduction">
              A C++ flight simulation engine running in your browser through WebAssembly. Explore
              aircraft behavior, follow structured lessons, write simulation scripts, and work with
              an instructor in a shared classroom.
            </p>
            <router-link to="/sim" class="launch-link" aria-describedby="educational-use-notice">
              Launch simulator <span aria-hidden="true">↗</span>
            </router-link>
            <p class="launch-note">No installation required. Explore without an account.</p>
            <p id="educational-use-notice" class="educational-use-notice">
              For educational simulation only. Not for aircraft operation, navigation, or
              operational decision-making. Not a substitute for approved flight training.
            </p>
          </div>

          <HomeHeroDisplay />
        </section>

        <section class="feature-index" aria-labelledby="features-title">
          <div class="index-heading">
            <span class="eyebrow">CAPABILITIES</span>
            <h2 id="features-title">Inside the simulator</h2>
          </div>
          <div class="index-groups">
            <section v-for="(group, index) in featureGroups" :key="group.title" class="index-group">
              <h3>
                <span class="index-number">{{ String(index + 1).padStart(2, '0') }}</span>
                <span>{{ group.title }}</span>
                <span class="index-leader" aria-hidden="true"></span>
                <span class="index-count" :aria-label="group.items.length + ' features'">{{
                  group.items.length
                }}</span>
              </h3>
              <ul>
                <li v-for="item in group.items" :key="item">{{ item }}</li>
              </ul>
            </section>
          </div>
        </section>
      </main>

      <footer class="footer">
        <div class="footer-meta">
          <span class="footer-label">SIMULATION · EDUCATION · EXPERIMENTATION</span>
          <span class="copyright">© {{ currentYear }} Wailo. All rights reserved.</span>
        </div>
        <details>
          <summary>Educational use only <span aria-hidden="true">+</span></summary>
          <div class="disclaimer">
            <p>
              This application, including its lessons and classroom features, is intended for
              learning aviation concepts and conducting simulated experiments. Its models and
              outputs may differ from real aircraft behavior and flight conditions. Do not use them
              for aircraft operation, navigation, or operational decision-making.
            </p>
            <p>
              Lessons and assessments do not constitute approved flight training or establish
              qualification to operate an aircraft. The application is not a substitute for approved
              instruction or official aircraft documentation.
            </p>
            <p>
              Nothing in this notice excludes or limits liability that cannot lawfully be excluded
              or limited, or affects your statutory rights.
            </p>
          </div>
        </details>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.home-page {
  --paper: rgb(var(--color-simBackground));
  --ink: rgb(var(--color-secondary));
  --accent: rgb(var(--color-panelActive));
  --rule: rgb(var(--color-panelBorder));
  --muted: rgb(var(--color-mutedText));
  --button-bg: rgb(var(--color-panelActive));
  --button-hover: rgb(var(--color-panelActive) / 0.85);
  --on-accent: rgb(var(--color-onAccent));
  color-scheme: light;
  height: 100dvh;
  overflow-y: auto;
  background: var(--paper);
  color: var(--ink);
  padding: 0 32px;
  font-family: Arial, Helvetica, sans-serif;
}
.home-dark {
  color-scheme: dark;
  --paper: #0d0e13;
  --accent: #d94a63;
  --button-bg: #c22a45;
  --button-hover: #d23552;
  --on-accent: #f3f1ed;
}
.feature-index {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 40px;
  border-top: 1px solid var(--ink);
  border-bottom: 1px solid var(--rule);
  padding: 28px 0;
}
.index-heading h2 {
  margin-top: 10px;
}
.index-groups {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px 28px;
}
.index-group {
  min-width: 0;
}
.index-group h3 {
  display: flex;
  align-items: baseline;
  gap: 10px;
  font-size: 15px;
  font-weight: 500;
}
.index-number,
.index-count {
  color: var(--accent);
  font:
    10px ui-monospace,
    monospace;
}
.index-leader {
  flex: 1;
  min-width: 8px;
  border-bottom: 1px dotted var(--rule);
}
.index-group ul {
  list-style: none;
  padding: 8px 0 0 24px;
}
.index-group li {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.45;
  padding: 2px 0;
}
@media (max-width: 1100px) {
  .index-groups {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 900px) {
  .feature-index {
    grid-template-columns: 1fr;
    gap: 24px;
  }
}
@media (max-width: 520px) {
  .index-groups {
    grid-template-columns: 1fr;
  }
}
.header-tools {
  display: flex;
  align-items: center;
  gap: 24px;
}
.theme-controls {
  display: flex;
  border: 1px solid var(--rule);
}
.theme-controls button {
  padding: 7px 10px;
  background: transparent;
  color: var(--muted);
  font:
    10px ui-monospace,
    monospace;
  cursor: pointer;
}
.theme-controls button[aria-pressed='true'] {
  background: var(--ink);
  color: var(--paper);
}
.theme-controls button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
.page-frame {
  max-width: 1320px;
  margin: auto;
}
.masthead {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
  min-height: 88px;
  border-bottom: 1px solid var(--rule);
}
.wordmark,
.edition,
.eyebrow,
.launch-note,
.section-number,
.footer-label {
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 10px;
  letter-spacing: 1.2px;
}
.wordmark {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  font-weight: 600;
}
.wordmark > span {
  color: var(--ink);
  font-size: 28px;
}
.edition {
  color: var(--muted);
}
.hero {
  display: grid;
  grid-template-columns: minmax(0, 0.68fr) minmax(0, 1.32fr);
  align-items: center;
  gap: 40px;
  padding: 36px 0 40px;
}
.hero .eyebrow {
  color: var(--accent);
  margin-bottom: 20px;
}
h1 {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(42px, 4.8vw, 68px);
  font-weight: 400;
  letter-spacing: -3px;
  line-height: 1.07;
  margin: 0;
}
h1 em {
  color: var(--accent);
  font-weight: 400;
}
h1 > span {
  display: inline-block;
  margin-top: 12px;
  font-size: 0.68em;
  letter-spacing: -1.5px;
  line-height: 1.15;
}
.introduction {
  max-width: 430px;
  color: var(--muted);
  font-size: 16px;
  line-height: 1.75;
  margin: 22px 0;
}
.launch-link {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 48px;
  padding: 14px 20px;
  background: var(--button-bg);
  color: var(--on-accent);
  font-size: 14px;
  font-weight: 500;
  border: 1px solid var(--button-bg);
  transition: background 0.15s;
}
.launch-link:hover {
  background: var(--button-hover);
  color: var(--on-accent);
}
.launch-link:focus-visible,
summary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 5px;
}
.launch-link > span {
  font-size: 22px;
  line-height: 1;
}
.launch-note {
  color: var(--muted);
  font-size: 9px;
  letter-spacing: 0.7px;
  margin-top: 12px;
}
.educational-use-notice {
  max-width: 410px;
  margin-top: 16px;
  padding-left: 12px;
  border-left: 2px solid var(--rule);
  color: var(--ink);
  font-size: 12px;
  line-height: 1.65;
}
.contents {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-top: 1px solid var(--ink);
  border-bottom: 1px solid var(--rule);
  padding: 30px 0 36px;
}
.contents article {
  padding: 0 28px;
  border-left: 1px solid var(--rule);
}
.contents article:first-child {
  padding-left: 0;
  border-left: 0;
}
.contents article:last-child {
  padding-right: 0;
}
.section-number {
  color: var(--accent);
}
h2 {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 24px;
  font-weight: 400;
  letter-spacing: -0.6px;
  margin: 16px 0 10px;
}
.contents p {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.8;
  max-width: 300px;
}
.footer {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 24px;
  padding: 24px 0 36px;
  color: var(--muted);
}
.footer-label {
  font-size: 9px;
}
.footer-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.copyright {
  font-size: 10px;
}
.footer details {
  max-width: 560px;
  font-size: 11px;
}
summary {
  cursor: pointer;
  display: flex;
  justify-content: flex-end;
  gap: 18px;
}
.disclaimer {
  line-height: 1.7;
  padding-top: 16px;
}
.disclaimer p + p {
  margin-top: 10px;
}
@media (max-width: 1100px) {
  .hero {
    grid-template-columns: 1fr;
    gap: 40px;
    padding: 40px 0 44px;
  }
  .hero > :last-child {
    width: 100%;
    max-width: 760px;
    justify-self: center;
  }
}
@media (max-width: 760px) {
  .home-page {
    padding: 0 22px;
  }
  .masthead {
    min-height: 72px;
    flex-wrap: wrap;
    padding: 16px 0;
    gap: 12px;
  }
  .edition {
    display: none;
  }
  .hero {
    gap: 40px;
    padding: 36px 0 40px;
  }
  h1 {
    font-size: clamp(42px, 9vw, 64px);
    letter-spacing: -2px;
  }
  .contents {
    grid-template-columns: 1fr;
    padding: 0;
  }
  .contents article,
  .contents article:first-child,
  .contents article:last-child {
    padding: 24px 0;
    border-left: 0;
  }
  .contents article + article {
    border-top: 1px solid var(--rule);
  }
  .contents p {
    max-width: none;
  }
  .footer {
    flex-direction: column;
    gap: 16px;
  }
  summary {
    justify-content: flex-start;
  }
}
</style>

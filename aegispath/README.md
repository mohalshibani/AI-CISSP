# AegisPath — AI Learning Platform for CISSP & CISM

AegisPath is a full-stack learning platform built to prepare candidates for **ISC2 CISSP** (April 2024 outline) and **ISACA CISM** (November 3, 2026 Exam Content Outline).

## Features

- **Executive Readiness Dashboard** — Weighted readiness rings, projected scaled scores (CISSP 200–1000 / CISM 200–800), exam countdowns, study streak & XP, domain mastery charts, priority weak-domain cards, and score trend visualizations.
- **Full Curriculum (12 Domains, 28 Structured Lessons)** — Covers all 8 CISSP domains (16/10/13/13/13/12/13/10%) and all 4 CISM domains (18/20/33/29% per the Nov 3, 2026 ECO, including Enterprise Architecture & Information Security Architecture), complete with glossaries, exam traps, and mnemonic packs.
- **CISSP ↔ CISM Crosswalk** — Side-by-side domain mapping with overlap percentages and mindset shift guidance.
- **Exam Simulator & CAT Engine (80 Original Questions)** — Study Quiz mode (instant feedback + per-distractor AI breakdown), genuine **IRT CAT Adaptive Simulator** (no-going-back adaptive difficulty + ability curve), **CISM Timed Exam** (flag & revisit), plus **AI Dynamic Question Generator**.
- **Spaced-Repetition Flashcards (SM-2)** — 69 curated high-yield cards using real SuperMemo-2 interval scheduling, smooth 3D flip animations, keyboard shortcuts (`Space`, `1–4`), custom card creation, and **AI Deck Generator**.
- **Interactive Labs & AI Executive Scenario Grader** — 6 CISO/Manager written case studies graded on a 4-pillar rubric with model answers, plus interactive **ALE/SLE/ARO Safeguard ROI Calculator**, **BCP/DRP Recovery Timeline Visualizer**, and **Bell-LaPadula vs Biba Access Matrix Simulator**.
- **AI Mentor Hub & Contextual Slide-Over Tutor** — 4 specialized coaching personas (*Think Like a Manager*, *Socratic Examiner*, *Concept Comparator*, *CISSP ↔ CISM Bridge*) aware of your active lesson/question and weakest domains.
- **AI Personalized Study Plan** — Generates a week-by-week checkable roadmap persisted in SQLite.
- **Flexible AI Backend (Zero-Config Local + Multi-Provider Live LLM)** — Works immediately offline via a retrieval-grounded **Built-in Local Study Engine**, or switch seamlessly to **Google Gemini**, **OpenAI / OpenRouter / Local Ollama**, or **Anthropic Claude** in **AI Settings** or via `.env`.

## Quick Start

```bash
cd aegispath
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://127.0.0.1:3001`

### Production Build

```bash
npm run build
npm start
```

### Connecting a Live AI Provider

Either click **AI Provider & Backup** inside the app UI (supports Gemini, OpenAI/compatible, local Ollama, and Anthropic with a live Test Connection button), **or** copy `.env.example` to `.env` and add your preferred API key:

```env
GEMINI_API_KEY=your_key_here
# or OPENAI_API_KEY=your_key_here
# or ANTHROPIC_API_KEY=your_key_here
```

## Verification

```bash
npm run typecheck
npm test
npm run build
```

*Note: All practice questions, lessons, flashcards, and executive scenarios in AegisPath are originally authored study content aligned to public ISC2 and ISACA exam content outlines.*

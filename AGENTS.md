# AGENTS.md — Yue Liu Portfolio (Codex project instructions)

## Objective
Build a polished, professional job-search portfolio for Yue Liu, targeting AI product management / AIGC product and interaction roles while preserving an experimental design identity. Visual language: monochrome Swiss grid / editorial typography + subtle generative halftone and binary-code interaction. The website MUST keep project content legible and quickly accessible for recruiters.

## Existing status (read before changing)
- `index.html`, `home.css`, `home.js`: new homepage prototype with mouse-driven generative dots / 01 / flow toggle, Selected Work, About / education / skills, Lab, and mock Ask Yue chat UI.
- `case.html`, `style.css`, `script.js`: prior case study for 抚弦成字; `assets/` contains images extracted from PDF, generally 345–1080px wide. Avoid stretching small images full-width; placeholders should not be presented as real projects.
- Ask Yue on home currently is ONLY a local hard-coded FAQ, NOT an LLM Agent. Never imply it is a live model. Do not expose API keys in client code.
- NAVA, 生成世, 络图, PolyAI, 佛手印, 镜海桌宠, SpecularDeep content has not yet been fully imported; leave clearly marked pending entries, no fabricated claims.

## Information architecture
Home / Selected Work / About (Education, Experience, Skills, Contact, eventually downloadable resume) / Lab / Ask Yue Agent, plus per-project case study pages. Recruiter should be able to access AI-related project evidence and contact in one or two clicks. Keep Chinese-English bilingual presentation concise.

## Development priorities
1. Improve visual polish and site-wide consistency; preserve restrained black/white/gray visual system, small technical labels, generous spacing, responsive accessibility and reduced-motion support.
2. Refactor into maintainable components if useful, but preserve working functionality; verify mobile responsiveness and broken links.
3. Improve image quality by inspecting embedded PDF images and using original high-res exports when available. Do NOT invent or upscale details silently. Render near native resolution where possible; use high-res crops if available.
4. Extract more real project images/data from user-provided portfolios, map title / scope / individual responsibility / deliverables / outcomes. Never overstate PM ownership or metrics.
5. Implement actual Ask Yue Agent only with a secure server-side API + approved portfolio facts, basic retrieval or curated fact store, rate limits, transparent disclosure of its AI nature, and minimal data collection. Separate visual UI from data access layer.
6. Add deployment docs (GitHub + Vercel or GitHub Pages for static; server required for secure model calls). Add resume PDF only after verification.

## Style constraints
No purple SaaS gradients, cyberpunk clutter, full-screen slow-loading 3D, or decorative UI that blocks navigation. Prefer typography, strong composition, sophisticated motion, high-contrast and clean project details. Avoid ungrounded titles, fabricated experience, fake demo links or fake results. Keep the footer and site navigation operational.

## Workflow
- Work in small explicit milestones; explain scope before large changes.
- `git status` before changing files; commit after coherent changes when Git is available, do not push without the user's instruction.
- Test by serving project folder locally (`python3 -m http.server 5173`) then checking layout in desktop and mobile browser.
- Before every milestone, ensure `index.html` still loads and the static case study link works.
- For any unclear material facts, use placeholders or ask user rather than inventing.

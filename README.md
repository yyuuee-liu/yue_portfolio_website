# YUE_OS · 流动像素首屏整合版

An experimental, playable portfolio for AI product, AIGC product, and interaction roles. The site is responsive, dependency-free, and ready for local preview.

## Preview

```bash
python3 -m http.server 5173
```

Open http://localhost:5173/ . The homepage also works by opening `index.html` directly, but a local server is preferred.

## What's in this version
- `index.html` + `home.css` + `home.js`: Chinese-first homepage with a restrained grayscale / magenta visual system.
- The default hero is based directly on the approved `hero-experiment.html` Canvas implementation: an 8px flowing pixel terrain, deterministic edge scatter, rare `0/1` marks, sparse magenta edge pixels, and radial mouse disturbance. The interaction radius is slightly expanded for easier discovery; the field pauses when requested, respects reduced-motion preferences, and stops rendering when it leaves the viewport.
- Profile, Selected Work, Lab, Contact, and the footer now share the hero terrain's `#19191b` deep-gray tone. A separate low-contrast 8px Canvas field moves slowly behind these sections, pauses off-screen, and remains deliberately sparse so text and real project images stay clear.
- The V3 circular pixel companion appears only in the dark archive below the hero. It follows mouse movement, breathes, blinks, orbits and occasionally ripples while idle; it is disabled on touch and clears itself over links, buttons, and form controls.
- Snake Duel now opens inside the same hero as an optional game mode. Visitors can enter with “玩一局”, leave at any time with “退出游戏”, and continue directly to the work archive without a completion gate.
- Visitor-facing system labels are now Chinese. YUE_OS, YUE_AGENT, NAVA, PolyAI, Morph, AI / AIGC, and tool names remain as proper names or established technical terms.
- Profile uses verified biography material supplied by Yue: current education, selected honors, representative experience, and three concise capability groups. `about.html` carries the longer education, practice, student work, honors, and skills archive so the homepage stays concise.
- Snake Duel is a 60-second score match with Easy / Normal / Challenge modes. Collisions subtract one point and reset positions instead of ending the round; the Agent uses difficulty-specific speed, decision delay, and safe suboptimal choices. Keyboard (`Arrow keys` / `WASD`) and touch controls are supported.
- Best player score and winning margin are stored locally per difficulty. The game can always be skipped, pauses when its mode is closed, off-screen, or when Ask Yue opens, and respects reduced-motion preferences.
- Homepage order: flowing pixel terrain / optional Snake Duel → Profile / education / capabilities → Selected Work → Lab → Contact / Ask Yue.
- Selected Work uses a real image and detail link only for **抚弦成字**, followed by a concise three-part story preview drawn from the supplied graduation-project article. Four other AI / AIGC projects link to accurate text records rather than simulated covers.
- Ask Yue remains an accessible, local-only preset FAQ. It is not connected to an LLM or external service.
- `case.html`: rebuilt **抚弦成字** case study using 15 supplied source images and the supplied graduation-project article, organized as question → real-time generation → interaction mechanism → making → outcome → reflection. Images render at or below native resolution, and the page-wide heading scale has been reduced for a denser editorial rhythm.
- `projects.html`: full project-status archive. `text_ready_assets_pending`, `partial`, and `pending` records are visually and verbally distinct; missing project imagery is not replaced with generated covers.
- `about.html`: complete public profile archive without phone number, GPA, political status, or unverified employment claims.
- `content/projects.json` + `content/profile.md`: structured source records imported from `YUE_OS_real_content_pack_v1.zip`.
- `assets/fuxianchengzi/`: 15 original embedded images plus their size/source manifest.
- `style.css` + `script.js`: shared visual and reduced-motion behavior for the case, projects, and profile pages.
- `AGENTS.md`: developer instructions for Codex or other coding agents. Read this first.

## Known limitations
The Agent is a **local FAQ and scripted game-opponent prototype**, not a model connected to any API. 生成世、AIgue、马丁·黑胶的唱片店、语音实时交互生成模型、漂流植物倡议、漂流植物空间站、镜像协议和水远山遥 currently have verified text but still need real visual assets. NAVA and PolyAI remain partial experience records; 络图、佛手印、镜海桌宠 and SpecularDeep remain pending. `Resume PDF` and GitHub are visibly marked as pending because verified links were not provided. The pixel heading stack uses locally installed Chinese pixel fonts when available and falls back to readable system Chinese fonts; no font file is bundled. This version is a local prototype, not deployed.

## Next recommended Codex instruction
Read `AGENTS.md`, `content/projects.json`, and `content/profile.md` first. The next content milestone should import verified original visuals for text-only projects and confirm each person's project role before promoting any record to a full case study. Keep Ask Yue a clearly marked local FAQ until a secure backend and approved knowledge source are supplied.

## Future GitHub/Codex handoff
1. Put the extracted folder into a Git repository (`git init` / GitHub Desktop), commit the baseline.
2. Open the folder with Codex CLI or IDE; Codex can read `AGENTS.md` as project instructions.
3. Keep `README.md` and `AGENTS.md` updated with each milestone; use git commits/PRs to review and roll back AI edits.
4. If you want work shared between ChatGPT and Codex, connect the same GitHub repository and explicitly ask each agent to read the latest repository files. These chats do not automatically share unsaved context.

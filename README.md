# YUE LIU · Interactive Portfolio

Static website prototype ready for local preview; responsive and dependency-free.

## Preview

```bash
python3 -m http.server 5173
```

Open http://localhost:5173/ . The homepage also works by opening `index.html` directly, but a local server is preferred.

## What's in this version
- `index.html` + `home.css` + `home.js`: new homepage with responsive halftone/binary/flow canvas and interactive local-only Agent FAQ.
- `case.html` + `style.css` + `script.js`: earlier case study for **抚弦成字**.
- `assets/`: portfolio photos extracted from the user's supplied PDF (not guaranteed original resolution; some are low-resolution).
- `AGENTS.md`: developer instructions for Codex or other coding agents. Read this first.

## Known limitations
The Agent is a **local FAQ prototype**, not a model connected to any API. NAVA, 生成世, 络图, PolyAI, 佛手印, 镜海桌宠, SpecularDeep are pending content. About contains draft background details, requiring user review before public deployment. `Resume PDF` is not yet linked because verified final resume was not provided. This version is a local prototype, not deployed.

## Next recommended Codex instruction
Read `AGENTS.md` and inspect all files first. Improve homepage typography and responsive polish without changing content claims. Then consolidate the old case page styling with the new visual system. Keep the Agent a clearly marked mock until I supply a model API/backend approach. Make small commits and give me a local preview of every milestone.

## Future GitHub/Codex handoff
1. Put the extracted folder into a Git repository (`git init` / GitHub Desktop), commit the baseline.
2. Open the folder with Codex CLI or IDE; Codex can read `AGENTS.md` as project instructions.
3. Keep `README.md` and `AGENTS.md` updated with each milestone; use git commits/PRs to review and roll back AI edits.
4. If you want work shared between ChatGPT and Codex, connect the same GitHub repository and explicitly ask each agent to read the latest repository files. These chats do not automatically share unsaved context.

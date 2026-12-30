# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** Hiring managers, Staff+ engineers, and technical founders evaluating Jake Finch (`@JFinchy`) for Senior/Staff full-stack and AI-systems roles during a fast (<30s) GitHub profile scan.
- **Secondary:** Fellow engineers and builders exploring open-source tools like `mouthpiece`, `gate`, `plumb`, and `shotlab`.

## Product Purpose

Serve as Jake Finch's GitHub profile landing page (`github.com/JFinchy`) so a technical evaluator immediately sees three things: (1) he architects real, production-grade agentic and full-stack systems rather than thin LLM wrappers, (2) he is actively shipping code every week, and (3) he has a distinct, sharp, memorable builder personality you'd actually want to work with. Success means clicking straight into flagship repos, trying live demos (`Mouthpiece`, `Stack Explorer`), or reaching out via LinkedIn/email.

## Positioning

Frontend-leaning full-stack developer who loves developer tooling, enablement, and applied AI workflows—focused on product-driven solutions that clear real bottlenecks and move businesses forward today. Pairs Staff-level technical breadth (`playground` 6-framework benchmark, `mouthpiece` Rust/Metal dictation + MCP, `stack-explorer` interactive systems visualizer, `gate` deterministic AI guardrails, `plumb` AST-to-OTel workbench, `shotlab` 3D golf lab, `morning-pod`, `tags`, `screen-reflection`, `shadow-diff`) with playful builder energy and zero corporate cheese.

## Operating Context

- Viewed natively inside GitHub's profile `README.md` container (both GitHub Dark and GitHub Light modes, desktop and mobile).
- GitHub sanitizes JavaScript and external `@import` fonts in rendered README SVGs; visual craft must ship via static/animated native SVGs (`<picture>` dark/light switching), clean Markdown/HTML, and GitHub Actions automation.
- Must remain zero-maintenance: live shipping telemetry and recent activity auto-sync every 6 hours via GitHub Actions without manual editing.

## Capabilities and Constraints

- **Zero-maintenance automation:** GitHub Action (`scripts/update-profile.mjs` + `.github/workflows/update-profile.yml`) refreshes live telemetry and ship log automatically via GitHub API, avoiding flaky third-party stat servers and avoiding empty-commit spam.
- **Immediately clickable live demos:** Direct, unmistakable links to personal portfolio (`https://www.jakefinch.dev/`), `https://jfinchy.github.io/mouthpiece/`, `https://jfinchy.github.io/stack-explorer/`, and `https://morning-podcast.vercel.app`, plus LinkedIn (`https://www.linkedin.com/in/JacobFinch`) and email (`JacobDavidFinch@gmail.com`).
- **GitHub Markdown/SVG constraints:** No client-side JS execution in README; pure SVG primitives + GitHub-safe HTML/Markdown only.

## Brand Commitments

- **Identity:** Jake Finch (`@JFinchy`), Roseville, CA.
- **Voice:** Playful builder energy — memorable voice, dry humor, and honest engineering takes (echoing the wit explored in `design-examples/`, such as field notes, dispatch takes, or cheeky developer metaphors) backed 100% by real, verifiable shipped repos. Never stiff corporate-speak and never generic emoji/badge-wall fluff.

## Evidence on Hand

- `gate` (`github.com/JFinchy/gate`) — Deterministic-first verification, PII pseudonymization, DAG trajectory testing, and model economics for production AI (TypeScript, Rust NAPI-RS, Vitest, MCP).
- `plumb` (`github.com/JFinchy/plumb`) — Codebase-agnostic Execution Intelligence Workbench bridging static compiler ASTs and runtime OpenTelemetry spans with epistemic proof (`Evidenced` / `Inferred` / `Can't tell`) and default-deny PII.
- `mouthpiece` (`github.com/JFinchy/mouthpiece`, live site `https://jfinchy.github.io/mouthpiece/`) — Private on-device Apple Silicon dictation built in Rust, Tauri v2, and `whisper.cpp` on Metal, with built-in MCP server for Claude Code, Codex, Gemini CLI, and Cursor.
- `shotlab` (`github.com/JFinchy/shotlab`) — Offline desktop golf launch monitor analytics, causal strokes-gained coaching, swing replay, 11 OBS overlays, and a Three.js 3D Game Lab.
- `stack-explorer` (`github.com/JFinchy/stack-explorer`, live at `https://jfinchy.github.io/stack-explorer/`) — Zero-dependency offline interactive visualizer tracing requests through AWS, browsers, and CI/CD.
- `playground` (`github.com/JFinchy/playground`) — One storefront across 6 frameworks (React, SolidJS, Svelte, Next.js, Rust/WASM Leptos, Phoenix LiveView) on REST/tRPC/GraphQL with live Web Vitals.
- `morning-pod` (`github.com/JFinchy/morning-pod`) — AI podcast generator built with Next.js 15, TypeScript, Bun, Tailwind 4, Playwright E2E (48 combinations), and WCAG-AA UI (TTS refresh planned).
- `tags` (`github.com/JFinchy/tags`) — Tagged and No Twins, two Chrome extensions for tab overload (No Twins is in the Chrome Web Store).
- `screen-reflection` (`github.com/JFinchy/screen-reflection`) — macOS menu bar app that shares a framed zone of the screen.
- `shadow-diff` (`github.com/JFinchy/shadow-diff`) — Single-binary Go sidecar that compares old and new APIs during a migration.
- Personal portfolio site: `https://www.jakefinch.dev/`
- Live Morning Pod app: `https://morning-podcast.vercel.app`
- Live GitHub telemetry: ~1,640 contributions/year, 25/30 active days, 22 original public repos.
- Existing exploratory voice drafts in `design-examples/` (01–12).

## Product Principles

1. **Proof before adjectives** — Every claim maps to a real shipped repository, live demo, or live GitHub telemetry signal.
2. **Personality with teeth** — Wit and playfulness make the profile unforgettable, but never obscure technical depth or slow down a 30-second hiring scan.
3. **Zero-maintenance honesty** — Activity signals stay fresh automatically via GitHub Actions; never hardcode claims that rot in three months.
4. **Native to GitHub** — Respects GitHub Dark and Light modes equally, loads instantaneously, and never breaks on third-party stat servers.

## Accessibility & Inclusion

- Accessible SVG contract (`role="img"`, `aria-labelledby`, `<title>`, `<desc>`) and WCAG AA text contrast (`>= 4.5:1`) in both GitHub Light and GitHub Dark themes.

# Visualizer Masher — development notes

## Prototype 1: visual blending

The new **Masher** route at `/masher` is a browser-only first experiment. It renders two independent Butterchurn/MilkDrop presets, using the project's existing `PresetPreview` and `usePresetCanvas` components, and composites them with an adjustable opacity slider.

- Choose preset A and B from the eagerly loaded library.
- Randomize or swap the pair.
- The current recipe is stored locally in the browser.
- Export or import a portable v1 JSON recipe containing two preset names/categories and a blend percentage.
- The original Toolbox, Presets, and Visualizer routes are unchanged.

### What this first version does *not* do

- It does not structurally merge the source presets' equations or shaders.
- It currently uses each renderer's existing synthetic beat input, **not** Chrome tab audio.
- It is not yet tested in a live browser/build environment.
- It does not yet expose lazy-loaded ProjectM Cream libraries through the selectors.
- It does not publish recipes to a community database.

## Audio roadmap

The desired primary flow is a Chrome extension that captures sound from the tab where it is invoked. Audio should be analyzed locally and shared with both renderers, while retaining normal speaker playback. A web-only fallback can allow the user to select a tab using browser screen/tab sharing APIs, subject to browser permission and support.

When implementing this, refactor the current audio hooks so **one** source/analysis graph drives both renderers. Avoid prompting for microphone or desktop capture once per canvas. The original beat generator remains an offline/test fallback.

## Free online preview (GitHub Pages)

A standalone browser-only Masher entry now lives at `webapp/masher.html`, mounted by `webapp/src/masher-main.tsx`. To keep the existing backend-oriented application untouched, the `MASHER_STATIC=1` Vite build uses only that HTML entry and the repository-specific GitHub Pages base path.

The `.github/workflows/masher-pages.yml` workflow builds on pull requests and uploads a downloadable preview artifact; once merged into `master`, it builds and deploys to GitHub Pages.

The fork owner must enable GitHub Actions on the repository **Actions** tab if GitHub displays the fork-workflows disabled notice, and set **Settings → Pages → Build and deployment → Source → GitHub Actions**. Then we can check the PR build result before merging. After a successful deployment, the intended site address is `https://pt3-in-pdx.github.io/butterchurn-mcp-mash/`.

The site is not published until a successful workflow run and GitHub Pages deployment. No tab audio or backend is needed for this static prototype.

## Deployment roadmap

Aim for a static web build hosted for free initially (GitHub Pages is an option). The existing Vite app currently assumes root-relative asset URLs, BrowserRouter, and backend `/api` endpoints. A subpath deployment therefore needs Vite base/routing work, and backend-dependent screens must either be removed from the static edition or degrade gracefully. No static deployment has been configured yet.

Keep personal creations local by default. Before adding online accounts or publishing, revisit attribution and licensing of each third-party preset pack.

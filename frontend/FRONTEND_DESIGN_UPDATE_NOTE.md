# Frontend design update note

This note summarizes the frontend changes applied to the active app in:
- `frontend.md`
- `frontend/`

## Scope used
I treated `frontend/` as the main active frontend app and applied the design instruction selectively where it fits best:
- avatar shell
- avatar dashboard cards
- Zen Interview setup/session/report flow
- shared global design tokens

I intentionally did **not** do a full redesign of every editorial/marketing page, because that would force the spec onto areas that already have a different structure and purpose.

## What I changed

### 1. Global design system refresh
Updated `frontend/src/styles/global.css`
- Replaced the main font pairing with:
  - **Outfit** for headings / display
  - **Figtree** for body text
- Added a tokenized Ocean Deep style direction:
  - deep
  - ocean
  - teal
  - mist
- Introduced reusable gradients and surface helpers:
  - deep gradient
  - ocean gradient
  - mist surface treatment
- Refined button, card, shadow, focus, and surface styles to better match the design spec.

### 2. Avatar app shell polish
Updated:
- `frontend/src/components/avatar/Sidebar.jsx`
- `frontend/src/components/avatar/TopBar.jsx`
- `frontend/src/components/avatar/MainLayout.jsx`
- `frontend/src/components/avatar/ContentLayout.jsx`

Applied changes:
- lighter, cleaner shell surfaces
- translucent / blurred top navigation feel
- sharper typography hierarchy
- softer borders and more premium elevation
- better spacing consistency

### 3. Shared avatar card styling
Updated:
- `frontend/src/components/avatar/ui/RoleCard.jsx`
- `frontend/src/components/avatar/ui/TrackCard.jsx`
- `frontend/src/components/avatar/ui/StatCard.jsx`
- `frontend/src/components/avatar/ui/ExperienceCard.jsx`

Applied changes:
- more consistent rounded card style
- gradient/icon tile treatment where suitable
- clearer selected state styling
- softer hover elevation
- stronger visual hierarchy for labels and values

### 4. Zen Setup restyle
Updated:
- `frontend/src/pages/avatar/ZenSetup.jsx`

Applied changes:
- onboarding-like mist surface treatment
- cleaner selection cards
- stronger selected-state emphasis
- lighter input surfaces
- more polished action/history button styling

### 5. Zen Session restyle
Updated:
- `frontend/src/pages/avatar/ZenSession.jsx`
- `frontend/src/components/avatar/interview/AIInterviewer.jsx`

Applied changes:
- cleaner full-session surface background
- glass-style top bar
- stronger deep-gradient recording CTA
- more prominent mic button sizing
- improved interviewer card styling
- softer question bubble and waveform area treatment

### 6. Zen Report restyle
Updated:
- `frontend/src/pages/avatar/ZenReport.jsx`
- `frontend/src/components/avatar/ZenReportViewer.jsx`

Applied changes:
- moved report container styling toward shared tokens
- updated main score anchor area to deep gradient styling
- improved button styling to match the new CTA system
- reduced dependence on old default page colors

## What I intentionally did not change
- No routing changes
- No data flow changes
- No backend/API behavior changes
- No full rewrite of the editorial marketing pages
- No redesign of unrelated screens just for consistency if they did not naturally fit the spec

## Validation status
I checked edited files for IDE diagnostics on key session/report files and they were clean.

I also tried to run a production build:

```bash
npm --prefix "/Users/mong/Documents/FrontEnd/A20-App-073/frontend" run build
```

But it failed in this environment because `vite` is not currently available here:

```text
sh: vite: command not found
```

## Files changed
- `frontend/src/styles/global.css`
- `frontend/src/components/avatar/MainLayout.jsx`
- `frontend/src/components/avatar/ContentLayout.jsx`
- `frontend/src/components/avatar/Sidebar.jsx`
- `frontend/src/components/avatar/TopBar.jsx`
- `frontend/src/components/avatar/ui/RoleCard.jsx`
- `frontend/src/components/avatar/ui/TrackCard.jsx`
- `frontend/src/components/avatar/ui/StatCard.jsx`
- `frontend/src/components/avatar/ui/ExperienceCard.jsx`
- `frontend/src/pages/avatar/ZenSetup.jsx`
- `frontend/src/pages/avatar/ZenSession.jsx`
- `frontend/src/components/avatar/interview/AIInterviewer.jsx`
- `frontend/src/pages/avatar/ZenReport.jsx`
- `frontend/src/components/avatar/ZenReportViewer.jsx`

## Recommended next step
Run the frontend locally in your normal dev environment and visually review these flows first:
1. Dashboard
2. Zen Interview Setup
3. Zen Interview Session
4. Zen Interview Report

If you want, next I can continue by applying the same design language more deeply to other active screens inside `frontend/src/pages/avatar/` such as:
- `Search.jsx`
- `Explore.jsx`
- `PracticeHub.jsx`
- `Profile.jsx`
- `Upgrade.jsx`

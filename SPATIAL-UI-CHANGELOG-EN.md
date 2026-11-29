# Study OS v97 — Spatial Edition

## Interface direction
- Replaced the previous flat visual layer with a spatial visual language: layered light, perspective, dimensional cards, glass surfaces and restrained motion.
- Established one predictable navigation system: a fixed left rail on desktop and a bottom dock on small screens. Legacy floating drawer controls are hidden to prevent icon duplication and layout drift.
- Reworked header spacing, action-button geometry, card depth, form controls and responsive breakpoints.
- Kept explanatory copy quiet and compact; section descriptions are suppressed in the primary app shell.

## Language and typography
- Set the app document and PWA manifest to English and left-to-right layout.
- Added English labels for the built-in dashboard, planner, task, timer, report, review and answer-sheet interfaces.
- Marked user-entered content is excluded from automatic translation.
- Added a typography picker next to the lighting/theme controls. Preferences are stored locally per device.
- Available typefaces: Manrope (default), Inter, Plus Jakarta Sans, Space Grotesk, DM Sans and Outfit.

## Offline support
- Updated the Service Worker shell cache to `study-os-shell-v97` and bumped the cloud-sync / Service Worker URLs to v97 to avoid stale v96 assets.
- Added the spatial stylesheet and runtime to the precache list.
- Kept the v96 cloud-sync module and account/device logic unchanged.

## Verification boundaries
- Automated Node.js tests and static syntax checks are included in the QA report.
- Live browser rendering across physical laptop/tablet/phone devices has not been verified in this workspace.
- The v96 Supabase migration and Edge Function deployment are still required before account/device features become active on the live service.
- This folder is a private working build and has not been published to GitHub Pages.

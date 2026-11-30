# Story Verse

Starter for the Story Verse app (React Native with Expo). It has the five-tab navigation, the dark and light theme tokens, and the focus carousel on the Explore tab.

This starter was written but not run yet, because the build environment had no internet access. Expect small fixes on the first run.

## Run it

1. Install Node.js (version 18 or newer) and the Expo Go app on your phone.
2. In this folder run `npm install`, then `npx expo start`.
3. Scan the QR code with Expo Go. Switch your phone between dark and light mode to see both themes.

## Using GitHub

1. Create a new repository on GitHub and upload the contents of this folder (keep the hidden `.github` and `.devcontainer` folders).
2. Every push to `main` runs a code check (Actions tab, workflow "Check"). Fix anything it reports before building more.
3. To work without a computer, open the repository, tap Code, then Codespaces, then Create. It installs everything. In its terminal run `npx expo start --tunnel` and scan the QR code with Expo Go.
4. To get an installable Android APK:
   - Make a free account at expo.dev and run `npx eas init` once (in Codespaces) to link the project.
   - Create an access token on expo.dev and save it in the repository under Settings, Secrets and variables, Actions, as `EXPO_TOKEN`.
   - Open the Actions tab, choose "Build Android APK", tap Run workflow. The download link appears on expo.dev when it finishes.

## What is here

- `src/theme.ts`: dark and light colors from the approved design.
- `src/components/FocusCarousel.tsx`: the scroll effect (centered card grows, neighbors shrink and fade, soft glow).
- `src/screens/Discover.tsx`: Explore tab using the carousel.
- `App.tsx`: bottom tabs: Home, Explore, Library, Create, Profile.

## Build order

1. Reader: import EPUB and TXT, in-app reading, bookmarks, text settings, progress saved on the device.
2. Library and Downloads: saved books, offline storage, history.
3. Discover: legal free sources only (for example Project Gutenberg and Open Library).
4. Studio: projects, manuscript editor with auto-save, characters, world, notes.
5. Story Intelligence and Story Assistant: optional, always suggestions only, limited to the open project.
6. Sign in and sync: optional, after everything works offline.

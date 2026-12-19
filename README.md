# Teleprompt Studio

A local-first teleprompter starter for the web and Electron desktop.

## Requirements
- Node.js 20+
- npm

## Run as a website
```bash
npm install
npm run web
```
Open the Vite URL printed in the terminal.

## Run as a desktop app
```bash
npm install
npm run dev
```

## Build desktop installers
```bash
npm run dist
```

## Current MVP
- Dark responsive dashboard
- Script editor with local browser storage
- Import `.txt` scripts
- Adjustable text size, scroll speed, and overlay opacity
- Teleprompter scrolling controls
- Camera/microphone preview
- WebM recording and download
- Electron floating, transparent, always-on-top overlay
- Electron screen-capture protection request toggle

## Important limitations
- The browser version cannot create an always-on-top transparent native window or guarantee exclusion from screen sharing.
- Electron's `setContentProtection` is best-effort. Support depends on operating system, OS version, capture API, and meeting application. Test it before relying on it for confidential use.
- The floating overlay currently uses the script currently saved in the same browser origin. This starter does not yet synchronize editor state between the main window and overlay window; the overlay reads the saved local script on load.
- Recording is downloaded as WebM. MP4 export can be added later with FFmpeg or a supported browser encoder.
- This is a starter implementation, not a production-hardened application. Camera access requires a secure context (localhost or HTTPS) in browsers.
- The stylesheet currently imports Google Fonts. To make the app fully offline, replace the import with a locally bundled font or system font stack.

## Next recommended milestones
1. Synchronize settings and script live between the main window and overlay using Electron IPC.
2. Add draggable camera picture-in-picture and a camera-only / teleprompter-only / combined recording layout.
3. Add global keyboard shortcuts and a countdown.
4. Add reliable MP4 export.
5. Add AI eye-contact correction as a separate post-processing feature.

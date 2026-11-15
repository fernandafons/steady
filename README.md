# Disciplan

A calm weekly planner for people whose work hours change every week. Enter this week's shifts; Disciplan fits your activities into the free time and learns which slots work best.

Spec: see the "Disciplan — App Spec" doc.

## Stack

Expo SDK 58 · React Native · TypeScript · Expo Router (native tabs) · Zustand · expo-sqlite · expo-notifications · Jest

## One-time machine setup

1. **Node.js 22 LTS** — install from nodejs.org, or with a version manager (`nvm install 22` on macOS/Linux, `nvm-windows` on Windows). Check: `node -v`.
2. **Git** — `git --version` (macOS: `xcode-select --install`; Windows: git-scm.com).
3. **VS Code** with the extensions *ESLint*, *Prettier* and *Expo Tools*.
4. **Expo Go** on your phone (App Store / Play Store). Phone and computer must be on the same Wi-Fi.
5. Optional simulators: Xcode (Mac only) for the iOS Simulator, Android Studio for an Android emulator.

## Run it

```bash
npm install
npm start          # scan the QR code with Expo Go (iPhone: Camera app)
```

Useful scripts:

```bash
npm test           # domain tests (scheduler rules)
npm run typecheck  # TypeScript
npm run lint       # ESLint
```

Expo packages: add them with `npx expo install <package>` so versions match SDK 58.

## Project structure

```
src/
  app/           Screens (Expo Router): Week, Today, Activities, Insights
  components/    Shared UI
  domain/        Pure TypeScript planner logic — no React, fully tested
    types.ts         Activities, shifts, blocks, preferences (time = minutes since Monday 00:00)
    activities.ts    Weekly totals (parent = sum of sub-activities)
    intervals.ts     Merge / subtract time ranges
    constraints.ts   Sleep placement around shifts + free windows
    validator.ts     Safety net for AI-generated plans
  theme/         Calm palette, spacing, radius
```

## How planning works

1. `constraints.ts` turns shifts, events, pinned blocks and sleep (7h30 default) into free windows.
2. The AI planner (Supabase edge function — not built yet) proposes blocks inside those windows, using past completion data.
3. `validator.ts` rejects anything illegal (outside free time, overlapping, wrong length, over target).
4. A rule-based fallback fills the gaps and works offline (not built yet).

## Next up

- [ ] SQLite schema + Zustand store for activities, shifts and blocks
- [ ] Activities screen (create activity, nest sub-activities)
- [ ] Shift entry + "copy last week"
- [ ] Rule-based fallback scheduler
- [ ] Week calendar grid

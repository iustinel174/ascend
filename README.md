# ASCEND

A personal development system for your phone: daily plan, calisthenics skill progression, sleep, skin, teeth, posture, voice, confidence, martial arts, grooming, honest feedback, and long-term progress. It's built for **consistency over intensity**.

## Run it

```powershell
npm install
npm run dev
```

Open http://localhost:5173 on this PC.

## Open it on your iPhone (same Wi‑Fi)

1. Run `npm run dev` on the PC. It listens on your local network.
2. On the iPhone, open Safari and go to `http://<PC-IP>:5173` (for example `http://192.168.0.161:5173`). Run `ipconfig` to find the PC's IPv4 address.
3. If it doesn't load, allow Node.js through Windows Firewall on **Private** networks.
4. Share → **Add to Home Screen** opens it full screen like an app.

Caveats of the Wi‑Fi method:
- Data is stored per address. If the PC's IP changes, the app will look empty at the new address. The old data is still at the old address. Use **Settings → Export** regularly.
- Voice recording needs HTTPS, so it is disabled over plain `http://<IP>`. Everything else works.
- The offline service worker only runs in a production build over HTTPS (or on localhost).

### Recommended: free HTTPS hosting (a stable home for your data)

```powershell
npm run build
```

Upload the `dist/` folder to a free static host, such as Netlify Drop (drag and drop), Cloudflare Pages or GitHub Pages. Open the HTTPS URL on the iPhone and choose Add to Home Screen. You get a stable address, offline support and voice recording. The data still stays on your phone: hosting serves only the app files.

**Privacy:** the code holds no personal details. On first launch a setup screen asks for them, and they are saved only on that device. Anyone who opens the public URL gets their own blank app and can never see your data. To put a login in front of the site itself, host it on Cloudflare Pages and protect it with Cloudflare Access (free for personal use). A personal GitHub Pages site is always public, even from a private repository.

## What's inside

| Area | Where |
|---|---|
| Daily plan built from a 1‑minute check-in (sleep, free time, energy, homework, pain) | `src/domain/tasks.ts` |
| Workouts A/B, express and recovery; pain-aware; conservative double progression | `src/domain/training.ts` |
| Skill paths: handstand (primary), L‑sit, push, pike, dips, rows, pull-ups (locked until you have a bar), legs, core | `src/domain/skillPaths.ts` |
| Gradual bedtime plan (15 min steps, only after you hit the current one) | `src/domain/sleep.ts` |
| Comeback mode, consistency metrics (never reset) | `src/domain/consistency.ts` |
| Phases 1–5 with readiness criteria | `src/domain/phases.ts` |
| Critique: local rules engine and `CritiqueProvider` interface for a future AI | `src/domain/critique.ts` |
| Content (routines, passages, challenges, food ideas, guides) | `src/domain/content.ts` |
| Persistence: localStorage for state, IndexedDB for photos and recordings; validated import/export | `src/store/` and `src/lib/idb.ts` |

Tests: `npm test` (engine rules: modes, workloads, progression, sleep steps, comeback, validation).

## Honest limits

- **No AI is connected.** Critique is a rules engine over your own logs, and the app labels it that way. It never analyzes photos. To add an AI later, implement `CritiqueProvider`.
- **No push notifications.** iOS web push needs a server. Ascend relies on you opening it each morning.
- **The data lives on one device.** There is no account and no sync. Export backups from Settings.
- **It doesn't replace professionals.** Ascend points you to a pediatrician (growth and weight), a dentist (tooth colour), a dermatologist (painful or scarring acne) and a qualified coach (martial arts).

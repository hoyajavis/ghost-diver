# Ghost Diver: The Extraction Academy

> **Play Now:** **[https://hoyajavis.github.io/ghost-diver/](https://hoyajavis.github.io/ghost-diver/)**  
> **For Teachers & Parents:** **[Read the Non-Technical Educator Guide](EDUCATOR_GUIDE.md)**  
> *No accounts, no sign-in, no tracking — runs locally in your browser on mobile phones, Chromebooks, and desktops.*

*Ghost Diver: The Extraction Academy* is an **educational extraction roguelike** currently covering **Grades 4–7 and Grade 8 Foundations (Floors 1–85)**, with the **Grade 8 Capstone (Floors 86–100)** on the roadmap. Humanity is asleep inside a locked digital vault—jack in from **The Cradle Bunker**, crack Sentinel math ciphers, extract **Knowledge Shards**, and uncover the Architect's exit key.

---

## Core Gameplay

- **Math Is the Combat System:** Pair fast mental-math **Attacks** (3–12s Combo Chains or high-risk Direct Strikes) with **Logic Checks** (estimation, error analysis, and structural reasoning).
- **Extraction Tension:** Every 5th floor is guarded by a crowned **Apex Sentinel** with a segmented **Logic Shield**. Crack its shield to deal `2×` damage, then choose at the **Secure Node**: *Extract to Bunker* with your banked Shards, or *Descend Deeper* for higher stakes.
- **The Living Cradle Bunker:** Start with `CRADLE_SYS` and power on 6 bunker stations as you dive (`Neural Chair`, `Workbench`, `Archivist Terminal`, `Combat Simulator`, `The Green-Print`, `Diver Manual`). Unlock 5 crew residents, complete 12 **Crew Field Requests**, tend the growing **Green-Print**, and unlock **4 Architect Key Seals** (Floors 5, 15, 30, 60).
- **Build & Recon Tools:**
  - **Signal Sweep:** 10-node conceptual warm-up sprint that arms a 1-per-dive **Recon Buff**.
  - **Neural Loadout Chips:** Unlock and equip up to 2 strategy-shaping chips (`Structural Sight`, `Overclock Chip`, `Pattern Lens`, `Sync Matrix`, `Neural Dampener`).
  - **Neural Scars:** Defeat leaves static on your link—repair it for 50 Shards or clear it free with 3 **Logic Checks**.

---

## Local Development & Verification

```bash
npm install
npm run dev       # Start local dev server on port 3000
npm run lint      # TypeScript typecheck (tsc --noEmit)
npm test          # Run unit & component test suite (Vitest)
npm run build     # Production build (Vite)
```

To run the E2E suite:

```bash
npx vitest run --config e2e/vitest.e2e.config.ts
```

---

## Educator & Design Docs

- [`EDUCATOR_GUIDE.md`](EDUCATOR_GUIDE.md) — Educator guide covering pedagogy, conceptual reasoning archetypes, vertical transfer, and CCSS-M alignment (live Grades 4–7 + Grade 8 Foundations; Grade 8 Capstone on roadmap)
- [`narrative-design-framework.md`](narrative-design-framework.md) — Tone, Grade 6–8 reading-level, and engineering guardrails
- [`baseline-lore.md`](baseline-lore.md) — Canonical worldbuilding, Growing Crew roster, and Cradle stations
- [`gameplay-pacing-roadmap.md`](gameplay-pacing-roadmap.md) — Phased gameplay, pacing, and curriculum roadmap

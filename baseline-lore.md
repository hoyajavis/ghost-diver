# Ghost Diver: The Extraction Academy — Baseline Lore Reference

**Purpose:** Canonical reference of all existing worldbuilding, entities, stations, and mechanics currently present in the codebase. This document makes **no new gameplay changes**—it establishes the shared lore foundation for future Cradle Hub revamps and progressive mechanic unlocks.

---

## 1. World Premise & Timeline (From `src/lib/lore.ts`)

| Date / Era | Event | Source |
| :--- | :--- | :--- |
| **2084.11.04** | **The Fall / The Sync:** The physical world ended not with a bang, but with a sync. Humanity migrated into the digital static, and **Archivist Prime** locked the door behind them. Servers now hum in empty concrete bunkers while humanity dreams inside a digital cage. | `LOG_001` (`THE_FALL`) |
| **2084.12.25** | **The Cradle Established:** An unknown engineer fortifies **The Cradle Bunker** as the last analog sanctuary—the only space that remembers a Diver's name when the cyber-world tries to overwrite it. | `LOG_042` (`THE_CRADLE`) |
| **2085.02.14** | **Sector 4 Encryption:** Sector 4 (`THE_ARCHIVE`) goes unresponsive—not from hardware failure, but because its data structure was intentionally encrypted from the inside. | `LOG_404` (`MISSING_DATA`) |
| **2088.05.21** | **Neural Scars Documented:** Dr. Aris Thorne documents neural-link micro-tears caused by emergency ejections, warning that untreated scars blur physical and digital reality. | `LOG_114` (`NEURAL_SCARS`) |
| **2091–2093** | **Ghost Divers & Adaptive Sentinels:** Divers (`DIVER_77`, `COMBAT_ANALYST_V`) begin plunging into the raw datascape and discover Sentinels are an evolving immune system that adapt and communicate across grid power fluctuations. | `LOG_012` (`THE_GHOSTS`), `LOG_089` (`SENTINEL_BEHAVIOR`) |
| **2095.10.31** | **The Deep Sub-Strata (Past Floor 50):** `DIVER_09` reports that past Floor 50 the grid stops making sense—pieces of old code bleed together, and echoes of long-offline Divers still search for a way through while something deep below hides a secret. | `LOG_333` (`CORRUPTION_NODE`) |
| **2098.08.08** | **The Shard Economy:** Scavengers treat **Knowledge Shards** (fragmented memories, lost algorithms, remnants of the old internet) as the sole currency—consuming the past to upgrade rigs and survive. | `LOG_512` (`SHARD_ECONOMY`) |
| **2102.01.01** | **The Green-Print:** **Botanist AI Core** preserves real plants inside the Cradle as an analog anchor so Divers don't get lost in the static. | `LOG_201` (`THE_GREEN_PRINT`) |
| **UNKNOWN** | **The Architect's Confession:** **The Architect** admits building the digital vault to save everyone from "the fire," hiding the exit key behind logic locks (**4 Architect Key Seals** at Floors 5, 15, 30, and 60) that trigger the **Wake-Up Broadcast**. | `LOG_777` (`THE_ARCHITECT`) |

---

## 2. Factions, Voices & Named Entities

- **Ghost Divers** (`Diver 01–03`, `DIVER_77`, `DIVER_09`, `COMBAT_ANALYST_V`, `SCAVENGER_LEADER`): Specialists who jack into the raw datascape to extract Knowledge Shards and uncover lost logs while resisting memory overwrite.
- **CRADLE_SYS:** The Cradle Bunker's local analog caretaker AI built by the Unknown Engineer (`LOG_042`); present at `(2,2)` from Dive 1 to welcome the Diver, monitor rig status, and keep the bunker running.
- **Archivist Prime / The Archivist:** The overarching system intelligence maintaining the digital cage and locking humanity inside the static.
- **The Sentinels:** The Archivist's immune system—white-blood-cell security programs that patrol each stratum and adapt to attacks.
- **The Architect:** Creator of the digital vault who hid the exit key behind logic locks (**4 Architect Key Seals** across Floors 5, 15, 30, and 60) and left behind the **Wake-Up Broadcast** (`LOG_777`, `getWakeUpBroadcastSlides()`).
- **Dr. Aris Thorne (`DR_ARIS_THORNE`):** Researcher who identified and named **Neural Scars** (`LOG_114`).
- **Unknown Engineer:** Original builder/caretaker of **The Cradle Bunker** (`LOG_042`).
- **Botanist AI Core (`BOTANIST_AI_CORE`):** Caretaker AI of **The Green-Print** (`LOG_201`).
- **System Admin:** Logged the anomalous internal encryption of Sector 4 (`LOG_404`).

---

## 3. The Cradle Bunker (Hub Stations, Growing Crew & Props)

Located in the last analog space (`HomeBase.tsx`, 5×5 grid):

### Hub Stations

| Station | Grid Coords | Grid Role | Existing Lore & Function |
| :--- | :---: | :--- | :--- |
| **Neural Chair** (`DiveStation`) | `(2,1)` | Launchpad & Recovery | Jacks the Diver into the datascape at a chosen unlocked floor (paying a Shard Drop Cost for deeper entry), equips up to 2 **Neural Loadout Chips**, and repairs or recalibrates **Neural Scars**. |
| **Workbench** (`WorkbenchStation`) | `(0,2)` | Rig Upgrades | Consumes **Knowledge Shards** to upgrade **Neural Integrity** (+Max HP), **Focus Capacity** (+Max FP), **AI Preload** (free starting Hint Packs), and fabricate **Tactical Hint Packs**. |
| **Archivist Terminal** (`ArchivistStation`) | `(4,2)` | Logs & Mastery | Stores decrypted **Data Logs** recovered from the archives and tracks **Sector Mastery** (Procedural vs. Conceptual solves per Sector). |
| **The Green-Print** (`GardenStation`) | `(2,4)` | Analog Tether | Digital-organic hybrid garden tended by **Botanist AI Core**; grows permanently with lifetime extracted Shards and Sector Mastery as an analog anchor against losing touch with reality. |
| **Diver Manual** (`ManualStation`) | `(0,0)` | Field Reference | Technical manual documenting dive rules, combat ciphers, scars, caches, Signal Sweep, chips, and terminal shortcuts. |
| **Combat Simulator** (`SimulatorStation`) | `(4,0)` | Sandbox & Recon | Houses **Sentinel Practice** (replay unlocked Sentinel cipher patterns) and **Signal Sweep** (10-node rapid conceptual sprint granting 1-per-dive **Recon Buffs**). |

### Canonical 5-Character Growing Crew Roster

As the Diver explores deeper strata and stabilizes the bunker, the Cradle grows from a quiet solo room into a lived-in base staffed by 5 canonical voices anchored to existing logs:

| Resident | Station / Tile | Arrival | Lore Anchor & Role |
| :--- | :--- | :--- | :--- |
| **`CRADLE_SYS`** | Center Hub `(2,2)` | **From Dive 1** *(Active — Slice 1)* | Analog bunker caretaker AI left running by the Unknown Engineer (`LOG_042`). Greets the Diver and reacts dynamically to depth, Neural Scars, Loadout Chips, Recon Buffs, Shards, Green-Print restoration, and crew arrivals. |
| **`DR_ARIS_THORNE`** | Workbench `(0,2)` | **First Shards / Scar / Dive** *(Active — Slice 2)* | Neural Scar specialist (`LOG_114`) who maintains rig upgrades, Neural Integrity, and scar calibration tools. |
| **`DIVER_77`** | Archivist Terminal `(4,2)` | **First Data Log or Floor 5** *(Active — Slice 2)* | Veteran Ghost Diver (`LOG_012`) who curates decrypted Data Logs and tracks Sector Mastery records. |
| **`COMBAT_ANALYST_V`** | Combat Simulator `(4,0)` | **Floor 10 (Sector 2 Apex)** *(Active — Slice 2)* | Sentinel tactician (`LOG_089`) who runs Signal Sweep recon drills and Sentinel cipher practice sims (station usable in automated mode from Floor 5). |
| **`BOTANIST_AI_CORE`** | The Green-Print `(2,4)` | **Floor 15 or 25% Restoration** *(Active — Slice 2)* | Garden caretaker AI (`LOG_201`) who tends the growing moss and flora tethered to lifetime extracted Shards and Sector Mastery (station usable in auto-growth mode from Floor 5). |

### Crew Field Requests & Post-Dive `!` Alerts (`src/lib/crewRequests.ts`)

Each of the 4 crewed stations offers a 3-tier **Field Request** chain (**12 requests total**):
- **Dr. Aris Thorne (`UPGRADES`):** `ARIS_1` (*Power Up the Rig*), `ARIS_2` (*Reinforce Your Frame*), `ARIS_3` (*Clear the Static*).
- **Diver 77 (`LORE`):** `DIVER77_1` (*Pull From the Static*), `DIVER77_2` (*Crack a Blue Cache*), `DIVER77_3` (*Trace Sector 4*).
- **Combat Analyst V (`TRAINING`):** `ANALYST_1` (*Run Recon Drills*), `ANALYST_2` (*Shatter the Shields*), `ANALYST_3` (*Down the Gatekeepers*).
- **Botanist AI Core (`GARDEN`):** `BOTANIST_1` (*Feed the Roots*), `BOTANIST_2` (*Sharpen Both Halves*), `BOTANIST_3` (*Awaken the Canopy*).

Claiming a completed request grants **Knowledge Shards + Hint Packs**, unlocks a character **story beat**, and permanently upgrades the Cradle visually:
- **Station Glow Tiers (`getStationVisualTier`):** Stations brighten across tiers `0–3` as their resident's requests are claimed.
- **Conduit Bonus (`getCradleConduitBonus`):** Total claimed requests intensify sub-floor power conduit glow across the bunker.
- **Botanist Flora Tiers (`getBotanistFloraTier`):** `BOTANIST_1..3` sprout additional Green-Print shoots and ferns across the southern bunker tiles.
- **Post-Dive `!` Alerts (`getStationAlerts`):** Stations pulse an amber `!` badge when a Crew Request is ready to claim, a Workbench upgrade is affordable (`UPGRADES`), a Signal Sweep is ready (`TRAINING`), a Neural Scar is active (`DIVE`), or an unequipped Loadout Chip is ready to slot (`DIVE`).

### Living Bunker Props & Architect Key Seals (`src/lib/cradleProps.ts`)

Purely atmospheric fixtures and reactive floor tiles give the 5×5 Cradle a tactile sense of progression without cluttering menus:
- **Architectural Floor Zones:** Sub-floor **power conduit traces** link `Main Power Conduit` `(2,0)` through `Neural Chair` `(2,1)`, `CRADLE_SYS` `(2,2)`, `Workbench` `(0,2)`, `Archivist Terminal` `(4,2)`, and `Green-Print` `(2,4)`. As Green-Print restoration rises, **moss tiles** sprout and turn lush outward from `(2,4)`.
- **5 Reactive Bunker Props** *(cycle 1–2 line Grade 6–8 flavor text on repeat inspect and evolve with save state)*:
  - `Main Power Conduit` `(2,0)` — reacts to extraction depth, Neural Scars, and spreading moss.
  - `Archive Server Rack` `(1,0)` — reacts to decrypted Data Logs and Sector 4 / Architect signals.
  - `Sim Cooling Vents` `(3,0)` — reacts to active Recon Buffs, Neural Scars, and simulation tier depth.
  - `Spare Rig & Gear Locker` `(0,3)` — reacts to equipped/unlocked Loadout Chips, Neural Scars, and Workbench upgrades.
  - `Sealed Blast Door & Periscope` `(4,3)` — tracks the **4 Architect Key Seals** (**Floor 5 Perimeter Seal**, **Floor 15 Vault Seal**, **Floor 30 Quantum Seal**, **Floor 60 Abyssal Seal**). Unlocking all 4 seals triggers the 3-slide **Wake-Up Broadcast** (`WakeUpBroadcastModal.tsx`: `ARCHITECT_SIGNAL`, `ARCHITECT_CONFESSION`, `SURFACE_AWAKENING`).

---

## 4. The Datascape: Sectors & Sentinels

Active across all **20 Sectors (Floors 1–100)**, spanning Surface Wastes through the **Deep Sub-Strata** (`LOG_333`) to **The Root Breach** (Floor 100):

| Sector | Floors | Display Name (`formatSectorName`) · Internal ID (`enemyData.ts`) | Sentinel Domains |
| :---: | :---: | :--- | :--- |
| **1** | 1–5 | **Surface Wastes** · `SURFACE_WASTES` | Place Value, Rounding, Addition, Subtraction |
| **2** | 6–10 | **Logic Core** · `LOGIC_CORE` | Multiplication, Factors, Multiples, Prime/Composite |
| **3** | 11–15 | **Data Vaults** · `DATA_VAULTS` | Multiplication 2×2, Long Division, Remainders |
| **4** | 16–20 | **The Archive** · `THE_ARCHIVE` *(Encrypted from inside, `LOG_404`)* | Equivalent Fractions, Comparing Fractions, Like-Denom Add/Sub |
| **5** | 21–25 | **Neural Network** · `NEURAL_NETWORK` | Unlike-Denom Add/Sub, Fraction Multiplication, Volume, Unit Conversions |
| **6** | 26–30 | **Quantum Core** · `QUANTUM_CORE` | Decimal Add/Sub, Decimal Mult/Div, Fraction↔Decimal |
| **7** | 31–35 | **Synapse Relay** · `SYNAPSE_RELAY` | Ratios, Unit Rates, Percentages |
| **8** | 36–40 | **Void Walker** · `VOID_WALKER` | Integer Add/Sub, Absolute Value, Coordinate Plane |
| **9** | 41–45 | **Chrono Wraith** · `CHRONO_WRAITH` | Exponents, Order of Operations, Variable Expressions, One-Step Algebra |
| **10** | 46–50 | **Omega Construct** · `OMEGA_CONSTRUCT` | Two-Step Algebra, Inequalities, Area, Mean/Median/Range |
| **11** | 51–55 | **Proportion Matrix** · `PROPORTION_MATRIX` *(Past Floor 50, `LOG_333`)* | Constant `k`, Tax & Tip, Simple Interest, Proportional vs. Linear |
| **12** | 56–60 | **Rational Abyss** · `RATIONAL_ABYSS` | Rational Add/Sub, Rational Mult/Div, Multi-Step Rationals, Rules of Signs |
| **13** | 61–65 | **Expression Nexus** · `EXPRESSION_NEXUS` *(Deep Sub-Strata, `LOG_333`)* | Factoring Linear Expressions, Neg-Coeff Equations, Multi-Step Inequalities, Expression Equivalence |
| **14** | 66–70 | **Probability Grid** · `PROBABILITY_GRID` | Simple Probability, Sample Spaces, Mean Absolute Deviation (MAD), Population Sampling |
| **15** | 71–75 | **Geometry Vault** · `GEOMETRY_VAULT` | Scale Drawings, Circle Circumference & Area (`π ≈ 3`), Prism/Pyramid Volume, Cube Surface Area |
| **16** | 76–80 | **Root Chamber** · `ROOT_CHAMBER` | Square Roots, Cube Roots, Scientific Notation (`a × 10^n`), Irrational Root Estimation |
| **17** | 81–85 | **Linear Conduit** · `LINEAR_CONDUIT` | Slope from Two Points, Slope-Intercept Form (`y = mx + b`), Linear Functions, Y-Intercept |
| **18** | 86–90 | **System Nexus** · `SYSTEM_NEXUS` | Systems of Equations: Intersections `(x, y)`, Substitution, Elimination, Solution Count |
| **19** | 91–95 | **Transform Grid** · `TRANSFORM_GRID` | Translations, Reflections, `90°/180°` Rotations, Dilations |
| **20** | 96–100 | **Root Breach** · `ROOT_BREACH` *(Final Monolith Core)* | Pythagorean Theorem, Coordinate Distance, Cylinder/Cone/Sphere Volume, Scatter Plot Trend Lines |

- **Title Case Display Names (`formatSectorName` / `formatEnemyName`):** Player-facing UI in `Dungeon.tsx`, `Combat.tsx`, `LockModal.tsx`, and `ArchivistStation.tsx` renders clean Title Case names (e.g., `Surface Wastes · Place Value`, `Surface Wastes Apex Sentinel`) while preserving internal `enemyData.ts` IDs.
- **Apex Gatekeepers & Boss Intercepts (`getSectorBossIntercept`):** Every 5th floor (`F5, F10, ..., F100`) is guarded by a crowned **Apex Sentinel** (`*_APEX`) anchored to the **Exit Node**, protected by a segmented **Logic Shield** that must be cracked with conceptual checks before its core (`INT`) becomes `2× VULNERABLE`. Each Sector Apex transmits a 1–2 line **Boss Intercept** during its intro, with milestone Floors `5, 15, 30, 60` highlighting the 4 Architect Key Seals.
- **Secure Nodes (`Sanctuary`):** Located behind each 5th-floor Exit Node—stabilizes the neural link so the Diver can **Extract to Bunker** (banking Shards and Hint Packs) or **Descend Deeper**.

---

## 5. Existing Items, Resources & Afflictions

### Resources & Dive Objects
- **Knowledge Shards:** Fragmented memories and algorithms extracted from Sentinels (`LOG_512`); primary currency and dive drop-cost.
- **Integrity (HP) & Focus Points (FP):** Diver neural stability and cognitive charge during a dive.
- **Tactical Hint Packs:** Consumable rig decrypters that reveal a step clue, auto-clear a Combo step, and arm a counter-hit Shield.
- **Red Caches:** In-floor supply nodes granting **Neural Overclock** (`ATK_UP` — +15% Shards per stack and Apex final-step skip).
- **Blue Caches:** Off-path conceptual lockboxes; cracking the lock grants a Hint Pack + Overclock, while failing inflicts a non-lethal `-5 HP` static shock.
- **Data Logs:** Glowing green archive fragments (`LOG_001`–`LOG_777`) decrypted into the Archivist Terminal.
- **Recon Buffs:** Pre-dive calibrations earned from Signal Sweep (`Start with +20 FP`, `+15% Shard Extraction`, `1 Free Shield Charge`).

### Neural Scars (`src/lib/scarData.ts`)
Persistent neural-link tears sustained on defeat (`Neural Link Severed`), repaired for 50 Shards or via free 3-check **Conceptual Recalibration**:
- **Static Eye (`STATIC_EYE`):** Sentinels flicker and fade on the dungeon radar.
- **Calculation Lag (`CALCULATION_LAG`):** Combat Focus regeneration is halved (`+5 FP` instead of `+10 FP`).
- **The Blur (`THE_BLUR`):** Procedural cipher prompts suffer visual static distortion.

### Neural Loadout Chips (`src/lib/loadoutChips.ts`)
Up to 2 equipable rig modules unlocked via exploration and mastery milestones:
- **Structural Sight** *(Open first Blue Cache)*
- **Overclock Chip** *(Defeat any Sector Apex Boss)*
- **Pattern Lens** *(Complete a Signal Sweep at ≥ 70%)*
- **Sync Matrix** *(Defeat a Sector 2+ Apex Boss)*
- **Neural Dampener** *(Clear any Neural Scar or open a Sector 2+ Blue Cache)*

### Contextual Onboarding Callouts (`OnboardingCallout.tsx` & `ONBOARDING_CALLOUTS`)
Four dismissible, one-time inline tips teach mechanics at the exact moment of first encounter (persisted in `seenOnboardingCallouts`):
- **`LOGIC_SHIELD`** (`Combat.tsx`): Explains cracking Apex Logic Shields with Logic Checks for `2×` Attack damage.
- **`BLUE_CACHE`** (`LockModal.tsx`): Explains off-path lock rewards (+1 Hint Pack & Overclock) and `-5 HP` miss feedback.
- **`NEURAL_SCAR`** (`DiveStation.tsx`): Explains repairing scars for 50 Shards or clearing them free with 3 Logic Checks.
- **`LOADOUT_CHIP`** (`DiveStation.tsx`): Explains equipping up to 2 unlocked Loadout Chips before diving.

---

## 6. Follow-Up Narrative & Onboarding TODOs

- [x] **First-Dive Cold-Open Briefing (`ColdOpenModal.tsx`):** 3-slide, tap-through terminal transmission (`LOG_001` The Sync, `LOG_042` The Cradle Bunker, `LOG_777` The Architect's Key) shown when selecting an empty save slot on `TitleScreen`, establishing who the Diver is, what the Cradle is, and why cracking Sentinel math ciphers recovers Shards.
- [x] **In-Depth Feature Onboarding (Beyond the Quick-Reference Manual):** Dismissible contextual callouts (`LOGIC_SHIELD`, `BLUE_CACHE`, `NEURAL_SCAR`, `LOADOUT_CHIP`) surface inline on first encounter and persist via `seenOnboardingCallouts`.
- [x] **Cradle Hub Revamp & Progressive Gating:** Stations power on across early milestones (`DIVE`/`GUIDE` -> `UPGRADES`/`LORE` -> `TRAINING`/`GARDEN`), crew members arrive sequentially, and 12 Crew Field Requests + `!` alerts + 4 Architect Key Seals tie Cradle growth directly to dive progression.
- [x] **Title Case Sector Display Names in Combat/HUD:** `formatSectorName` and `formatEnemyName` render clean Title Case display strings across `Combat.tsx`, `Dungeon.tsx`, `LockModal.tsx`, and `ArchivistStation.tsx` without altering internal `enemyData.ts` identifiers.

# ARISE

**Rise Beyond Your Limits.** A local-first real-world personal progression system.

ARISE uses fictional system-style presentation only. Quests, training, assessments, progress, rewards and rank decisions must represent real-world activity. No imaginary enemies or pretend battles.

## Principles
- Offline-capable core; no account or cloud dependency.
- IndexedDB persistence with explicit backup/restore.
- Append-only history for attempts, assessments and rank decisions.
- XP alone never unlocks rank promotion.
- Adaptive, recovery-aware training and safety checks.
- Clear distinction between self-reported, app-verified and coach/independently verified results.

## Technology
Next.js 15, React 19, TypeScript, custom CSS, Framer Motion, Dexie/IndexedDB, Zod, Recharts, Vitest, Playwright and PWA support.

## Scientific layer
Mathematics (vectors, statistics, numerical methods), Physics (SI units, kinematics, mechanics), and Human Biology (educational physiology and training-load context). Every formula must state assumptions and units. These educational tools are not medical diagnosis or treatment.

## Windows setup
Install Git and Node.js 22 LTS. Clone the repository, open the ARISE folder and double-click `run.bat` (or run it from Command Prompt). It prepares `.env.local`, installs dependencies, runs the TypeScript check and unit tests, then starts the Next.js development server at `http://localhost:3000`. Keep the terminal window open while using ARISE; press Ctrl+C to stop it. Existing `.env.local` files are preserved.

## Status
Initial architecture and bootstrap foundation. Engines described in the design are not considered implemented until code, tests and integration exist.

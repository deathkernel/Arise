# ARISE Architecture

## Product scope — Workout-only
ARISE is a real-world, workout-only progression system inspired by system-assigned daily quests. The system chooses the exercise, repetitions, duration, progression and recovery schedule. The player executes and reports completion; they do not create workouts or set targets.

## Workout authority
- The workout engine is versioned and deterministic.
- Rank E is the only currently approved workout policy. Higher ranks fail closed until their protocols are designed and tested.
- Rank E starts with one easy round: 5 wall push-ups, 8 bodyweight squats, 5 basic crunches and a 5-minute easy walk.
- Every fourth day is a system-assigned recovery day.
- Targets increase only after seven recorded completed training sessions: wall push-ups +1, squats +2, crunches +1, with conservative caps defined in the engine.
- Completion and assignment are append-only local events. The app does not award XP or rank until a separately validated progression policy exists.
- Pain, dizziness, chest discomfort, unusual breathlessness or illness means stop; the app records a safety hold and does not encourage pushing through symptoms.
- This is a conservative introductory protocol, not a medical assessment or a substitute for professional advice. Stop if the assigned movements are not safe for the player.

## Data integrity
Stable IDs, UTC timestamps, immutable domain events, versioned policies, validated backup/restore, deduplicated completion records and reproducible progression decisions.

## Offline boundary
Core functionality works without network. Data remains in local IndexedDB; no mandatory login or cloud sync.

## Retired from primary flow
The earlier general baseline and free-text objective setup remain in source/history for compatibility but are no longer prerequisites or links in the workout-only dashboard. Existing records are not deleted.

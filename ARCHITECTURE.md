# ARISE Architecture

## Product boundary
Standalone personal development application. Fictional visual presentation only; every stored event must represent a real action, result or assessment.

## Proposed source layout
```text
src/
  app/ components/ domain/ database/ lib/ styles/
  engines/
    player/ quests/ dungeons/ boss-battles/ progression/
    adaptive/ workout/ combat/ surprise-quests/ class/ archive/
  science/
    math/ physics/ biology/
tests/
  unit/ integration/ e2e/
scripts/
```

## Engines
- Player: profile, attributes, availability and equipment.
- Quest: real-world tasks; completion and verification are distinct.
- Dungeon: system-generated Stage-Based, Time-Based and Hybrid programmes; one active dungeon maximum; retry preserves earlier attempts.
- Boss Battle: major real-world performance assessment; it informs, but never directly grants, promotion.
- Progression: auditable XP ledger; rank is separate from XP and requires time eligibility, sustained performance, consistency and mastery assessment.
- Workout: readiness-aware training. Pain or concerning symptoms stop the session and require appropriate assessment. Recovery never removes XP.
- Combat: Boxing primary; Kickboxing, Wrestling and Brazilian Jiu-Jitsu secondary. Technical proficiency is separate from physical attributes. No unsupervised sparring or app-generated head-contact drills.
- Surprise Quest: optional safe real-world challenges; decline has no penalty.
- Shadow Archive: append-only event history. Corrections use compensating events, not overwrites.

## Data integrity
Stable IDs, UTC timestamps, immutable domain events, versioned migrations, validated backup/restore, deduplicated rewards and reproducible rank reviews (rule version, evidence and explanation).

## Scientific integrity
All calculations state units and assumptions, validate domains, avoid false precision and distinguish educational models from clinical claims. Test boundary cases and dimensional consistency.

## Offline boundary
Core functionality works without network. Notifications while fully closed cannot be guaranteed without push infrastructure; reconcile pending events on next app launch. No mandatory cloud sync, GPS, camera or microphone.

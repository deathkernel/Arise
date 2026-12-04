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

## System authority principle
- The system is the sole authority for objective selection, assessment assignment, scheduling, difficulty, progression and rank review.
- The player sees one next action, never a menu of competing objectives.
- The decision engine returns one result: safety hold, continue the active objective, assign one eligible objective, wait for reassessment, or request baseline initialization.
- The decision engine does not invent objectives or progress. Candidate objectives must be produced by trusted domain engines and supported by recorded evidence.
- Safety and recovery gates take precedence over all assignments.
- Every decision must be deterministic for the same input and rule version, and must be explainable in the event history.

## Rank-assigned baseline policy v2.0
- The current E-rank protocol assigns one task at a time, including task instructions, limits, units and evidence rules.
- The player reports only the actual result; the player cannot set duration, difficulty, target or required domains.
- Baseline submissions are checked against the exact assigned protocol and the player's current rank before storage.
- A rank without an approved protocol is blocked. ARISE does not scale tasks by guessing from rank names or XP.
- Readiness is a safety signal, not a medical diagnosis. Activity is optional and must stop for pain, dizziness or unusual discomfort.
- Existing baseline records are not overwritten or silently reset by this policy update.

## Implemented system foundation
- Baseline assessments are schema-validated, timestamped and evaluated against system-defined required domains; no cross-domain score is fabricated.
- Outcome setup policy v1.1 asks for the player's intended outcome, then an observable success-evidence definition. It does not infer goal domains from free text or incomparable baseline metrics.
- Both setup objectives are persisted locally with append-only assignment/completion events; completion does not award XP or rank.
- Further domain-specific objective assignment remains gated until a trusted domain engine and versioned measurement policy exist.
- Domain events use append-only sequencing, duplicate-ID rejection and chronological ordering. Durable IndexedDB persistence and tamper-evident signing remain separate implementation work.
- Rank reviews require a versioned policy covering time at rank, consistency, mastery, verified evidence and XP. XP alone can never promote a player.

- Baseline safety is a factual disclosure, not a player-selected readiness score. A disclosed concern creates an append-only safety-hold event and blocks activity assignments; a clear disclosure allows the rank-assigned protocol to continue.

- An accidental safety disclosure can be corrected only through an explicit confirmation that no listed safety concern currently applies. The correction is appended as `baseline.safety_hold_corrected`; the original hold event is never deleted or rewritten. If any concern remains, the system stays blocked.

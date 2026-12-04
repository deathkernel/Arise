"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadPlayerProfile } from "@/storage/profile-repository";
import { completeDailyWorkoutQuest, ensureDailyWorkoutQuest, pauseWorkoutForSafety } from "@/storage/workout-repository";
import type { DailyWorkoutQuest } from "@/system/workout/workout-engine";

export default function WorkoutPage() {
  const [quest, setQuest] = useState<DailyWorkoutQuest | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "complete" | "hold" | "unavailable">("loading");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const profile = await loadPlayerProfile();
        if (!profile) { setMessage("Initialize ARISE first."); setStatus("unavailable"); return; }
        if (profile.readiness !== "ready" && profile.readiness !== "unknown") {
          setStatus("hold");
          setMessage("ARISE has paused physical training. Do not train while a safety or recovery hold is active.");
          return;
        }
        const result = await ensureDailyWorkoutQuest();
        if (result.kind !== "assigned") {
          setStatus("unavailable");
          setMessage(result.message);
          return;
        }
        setQuest(result.quest);
        setStatus("ready");
      } catch (error) {
        setStatus("hold");
        setMessage(error instanceof Error ? error.message : "The workout could not be assigned.");
      }
    })();
  }, []);

  const complete = async () => {
    if (!quest) return;
    setBusy(true); setMessage("");
    try {
      await completeDailyWorkoutQuest(quest);
      setStatus("complete");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Completion could not be recorded.");
    } finally { setBusy(false); }
  };

  const stop = async (reason: "pain_or_discomfort" | "dizziness_or_illness") => {
    setBusy(true); setMessage("");
    try {
      await pauseWorkoutForSafety(reason);
      setStatus("hold");
      setMessage("Safety hold recorded. Stop the workout. Do not resume until it is safe to do so.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Safety hold could not be recorded.");
    } finally { setBusy(false); }
  };

  return <main className="baseline-shell workout-shell">
    <header className="topbar">
      <Link href="/" className="brand-mark">A<span>/</span></Link>
      <div><p className="eyebrow">ARISE // SYSTEM-ASSIGNED TRAINING</p><h1>WORKOUT QUEST</h1></div>
      <span className="status-pill">LOCAL ONLY</span>
    </header>
    <section className="baseline-panel workout-panel">
      {status === "loading" ? <><p className="eyebrow">SYSTEM CHECK</p><h2 className="baseline-question">Generating today's quest…</h2></> :
      status === "hold" ? <><p className="eyebrow">SYSTEM SAFETY HOLD</p><h2 className="baseline-question">Training paused.</h2><p className="baseline-help">{message}</p><p className="baseline-help">If you have severe or persistent symptoms, seek appropriate medical care. ARISE will not ask you to push through them.</p></> :
      status === "unavailable" ? <><p className="eyebrow">SYSTEM POLICY</p><h2 className="baseline-question">Workout assignment unavailable.</h2><p className="baseline-help">{message}</p></> :
      status === "complete" ? <><p className="eyebrow">QUEST RECORDED</p><h2 className="baseline-question">Daily quest complete.</h2><p className="baseline-help">Your completion has been saved in the local event history. ARISE will use completed sessions when it calculates a future assignment. Rank and XP are not changed automatically.</p><p className="baseline-complete">SYSTEM RECORD: SAVED</p></> :
      quest ? <>
        <p className="eyebrow">SYSTEM-ASSIGNED WORKOUT // RANK {quest.rank}</p>
        <p className="baseline-step">{quest.date} · POLICY {quest.policyVersion}</p>
        <div className="baseline-progress"><span style={{ width: "100%" }} /></div>
        <h2 className="baseline-question">{quest.title}</h2>
        <p className="baseline-assignment">{quest.instruction}</p>
        {quest.kind === "recovery" ? <div className="workout-rest"><p className="baseline-complete">RECOVERY DAY</p><p className="baseline-help">No strength exercises are assigned today. Rest is part of the system's training plan.</p></div> :
          <div className="workout-exercises">{quest.exercises.map((exercise, index) => <article className="workout-exercise" key={exercise.id}>
            <span className="module-number">0{index + 1}</span><div><h3>{exercise.name}</h3><p>{exercise.instruction}</p></div><strong>{exercise.target} <small>{exercise.unit}</small></strong>
          </article>)}</div>}
        <div className="workout-safety"><p>Stop if you feel pain, dizziness, chest discomfort, or unusual shortness of breath. Do not rush or train to failure.</p><div className="baseline-actions">
          <button className="primary-action" disabled={busy} onClick={() => void stop("pain_or_discomfort")}>STOP — PAIN / DISCOMFORT</button>
          <button className="primary-action" disabled={busy} onClick={() => void stop("dizziness_or_illness")}>STOP — DIZZY / UNWELL</button>
        </div></div>
        <button className="primary-action workout-complete" disabled={busy} onClick={() => void complete()}>{busy ? "RECORDING..." : quest.kind === "recovery" ? "CONFIRM RECOVERY DAY" : "QUEST COMPLETE"}</button>
      </> : null}
      {message && status !== "hold" && <p className="baseline-error" role="alert">{message}</p>}
    </section>
    <p className="baseline-help workout-footnote">ARISE assigns the exercise, target and recovery schedule. Report completion honestly. Never push through pain or illness.</p>
  </main>;
}

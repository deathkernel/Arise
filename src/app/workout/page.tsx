"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  completeRecoveryDay,
  completeWorkoutExercise,
  ensureDailyWorkoutQuest,
  getWorkoutProgress,
  pauseWorkoutForSafety,
  type WorkoutProgress,
} from "@/storage/workout-repository";
import type {
  DailyWorkoutQuest,
  WorkoutExercise,
} from "@/system/workout/workout-engine";

type View = "quest" | "status" | "records" | "system";
type LoadState = "loading" | "ready" | "complete" | "hold" | "unavailable";

export default function WorkoutPage() {
  const [quest, setQuest] = useState<DailyWorkoutQuest | null>(null);
  const [progress, setProgress] = useState<WorkoutProgress | null>(null);
  const [status, setStatus] = useState<LoadState>("loading");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [view, setView] = useState<View>("quest");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const assignment = await ensureDailyWorkoutQuest();
        if (!active) return;
        if (assignment.kind !== "assigned") {
          setMessage(assignment.message);
          setStatus("unavailable");
          return;
        }
        setQuest(assignment.quest);
        const result = await getWorkoutProgress(assignment.quest.id);
        if (!active) return;
        setProgress(result);
        setStatus(result.questCompleted ? "complete" : "ready");
      } catch (error) {
        if (!active) return;
        setMessage(error instanceof Error ? error.message : "Workout unavailable.");
        setStatus("hold");
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  async function completeExercise(exercise: WorkoutExercise) {
    if (!quest) return;
    setBusy(exercise.id);
    setMessage("");
    try {
      const result = await completeWorkoutExercise(quest, exercise);
      setProgress(result);
      if (result.questCompleted) setStatus("complete");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save exercise.");
    } finally {
      setBusy(null);
    }
  }

  async function finishRecovery() {
    if (!quest) return;
    setBusy("recovery");
    try {
      await completeRecoveryDay(quest);
      setStatus("complete");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not record recovery.");
    } finally {
      setBusy(null);
    }
  }

  async function stopForSafety(reason: "pain_or_discomfort" | "dizziness_or_illness") {
    setBusy("safety");
    try {
      await pauseWorkoutForSafety(reason);
      setStatus("hold");
      setMessage("Safety hold recorded. Stop training and do not push through symptoms.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not record safety hold.");
    } finally {
      setBusy(null);
    }
  }

  const stats = progress?.stats;
  const exercises = quest?.exercises ?? [];
  const completedIds = progress?.completedExerciseIds ?? [];
  const completedCount = completedIds.length;
  const percent = exercises.length ? Math.round((completedCount / exercises.length) * 100) : 0;
  const tabs: { id: View; label: string }[] = [
    { id: "quest", label: "DAILY QUEST" },
    { id: "status", label: "STATUS" },
    { id: "records", label: "TRAINING RECORD" },
    { id: "system", label: "SYSTEM" },
  ];

  let mainContent: ReactNode;

  if (view === "quest") {
    if (status === "loading") {
      mainContent = <div className="hud-empty"><p className="hud-kicker">SYSTEM PROCESSING</p><h2>Generating today's quest…</h2></div>;
    } else if (status === "hold") {
      mainContent = <div className="hud-empty"><p className="hud-kicker danger">SAFETY HOLD</p><h2>Training paused.</h2><p>{message}</p></div>;
    } else if (status === "unavailable") {
      mainContent = <div className="hud-empty"><p className="hud-kicker danger">POLICY UNAVAILABLE</p><h2>Quest cannot be assigned.</h2><p>{message}</p></div>;
    } else if (status === "complete") {
      mainContent = <div className="hud-empty"><p className="hud-kicker success">SYSTEM RECORD // SAVED</p><h2>{quest?.kind === "recovery" ? "Recovery day complete." : "Daily quest complete."}</h2><p>All assigned tasks have been recorded in local history.</p><div className="hud-complete-stamp">QUEST COMPLETE</div></div>;
    } else if (quest?.kind === "recovery") {
      mainContent = <div className="hud-empty"><p className="hud-kicker">SYSTEM ASSIGNED RECOVERY</p><h2>Recovery day</h2><p>No strength exercises today. Allow your body to recover.</p><button className="hud-action" disabled={busy !== null} onClick={() => void finishRecovery()}>COMPLETE RECOVERY DAY</button></div>;
    } else {
      mainContent = (
        <div>
          <div className="hud-quest-intro">
            <p className="hud-kicker">YOUR NEXT ACTION IS SET</p>
            <h2>{quest?.title}</h2>
            <p>{quest?.instruction}</p>
          </div>
          <div className="hud-exercise-list">
            {exercises.map((exercise, index) => {
              const done = completedIds.includes(exercise.id);
              return (
                <article className={done ? "hud-exercise done" : "hud-exercise"} key={exercise.id}>
                  <div className="hud-exercise-index">0{index + 1}</div>
                  <div className="hud-exercise-info">
                    <h3>{exercise.name}</h3>
                    <p>{exercise.instruction}</p>
                  </div>
                  <div className="hud-exercise-target">
                    <strong>{exercise.target}</strong>
                    <small>{exercise.unit}</small>
                    <button disabled={done || busy !== null} onClick={() => void completeExercise(exercise)}>
                      {done ? "COMPLETED" : busy === exercise.id ? "SAVING…" : "COMPLETE"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      );
    }
  } else if (view === "status") {
    mainContent = (
      <div>
        <div className="hud-panel-heading"><span>PLAYER STATUS</span><small>LOCAL PROFILE</small></div>
        <div className="hud-player-rank"><span>RANK</span><strong>{quest?.rank ?? "—"}</strong><small>Current verified rank</small></div>
        <div className="hud-stat-grid">
          <div><small>COMPLETED WORKOUTS</small><strong>{stats?.completedWorkouts ?? 0}</strong></div>
          <div><small>EXERCISES COMPLETED</small><strong>{stats?.completedExercises ?? 0}</strong></div>
          <div><small>TOTAL REPETITIONS</small><strong>{stats?.totalReps ?? 0}</strong></div>
          <div><small>WALKING MINUTES</small><strong>{stats?.totalWalkingMinutes ?? 0}</strong></div>
        </div>
        <p className="hud-disclaimer">Only recorded workout activity is shown. ARISE does not invent HP, combat power, body measurements or unverified player attributes.</p>
      </div>
    );
  } else if (view === "records") {
    mainContent = (
      <div>
        <div className="hud-panel-heading"><span>TRAINING RECORD</span><small>RECORDED DATA</small></div>
        <div className="hud-record-summary"><strong>{stats?.completedWorkouts ?? 0}</strong><span>VERIFIED TRAINING QUESTS COMPLETED</span></div>
        <div className="hud-stat-grid">
          <div><small>EXERCISES</small><strong>{stats?.completedExercises ?? 0}</strong></div>
          <div><small>REPETITIONS</small><strong>{stats?.totalReps ?? 0}</strong></div>
          <div><small>WALK MINUTES</small><strong>{stats?.totalWalkingMinutes ?? 0}</strong></div>
          <div><small>TODAY'S PROGRESS</small><strong>{percent}%</strong></div>
        </div>
        <p className="hud-disclaimer">Your activity is stored locally on this device. This panel reports recorded totals, not estimated performance.</p>
      </div>
    );
  } else {
    mainContent = (
      <div>
        <div className="hud-panel-heading"><span>SYSTEM CONTROL</span><small>SAFETY FIRST</small></div>
        <div className="hud-system-message">
          <p className="hud-kicker">ACTIVE WORKOUT POLICY</p>
          <h2>{status === "hold" ? "SAFETY HOLD ACTIVE" : "NO PENALTY FOR STOPPING"}</h2>
          <p>Stop immediately if you experience pain, dizziness, chest discomfort or unusual shortness of breath. Do not push through symptoms.</p>
        </div>
        <div className="hud-safety-actions">
          <button disabled={busy !== null || status === "hold"} onClick={() => void stopForSafety("pain_or_discomfort")}>STOP — PAIN / DISCOMFORT</button>
          <button disabled={busy !== null || status === "hold"} onClick={() => void stopForSafety("dizziness_or_illness")}>STOP — DIZZY / UNWELL</button>
        </div>
      </div>
    );
  }

  return (
    <main className="arise-hud">
      <div className="hud-scanlines" aria-hidden="true" />
      <header className="hud-header">
        <div className="hud-brand">
          <div className="hud-emblem">A<span> /</span></div>
          <div><p className="hud-kicker">REAL-WORLD PLAYER INTERFACE</p><h1>ARISE <small>WORKOUT SYSTEM</small></h1></div>
        </div>
        <div className="hud-live"><i /> LOCAL SYSTEM <b>RANK {quest?.rank ?? "—"}</b></div>
      </header>
      <nav className="hud-nav" aria-label="Workout system navigation">
        {tabs.map((tab) => <button key={tab.id} className={view === tab.id ? "active" : ""} onClick={() => setView(tab.id)}>{tab.label}</button>)}
      </nav>
      <div className="hud-content">
        <aside className="hud-quest-panel">
          <div className="hud-panel-heading"><span>QUEST INFO</span><small>{quest?.date ?? "SYSTEM CHECK"}</small></div>
          <div className="hud-quest-title">{quest?.title ?? "Loading daily workout"}</div>
          <div className="hud-section-label">SYSTEM ASSIGNED GOAL</div>
          {status === "loading" ? <p className="hud-muted">Calibrating today's workout…</p> : null}
          {status !== "loading" && quest?.kind === "recovery" ? <div className="hud-recovery">RECOVERY DAY<br /><small>Rest is today's assigned task.</small></div> : null}
          {status !== "loading" && quest?.kind === "training" ? (
            <div className="hud-goal-list">
              {exercises.map((exercise, index) => {
                const done = completedIds.includes(exercise.id);
                return <div className={done ? "hud-goal-row done" : "hud-goal-row"} key={exercise.id}><span className="hud-goal-index">0{index + 1}</span><div className="hud-goal-name"><strong>{exercise.name}</strong><small>{exercise.target} {exercise.unit}</small></div><span className="hud-goal-state">{done ? "✓ DONE" : "PENDING"}</span></div>;
              })}
            </div>
          ) : null}
          <div className="hud-quest-progress">
            <div><span>QUEST PROGRESS</span><b>{percent}%</b></div>
            <div className="hud-track"><i style={{ width: percent + "%" }} /></div>
          </div>
          <p className="hud-quest-note">Complete each exercise only after actually finishing the assigned target. No penalties for recovery or stopping for safety.</p>
        </aside>
        <section className="hud-main-panel">
          <div className="hud-main-frame">
            <div className="hud-panel-heading"><span>{view === "quest" ? "DAILY QUEST // RANK " + (quest?.rank ?? "—") : tabs.find((tab) => tab.id === view)?.label}</span><small>{view === "quest" ? "POLICY " + (quest?.policyVersion ?? "—") : "LOCAL SYSTEM"}</small></div>
            {mainContent}
            {message && status !== "hold" && status !== "unavailable" ? <p className="hud-error" role="alert">{message}</p> : null}
          </div>
        </section>
        <aside className="hud-side-panel">
          <div className="hud-panel-heading"><span>STATUS</span></div>
          <div className="hud-level"><strong>{quest?.rank ?? "—"}</strong><span>RANK</span><small>Current verified rank</small></div>
          <div className="hud-side-stat"><span>QUESTS COMPLETED</span><b>{stats?.completedWorkouts ?? 0}</b></div>
          <div className="hud-side-stat"><span>EXERCISES LOGGED</span><b>{stats?.completedExercises ?? 0}</b></div>
          <div className="hud-side-stat"><span>QUEST PROGRESS</span><b>{percent}%</b></div>
          <div className="hud-side-divider" />
          <p className="hud-kicker">SYSTEM MESSAGE</p>
          <p className="hud-side-message">{status === "complete" ? "Daily objective recorded." : status === "hold" ? "Training is paused for safety." : "The system assigns your workout. You perform; ARISE records."}</p>
          <button className="hud-side-link" onClick={() => setView("quest")}>RETURN TO DAILY QUEST ↗</button>
        </aside>
      </div>
      <footer className="hud-footer"><span>ARISE // OFFLINE-FIRST TRAINING SYSTEM</span><span>POLICY {quest?.policyVersion ?? "—"} · NO FICTIONAL ATTRIBUTES</span></footer>
    </main>
  );
}

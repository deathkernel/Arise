"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadPlayerProfile } from "@/storage/profile-repository";
import { ensureFirstObjective, completeFirstObjective } from "@/storage/first-objective-repository";
import type { SystemObjective } from "@/system/decision-engine";

export default function FirstObjectivePage() {
  const [objective, setObjective] = useState<SystemObjective | null>(null);
  const [readiness, setReadiness] = useState<string>("unknown");
  const [baselineComplete, setBaselineComplete] = useState(false);
  const [outcome, setOutcome] = useState("");
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const profile = await loadPlayerProfile();
        if (!profile) { if (alive) setMessage("Initialize the system first."); return; }
        if (alive) {
          setReadiness(profile.readiness);
          setBaselineComplete(profile.baselineStatus === "complete");
          if (profile.primaryOutcome) setMessage("Your primary outcome is already recorded. The next objective policy is not active yet.");
          else if (profile.readiness === "ready" && profile.baselineStatus === "complete") {
            setObjective(await ensureFirstObjective());
          }
        }
      } catch {
        if (alive) setMessage("The local system could not load this objective.");
      } finally {
        if (alive) setBusy(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const submit = async () => {
    setSaving(true); setMessage(null);
    try {
      await completeFirstObjective(outcome);
      setObjective(null);
      setMessage("Objective completed. Your outcome is saved locally. No XP or rank was awarded.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The objective could not be saved.");
    } finally { setSaving(false); }
  };

  return (
    <main className="system-shell">
      <header className="topbar"><Link href="/" className="brand-mark">A<span>/</span></Link><div><p className="eyebrow">SYSTEM ASSIGNED OBJECTIVE</p><h1>FIRST OBJECTIVE</h1></div><span className="status-pill"><i/> LOCAL SYSTEM</span></header>
      <section className="hero-panel">
        <p className="eyebrow">OBJECTIVE 001 // POLICY 1.0</p>
        {busy ? <h2>Loading objective...</h2> : !baselineComplete ? <><h2>Baseline required.</h2><p className="hero-copy">Complete the system baseline before an objective can be assigned.</p><Link className="primary-action" href="/baseline">BEGIN BASELINE</Link></> :
          readiness !== "ready" ? <><h2>Safety hold.</h2><p className="hero-copy">{readiness === "recovery" ? "Recovery is required. ARISE will not assign a development task while recovery is active." : "The system is paused until the blocking condition is resolved."}</p></> :
          objective ? <><h2>{objective.title}</h2><p className="hero-copy">{objective.description}</p><label className="field-label" htmlFor="primary-outcome">YOUR INTENDED OUTCOME</label><textarea id="primary-outcome" className="baseline-input outcome-input" value={outcome} maxLength={240} onChange={(event) => setOutcome(event.target.value)} placeholder="Describe one real-world result you want to work toward..." /><p className="muted">12–240 characters. Be concrete; do not enter sensitive personal information.</p><button className="primary-action" onClick={submit} disabled={saving || outcome.trim().length < 12}>{saving ? "SAVING..." : "COMPLETE OBJECTIVE"}</button></> :
          <><h2>Objective unavailable.</h2><p className="hero-copy">The system has no active first objective. Return to the dashboard or refresh.</p></>}
        {message && <p className="system-error" role="status">{message}</p>}
        <Link className="back-link" href="/">RETURN TO DASHBOARD</Link>
      </section>
    </main>
  );
}

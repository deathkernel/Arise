"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadPlayerProfile } from "@/storage/profile-repository";
import { ensureCurrentObjective, completeCurrentObjective } from "@/storage/first-objective-repository";
import type { SystemObjective } from "@/system/decision-engine";

export default function ObjectivePage() {
  const [objective, setObjective] = useState<SystemObjective | null>(null);
  const [readiness, setReadiness] = useState<string>("unknown");
  const [baselineComplete, setBaselineComplete] = useState(false);
  const [result, setResult] = useState("");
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
          if (profile.readiness === "ready" && profile.baselineStatus === "complete") {
            setObjective(await ensureCurrentObjective());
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
      await completeCurrentObjective(result);
      setResult("");
      const next = await ensureCurrentObjective();
      setObjective(next);
      setMessage(next ? "Recorded. The system assigned your next step." : "Recorded. No further objective is eligible under the current policy.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The objective could not be saved.");
    } finally { setSaving(false); }
  };

  const inputLabel = objective?.id === "success-evidence-definition" ? "SUCCESS EVIDENCE" : "YOUR INTENDED OUTCOME";
  const placeholder = objective?.id === "success-evidence-definition"
    ? "What observable result or record would demonstrate progress?"
    : "Describe one real-world result you want to work toward...";

  return (
    <main className="system-shell">
      <header className="topbar"><Link href="/" className="brand-mark">A<span>/</span></Link><div><p className="eyebrow">SYSTEM ASSIGNED OBJECTIVE</p><h1>NEXT OBJECTIVE</h1></div><span className="status-pill"><i/> LOCAL SYSTEM</span></header>
      <section className="hero-panel">
        <p className="eyebrow">OUTCOME SETUP // POLICY 1.1</p>
        {busy ? <h2>Loading objective...</h2> : !baselineComplete ? <><h2>Baseline required.</h2><p className="hero-copy">Complete the system baseline before an objective can be assigned.</p><Link className="primary-action" href="/baseline">BEGIN BASELINE</Link></> :
          readiness !== "ready" ? <><h2>Safety hold.</h2><p className="hero-copy">{readiness === "recovery" ? "Recovery is required. ARISE will not assign a development task while recovery is active." : "The system is paused until the blocking condition is resolved."}</p></> :
          objective ? <><h2>{objective.title}</h2><p className="hero-copy">{objective.description}</p><label className="field-label" htmlFor="objective-result">{inputLabel}</label><textarea id="objective-result" className="baseline-input outcome-input" value={result} maxLength={240} onChange={(event) => setResult(event.target.value)} placeholder={placeholder} /><p className="muted">12–240 characters. Be specific and use an observable result where possible. Avoid sensitive personal information.</p><button className="primary-action" onClick={submit} disabled={saving || result.trim().length < 12}>{saving ? "SAVING..." : "COMPLETE OBJECTIVE"}</button></> :
          <><h2>Objective setup complete.</h2><p className="hero-copy">Your intended outcome and its success evidence are recorded. The next domain-specific engine must be enabled before ARISE assigns a training or learning task.</p></>}
        {message && <p className="system-error" role="status">{message}</p>}
        <Link className="back-link" href="/">RETURN TO DASHBOARD</Link>
      </section>
    </main>
  );
}

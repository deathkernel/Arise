"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getBaselineProtocol, BASELINE_PROTOCOL_VERSION } from "@/system/baseline/baseline-protocol";
import type { BaselinePrompt } from "@/system/baseline/baseline-protocol";
import type { PlayerProfile } from "@/system/initialization/initialization";
import { correctBaselineSafetyHold, recordBaselineAssessment, recordBaselineSafetyHold } from "@/storage/baseline-repository";
import { loadPlayerProfile } from "@/storage/profile-repository";

export default function BaselinePage() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState(0);
  const [value, setValue] = useState("");
  const [answers, setAnswers] = useState<Array<{ metricKey: string; domain: "physical" | "learning" | "discipline" | "skill" | "recovery"; value: number; unit: string; protocol: string }>>([]);
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const [safetyHold, setSafetyHold] = useState(false);
  const [reviewingCorrection, setReviewingCorrection] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadPlayerProfile().then((current) => {
      setProfile(current);
      if (current?.baselineStatus === "complete") setComplete(true);
      if (current?.readiness === "blocked") setSafetyHold(true);
    }).catch(() => setError("Local profile could not be read.")).finally(() => setLoaded(true));
  }, []);

  const prompts = profile ? getBaselineProtocol(profile.rank) : null;
  const prompt: BaselinePrompt | undefined = prompts?.[step];
  const submit = async (selectedValue?: number) => {
    const submittedValue = selectedValue ?? (value.trim() === "" ? NaN : Number(value));
    if (!prompt || !Number.isFinite(submittedValue)) {
      setError("Report the actual result of the assigned task to continue.");
      return;
    }
    const numericValue = submittedValue;
    if (numericValue < prompt.min || numericValue > prompt.max || (numericValue - prompt.min) % prompt.step !== 0) {
      setError(`Enter the actual result from ${prompt.min} to ${prompt.max} in steps of ${prompt.step}.`);
      return;
    }
    if (prompt.metricKey === "safety-clearance" && numericValue === 0) {
      setBusy(true);
      try {
        await recordBaselineSafetyHold(true);
        setSafetyHold(true);
        setProfile(await loadPlayerProfile());
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "The safety hold could not be recorded.");
      } finally { setBusy(false); }
      return;
    }
    const nextAnswers = [...answers, {
      metricKey: prompt.metricKey, domain: prompt.domain, value: numericValue,
      unit: prompt.unit, protocol: prompt.protocol,
    }];
    setError(null);
    if (step === prompts!.length - 1) {
      setBusy(true);
      try {
        await recordBaselineAssessment(nextAnswers);
        setAnswers(nextAnswers);
        setComplete(true);
        setProfile(await loadPlayerProfile());
      } catch {
        setError("ARISE could not validate or save this result. Check the assigned task and try again. Your result has not been confirmed as saved.");
      } finally { setBusy(false); }
      return;
    }
    setAnswers(nextAnswers);
    setStep((current) => current + 1);
    setValue("");
  };

  if (!loaded) return <main className="baseline-shell"><p className="eyebrow">ARISE // BASELINE</p><p className="baseline-help">Checking local profile…</p></main>;
  if (!profile) return <main className="baseline-shell"><section className="baseline-panel"><p className="eyebrow">SYSTEM NOT INITIALIZED</p><h1>Initialize ARISE first.</h1><Link className="primary-action baseline-link" href="/">RETURN TO SYSTEM</Link></section></main>;

  if (!prompts) return <main className="baseline-shell"><header className="topbar"><div className="brand-mark">A<span>/</span></div><div><p className="eyebrow">ARISE // PLAYER CALIBRATION</p><h1>BASELINE</h1></div><span className="status-pill">RANK {profile.rank}</span></header><section className="baseline-panel"><p className="eyebrow">ASSESSMENT POLICY UNAVAILABLE</p><h2 className="baseline-question">System calibration paused.</h2><p className="baseline-help">ARISE has no approved baseline protocol for Rank {profile.rank} yet. No assessment will be improvised. Your rank and existing records remain unchanged.</p><Link className="primary-action baseline-link" href="/">RETURN TO SYSTEM</Link></section></main>;

  return <main className="baseline-shell">
    <header className="topbar"><div className="brand-mark">A<span>/</span></div><div><p className="eyebrow">ARISE // PLAYER CALIBRATION</p><h1>BASELINE</h1></div><span className="status-pill">RANK {profile.rank} · LOCAL ONLY</span></header>
    <section className="baseline-panel" style={{ marginTop: 28 }}>
      {safetyHold ? <>
        <p className="eyebrow">SAFETY HOLD // RANK {profile.rank}</p>
        <h2 className="baseline-question">Assessment paused by the system.</h2>
        <p className="baseline-help">Your safety disclosure has been recorded locally. ARISE has blocked activity assignments. Do not continue the assessment while the concern is present. Resume only when it is safe to do so; seek appropriate medical advice for concerning or persistent symptoms.</p>
        <p className="baseline-complete">SYSTEM STATUS: BLOCKED</p>
        {!reviewingCorrection ? <>
          <p className="baseline-help">If you selected YES by mistake, you can review that disclosure. This does not remove the original record and must not be used to bypass a real safety concern.</p>
          <div className="baseline-actions">
            <button className="primary-action" onClick={() => setReviewingCorrection(true)}>REVIEW MY DISCLOSURE</button>
            <Link className="primary-action baseline-link" href="/">RETURN TO SYSTEM</Link>
          </div>
        </> : <>
          <p className="baseline-step">CORRECTION CONFIRMATION</p>
          <h3 className="baseline-question" style={{ fontSize: 22 }}>Do none of these concerns apply to you right now?</h3>
          <p className="baseline-help">Pain, dizziness, fever or illness, unusual discomfort, or any restriction that could make light activity unsafe. If any concern applies, do not correct the disclosure; keep the system paused.</p>
          <div className="baseline-actions">
            <button className="primary-action" disabled={busy} onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                await correctBaselineSafetyHold(true);
                setProfile(await loadPlayerProfile());
                setSafetyHold(false);
                setReviewingCorrection(false);
              } catch (caught) {
                setError(caught instanceof Error ? caught.message : "The correction could not be recorded.");
              } finally { setBusy(false); }
            }}>{busy ? "RECORDING CORRECTION..." : "CONFIRM — NO CONCERN APPLIES"}</button>
            <button className="primary-action" disabled={busy} onClick={() => setReviewingCorrection(false)}>KEEP SYSTEM PAUSED</button>
          </div>
        </>}
        {error && <p className="baseline-error" role="alert">{error}</p>}
      </> : complete ? <>
        <p className="eyebrow">ASSESSMENT RECORDED // POLICY {BASELINE_PROTOCOL_VERSION}</p>
        <h2 className="baseline-question">System calibration complete.</h2>
        <p className="baseline-help">Your rank-assigned task results are saved locally. ARISE will use this evidence to determine the next eligible step. No XP or rank is awarded automatically.</p>
        <p className="baseline-complete">READINESS: {profile.readiness?.toUpperCase()}</p>
        <div className="baseline-actions"><Link className="primary-action baseline-link" href="/">RETURN TO SYSTEM</Link></div>
      </> : <>
        <p className="eyebrow">SYSTEM-ASSIGNED ASSESSMENT // RANK {profile.rank}</p>
        <p className="baseline-step">ASSIGNED TASK {step + 1} / {prompts.length}</p>
        <div className="baseline-progress"><span style={{ width: `${((step + 1) / prompts.length) * 100}%` }} /></div>
        <h2 className="baseline-question">{prompt!.title}</h2>
        <p className="baseline-assignment">{prompt!.assignment}</p>
        <p className="baseline-help">{prompt!.help}</p>
        {prompt!.metricKey === "safety-clearance" ? <>
          <p className="baseline-step">SAFETY DISCLOSURE</p>
          <div className="baseline-actions">
            <button className="primary-action" onClick={() => void submit(0)} disabled={busy}>YES — A CONCERN IS PRESENT</button>
            <button className="primary-action" onClick={() => void submit(1)} disabled={busy}>NO — NONE APPLY</button>
          </div>
        </> : <>
          <label className="baseline-step" htmlFor="baseline-value">ACTUAL RESULT</label>
          <input id="baseline-value" className="baseline-input" type="number" inputMode="numeric" min={prompt!.min} max={prompt!.max} step={prompt!.step} value={value} onChange={(event) => setValue(event.target.value)} autoFocus />
          <p className="baseline-unit">{prompt!.unit.toUpperCase()}</p>
        </>}
        {error && <p className="baseline-error" role="alert">{error}</p>}
        {prompt!.metricKey !== "safety-clearance" && <div className="baseline-actions"><button className="primary-action" onClick={() => void submit()} disabled={busy}>{busy ? "RECORDING..." : step === prompts.length - 1 ? "SUBMIT RESULTS" : "CONTINUE"}</button></div>}
      </>}
    </section>
    <p className="baseline-help" style={{ marginTop: 18 }}>The system sets the task and its limits. Report only what you actually completed. Never push through pain, dizziness, or unusual discomfort; stop and seek appropriate advice if needed.</p>
  </main>;
}

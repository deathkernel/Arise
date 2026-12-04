"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BASELINE_PROMPTS } from "@/system/baseline/baseline-protocol";
import type { PlayerProfile } from "@/system/initialization/initialization";
import { recordBaselineAssessment } from "@/storage/baseline-repository";
import { loadPlayerProfile } from "@/storage/profile-repository";

export default function BaselinePage() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState(0);
  const [value, setValue] = useState("");
  const [answers, setAnswers] = useState<Array<{ metricKey: string; domain: "physical" | "learning" | "discipline" | "skill" | "recovery"; value: number; unit: string; protocol: string }>>([]);
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadPlayerProfile().then((current) => {
      setProfile(current);
      if (current?.baselineStatus === "complete") setComplete(true);
    }).catch(() => setError("Local profile could not be read.")).finally(() => setLoaded(true));
  }, []);

  const prompt = BASELINE_PROMPTS[step];
  const submit = async () => {
    if (!prompt || value.trim() === "") {
      setError("Enter a measurement to continue.");
      return;
    }
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue) || numericValue < prompt.min || numericValue > prompt.max || (numericValue - prompt.min) % prompt.step !== 0) {
      setError(`Enter a value from ${prompt.min} to ${prompt.max} in steps of ${prompt.step}.`);
      return;
    }
    const nextAnswers = [...answers, {
      metricKey: prompt.metricKey,
      domain: prompt.domain,
      value: numericValue,
      unit: prompt.unit,
      protocol: prompt.protocol,
    }];
    setError(null);
    if (step === BASELINE_PROMPTS.length - 1) {
      setBusy(true);
      try {
        await recordBaselineAssessment(nextAnswers);
        setAnswers(nextAnswers);
        setComplete(true);
        setProfile(await loadPlayerProfile());
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "The baseline could not be saved locally.");
      } finally {
        setBusy(false);
      }
      return;
    }
    setAnswers(nextAnswers);
    setStep((current) => current + 1);
    setValue("");
  };

  if (!loaded) return <main className="baseline-shell"><p className="eyebrow">ARISE // BASELINE</p><p className="baseline-help">Checking local profile…</p></main>;
  if (!profile) return <main className="baseline-shell"><section className="baseline-panel"><p className="eyebrow">SYSTEM NOT INITIALIZED</p><h1>Initialize ARISE first.</h1><Link className="primary-action baseline-link" href="/">RETURN TO SYSTEM</Link></section></main>;

  return <main className="baseline-shell">
    <header className="topbar"><div className="brand-mark">A<span>/</span></div><div><p className="eyebrow">ARISE // PLAYER CALIBRATION</p><h1>BASELINE</h1></div><span className="status-pill">LOCAL ONLY</span></header>
    <section className="baseline-panel" style={{ marginTop: 28 }}>
      {complete ? <>
        <p className="eyebrow">ASSESSMENT RECORDED</p>
        <h2 className="baseline-question">Baseline established.</h2>
        <p className="baseline-help">Your five starting measurements are saved on this device. ARISE will use them as a reference point; they do not award XP or automatically change your rank.</p>
        <p className="baseline-complete">READINESS: {profile.readiness?.toUpperCase()}</p>
        <div className="baseline-actions"><Link className="primary-action baseline-link" href="/">RETURN TO SYSTEM</Link></div>
      </> : <>
        <p className="eyebrow">SYSTEM-SELECTED ASSESSMENT</p>
        <p className="baseline-step">MEASUREMENT {step + 1} / {BASELINE_PROMPTS.length}</p>
        <div className="baseline-progress"><span style={{ width: `${(step / BASELINE_PROMPTS.length) * 100}%` }} /></div>
        <h2 className="baseline-question">{prompt.title}</h2>
        <p className="baseline-help">{prompt.help}</p>
        <label className="baseline-step" htmlFor="baseline-value">YOUR MEASUREMENT</label>
        <input id="baseline-value" className="baseline-input" type="number" inputMode="numeric" min={prompt.min} max={prompt.max} step={prompt.step} value={value} onChange={(event) => setValue(event.target.value)} autoFocus />
        <p className="baseline-unit">{prompt.unit.toUpperCase()}</p>
        {error && <p className="baseline-error" role="alert">{error}</p>}
        <div className="baseline-actions"><button className="primary-action" onClick={submit} disabled={busy}>{busy ? "SAVING..." : step === BASELINE_PROMPTS.length - 1 ? "RECORD BASELINE" : "CONTINUE"}</button></div>
      </>}
    </section>
    <p className="baseline-help" style={{ marginTop: 18 }}>Self-reported starting data only. No medical diagnosis, forced exercise, or fabricated performance scores.</p>
  </main>;
}

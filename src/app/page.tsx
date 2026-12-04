"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getInitializationView,
  type PlayerProfile,
} from "@/system/initialization/initialization";
import {
  initializePlayerProfile,
  loadPlayerProfile,
} from "@/storage/profile-repository";

export default function HomePage() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const current = await loadPlayerProfile();
      setProfile(current);
      setError(null);
    } catch {
      setError("Local storage could not be opened. Check browser storage permissions and reload.");
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const initialize = async () => {
    setBusy(true);
    setError(null);
    try {
      const created = await initializePlayerProfile();
      setProfile(created);
    } catch {
      setError("Initialization could not be saved locally. Your existing data has not been intentionally reset.");
    } finally {
      setBusy(false);
    }
  };

  const view = getInitializationView(profile);

  return (
    <main className="system-shell">
      <header className="topbar">
        <div className="brand-mark">A<span>/</span></div>
        <div><p className="eyebrow">PERSONAL DEVELOPMENT INTERFACE</p><h1>ARISE</h1></div>
        <span className="status-pill"><i /> LOCAL SYSTEM</span>
      </header>

      <section className="hero-panel">
        <p className="eyebrow">SYSTEM INITIALISATION</p>
        <h2>Your evolution is <span>earned.</span></h2>
        <p className="hero-copy">A real-world progression system for building strength, skill, knowledge and discipline. Every record reflects actual work.</p>
        <div className="system-line" />
        <div className="initial-state">
          <span className="muted">SYSTEM STATUS</span>
          <strong>{!loaded ? "CHECKING LOCAL PROFILE" : profile ? "PROFILE INITIALIZED" : "AWAITING INITIALIZATION"}</strong>
          <span className="muted">{!loaded ? "Reading this device's local database." : view.title}</span>
        </div>
        {!loaded && <div className="loading-line" aria-label="Loading local profile" />}
        {loaded && view.actionLabel && (
          <button className="primary-action" onClick={initialize} disabled={busy}>
            {busy ? "INITIALIZING..." : view.actionLabel}
          </button>
        )}
        {error && <p className="system-error" role="alert">{error}</p>}
        {profile && (
          <div className="profile-strip" aria-label="Player profile">
            <span>RANK <strong>{profile.rank}</strong></span>
            <span>XP <strong>{profile.xp}</strong></span>
            <span>BASELINE <strong>{profile.baselineStatus.replace("_", " ").toUpperCase()}</strong></span>
          </div>
        )}
      </section>

      <section className="module-grid" aria-label="System modules">
        <article className="module-card"><span className="module-number">01</span><h3>PLAYER STATUS</h3><p>Profile and verified milestones</p><span className="module-state">FOUNDATION</span></article>
        <article className="module-card"><span className="module-number">02</span><h3>QUEST ENGINE</h3><p>Real-world tasks and accountable completion</p><span className="module-state">IN DEVELOPMENT</span></article>
        <article className="module-card"><span className="module-number">03</span><h3>DUNGEON ENGINE</h3><p>Structured programmes with preserved attempts</p><span className="module-state">PLANNED</span></article>
        <article className="module-card"><span className="module-number">04</span><h3>TRAINING</h3><p>Readiness-aware fitness and combat development</p><span className="module-state">PLANNED</span></article>
        <article className="module-card"><span className="module-number">05</span><h3>PROGRESSION</h3><p>Auditable XP and evidence-based rank reviews</p><span className="module-state">FOUNDATION</span></article>
        <article className="module-card"><span className="module-number">06</span><h3>SHADOW ARCHIVE</h3><p>A permanent record of actual development</p><span className="module-state">PLANNED</span></article>
      </section>
      <footer>ARISE // REAL PROGRESS. REAL EVIDENCE. NO FICTIONAL ACHIEVEMENTS.</footer>
    </main>
  );
}

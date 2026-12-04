const modules = [
  ["01", "PLAYER STATUS", "Profile, attributes and verified milestones"],
  ["02", "QUEST ENGINE", "Real-world tasks and accountable completion"],
  ["03", "DUNGEON ENGINE", "Structured programmes with preserved attempts"],
  ["04", "TRAINING", "Readiness-aware fitness and combat development"],
  ["05", "PROGRESSION", "Auditable XP and evidence-based rank reviews"],
  ["06", "SHADOW ARCHIVE", "A permanent record of actual development"]
];

export default function HomePage() {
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
        <div className="initial-state"><span className="muted">SYSTEM STATUS</span><strong>FOUNDATION READY</strong><span className="muted">Feature engines are being built in verified stages.</span></div>
      </section>
      <section className="module-grid" aria-label="System modules">
        {modules.map(([number, title, description]) => (
          <article className="module-card" key={number}>
            <span className="module-number">{number}</span><h3>{title}</h3><p>{description}</p><span className="module-state">PLANNED MODULE</span>
          </article>
        ))}
      </section>
      <footer>ARISE // REAL PROGRESS. REAL EVIDENCE. NO FICTIONAL ACHIEVEMENTS.</footer>
    </main>
  );
}

"use client";
import {useCallback,useEffect,useState} from "react";
import Link from "next/link";
import {initializePlayerProfile,loadPlayerProfile} from "@/storage/profile-repository";
import type {PlayerProfile} from "@/system/initialization/initialization";
export default function HomePage(){
 const[profile,setProfile]=useState<PlayerProfile|null>(null);
 const[loaded,setLoaded]=useState(false);
 const[busy,setBusy]=useState(false);
 const[error,setError]=useState<string|null>(null);
 const refresh=useCallback(async()=>{try{setProfile(await loadPlayerProfile());setError(null);}catch{setError("Local storage could not be opened. Check browser storage permissions and reload.");}finally{setLoaded(true);}},[]);
 useEffect(()=>{void refresh();},[refresh]);
 const initialize=async()=>{setBusy(true);setError(null);try{setProfile(await initializePlayerProfile());}catch{setError("Initialization could not be saved locally. Existing data was not intentionally reset.");}finally{setBusy(false);}};
 return <main className="system-shell">
  <header className="topbar"><div className="brand-mark">A<span>/</span></div><div><p className="eyebrow">PLAYER TRAINING INTERFACE</p><h1>ARISE</h1></div><span className="status-pill"><i/> LOCAL SYSTEM</span></header>
  <section className="hero-panel workout-home">
   <p className="eyebrow">SYSTEM // DAILY TRAINING</p><h2>Your strength is <span>earned.</span></h2>
   <p className="hero-copy">ARISE assigns your workout, repetitions, duration and recovery schedule. You execute the quest; the system records your progress.</p>
   <div className="system-line"/>
   {!loaded?<p className="muted">CHECKING LOCAL PLAYER PROFILE…</p>:!profile?<><p className="initial-state"><span className="muted">SYSTEM STATUS</span><strong>AWAITING INITIALIZATION</strong></p><button className="primary-action" onClick={initialize} disabled={busy}>{busy?"INITIALIZING…":"INITIALIZE PLAYER"}</button></>:<>
    <div className="workout-rank"><span>PLAYER RANK</span><strong>{profile.rank}</strong><span>TRAINING MODE: SYSTEM-ASSIGNED</span></div>
    <Link className="primary-action baseline-link" href="/workout">OPEN DAILY WORKOUT QUEST</Link>
   </>}
   {error&&<p className="system-error" role="alert">{error}</p>}
   {profile&&<div className="profile-strip"><span>RANK <strong>{profile.rank}</strong></span><span>COMPLETED BASELINE <strong>{profile.baselineStatus==="complete"?"YES":"NOT REQUIRED FOR WORKOUT"}</strong></span></div>}
  </section>
  <section className="workout-principles"><p className="eyebrow">SYSTEM AUTHORITY</p><h2>One system. One quest. No player-set targets.</h2><p>ARISE decides the exercises, repetitions, progression and recovery. The player reports only whether the assigned quest was completed or whether training had to stop for safety.</p></section>
  <footer>ARISE // TRAINING. CONSISTENCY. REAL PROGRESS.</footer>
 </main>;
}

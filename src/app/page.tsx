"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {initializePlayerProfile} from "@/storage/profile-repository";
export default function HomePage(){const router=useRouter();const[error,setError]=useState("");
 useEffect(()=>{let active=true;void(async()=>{try{await initializePlayerProfile();if(active)router.replace("/workout");}catch{if(active)setError("ARISE could not open local player data. Check browser storage and reload.");}})();return()=>{active=false;};},[router]);
 return <main className="system-shell"><header className="topbar"><div className="brand-mark">A<span>/</span></div><div><p className="eyebrow">PLAYER TRAINING INTERFACE</p><h1>ARISE</h1></div><span className="status-pill"><i/> LOCAL SYSTEM</span></header><section className="hero-panel workout-home"><p className="eyebrow">SYSTEM // DAILY TRAINING</p><h2>{error?"SYSTEM UNAVAILABLE":"Preparing your workout…"}</h2><p className="hero-copy">{error||"Opening your player profile and generating today's system-assigned quest."}</p><div className="loading-line"/></section></main>;
}

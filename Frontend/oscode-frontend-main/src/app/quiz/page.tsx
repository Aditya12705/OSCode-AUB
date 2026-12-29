"use client";

import {useEffect,useState} from "react";
import Link from "next/link";
import {useLive,useRemaining,type Question,type Info} from "@/features/quiz/live";
import {useAuth} from "@/features/auth/auth-provider";
import {apiRequest} from "@/lib/api/client";
import {isProfileComplete} from "@/lib/profile-completeness";

function Round({quiz,offset}:{quiz:Info;offset:number}){
  const [question,setQuestion]=useState<Omit<Question,"correct">>();
  const [choice,setChoice]=useState<number>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const {id,position,revision,phase}=quiz;
  const remaining=useRemaining(quiz.deadline,offset);
  const open=phase==="open"&&remaining>0;
  useEffect(()=>{
    let active=true;
    void Promise.all([fetch("/api/quiz/round/"+id+"/"+revision).then(r=>{if(!r.ok)throw Error("Question changed. Refresh to reconnect.");return r.json()}),
      apiRequest<{position:number;choice:number}[]>("/api/quiz/mine/"+id)]).then(([q,mine])=>{
        if(active){setQuestion(q);setChoice(mine.find(m=>m.position===position)?.choice)}
      }).catch(e=>{if(active)setError(e.message)});
    return ()=>{active=false};
  },[id,position,revision]);
  async function submit(i:number){
    if(busy||choice===i||!open)return;
    setBusy(true);setError("");
    try{
      const saved=await apiRequest<{choice:number}>("/api/quiz/answer",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,position,choice:i})});
      setChoice(saved.choice);
    }catch(e){setError(e instanceof Error?e.message:"Could not save your answer.")}
    finally{setBusy(false)}
  }
  return <>
    <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-accent)]">Question {position+1} of {quiz.total} · {open?"Live":"Closed"}</p>
    <div className="flex items-center gap-4" aria-label="Question time remaining"><progress className="h-2 flex-1 accent-cyan-400" max={60} value={remaining}/><b className="tabular-nums">{remaining}s</b></div>
    <h2 className="text-2xl font-semibold sm:text-4xl">{question?.prompt}</h2>
    <p role="status">{!open?"Time is up. Moving to the next question…":busy?"Saving…":choice!==undefined?"Answer "+String.fromCharCode(65+choice)+" saved. You can change it until time expires.":question?"Choose an answer. You can change it until time expires.":"Loading question…"}</p>
    <div className="grid gap-3 sm:grid-cols-2">{question?.options.map((o,i)=>
      <button key={i} disabled={!open||busy} onClick={()=>void submit(i)}
       className={"rounded-2xl border p-4 text-left "+(choice===i?"border-cyan-400 bg-cyan-400/20":"border-[var(--color-border)] bg-[var(--color-surface)] enabled:hover:border-cyan-400")}>
        {o.image && <img className="mb-3 h-36 w-full object-contain" alt={o.label||"Picture "+(i+1)} src={o.image}/>}
        <b className="mr-3 text-[var(--color-accent)]">{String.fromCharCode(65+i)}</b>{o.label}{choice===i?" ✓":""}
      </button>)}</div>
    {error&&<p role="alert">{error} <button className="underline" onClick={()=>location.reload()}>Refresh</button></p>}
  </>
}

type Rank={rank:number;name:string;score:number;ms:number};
function Leaderboard({quiz}:{quiz:Info}){
  const [rows,setRows]=useState<Rank[]>();
  const [error,setError]=useState("");
  useEffect(()=>{
    let active=true;
    apiRequest<Rank[]>("/api/quiz/results/"+quiz.id).then(r=>{if(active)setRows(r)}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Could not load results.")});
    return ()=>{active=false};
  },[quiz.id]);
  return <section className="grid gap-4 rounded-2xl border border-[var(--color-border)] p-5">
    <h2 className="text-2xl font-bold">Quiz completed · Leaderboard</h2>
    <p>Your saved answers have been submitted automatically. Ranked by correct answers, then response time.</p>
    {error&&<p role="alert">{error} <button className="underline" onClick={()=>location.reload()}>Refresh</button></p>}
    {!rows&&!error&&<p>Loading results…</p>}
    {rows?.length===0&&<p>No answers were recorded.</p>}
    {rows&&rows.length>0&&<div className="overflow-x-auto"><table className="w-full text-left"><thead><tr><th className="p-2">Rank</th><th className="p-2">Student</th><th className="p-2">Score</th></tr></thead><tbody>
      {rows.map((r,i)=><tr key={i} className="border-t border-[var(--color-border)]"><td className="p-2 font-bold">{r.rank}</td><td className="p-2">{r.name}</td><td className="p-2">{r.score}/{quiz.total}</td></tr>)}
    </tbody></table></div>}
  </section>
}
export default function Quiz(){
  const {quiz,result,offline,offset}=useLive();
  const {status,profile,profileReady,user}=useAuth();
  return <main className="mx-auto grid min-h-svh max-w-3xl content-center gap-5 break-words px-5 py-28">
    <p className="font-mono text-xs uppercase tracking-[.22em] text-[var(--color-accent)]">OSCode · Live quiz</p>
    <h1 className="text-3xl font-semibold">{quiz?.title || result?.title || (quiz===null?"No quiz is live right now":"Connecting…")}</h1>
    {offline&&<p role="alert">Connection interrupted. Reconnecting…</p>}
    {quiz && (status==="signed-out"?<Link href="/signin?next=%2Fquiz" className="underline">Sign in with Google to play ↗</Link>:
      !profileReady?<p>Checking your account…</p>:!isProfileComplete(profile)?<Link href="/onboarding?next=%2Fquiz">Complete your profile →</Link>:
      quiz.phase==="lobby"?<p>You’re ready, {profile?.fullName}. Keep this page open. The first question will appear when the host starts.</p>:
      <Round key={quiz.id+":"+quiz.revision+":"+user?.id} quiz={quiz} offset={offset}/>)}
    {!quiz&&result&&(status==="authenticated"?<Leaderboard key={result.id} quiz={result}/>:<Link className="underline" href="/signin?next=%2Fquiz">Sign in to view the leaderboard ↗</Link>)}
    {quiz===null&&<Link href="/">Back to OSCode →</Link>}
  </main>
}

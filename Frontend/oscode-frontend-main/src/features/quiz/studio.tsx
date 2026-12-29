"use client";

import {useCallback,useEffect,useState} from "react";
import {adminApiRequest} from "@/features/admin/admin-api";
import {useLive,useRemaining,type Question,type Info,type Option} from "./live";
import {Plus,Trophy,Download,Radio} from "lucide-react";

type Draft=Info & {questions:Question[]};
type Score={rank:number;name:string;enrollment:string;score:number;answered:number;ms:number;picks:Record<string,number>};
const base="/api/admin/quizzes";
const input="w-full min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-3 text-base";
const btn="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--color-border)] px-4 py-3 text-sm font-semibold hover:border-cyan-500 disabled:opacity-50";
const primary=btn+" bg-cyan-300 text-slate-950";
const panel="min-w-0 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6";
const blank=():Question=>({prompt:"",options:[{label:""},{label:""}],correct:0});
const empty=():Draft=>({id:"",title:"",questions:[blank()],phase:"draft",revision:0,position:0,total:1});
const letter=(i:number)=>String.fromCharCode(65+i);
const message=(e:unknown)=>e instanceof Error?e.message:"Request failed.";
const post=<T,>(path:string,data:unknown)=>adminApiRequest<T>(base+path,{method:"POST",body:JSON.stringify(data),headers:{"Content-Type":"application/json"}});

async function picture(file:File){
 if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>10000000)throw Error("Choose a JPEG, PNG or WebP under 10 MB.");
 const img=await createImageBitmap(file);
 try{
  const canvas=document.createElement("canvas");
  for(const size of [640,480,360,250]){
   const factor=Math.min(1,size/Math.max(img.width,img.height));
   canvas.width=Math.max(1,Math.round(img.width*factor));canvas.height=Math.max(1,Math.round(img.height*factor));
   const ctx=canvas.getContext("2d")!;
   ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const src=canvas.toDataURL("image/jpeg",0.8);
   if(src.length<90000)return src;
  }
  throw Error("Try a smaller picture.");
 }finally{img.close()}
}

function exportScores(rows:Score[],id:string){
 const fields=["Rank","Name","Enrollment","Correct","Answered","Correct response time (s)"];
 const lines=[fields,...rows.map(r=>[r.rank,r.name,r.enrollment,r.score,r.answered,(r.ms/1000).toFixed(3)])];
 const csv=lines.map(row=>row.map(v=>{
   const text=String(v);return '"'+(/^\s*[=+@-]/.test(text)?"'":"")+text.replaceAll('"','""')+'"';
 }).join(",")).join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
 a.download="quiz-results-"+id+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}

function Results({quiz}:{quiz:Draft}){
 const [rows,setRows]=useState<Score[]>([]);
 const [error,setError]=useState("");
 const {id,phase,position}=quiz;
 useEffect(()=>{
  let stop=false,timer:ReturnType<typeof setTimeout>;
  async function refresh(){
   try{
    const data=await adminApiRequest<Score[]>(base+"/"+id+"/scores");
    if(!stop){setRows(data);setError("")}
   }catch(e){if(!stop)setError(message(e))}
   finally{if(!stop&&phase!=="ended")timer=setTimeout(refresh,2000)}
  }
  void refresh();return ()=>{stop=true;clearTimeout(timer)};
 },[id,phase,position]);
 const [project,setProject]=useState(false);
 const q=quiz.questions[position];
 const votes=rows.filter(r=>r.picks[position]!==undefined);
 return <section className={panel}>
   <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-xl font-bold"><Trophy size={20}/> Leaderboard · {rows.length}</h2>
   <button disabled={!rows.length} className={btn} onClick={()=>exportScores(rows,id)}><Download size={15}/> Download CSV</button></div>
   <p className="my-3 text-sm">Most correct answers wins. Ties go to the lowest combined time on correct answers. Exact ties share a rank.</p>
   {error&&<p role="alert">{error}</p>}
   {phase!=="ended"&&<p className="mb-4 text-sm font-semibold">{votes.length} answered this question · Updates every 2 seconds</p>}
   {phase==="locked"&&<div className="mb-4 flex flex-wrap gap-3">{q.options.map((_,i)=><span key={i}>{letter(i)} · {votes.filter(r=>r.picks[position]===i).length}</span>)}</div>}
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={project} onChange={e=>setProject(e.target.checked)}/> Hide enrollment numbers</label>
   <div className="overflow-auto"><table className="mt-4 w-full text-left text-sm"><thead><tr><th>Rank</th><th>Student</th><th>Correct</th><th>Time</th></tr></thead>
   <tbody>{rows.map(r=><tr key={r.enrollment} className="border-t border-[var(--color-border)]"><td className="py-3 pr-3 font-bold">{r.rank}</td><td className="pr-4">{r.name}{!project&&<div className="text-xs opacity-75">{r.enrollment}</div>}</td><td>{r.score}/{quiz.questions.length}</td><td>{(r.ms/1000).toFixed(3)}s</td></tr>)}</tbody></table></div>
   {!rows.length&&<p className="mt-4 text-sm">Scores will appear after the first submission.</p>}
 </section>
}

export default function QuizStudio(){
 const [list,setList]=useState<Info[]>([]);
 const [quiz,setQuiz]=useState<Draft|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [dirty,setDirty]=useState(false);
 const {quiz:live,result,offset}=useLive();
 const remaining=useRemaining(quiz?.deadline,offset);
 useEffect(()=>{
   const latest=live??result;
   if(!latest)return;
   setQuiz(previous=>previous?.id===latest.id&&previous.revision<latest.revision?{...previous,...latest}:previous);
   setList(previous=>previous.map(item=>item.id===latest.id&&item.revision<latest.revision?{...item,...latest}:item));
 },[live,result]);
 const reload=useCallback(async()=>setList(await adminApiRequest<Info[]>(base)),[]);
 useEffect(()=>{void reload().catch(e=>setError(message(e)))},[reload]);
 async function run(action:()=>Promise<void>){
  setBusy(true);setError("");
  try{await action()}catch(e){setError(message(e))}finally{setBusy(false)}
 }
 function open(id?:string){
  if(dirty&&!confirm("Discard unsaved edits?"))return;
  void run(async()=>{setQuiz(id?await adminApiRequest<Draft>(base+"/"+id):empty());setDirty(false);window.scrollTo(0,0)});
 }
 function change(index:number,question:Question){
  setDirty(true);setQuiz(prev=>prev&&({...prev,questions:prev.questions.map((q,i)=>i===index?question:q)}));
 }
 async function save(){
  if(!quiz)return;
  const data={id:quiz.id,revision:quiz.revision,title:quiz.title,questions:quiz.questions};
  if(new Blob([JSON.stringify(data)]).size>2800000)throw Error("Too many pictures for one quiz. Split it into two rounds.");
  const saved=await post<{id:string;revision:number}>("",data);
  setQuiz({...quiz,...saved});setDirty(false);await reload();
 }
 function control(action:string){
  if(!quiz || (action==="end"&&!confirm("End the quiz and save final scores? This removes it from the homepage.")))return;
  void run(async()=>{
   const state=await post<Pick<Info,"phase"|"position"|"revision"|"deadline">>("/"+quiz.id+"/control",{action,revision:quiz.revision});
   setQuiz(p=>p?.id===quiz.id&&p.revision<=state.revision?{...p,...state}:p);await reload();
  })
 }
 const phase=quiz?.phase;
 return <div className="grid min-w-0 gap-5">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-[var(--color-accent)]">OSCode · Host console</p><h1 className="mt-1 text-3xl font-semibold">Live quizzes</h1></div>
   <button className={primary} disabled={busy} onClick={()=>open()}><Plus size={17}/> New quiz</button></div>
  <div className="flex flex-wrap gap-2">{list.map(item=><button key={item.id} disabled={busy} className={btn+" max-w-full"} onClick={()=>open(item.id)}><span className="truncate">{item.title}</span> · {item.phase}</button>)}</div>
  {!quiz&&<p className={panel}>Create a quiz or open a saved one. Drafts are private. Hosting opens a lobby on the homepage before the first question.</p>}
  {quiz&&phase==="draft"&&<form className="grid gap-4" onSubmit={e=>{e.preventDefault();void run(save)}}>
   <fieldset disabled={busy} className="grid min-w-0 gap-5">
    <label className="grid gap-2 font-medium">Quiz title<input className={input} required maxLength={120} placeholder="Inauguration quiz" value={quiz.title} onChange={e=>{setDirty(true);setQuiz({...quiz,title:e.target.value})}}/></label>
    {quiz.questions.map((q,index)=><div key={index} className={panel}>
     <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Question {index+1}</h2>
      {quiz.questions.length>1&&<button type="button" onClick={()=>{setDirty(true);setQuiz({...quiz,questions:quiz.questions.filter((_,i)=>i!==index)})}}>Remove question</button>}</div>
     <textarea className={input} placeholder="Ask your question" required maxLength={500} value={q.prompt} onChange={e=>change(index,{...q,prompt:e.target.value})}/>
     <p className="my-3 text-sm">Add text, a picture, or both. Select the correct choice.</p>
     <div className="grid gap-3 sm:grid-cols-2">{q.options.map((o,i)=>{
       const update=(patch:Partial<Option>)=>change(index,{...q,options:q.options.map((opt,j)=>j===i?{...opt,...patch}:opt)});
       return <div key={i} className={"grid min-w-0 gap-3 rounded-xl border p-3 "+(q.correct===i?"border-cyan-500":"border-[var(--color-border)]")}>
        <label className="flex gap-2 text-sm"><input type="radio" name={"answer"+index} checked={q.correct===i} onChange={()=>change(index,{...q,correct:i})}/>{letter(i)} · {q.correct===i?"Correct answer":"Mark correct"}</label>
        <input className={input} value={o.label} maxLength={180} required={!o.image} placeholder={"Choice "+letter(i)} onChange={e=>update({label:e.target.value})}/>
        {o.image&&<img className="h-32 w-full object-contain" src={o.image} alt={"Choice "+letter(i)}/>}
        <div className="flex flex-wrap items-center gap-3 text-sm"><label className="cursor-pointer underline">{o.image?"Replace picture":"Add picture"}<input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void run(async()=>update({image:await picture(file)}))}}/></label>
        {o.image&&<button type="button" onClick={()=>update({image:""})}>Clear image</button>}
        {q.options.length>2&&<button type="button" onClick={()=>change(index,{...q,correct:q.correct===i?0:q.correct>i?q.correct-1:q.correct,options:q.options.filter((_,j)=>i!==j)})}>Remove choice</button>}</div>
       </div>
     })}</div>
     {q.options.length<6&&<button className={btn+" mt-3"} type="button" onClick={()=>change(index,{...q,options:[...q.options,{label:""}]})}>+ Add choice</button>}
    </div>)}
    <div className="flex flex-wrap gap-3">
     {quiz.questions.length<30&&<button type="button" className={btn} onClick={()=>{setDirty(true);setQuiz({...quiz,questions:[...quiz.questions,blank()]})}}>+ Add question</button>}
     <button className={btn} type="submit">{quiz.id&&!dirty?"Draft saved":"Save draft"}</button>
     {quiz.id&&!dirty&&<button className={primary} type="button" onClick={()=>control("host")}><Radio size={16}/> Host quiz</button>}
    </div>
   </fieldset>
  </form>}
  {quiz&&phase!=="draft"&&<>
    <section className={panel}><p className="text-sm uppercase tracking-widest text-[var(--color-accent)]">{phase}</p><h2 className="mt-2 text-2xl font-bold">{quiz.title}</h2>
    {phase==="lobby"&&<p className="mt-3">Students can now join from the homepage, events page or /quiz. Each question lasts 60 seconds; the quiz advances and finishes automatically.</p>}
    {(phase==="open"||phase==="locked")&&<p className="my-4 text-xl">{quiz.position+1} / {quiz.questions.length} · {quiz.questions[quiz.position].prompt}</p>}
    <fieldset disabled={busy} className="mt-4 flex flex-wrap gap-3">
      {phase==="lobby"&&<button className={primary} onClick={()=>control("start")}>Start first question</button>}
      {(phase==="open"||phase==="locked")&&<p className="font-bold tabular-nums">{remaining}s · Automatically advancing</p>}
      {phase!=="ended"&&<button className={btn} onClick={()=>control("end")}>End quiz</button>}
    </fieldset></section>
    {phase!=="lobby"&&<Results key={quiz.id} quiz={quiz}/>}
  </>}
  {error&&<p className="rounded-xl border border-red-400 p-4" role="alert">{error}</p>}
 </div>
}

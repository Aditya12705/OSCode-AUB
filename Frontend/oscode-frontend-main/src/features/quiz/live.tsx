"use client";

import Link from "next/link";
import {useEffect,useState} from "react";
export type Option={label:string;image?:string};
export type Question={prompt:string;options:Option[];correct:number};
export type Info={id:string;title:string;phase:"draft"|"lobby"|"open"|"locked"|"ended";position:number;revision:number;total:number;deadline?:string|null};
export function useLive(home=false){
  const [quiz,setQuiz]=useState<Info|null|undefined>(undefined);
  const [offline,setOffline]=useState(false);
  const [result,setResult]=useState<Info|null>(null);
  const [offset,setOffset]=useState(0);
  useEffect(()=>{
    let stop=false,timer:ReturnType<typeof setTimeout>;
    async function poll(){
      let delay=home?9000:2400;
      if(!document.hidden)try{
        const res=await fetch("/api/quiz/live");
        if(!res.ok) throw Error();
        const {quiz:next,result:finished,serverTime}=await res.json();
        if(stop)return;
        setQuiz(q=>q?.id===next?.id && q?.revision===next?.revision && q!==undefined?q:next);
        setResult(previous=>previous?.id===finished?.id && previous?.revision===finished?.revision?previous:finished??null);
        if(serverTime) setOffset(Date.parse(serverTime)+1000*(Number(res.headers.get("age"))||0)-Date.now());
        setOffline(false);
        if(home && next) delay=4000;
      }catch{if(!stop)setOffline(true);delay=5000;}
      if(!stop)timer=setTimeout(poll,delay+Math.random()*350);
    }
    void poll();return ()=>{stop=true;clearTimeout(timer)};
  },[home]);
  return {quiz,result,offline,offset};
}
export function useRemaining(deadline?:string|null,offset=0){
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{
    if(!deadline)return;
    const timer=setInterval(()=>setNow(Date.now()),200);
    return ()=>clearInterval(timer);
  },[deadline]);
  return deadline?Math.max(0,Math.min(60,Math.ceil((Date.parse(deadline)-now-offset)/1000))):0;
}
export function QuizInvite(){
  const {quiz,offline}=useLive(true);
  if(!quiz||offline)return null;
  return <Link href="/quiz" style={{position:"relative",zIndex:5,display:"flex",maxWidth:"100%",alignItems:"center",gap:12,background:"#64edff",color:"#041322",padding:"12px 18px",borderRadius:8,fontWeight:700,marginTop:12}}>
    <span className="shrink-0 text-xs tracking-widest">● LIVE QUIZ</span><span className="truncate">{quiz.title}</span><span className="ml-auto shrink-0">Join ↗</span>
  </Link>
}

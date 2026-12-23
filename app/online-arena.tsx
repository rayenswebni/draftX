"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {ArrowLeft,Copy,Users,Play,Trophy,LogOut,RotateCcw} from "lucide-react";
import {type Settings,cash} from "@/lib/arena";
import {statNames} from "@/lib/characters";
import {type RoomView} from "@/lib/online-types";
import {playSound} from "@/lib/sound";
import {Portrait} from "./portrait";

type Session={code:string;token:string};
export function OnlineArena({settings,sound,onExit}:{settings:Settings;sound:boolean;onExit:()=>void}){
 const [session,setSession]=useState<Session|null>(null);
 const [room,setRoom]=useState<RoomView|null>(null);
 const [name,setName]=useState("");
 const [title,setTitle]=useState("Private arena");
 const [code,setCode]=useState("");
 const [mode,setMode]=useState<"create"|"join">("create");
 const [error,setError]=useState("");
 const [pending,setPending]=useState(false);
 const [now,setNow]=useState(Date.now());
 const [copied,setCopied]=useState(false);
 const busy=useRef(false);
 const lastEvent=useRef("");
 useEffect(()=>{
  try{const saved=localStorage.getItem("auction-room");if(saved){const stored=JSON.parse(saved) as Session;const invited=new URLSearchParams(location.search).get("room");if(!invited||invited.toUpperCase()===stored.code)setSession(stored);}}catch{}
  const invite=new URLSearchParams(location.search).get("room");
  if(invite){setCode(invite.toUpperCase());setMode("join");}
 },[]);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),200);return()=>clearInterval(timer);},[]);
 const request=useCallback(async(action:string,amount?:number)=>{
  if(busy.current&&action==="state")return;
  while(busy.current)await new Promise(resolve=>setTimeout(resolve,50));
  busy.current=true;if(action!=="state"){setPending(true);setError("");}
  try{
   const res=await fetch("/api/rooms",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,code:session?.code||code,token:session?.token,name,title,settings,amount})});
   const data=await res.json();
   if(!res.ok){if(action==="state"&&/Room not found|seat could not be found/.test(data.error||"")){localStorage.removeItem("auction-room");setSession(null);setRoom(null);setError(data.error);return;}throw Error(data.error||"Room request failed.");}
   if(action==="leave"){leave();return;}
   const next=data.room as RoomView;
   if(action==="create"||action==="join"){
    const s={code:next.code,token:data.token as string};
    localStorage.setItem("auction-room",JSON.stringify(s));setSession(s);
    history.replaceState(null,"","/");
   }
   setRoom(next);
   const event=next.arena?next.arena.index+":"+next.arena.bid+":"+next.arena.phase:"lobby";
   if(lastEvent.current&&event!==lastEvent.current)playSound(next.arena?.phase==="results"?"win":"tick",sound);
   lastEvent.current=event;
  }catch(e){
   if(action!=="state")setError(e instanceof Error?e.message:"Room request failed.");
   else setError("Connection interrupted. Reconnecting…");
  }finally{busy.current=false;setPending(false);}
 },[session,code,name,title,settings,sound]);
 useEffect(()=>{
  if(!session)return;
  void request("state");
  const timer=setInterval(()=>{void request("state");},1000);
  return()=>clearInterval(timer);
 },[session,request]);
 function leave(){
  localStorage.removeItem("auction-room");setSession(null);setRoom(null);setError("");lastEvent.current="";
 }
 async function copy(){
  if(!room)return;
  try{await navigator.clipboard.writeText(location.origin+"/?room="+room.code);setCopied(true);}
  catch{setError("Share this room code: "+room.code);}
 }
 const a=room?.arena;
 const fighter=a?.deck[a.index];
 const myTurn=!!a&&a.phase==="auction"&&a.turn===room?.seat;
 const maxBid=a&&room?cash(a,room.seat)-a.bid:0;
 return <section className="online-section">
  <div className="match-head"><button className="secondary" onClick={onExit}><ArrowLeft size={16}/> Arena setup</button>
   {session&&<button className="secondary" onClick={()=>void request("leave")} disabled={pending}><LogOut size={16}/> Leave room</button>}</div>
  {!session&&<div className="surface setup room-form">
   <div className="kicker">ONLINE MULTIPLAYER</div><h2>Private rooms</h2>
   <div className="actions"><button className={mode==="create"?"primary":"secondary"} onClick={()=>setMode("create")}>Create room</button>
    <button className={mode==="join"?"primary":"secondary"} onClick={()=>setMode("join")}>Join room</button></div>
   <form onSubmit={e=>{e.preventDefault();void request(mode);}} className="room-fields">
    <label>Your name<input required maxLength={24} value={name} onChange={e=>setName(e.target.value)} placeholder="Player name"/></label>
    {mode==="create"&&<label>Room name<input maxLength={40} value={title} onChange={e=>setTitle(e.target.value)}/></label>}
    <label>{mode==="create"?"Custom room code (optional)":"Room code"}<input required={mode==="join"} maxLength={10} value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""))} placeholder={mode==="create"?"Leave blank for random code":"Enter room code"}/></label>
    {mode==="create"&&<p className="muted">Match settings · {settings.category} · ${settings.budget} · {settings.slots} slots · {settings.players} players · {settings.timer}s timer · ${settings.bidStep} bid step · {settings.hidden?"Hidden":"Visible"} stats</p>}
    <button className="primary" disabled={pending}>{pending?"Connecting…":mode==="create"?"Create private room":"Join private room"}</button>
   </form>
  </div>}
  {session&&!room&&<div className="surface center">Connecting to your room…</div>}
  {room&&<>
   <div className="match-head"><div><div className="kicker"><span className="dot"/> PRIVATE ROOM</div><h2>{room.title}</h2></div>
    <button className="sound" onClick={copy}><Copy size={16}/> {copied?"Link copied":room.code}</button></div>
   {!a&&<div className="surface setup">
    <div className="section-label"><Users size={17}/> ROOM LOBBY</div><h2>Waiting room</h2>
    <p className="muted">Invite your rival with code <b>{room.code}</b> or copy the invite link.</p>
    <div className="roster">{Array.from({length:room.settings.players},(_,i)=>i).map(i=><div className="slot" key={i}>{room.seats[i]?.name??"Waiting for player"} {i===0&&<small>Host</small>}</div>)}</div>
    <p>{room.settings.category} · ${room.settings.budget} · {room.settings.slots} slots · {room.settings.timer}s timer · {room.settings.players} players · ${room.settings.bidStep} bid step</p>
    {room.seat===0?<button className="primary" disabled={room.seats.length<room.settings.players||pending} onClick={()=>void request("start")}><Play size={17}/> Start auction</button>:<p className="muted">Waiting for the host to start.</p>}
   </div>}
   {a?.phase==="auction"&&fighter&&<>
    <div className="live-grid"><section className="surface lot"><Portrait fighter={fighter}/>
     <div className="lot-info"><div className="kicker">{fighter.series}</div><h2>{fighter.name}</h2>
      {!room.settings.hidden&&<div className="stats">{fighter.stats.map((v,i)=><div key={i}><span>{statNames[i]}</span><div className="bar"><i style={{width:v+"%"}}/></div><b>{v}</b></div>)}</div>}
     </div></section>
     <section className="surface bidding"><div className="section-label">LIVE ONLINE AUCTION</div>
      <div className="timer">{Math.max(0,Math.ceil((a.deadline-now)/1000))}<small> SEC</small></div>
      <div className="bid-label">Current bid</div><div className="bid-amount">${a.bid}</div>
      <p className="muted">{a.leader===null?"No bids yet":a.teams[a.leader].name+" leads"}</p>
      <div className="turn-label">{myTurn?"Your turn":a.teams[a.turn].name+" is bidding"}</div>
      <div className="bid-buttons">{[1,5,10].map(multiplier=>{const n=multiplier*room.settings.bidStep;return <button key={n} disabled={!myTurn||pending||n>maxBid} onClick={()=>void request("bid",n)}>+${n}</button>})}
       <button disabled={!myTurn||pending||maxBid<1} onClick={()=>void request("bid",maxBid)}>ALL IN</button></div>
      <button className="secondary" disabled={!myTurn||pending} onClick={()=>void request("pass")}>Pass</button>
      <p className="last">{a.last}</p>
     </section>
    </div>
    <div className="teams">{a.teams.map((t,i)=><section className="surface team" key={i}><div className="team-head"><h3>{t.name}</h3><b>${cash(a,i)}</b></div>
     <div className="roster">{Array.from({length:room.settings.slots},(_,j)=><div className="slot" key={j}>{t.roster[j]?<><Portrait fighter={t.roster[j].fighter} mini/><strong>{t.roster[j].fighter.name}</strong></>:<span>Empty slot</span>}</div>)}</div>
    </section>)}</div>
   </>}
   {a?.phase==="results"&&room.result&&<>
    <div className="result-hero"><div className="kicker"><Trophy size={18}/> CHAMPION</div><h1>{a.teams[room.result.winner].name}</h1><p>MVP · {room.result.mvp}</p></div>
    <div className="teams">{a.teams.map((t,i)=><section className="surface team" key={i}><div className="team-head"><h3>{t.name}</h3><b>{room.result!.scores[i]} pts</b></div>
     {t.roster.map(x=><div className="result-line" key={x.fighter.id}><span className="result-name"><Portrait fighter={x.fighter} mini/>{x.fighter.name}</span><b>${x.price}</b></div>)}</section>)}</div>
    <section className="surface recap">{room.result.rounds.map((r,i)=><div className="round" key={i}><b>Round {i+1} · {r.left} vs {r.right}</b><p>{r.reason}</p></div>)}</section>
    {room.seat===0?<div className="actions"><button className="primary" disabled={pending} onClick={()=>void request("rematch")}><RotateCcw size={16}/> Rematch</button>
     <button className="secondary" onClick={()=>void request("lobby")}>Back to lobby</button></div>:<p className="muted">The host can start a rematch.</p>}
   </>}
  </>}
  {error&&<p className="error" role="alert">{error}</p>}
 </section>;
}







"use client";
import {useEffect,useState} from "react";
import {motion} from "framer-motion";
import {Portrait} from "./portrait";
import {OnlineArena} from "./online-arena";
import {Gavel, Swords, Trophy, Volume2, VolumeX, Zap, Users, Eye, Play, RotateCcw, Share2, Sparkles, ArrowRight} from "lucide-react";
import {categories, poolFor, statNames, score, type Category, type Fighter} from "@/lib/characters";
import {act,botAction,cash,createArena,defaults,eligible,settle,type Arena,type Settings} from "@/lib/arena";
import {judge,type Judgment} from "@/lib/judge";
import {playSound} from "@/lib/sound";

export default function Page(){
 const [online,setOnline]=useState(false);
 useEffect(()=>{if(new URLSearchParams(location.search).has("room")||localStorage.getItem("auction-room"))setOnline(true);},[]);
 const [settings,setSettings]=useState<Settings>(defaults);
 const [arena,setArena]=useState<Arena|null>(null);
 const [pool,setPool]=useState<Fighter[]>([]);
 const [loading,setLoading]=useState(false);
 const [sound,setSound]=useState(false);
 const [now,setNow]=useState(0);
 const [result,setResult]=useState<Judgment|null>(null);
 const [shared,setShared]=useState(false);
 const [notice,setNotice]=useState("");
 useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),200);return()=>clearInterval(id);},[]);
 useEffect(()=>{
  let live=true;setPool(poolFor(settings.category));setLoading(true);
  fetch("/api/characters?category="+encodeURIComponent(settings.category)).then(r=>r.json()).then(data=>{if(live&&Array.isArray(data.characters)&&data.characters.length>=10)setPool(data.characters);}).catch(()=>{}).finally(()=>{if(live)setLoading(false);});
  return()=>{live=false;};
 },[settings.category]);
 useEffect(()=>{
  if(!arena||arena.phase!=="auction")return;
  if(now>=arena.deadline){setArena(s=>s&&s.phase==="auction"&&Date.now()>=s.deadline?settle(s,Date.now()):s);playSound("gavel",sound);return;}
 },[arena,now,sound,settings.opponent]);
 useEffect(()=>{
  if(arena?.phase!=="auction"||!now)return;
  const seconds=Math.ceil((arena.deadline-now)/1000);
  if(seconds>=1&&seconds<=3)playSound("tick",sound);
 },[Math.ceil(now/1000),arena?.deadline,arena?.phase,sound]);
 // A stable bot delay across clock ticks.
 useEffect(()=>{
  if(!arena||arena.phase!=="auction"||arena.turn===0||arena.settings.opponent!=="bot")return;
  const id=setTimeout(()=>{setArena(s=>s&&s.phase==="auction"&&s.turn>0?(Date.now()>=s.deadline?settle(s,Date.now()):botAction(s,Date.now())):s);playSound("tick",sound);},850);
  return()=>clearTimeout(id);
 },[arena,sound]);
 useEffect(()=>{
  if(arena?.phase!=="judging")return;
  let live=true;const teams=arena.teams;
  fetch("/api/judge",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({teams})})
   .then(r=>{if(!r.ok)throw Error();return r.json();}).catch(()=>judge(teams))
   .then((j:Judgment)=>{if(live){setResult(j);setArena(s=>s?{...s,phase:"results"}:s);playSound("win",sound);}});
  return()=>{live=false;};
 },[arena?.phase,sound]); // eslint-disable-line react-hooks/exhaustive-deps
 function start(){setResult(null);setShared(false);setArena(createArena(settings,pool,Date.now()));setNow(Date.now());playSound("turn",sound);}
 function bid(n:number|null){
  if(!arena||arena.phase!=="auction")return;
  if(Date.now()>=arena.deadline){setArena(settle(arena,Date.now()));return;}
  setArena(act(arena,n,Date.now()));playSound(n===null?"gavel":"tick",sound);
 }
 function update<K extends keyof Settings>(key:K,value:Settings[K]){setSettings(s=>({...s,[key]:value}));}
 async function share(){
  if(!result||!arena)return;
  const text=arena.teams[result.winner].name+" wins the Auction Arena! Scores "+result.scores.join(" – ")+" · MVP "+result.mvp;
  try{if(navigator.share)await navigator.share({title:"Auction Arena",text});else await navigator.clipboard.writeText(text);setShared(true);}
  catch{setNotice(text);}
 }
 const fighter=arena?.deck[arena.index];
 const remaining=arena?Math.max(0,Math.ceil((arena.deadline-now)/1000)):10;
 const canBid=!!arena&&arena.phase==="auction"&&(arena.settings.opponent==="pass"||arena.turn===0);
 const allIn=arena?cash(arena,arena.turn)-arena.bid:0;
 const purchases=arena?.teams.flatMap(t=>t.roster)??[];
 const steals=[...purchases].filter(x=>x.price>0).sort((a,b)=>score(b.fighter)/b.price-score(a.fighter)/a.price);
 const over=[...purchases].filter(x=>x.price>0).sort((a,b)=>(b.price-score(b.fighter)/5)-(a.price-score(a.fighter)/5));
 return <main className="arena-shell">
  <header className="topbar"><div className="logo"><span className="logo-mark"><Gavel size={21}/></span> AUCTION <b>ARENA</b></div>
   <button className="sound" onClick={()=>setSound(!sound)}>{sound?<Volume2 size={17}/>:<VolumeX size={17}/>} {sound?"Sound on":"Muted"}</button>
  </header>
  {online&&<OnlineArena settings={settings} sound={sound} onExit={()=>setOnline(false)}/>}
  {!arena&&!online&&<>
   <section className="hero"><div className="kicker"><span className="dot"/> CHARACTER AUCTION LEAGUE</div>
    <h1>Build your team.<br/><span>Win the arena.</span></h1>
    <p>Bid smart, assemble your dream roster, and let the arena judge the showdown.</p>
   </section>
   <div className="setup-grid">
    <section className="surface setup"><div className="section-label"><Sparkles size={17}/> MATCH SETUP</div><h2>Choose your arena</h2>
     <div className="category-grid">{categories.map((c,i)=><button key={c} className={"category "+(settings.category===c?"selected":"")} onClick={()=>update("category",c)}><span>{["✦","◉","◆","✚","★","⚡"][i]}</span>{c}</button>)}</div>
     <div className="settings-grid">
      <label>Opponent<select value={settings.opponent} onChange={e=>update("opponent",e.target.value as Settings["opponent"])}><option value="bot">AI bot</option><option value="pass">Pass-and-play</option></select></label>
      <label>Starting budget ($)<input type="number" min={10} max={100000} step={1} list="budgets" value={settings.budget} onChange={e=>update("budget",Math.min(100000,Math.max(0,Math.floor(+e.target.value))))} onBlur={()=>update("budget",Math.max(10,settings.budget))}/><datalist id="budgets">{[100,500,1000,5000,10000].map(n=><option value={n} key={n}/>)}</datalist></label>
      <label>Players / teams<select value={settings.players} onChange={e=>update("players",+e.target.value)}>{[2,3,4].map(n=><option value={n} key={n}>{n} players</option>)}</select></label>
      <label>Roster slots<select value={settings.slots} onChange={e=>update("slots",+e.target.value)}>{[2,3,4,5,6,7,8].map(n=><option value={n} key={n}>{n} characters</option>)}</select></label>
      <label>Auction timer<select value={settings.timer} onChange={e=>update("timer",+e.target.value)}>{[5,10,15,20,30,45,60].map(n=><option value={n} key={n}>{n} seconds</option>)}</select></label>
      <label>Bid increment ($)<input type="number" min={1} max={1000} value={settings.bidStep} onChange={e=>update("bidStep",Math.min(1000,Math.max(1,Math.floor(+e.target.value))))}/></label>
      <label>Bid timer extension<select value={settings.extension} onChange={e=>update("extension",+e.target.value)}>{[0,3,5,10,15,30,60].map(n=><option value={n} key={n}>{n===0?"No extension":n+" seconds"}</option>)}</select></label>
      <label>Power stats<select value={settings.hidden?"hidden":"visible"} onChange={e=>update("hidden",e.target.value==="hidden")}><option value="visible">Visible</option><option value="hidden">Hidden</option></select></label>
     </div>
     <button className="primary" onClick={start} disabled={loading||!pool.length||settings.budget<10}><Play size={18}/> {loading?"Loading character pool…":"Enter the auction"} <ArrowRight size={18}/></button>
     <button className="secondary online-link" onClick={()=>setOnline(true)}><Users size={18}/> Online private rooms <ArrowRight size={18}/></button>
    </section>
    <aside className="feature"><div className="feature-art"><div className="orbit one"/><div className="orbit two"/><div className="feature-icon"><Swords size={64}/></div></div>
     <div className="feature-body"><div className="kicker">ARENA BRIEFING</div><h2>Draft. Bid. Battle.</h2><p>Your teams. Equal budgets. Every character is up for grabs until the gavel falls.</p>
      <div className="brief"><span><Gavel size={18}/> {settings.timer}-second auctions</span><span><Users size={18}/> {settings.players} rival teams</span><span><Trophy size={18}/> Stat-based showdown</span></div></div>
    </aside>
   </div>
  </>}
  {arena&&arena.phase==="auction"&&fighter&&<>
   <div className="match-head"><div><div className="kicker"><span className="dot"/> LIVE AUCTION</div><h2>Auction block</h2></div><span className="pill">Lot {arena.index+1} / {arena.deck.length}</span></div>
   <div className="live-grid">
    <motion.section className="surface lot" key={fighter.id} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}>
     <Portrait fighter={fighter}/>
     <div className="lot-info"><div className="kicker">{fighter.series}</div><h2>{fighter.name}</h2>
      {arena.settings.hidden?<p className="muted"><Eye size={16}/> Power stats hidden</p>:<div className="stats">{fighter.stats.map((v,i)=><div key={i}><span>{statNames[i]}</span><div className="bar"><i style={{width:v+"%"}}/></div><b>{v}</b></div>)}</div>}
     </div>
    </motion.section>
    <section className="surface bidding">
     <div className="section-label"><Gavel size={17}/> LIVE BIDDING</div>
     <div className={"timer "+(remaining<=3?"urgent":"")}>{remaining}<small> SEC</small></div>
     <div className="timebar"><i style={{width:Math.min(100,remaining/arena.settings.timer*100)+"%"}}/></div>
     <div className="bid-label">Current bid</div><div className="bid-amount">${arena.bid.toLocaleString()}</div>
     <p className="muted">{arena.leader===null?"No bids yet":arena.teams[arena.leader].name+" leads"}</p>
     <div className="turn-label">{arena.teams[arena.turn].name} to bid</div>
     <div className="bid-buttons">{[1,5,10].map(multiplier=>{const n=multiplier*arena.settings.bidStep;return <button disabled={!canBid||n>allIn} key={n} onClick={()=>bid(n)}>+${n}</button>})}<button disabled={!canBid||allIn<1} onClick={()=>bid(allIn)}>ALL IN</button></div>
     <button className="secondary" disabled={!canBid} onClick={()=>bid(null)}>Pass</button>
     <p className="last">{arena.last}</p>
    </section>
   </div>
   <div className="teams">{arena.teams.map((t,i)=><section className={"surface team "+(arena.turn===i?"highlight":"")} key={i}>
    <div className="team-head"><h3>{t.name}</h3><b>${cash(arena,i).toLocaleString()}</b></div>
    <div className="roster">{Array.from({length:arena.settings.slots},(_,j)=><div className="slot" key={j}>{t.roster[j]?<><Portrait fighter={t.roster[j].fighter} mini/><strong>{t.roster[j].fighter.name}</strong><small>${t.roster[j].price}</small></>:<span>Empty slot</span>}</div>)}</div>
   </section>)}</div>
  </>}
  {arena?.phase==="judging"&&<section className="surface center"><Swords size={42}/><h2>Judging the showdown…</h2></section>}
  {arena?.phase==="results"&&result&&<>
   <section className="result-hero"><div className="kicker"><Trophy size={18}/> ARENA CHAMPION</div><h1>{arena.teams[result.winner].name}</h1><p>MVP · {result.mvp} · {result.probability}% estimated win probability</p></section>
   <div className="teams">{arena.teams.map((t,i)=><section className="surface team" key={i}><div className="team-head"><h3>{t.name}</h3><b>{result.scores[i]} pts</b></div>
    {t.roster.map(x=><div className="result-line" key={x.fighter.id}><span className="result-name"><Portrait fighter={x.fighter} mini/>{x.fighter.name}</span><b>{score(x.fighter)} pts · ${x.price}</b></div>)}
    <p className="muted">Spent ${arena.settings.budget-cash(arena,i)} of ${arena.settings.budget}</p>
   </section>)}</div>
   <section className="surface recap"><div className="section-label"><Zap size={17}/> MATCH RECAP</div>
    <p>Biggest steal · {steals[0]?.fighter.name??"None"} {steals[0]&&"· $"+steals[0].price}</p>
    <p>Biggest overpay · {over[0]?.fighter.name??"None"} {over[0]&&"· $"+over[0].price}</p>
    {result.commentary&&<p>{result.commentary}</p>}
    {result.rounds.map((r,i)=><div className="round" key={i}><b>Round {i+1} · {r.left} vs {r.right}</b><p>{r.reason}</p></div>)}
   </section>
   <div className="actions"><button className="primary" onClick={start}><RotateCcw size={17}/> Rematch</button><button className="secondary" onClick={()=>{setArena(null);setResult(null);}}>New category</button><button className="secondary" onClick={share}><Share2 size={17}/> {shared?"Shared":"Share results"}</button></div>
   {notice&&<p>{notice}</p>}
  </>}
  <footer>AUCTION ARENA <span>·</span> Party game edition <span>·</span> <a href="/portraits/CREDITS.md" target="_blank" rel="noreferrer">Portrait credits</a></footer>
 </main>;
}







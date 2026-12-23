import {type Fighter, type Category, score} from "./characters";
import {type Team} from "./judge";
export type Settings={category:Category;budget:number;slots:number;players:number;timer:number;extension:number;bidStep:number;hidden:boolean;opponent:"bot"|"pass"};
export type Arena={settings:Settings;teams:Team[];deck:Fighter[];index:number;bid:number;leader:number|null;turn:number;deadline:number;phase:"auction"|"judging"|"results";last:string;passed:number[]};
export const defaults:Settings={category:"Anime",budget:100,slots:4,players:2,timer:10,extension:5,bidStep:1,hidden:false,opponent:"bot"};
function makeDeck(settings:Settings,source:Fighter[]){
 const deck=[...source];
 const first=["Crimson","Neon","Solar","Frost","Astral","Electric","Shadow","Golden","Wild","Cosmic","Velvet","Silver"];
 const second=["Falcon","Comet","Tiger","Phoenix","Nova","Fox","Dragon","Wolf","Raven","Meteor","Panther","Orchid"];
 for(let i=0;deck.length<settings.players*settings.slots*2;i++){
  const power=50+(i*7)%30;
  deck.push({id:"arena-original-"+i,name:first[i%first.length]+" "+second[Math.floor(i/first.length)%second.length],series:"Arena originals",category:settings.category,stats:[power,power+3,power-2,power+1,power-1]});
 }
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
 return deck;
}
export function createArena(settings:Settings,source:Fighter[],now:number):Arena{
 const names=["Alpha","Beta","Gamma","Delta"];
 const teams=Array.from({length:settings.players},(_,i)=>({name:settings.opponent==="bot"&&i>0?"CPU "+names[i]:"Team "+names[i],roster:[]}));
 return {settings,teams,deck:makeDeck(settings,source),index:0,bid:0,leader:null,turn:0,deadline:now+settings.timer*1000,phase:"auction",last:"Auction opened",passed:[]};
}
export const cash=(s:Arena,i:number)=>s.settings.budget-s.teams[i].roster.reduce((n,x)=>n+x.price,0);
export const eligible=(s:Arena,i:number)=>s.teams[i].roster.length<s.settings.slots&&cash(s,i)>0;
function fill(s:Arena):Arena{
 const teams=s.teams.map(t=>({...t,roster:[...t.roster]}));
 let n=0;
 for(const t of teams)while(t.roster.length<s.settings.slots){
  const f:Fighter={id:"reserve-"+n,name:"Rookie "+(++n),series:"Reserve roster",category:s.settings.category,stats:[40,40,40,40,40]};
  t.roster.push({fighter:f,price:0});
 }
 return {...s,teams,phase:"judging"};
}
function nextBidder(s:Arena,from:number):number|null{
 for(let n=1;n<=s.teams.length;n++){
  const i=(from+n)%s.teams.length;
  if(i!==s.leader&&!s.passed.includes(i)&&eligible(s,i))return i;
 }
 return null;
}
export function settle(s:Arena,now:number):Arena{
 const f=s.deck[s.index];
 const teams=s.teams.map(t=>({...t,roster:[...t.roster]}));
 if(f&&s.leader!==null)teams[s.leader].roster.push({fighter:f,price:s.bid});
 const last=f&&s.leader!==null?f.name+" sold to "+teams[s.leader].name+" for $"+s.bid:f?f.name+" passed":"Deck complete";
 const next={...s,teams,index:s.index+1,bid:0,leader:null,turn:0,passed:[],deadline:now+s.settings.timer*1000,last};
 if(next.index>=next.deck.length||!teams.some((_,i)=>eligible(next,i)))return fill(next);
 return {...next,turn:nextBidder(next,teams.length-1)??0};
}
export function act(s:Arena,amount:number|null,now:number):Arena{
 if(s.phase!=="auction")return s;
 const i=s.turn;
 if(!eligible(s,i))return settle(s,now);
 if(amount===null){
  const next={...s,passed:[...s.passed,i]};
  const turn=nextBidder(next,i);
  return turn===null?settle(next,now):{...next,turn};
 }
 const bid=s.bid+amount;
 if(!Number.isInteger(bid)||amount<1||bid>cash(s,i)||(amount<s.settings.bidStep&&bid!==cash(s,i)))return s;
 const next={...s,bid,leader:i,passed:[],deadline:Math.max(s.deadline,now+Math.min(s.settings.extension,s.settings.timer)*1000)};
 const turn=nextBidder(next,i);
 return turn===null?settle(next,now):{...next,turn};
}
export function botAction(s:Arena,now:number):Arena{
 const f=s.deck[s.index];
 const cap=Math.min(cash(s,s.turn),Math.max(2,Math.round(s.settings.budget/s.settings.slots*(score(f)/85))));
 const step=Math.max(1,Math.round(s.settings.budget/100*5));
 const amount=Math.min(Math.max(step,s.settings.bidStep),cap-s.bid);
 return act(s,amount>=s.settings.bidStep?amount:null,now);
}


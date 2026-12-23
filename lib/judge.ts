import {statNames,score} from "./characters";
export type Owned={fighter:import("./characters").Fighter;price:number};
export type Team={name:string;roster:Owned[]};
export type Round={left:string;right:string;winner:string;reason:string};
export type Judgment={winner:number;probability:number;mvp:string;rounds:Round[];scores:number[];commentary?:string};
export function judge(teams:Team[]):Judgment{
 const scores=teams.map(t=>t.roster.reduce((n,x)=>n+score(x.fighter),0));
 const ranking=teams.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]||a-b);
 const winner=ranking[0],runner=ranking[1];
 const rounds:Round[]=[];
 for(let i=0;i<teams[winner].roster.length;i++){
  const a=teams[winner].roster[i]?.fighter,b=teams[runner]?.roster[i]?.fighter;
  if(!a||!b)continue;
  const w=score(a)>=score(b)?a:b,other=w===a?b:a;
  const edge=w.stats.map((v,j)=>v-other.stats[j]);
  rounds.push({left:a.name,right:b.name,winner:w.name,reason:w.name+" takes the round with a "+statNames[edge.indexOf(Math.max(...edge))].toLowerCase()+" edge."});
 }
 const gap=scores[winner]-(scores[runner]??0);
 const mvp=[...teams[winner].roster].sort((a,b)=>score(b.fighter)-score(a.fighter))[0]?.fighter.name??"None";
 return {winner,probability:Math.round(50+45*Math.tanh(gap/65)),mvp,rounds,scores};
}

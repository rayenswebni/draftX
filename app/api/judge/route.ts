import { NextResponse } from "next/server";
import { judge, type Team } from "@/lib/judge";
export const runtime="nodejs";
export async function POST(request:Request){
 try{
  const {teams}=await request.json() as {teams:Team[]};
  if(!Array.isArray(teams)||(teams.length<2||teams.length>4)||teams.some(t=>typeof t.name!=="string"||!Array.isArray(t.roster)||!t.roster.length||t.roster.length>8||t.roster.some(x=>!x.fighter||typeof x.fighter.name!=="string"||!Array.isArray(x.fighter.stats)||x.fighter.stats.length!==5||x.fighter.stats.some(n=>!Number.isFinite(n)||n<0||n>100))))return NextResponse.json({error:"Invalid teams"},{status:400});
  const result=judge(teams);
  const key=process.env.OPENAI_API_KEY;
  if(key){
   try{
    const res=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify({model:process.env.OPENAI_MODEL||"gpt-4o-mini",messages:[{role:"system",content:"Write a short, energetic, non-graphic sports commentary for the supplied fictional stat simulation. Respect the supplied winner and results."},{role:"user",content:JSON.stringify({teams:teams.map(t=>({name:t.name,roster:t.roster.map(x=>({name:x.fighter.name,stats:x.fighter.stats}))})),result})}],max_tokens:180}),signal:AbortSignal.timeout(10000)});
    if(res.ok){const json=await res.json();result.commentary=json.choices?.[0]?.message?.content?.slice(0,1200);}
   }catch{}
  }
  return NextResponse.json(result);
 }catch{return NextResponse.json({error:"Unable to judge match"},{status:400});}
}


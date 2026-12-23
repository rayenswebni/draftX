import { NextResponse } from "next/server";
import { categories, type Category } from "@/lib/characters";
import { defaults, type Settings } from "@/lib/arena";
import { loadCharacters } from "@/lib/server/character-pool";
import { createRoom, newCode, roomAction, viewRoom } from "@/lib/server/rooms";
export const runtime="nodejs";
export async function POST(request:Request){
 try{
  const body=await request.json();
  const action=String(body.action||"");
  const code=String(body.code||"").trim().toUpperCase();
  if(action==="create"){
   const roomCode=code||newCode();
   if(!/^[A-Z0-9]{4,10}$/.test(roomCode))throw Error("Use 4–10 letters or numbers for the room code.");
   const s=body.settings||{};
   const clamp=(value:unknown,min:number,max:number,fallback:number)=>typeof value==="number"&&Number.isInteger(value)?Math.max(min,Math.min(max,value)):fallback;
   const settings:Settings={...defaults,opponent:"pass",category:categories.includes(s.category as Category)?s.category:"Anime",budget:clamp(s.budget,10,100000,100),slots:clamp(s.slots,2,8,4),players:clamp(s.players,2,4,2),timer:clamp(s.timer,5,60,10),extension:clamp(s.extension,0,60,5),bidStep:clamp(s.bidStep,1,1000,1),hidden:!!s.hidden};
   const pool=await loadCharacters(settings.category);
   const {room,token}=createRoom(roomCode,String(body.title||"Private arena").trim().slice(0,40),String(body.name||"Host").trim().slice(0,24),settings,pool);
   return NextResponse.json({room:viewRoom(room,token),token});
  }
  if(!/^[A-Z0-9]{4,10}$/.test(code))throw Error("Enter a valid room code.");
  const {room,token}=roomAction(code,String(body.token||""),action,body.amount, String(body.name||"Guest"));
  return NextResponse.json({room:viewRoom(room,token),token});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Room request failed."},{status:400});}
}




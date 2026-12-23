import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { randomUUID, randomBytes } from "node:crypto";
import { act,createArena,settle,defaults,type Arena,type Settings } from "../arena";
import { judge,type Judgment } from "../judge";
import { poolFor, type Fighter } from "../characters";

type Seat={token:string;name:string};
export type Room={code:string;title:string;settings:Settings;seats:Seat[];arena:Arena|null;result:Judgment|null;pool:Fighter[];updated:number};
let db:DatabaseSync|undefined;
function database(){
 if(!db){
  const dir=process.env.ARENA_DATA_DIR||join(process.cwd(),".arena-data");
  mkdirSync(dir,{recursive:true});
  db=new DatabaseSync(join(dir,"rooms.sqlite"));
  db.exec("CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL)");
 }
 return db;
}
function read(code:string):Room|undefined{
 const row=database().prepare("SELECT data FROM rooms WHERE code = ?").get(code) as {data:string}|undefined;
 if(!row)return undefined;
 const room=JSON.parse(row.data) as Room;
 room.settings={...defaults,...room.settings};
 if(room.arena){room.arena.settings={...defaults,...room.arena.settings};room.arena.passed??=[];}
 return room;
}
function write(room:Room){
 room.updated=Date.now();
 database().prepare("INSERT INTO rooms(code,data) VALUES (?,?) ON CONFLICT(code) DO UPDATE SET data=excluded.data").run(room.code,JSON.stringify(room));
}
export function createRoom(code:string,title:string,name:string,settings:Settings,pool:Fighter[]){
 const conn=database();conn.exec("BEGIN IMMEDIATE");
 try{
  if(read(code))throw Error("That room code is already in use.");
  const token=randomUUID();
  const room:Room={code,title,settings:{...settings,opponent:"pass"},seats:[{token,name}],arena:null,result:null,pool,updated:Date.now()};
  write(room);conn.exec("COMMIT");return {room,token};
 }catch(e){conn.exec("ROLLBACK");throw e;}
}
export function newCode(){return randomBytes(4).toString("hex").slice(0,6).toUpperCase();}
function advance(room:Room){
 if(room.arena?.phase==="auction"&&Date.now()>=room.arena.deadline)room.arena=settle(room.arena,Date.now());
 if(room.arena?.phase==="judging"){
  room.result=judge(room.arena.teams);room.arena={...room.arena,phase:"results"};
 }
}
export function roomAction(code:string,token:string,action:string,value?:number|null,name?:string){
 const conn=database();conn.exec("BEGIN IMMEDIATE");
 try{
  const room=read(code);if(!room)throw Error("Room not found.");
  advance(room);
  if(action==="join"){
   if(room.seats.length>=room.settings.players||room.arena)throw Error("This room is full or already playing.");
   const guest=randomUUID();room.seats.push({token:guest,name:(name||"Guest").trim().slice(0,24)});
   write(room);conn.exec("COMMIT");return {room,token:guest};
  }
  const seat=room.seats.findIndex(s=>s.token===token);
  if(seat<0)throw Error("Your seat could not be found. Join the room again.");
  if(action==="leave"){
   if(seat===0)conn.prepare("DELETE FROM rooms WHERE code = ?").run(code);
   else {room.seats.splice(seat,1);room.arena=null;room.result=null;write(room);}
   conn.exec("COMMIT");return {room,token};
  }
  if(action==="start"||action==="rematch"){
   if(seat!==0||room.seats.length!==room.settings.players)throw Error("The host can start once both players have joined.");
   if(action==="start"&&room.arena||action==="rematch"&&room.arena?.phase!=="results")throw Error("The match cannot start now.");
   room.pool=poolFor(room.settings.category);
   room.arena=createArena(room.settings,room.pool,Date.now());
   room.arena.teams.forEach((team,i)=>{team.name=room.seats[i].name;});room.result=null;
  }else if(action==="bid"||action==="pass"){
   if(!room.arena||room.arena.phase!=="auction"||room.arena.turn!==seat)throw Error("It is not your turn.");
   if(action==="bid"&&(!Number.isInteger(value)||!value||value<1||value>100000))throw Error("Invalid bid.");
   room.arena=act(room.arena,action==="pass"?null:value!,Date.now());advance(room);
  }else if(action==="lobby"){
   if(seat!==0)throw Error("Only the host can return to the lobby.");
   room.arena=null;room.result=null;
  }else if(action!=="state")throw Error("Unknown action.");
  write(room);conn.exec("COMMIT");return {room,token};
 }catch(e){conn.exec("ROLLBACK");throw e;}
}
export function viewRoom(room:Room,token:string){
 return {code:room.code,title:room.title,settings:room.settings,seats:room.seats.map(s=>({name:s.name})),seat:room.seats.findIndex(s=>s.token===token),arena:room.arena,result:room.result};
}





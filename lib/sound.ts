"use client";
export type Sound = "turn" | "tick" | "pick" | "win" | "gavel";
export function playSound(kind:Sound, enabled:boolean) {
 if(!enabled||typeof window==="undefined"||!window.AudioContext)return;
 try{
  const ctx=new AudioContext();
  const notes={turn:[523,784],tick:[440],pick:[660,880],win:[523,659,784,1047],gavel:[180,95]}[kind];
  notes.forEach((frequency,i)=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+i*.09;
   osc.type=kind==="gavel"?"triangle":"sine";osc.frequency.value=frequency;
   gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.08,start+.012);
   gain.gain.exponentialRampToValueAtTime(.0001,start+.13);
   osc.connect(gain);gain.connect(ctx.destination);osc.start(start);osc.stop(start+.14);
  });
  window.setTimeout(()=>{void ctx.close();},notes.length*100+250);
 }catch{}
}

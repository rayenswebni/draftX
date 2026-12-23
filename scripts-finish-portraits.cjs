const fs=require("node:fs");
const file="lib/portrait-sources.ts";
const text=fs.readFileSync(file,"utf8");
const map=JSON.parse(text.slice(text.indexOf("{",text.indexOf("export const portraits")),text.lastIndexOf("}")+1));
const entries=[["Anime-5","Leviackerman.png","Levi_Ackerman"],["Cartoons-5","Princess_Bubblegum.png","Princess_Bubblegum"],["Video Games-7","JillValentineRemake.png","Jill_Valentine"]];
const headers={"User-Agent":"AuctionArenaPortraitBuilder/1.0 (character game development)"};
async function get(url){let r=await fetch(url,{headers,signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(r.status);return r;}
(async()=>{
 for(const [id,filename,title] of entries){
  try{
   const q=new URL("https://en.wikipedia.org/w/api.php");
   q.search=new URLSearchParams({action:"query",titles:"File:"+filename,prop:"imageinfo",iiprop:"url",iiurlwidth:"600",format:"json"}).toString();
   const j=await (await get(q)).json();const info=Object.values(j.query.pages)[0].imageinfo[0];
   const url=info.thumburl||info.url;const r=await get(url);
   const ext={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/svg+xml":"svg"}[(r.headers.get("content-type")||"").split(";")[0]];
   if(!ext)throw Error("Unexpected image type");
   const name=id.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"."+ext;
   fs.writeFileSync("public/portraits/"+name,Buffer.from(await r.arrayBuffer()));
   map[id]={image:"/portraits/"+name,source:"https://en.wikipedia.org/wiki/"+title,original:url};
   console.log("SAVED",id);
  }catch(e){console.log(id,String(e));}
 }
 fs.writeFileSync(file,"export type PortraitSource={image:string;source:string;original?:string};\nexport const portraits:Record<string,PortraitSource>="+JSON.stringify(map,null,2)+";\n");
 console.log("Total",Object.keys(map).length);
})();

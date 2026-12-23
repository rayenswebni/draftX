const fs=require("node:fs");
const file="lib/portrait-sources.ts";
const text=fs.readFileSync(file,"utf8");
const map=JSON.parse(text.slice(text.indexOf("{",text.indexOf("export const portraits")),text.lastIndexOf("}")+1));
const missing={"Anime-5":["Levi_(Attack_on_Titan)","Levi_Ackerman"],"Cartoons-5":["Princess_Bubblegum","Princess_Bonnibel_Bubblegum"],"Cartoons-9":["Danny_Phantom","Danny_Fenton","Danny_Phantom_(character)"],"Video Games-7":["Jill_Valentine","Jill_Valentine_(Resident_Evil)"]};
const headers={"User-Agent":"AuctionArenaPortraitBuilder/1.0 (character game development)"};
async function get(url){const r=await fetch(url,{headers,signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error(r.status);return r;}
(async()=>{
 for(const [id,titles] of Object.entries(missing)){
  for(const title of titles){
   try{
    const r=await get("https://en.wikipedia.org/api/rest_v1/page/summary/"+encodeURIComponent(title));
    const j=await r.json();if(j.type!=="standard"||!j.thumbnail?.source)continue;
    const image=await get(j.thumbnail.source);
    const ext={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/svg+xml":"svg"}[(image.headers.get("content-type")||"").split(";")[0]];
    if(!ext)continue;
    const name=id.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"."+ext;
    fs.writeFileSync("public/portraits/"+name,Buffer.from(await image.arrayBuffer()));
    map[id]={image:"/portraits/"+name,source:j.content_urls.desktop.page,original:j.thumbnail.source};
    console.log("SAVED",id);break;
   }catch(e){console.log(id,title,String(e));}
  }
 }
 fs.writeFileSync(file,"export type PortraitSource={image:string;source:string;original?:string};\nexport const portraits:Record<string,PortraitSource>="+JSON.stringify(map,null,2)+";\n");
 console.log("Total",Object.keys(map).length);
})();

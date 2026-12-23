const fs=require("node:fs");
const ts=require("typescript");
require.extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {fallback}=require("./lib/characters.ts");
const {portraits}=require("./lib/portrait-sources.ts");
const headers={"User-Agent":"AuctionArenaPortraitBuilder/1.0 (character game development)"};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const output={...portraits};
const pending=fallback.filter(f=>!output[f.id]);
let cursor=0,done=0;
async function get(url){
 let r=await fetch(url,{headers,signal:AbortSignal.timeout(12000)});
 if(r.status===429){await wait(2500);r=await fetch(url,{headers,signal:AbortSignal.timeout(12000)});}
 if(!r.ok)throw Error(r.status);
 return r;
}
async function work(f){
 const title=(f.wikiTitle||f.name).replaceAll(" ","_");
 const r=await get("https://en.wikipedia.org/api/rest_v1/page/summary/"+encodeURIComponent(title));
 const j=await r.json();
 if(j.type!=="standard"||!j.thumbnail?.source||!j.content_urls?.desktop?.page)return;
 const description=(j.description||"").toLowerCase();
 if(f.category==="MMA"?!/mixed martial artist|mma fighter/i.test(description+" "+j.extract?.slice(0,220)):!/fictional|character|superhero|protagonist|villain|video game|anime|manga/i.test(description+" "+j.extract?.slice(0,220)))return;
 if(description.includes("disambiguation")||description.includes("surname")||description.includes("given name"))return;
 const image=await get(j.thumbnail.source);
 const ext={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/svg+xml":"svg","image/gif":"gif"}[(image.headers.get("content-type")||"").split(";")[0]];
 if(!ext)return;
 const bytes=Buffer.from(await image.arrayBuffer());
 if(bytes.length<500||bytes.length>12000000)return;
 const name=f.id.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"."+ext;
 fs.writeFileSync("public/portraits/"+name,bytes);
 output[f.id]={image:"/portraits/"+name,source:j.content_urls.desktop.page,original:j.thumbnail.source};
}
async function worker(){
 while(cursor<pending.length){
  const f=pending[cursor++];
  try{await work(f);}catch{}
  done++;
  if(done%50===0)console.log("Checked",done,"downloaded",Object.keys(output).length);
  await wait(180);
 }
}
(async()=>{
 await Promise.all(Array.from({length:5},worker));
 fs.writeFileSync("lib/portrait-sources.ts","export type PortraitSource={image:string;source:string;original?:string};\nexport const portraits:Record<string,PortraitSource>="+JSON.stringify(output,null,2)+";\n");
 console.log("Total portraits",Object.keys(output).length,"of",fallback.length);
})();


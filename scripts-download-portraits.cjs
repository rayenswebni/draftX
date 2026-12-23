const fs=require("node:fs");
const path=require("node:path");
const groups={
 Anime:["Goku","Naruto_Uzumaki","Sailor_Moon_(character)","Edward_Elric","Monkey_D._Luffy","Levi_Ackerman","Saitama_(One-Punch_Man)","Ichigo_Kurosaki","Tanjiro_Kamado","Mikasa_Ackerman","Satoru_Gojo","Kenshin_Himura"],
 Cartoons:["Aang","Katara_(Avatar:_The_Last_Airbender)","Toph_Beifong","Korra","Finn_the_Human","Princess_Bubblegum","Steven_Universe_(character)","Garnet_(Steven_Universe)","Ben_Tennyson","Danny_Fenton","Raven_(DC_Comics)","Starfire_(Teen_Titans)"],
 Fictional:["Superman","Wonder_Woman","Batman","Spider-Man","Captain_Marvel_(Marvel_Comics)","Black_Panther_(character)","Doctor_Strange","Scarlet_Witch","Neo_(The_Matrix)","Elsa_(Frozen)","Harry_Potter_(character)","Shrek_(character)"],
 "Video Games":["Kirby_(character)","Link_(The_Legend_of_Zelda)","Samus_Aran","Mario","Sonic_the_Hedgehog","Lara_Croft","Kratos_(God_of_War)","Jill_Valentine","Cloud_Strife","Tifa_Lockhart","Princess_Zelda","Mega_Man_(character)"],
 MMA:["Georges_St-Pierre","Amanda_Nunes","Demetrious_Johnson","Valentina_Shevchenko","Anderson_Silva","Jon_Jones","José_Aldo","Khabib_Nurmagomedov","Fedor_Emelianenko","Cris_Cyborg","Daniel_Cormier","Rose_Namajunas"]
};
const dir=path.join(process.cwd(),"public","portraits");
fs.mkdirSync(dir,{recursive:true});
const sourceFile=fs.readFileSync("lib/portrait-sources.ts","utf8");
const known=JSON.parse(sourceFile.slice(sourceFile.indexOf("{",sourceFile.indexOf("export const portraits")),sourceFile.lastIndexOf("}")+1));
const output={};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function get(url){
 const response=await fetch(url,{headers:{"User-Agent":"AuctionArenaPortraitBuilder/1.0 (character game development)"},signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error("HTTP "+response.status);
 return response;
}
async function run(id,title){
 const slug=id.toLowerCase().replace(/[^a-z0-9]+/g,"-");
 const source="https://en.wikipedia.org/wiki/"+encodeURIComponent(title);
 let item=known[id];
 if(item?.image.startsWith("/portraits/")&&fs.existsSync(path.join(process.cwd(),"public",item.image))){output[id]=item;return;}
 if(!item){
  try{
   const r=await get("https://en.wikipedia.org/api/rest_v1/page/summary/"+encodeURIComponent(title));
   const j=await r.json();
   if(j.type==="standard"&&j.thumbnail?.source)item={image:j.thumbnail.source,source};
  }catch{}
 }
 if(!item){console.log("NO WIKI",id,title);return;}
 try{
  const r=await get(item.image);
  const mime=(r.headers.get("content-type")||"").split(";")[0];
  const ext={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/svg+xml":"svg","image/gif":"gif"}[mime];
  if(!ext)throw Error("Unexpected image type "+mime);
  const bytes=Buffer.from(await r.arrayBuffer());
  if(bytes.length<500||bytes.length>12000000)throw Error("Unexpected image size");
  const file=slug+"."+ext;
  fs.writeFileSync(path.join(dir,file),bytes);
  output[id]={image:"/portraits/"+file,source:item.source,original:item.image};
  console.log("SAVED",id,file);
 }catch(e){console.log("DOWNLOAD FAILED",id,String(e));}
}
(async()=>{
 for(const [group,titles] of Object.entries(groups)){
  for(let i=0;i<titles.length;i++){
   await run(group+"-"+i,titles[i]);
   await wait(220);
  }
 }
 fs.writeFileSync("lib/portrait-sources.ts","export type PortraitSource={image:string;source:string;original?:string};\nexport const portraits:Record<string,PortraitSource>="+JSON.stringify(output,null,2)+";\n");
 console.log("Downloaded",Object.keys(output).length,"portraits");
})();


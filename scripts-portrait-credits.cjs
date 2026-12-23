const fs=require("node:fs");
const text=fs.readFileSync("lib/portrait-sources.ts","utf8");
const map=JSON.parse(text.slice(text.indexOf("{",text.indexOf("export const portraits")),text.lastIndexOf("}")+1));
let out="# Portrait credits\n\nImages are sourced from Wikipedia and Wikimedia. Rights vary by file. Consult each file description for authorship, license and permitted reuse. Some character artwork is copyrighted.\n\n";
for(const [id,p] of Object.entries(map)){
 let file=p.source;
 try{
  const url=new URL(p.original);
  const parts=url.pathname.split("/");
  const idx=parts.indexOf("wikipedia");
  const project=parts[idx+1];
  const name=decodeURIComponent(parts[parts.length-(parts[idx+2]==="thumb"?2:1)]);
  file=(project==="commons"?"https://commons.wikimedia.org":"https://en.wikipedia.org")+"/wiki/File:"+encodeURIComponent(name);
 }catch{}
 out+="- "+id+" · [Article]("+p.source+") · [File description]("+file+")\n";
}
fs.writeFileSync("public/portraits/CREDITS.md",out);

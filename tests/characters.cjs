const assert=require("node:assert/strict");
const fs=require("node:fs");
const ts=require("typescript");
require.extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {categories,poolFor}=require("../lib/characters.ts");
const all=new Set();
for(const category of categories){
 const pool=poolFor(category);
 assert.equal(pool.length,category==="Mixed"?500:100,category+" count");
 assert.equal(new Set(pool.map(f=>f.id)).size,pool.length,category+" IDs");
 if(category!=="Mixed"){
  assert.equal(new Set(pool.map(f=>f.name.toLowerCase())).size,100,category+" names");
  for(const f of pool){assert.ok(!all.has(f.id));all.add(f.id);}
 }
}
console.log("Character pool tests passed: 100 per category, 500 mixed.");

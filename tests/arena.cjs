const assert=require("node:assert/strict");
const fs=require("node:fs");
const ts=require("typescript");
require.extensions[".ts"]=(module,filename)=>{
 const source=fs.readFileSync(filename,"utf8");
 module._compile(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
};
const {createArena,defaults,act,settle,cash,botAction}=require("../lib/arena.ts");
const {poolFor}=require("../lib/characters.ts");
const {judge}=require("../lib/judge.ts");
const settings={...defaults,players:4,slots:8,budget:5000,timer:30,extension:10,bidStep:5,opponent:"pass"};
let game=createArena(settings,poolFor("Anime"),1000);
assert.equal(game.teams.length,4);
assert.equal(game.deadline,31000);
game=act(game,5,2000);
assert.equal(game.turn,1);
game=act(game,null,3000);
assert.equal(game.turn,2);
game=act(game,null,4000);
assert.equal(game.turn,3);
game=act(game,null,5000);
assert.equal(game.teams[0].roster.length,1);
assert.equal(cash(game,0),4995);
assert.equal(game.index,1);
let steps=0;
while(game.phase==="auction"&&steps++<5000){
 game=steps%3===0?settle(game,steps*1000):act(game,null,steps*1000);
}
assert.equal(game.phase,"judging");
assert.ok(game.teams.every(t=>t.roster.length===8));
assert.equal(judge(game.teams).scores.length,4);
let bot=createArena({...defaults,players:4},poolFor("Mixed"),0);
for(let i=0;i<2000&&bot.phase==="auction";i++){
 bot=bot.turn===0?act(bot,null,i*100):botAction(bot,i*100);
}
assert.equal(bot.phase,"judging");
console.log("Auction configuration tests passed.");

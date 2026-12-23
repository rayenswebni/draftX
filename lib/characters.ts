import {expandedEntries} from "./character-expansion";
import {portraits} from "./portrait-sources";
export const categories = ["Anime","Cartoons","Fictional","Video Games","MMA","Mixed"] as const;
export type Category = typeof categories[number];
export type Stats = [number,number,number,number,number];
export type Fighter = {id:string;name:string;series:string;category:Category;stats:Stats;image?:string;imageSource?:string;wikiTitle?:string};
const names: Record<Exclude<Category,"Mixed">, [string,string,number][]> = {
 Anime:[["Goku","Dragon Ball",96],["Naruto Uzumaki","Naruto",89],["Sailor Moon","Sailor Moon",90],["Edward Elric","Fullmetal Alchemist",77],["Monkey D. Luffy","One Piece",91],["Levi Ackerman","Attack on Titan",78],["Saitama","One Punch Man",99],["Ichigo Kurosaki","Bleach",88],["Tanjiro Kamado","Demon Slayer",76],["Mikasa Ackerman","Attack on Titan",79],["Gojo Satoru","Jujutsu Kaisen",94],["Kenshin Himura","Rurouni Kenshin",78]],
 Cartoons:[["Aang","Avatar",92],["Katara","Avatar",82],["Toph","Avatar",87],["Korra","The Legend of Korra",89],["Finn","Adventure Time",77],["Princess Bubblegum","Adventure Time",80],["Steven Universe","Steven Universe",86],["Garnet","Steven Universe",88],["Ben Tennyson","Ben 10",94],["Danny Fenton","Danny Phantom",85],["Raven","Teen Titans",91],["Starfire","Teen Titans",87]],
 Fictional:[["Superman","DC Comics",98],["Wonder Woman","DC Comics",93],["Batman","DC Comics",86],["Spider-Man","Marvel",88],["Captain Marvel","Marvel",94],["Black Panther","Marvel",85],["Doctor Strange","Marvel",95],["Wanda Maximoff","Marvel",97],["Neo","The Matrix",91],["Elsa","Frozen",86],["Harry Potter","Wizarding World",79],["Shrek","Shrek",75]],
 "Video Games":[["Kirby","Kirby",95],["Link","The Legend of Zelda",87],["Samus Aran","Metroid",92],["Mario","Super Mario",83],["Sonic","Sonic the Hedgehog",92],["Lara Croft","Tomb Raider",79],["Kratos","God of War",97],["Jill Valentine","Resident Evil",78],["Cloud Strife","Final Fantasy VII",89],["Tifa Lockhart","Final Fantasy VII",84],["Zelda","The Legend of Zelda",88],["Mega Man","Mega Man",85]],
 MMA:[["Georges St-Pierre","Welterweight",91],["Amanda Nunes","Bantamweight",92],["Demetrious Johnson","Flyweight",93],["Valentina Shevchenko","Flyweight",90],["Anderson Silva","Middleweight",90],["Jon Jones","Heavyweight",94],["José Aldo","Featherweight",88],["Khabib Nurmagomedov","Lightweight",92],["Fedor Emelianenko","Heavyweight",89],["Cris Cyborg","Featherweight",89],["Daniel Cormier","Heavyweight",88],["Rose Namajunas","Strawweight",84]]
};
export const statNames = ["Attack","Defense","Speed","Tactics","Ability"] as const;
const normalized=(name:string)=>name.replace(/ \([^)]*\)$/,"").trim();
export const fallback: Fighter[] = Object.entries(names).flatMap(([category,original])=>{
 const list:[string,string,number][]=original.map(x=>[...x]);
 const seen=new Set(list.map(x=>normalized(x[0]).toLowerCase()));
 const titles=new Map<string,string>();
 for(const [title,series] of expandedEntries(category)){
  const name=normalized(title),key=name.toLowerCase();
  if(seen.has(key))continue;
  seen.add(key);titles.set(name,title);
  const hash=[...name].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
  list.push([name,series,65+hash%30]);
  if(list.length===100)break;
 }
 return list.map(([name,series,power],i)=>({
  id:category+"-"+i,name,series,category:category as Category,
  image:portraits[category+"-"+i]?.image,imageSource:portraits[category+"-"+i]?.source,
  wikiTitle:titles.get(name),
  stats:[0,1,2,3,4].map((_,j)=>Math.max(45,Math.min(99,power+((i*7+j*5)%13)-6))) as Stats
 }));
});
export const poolFor = (category:Category) => fallback.filter(f=>category==="Mixed"||f.category===category);
export const score = (f:Fighter) => Math.round(f.stats.reduce((a,b)=>a+b,0)/5);



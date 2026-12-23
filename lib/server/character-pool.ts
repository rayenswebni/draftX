import {poolFor,type Category,type Fighter} from "@/lib/characters";
const cache=new Map<Category,{at:number;data:Fighter[]}>();
export async function loadCharacters(category:Category){
 const hit=cache.get(category);
 if(hit&&Date.now()-hit.at<3600000)return hit.data;
 const data=poolFor(category);
 // Bundled portraits are immediately available. Missing portraits can still be resolved online.
 cache.set(category,{at:Date.now(),data});
 return data;
}

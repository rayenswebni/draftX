import { NextResponse } from "next/server";
import { categories, type Category } from "@/lib/characters";
import { loadCharacters } from "@/lib/server/character-pool";
export const runtime="nodejs";
export async function GET(request:Request){
 const category=new URL(request.url).searchParams.get("category") as Category;
 if(!categories.includes(category))return NextResponse.json({error:"Unknown category"},{status:400});
 return NextResponse.json({characters:await loadCharacters(category)});
}

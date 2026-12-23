"use client";
import {useState} from "react";
import {portraits} from "@/lib/portrait-sources";
import {type Fighter} from "@/lib/characters";
export function Portrait({fighter,mini=false}:{fighter:Fighter;mini?:boolean}){
 const [failed,setFailed]=useState<string>();
 const portrait=portraits[fighter.id];
 const image=portrait?.image??fighter.image;
 const source=portrait?.source??fighter.imageSource;
 const hue=[...fighter.name].reduce((n,c)=>n+c.charCodeAt(0),0)%360;
 return <div className={"portrait "+(mini?"mini":"")} style={{background:`radial-gradient(ellipse at 50% 35%, hsl(${hue} 72% 52%), hsl(${hue} 52% 17%) 75%)`}}>
  <div className="portrait-grid"/>
  <svg className="avatar-art" viewBox="0 0 200 200" aria-hidden="true">
   <circle cx="100" cy="83" r="62" fill="#ffffff19"/>
   <path d="M23 200 Q27 151 70 145 L83 128 H117 L130 145 Q174 151 177 200Z" fill="#201631"/>
   <path d="M62 155 L83 141 100 166 117 141 138 155 120 200 80 200Z" fill="#ffffff30"/>
   <path d="M65 78 Q60 29 101 27 Q146 29 137 82 L127 117 103 137 82 126 67 105Z" fill="#30203b"/>
   <path d="M71 73 Q75 48 104 47 Q132 51 129 81 L123 110 Q112 129 100 130 Q83 127 75 109Z" fill="#e7b6a2"/>
   <path d="M62 80 Q56 36 87 28 L81 19 108 27 130 20 126 32 Q151 44 137 80 L124 63 110 75 104 55 87 73 84 56Z" fill="#30203b"/>
   <path d="M76 83 L93 87 89 93 79 91Z M107 87 L124 82 121 91 110 93Z" fill="#382641"/>
   <path d="M91 111 Q101 116 111 109" stroke="#9e635b" strokeWidth="3" fill="none"/>
  </svg>
  {image&&failed!==image&&<img src={image} alt={fighter.name} onError={()=>setFailed(image)}/>}
  {!mini&&source&&<a className="portrait-credit" href={source} target="_blank" rel="noreferrer">Image source ↗</a>}
  {!mini&&<div className="portrait-tag">{fighter.category}</div>}
 </div>;
}


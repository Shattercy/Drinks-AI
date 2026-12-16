import { useId } from "react";
import type { TasteIntent } from "@/types/drink";

const ink = {
  fresh:["#488617","#e0de2b","#86b240"], bloom:["#b72950","#ffb097","#ed798b"],
  malt:["#803009","#ed9b0f","#e49d25"], rich:["#57172b","#bb5166","#99435a"],
  bitter:["#596e09","#ebbd32","#668d3a"], soft:["#c86d07","#ffc74f","#e8912d"]
};

function Leaf({at,color="#347956"}:{at:string;color?:string}) {
  return <g transform={at}><path fill={color} d="M0 0Q-16-45 36-61Q43-17 0 0"/><path stroke="#fff" opacity=".45" fill="none" d="M0 0 32-55M8-14l-3-18m4 16 20-9M17-30l-1-15m1 15 13-7"/></g>;
}
function Slice({orange=false}:{orange?:boolean}) {
  return <g transform="translate(122 113) rotate(-32) scale(1 .85)">
    <circle r="30" fill={orange?"#de6c17":"#648b15"}/><circle r="27" fill="#fffbd6"/>
    {Array.from({length:10},(_,i)=><g transform={"rotate("+36*i+")"} key={i}>
      <path fill={orange?"#ffa540":"#c6d93c"} d="M1-4V-24Q8-24 13-20L3-3Z"/>
      <path stroke="#fff" opacity=".52" d="m4-19 1 6m4-7-1 4"/>
    </g>)}
  </g>;
}
function Flowers() {
  return <g>
    {["translate(120 54) scale(.8)","translate(141 84) scale(.45)","translate(114 111)","translate(145 128) scale(.56)"].map(t=>
      <g key={t} transform={t}>
        {[0,72,144,216,288].map(r=><path key={r} transform={"rotate("+r+")"} fill="#fff0ed" stroke="#ed93a1" strokeWidth=".65" d="M0 0Q-21-23-4-28L0-24 4-28Q21-23 0 0"/>)}
        <circle r="8" fill="#f39796"/><circle r="4" fill="#ffc049"/>
      </g>)}
  </g>;
}

function Wheat() {
  return <g fill="#e59b24" stroke="#af5b0c" strokeWidth=".8">
    {["translate(120 132) rotate(14)","translate(128 137) rotate(30) scale(.8)","translate(114 132) rotate(-4) scale(.87)"].map(t=>
      <g key={t} transform={t}>
        <path strokeWidth="2" d="M0 0V-98"/>
        {[0,1,2,3,4].map(n=><g key={n} transform={"translate(0 "+(-38-n*11)+")"}>
          <path d="M0 0Q-13-3-10-15Q0-10 0 0Q13-3 10-15Q0-10 0 0M-10-15l-2-10m22 10 2-10"/>
        </g>)}
        <path d="M0-90Q-10-103 0-114Q10-103 0-90"/>
      </g>)}
  </g>;
}

// Decorative flavour cues, never presented as a product photo or ingredient list.
export function FlavorArt({kind}:{kind:TasteIntent}) {
  const key="art"+useId().replace(/:/g,"");
  const [dark,light,accent]=ink[kind];
  const stem=kind==="bloom"||kind==="rich";
  const ale=kind==="malt"||kind==="bitter";
  const glass=stem?"M40 21H105C112 52 124 90 73 97C20 90 32 52 40 21Z":ale?"M32 21H112L99 131Q72 137 45 131Z":"M37 12H106L100 132Q71 138 43 132Z";
  return <svg aria-hidden="true" className="flavor-art" viewBox="0 0 172 156">
    <defs>
      <linearGradient id={key+"l"} x2=".2" y2="1"><stop stopColor={light}/><stop offset="1" stopColor={dark}/></linearGradient>
      <linearGradient id={key+"g"}>
        {["#ffffff22","#ffffffbf","#ffffff14","#ffffff4d","#ffffff03","#ffffff82","#ffffff00"].map((color,i)=><stop key={i} offset={i/6} stopColor={color}/>)}
      </linearGradient>
      <clipPath id={key}><path d={glass}/></clipPath>
    </defs>
    <circle cx="97" cy="80" r="67" fill="#fff" opacity=".29"/>
    <ellipse cx="87" cy="137" rx="78" ry="8" fill={dark} opacity=".15"/>
    {kind==="malt"?<Wheat/>:<><Leaf at="translate(108 105) rotate(-26) scale(1.4)" color="#235d4a"/><Leaf at="translate(108 107) rotate(19) scale(1.1)"/><Leaf at="translate(127 78) rotate(-18) scale(.82)" color="#79a74c"/></>}
    {stem && <g fill="#ffffffab" stroke="#fffcf3" strokeWidth="1.6"><path d="M68 92Q73 128 63 131L46 135H100L80 131Q73 127 77 92"/><ellipse cx="73" cy="135" rx="27" ry="3"/></g>}
    <g clipPath={"url(#"+key+")"}>
      <rect width="124" height="138" fill="#ffffff61"/>
      <rect y={stem?49:31} width="120" height={stem?53:95} fill={"url(#"+key+"l)"}/>
      <ellipse cx="72" cy={stem?49:31} rx="40" ry="5" fill={light}/>
      {!ale && !stem && [0,1,2,3].map(n=><rect key={n} x={44+n%2*26} y={23+Math.floor(n/2)*29} width="25" height="25" rx="6" fill="#ffffff50" stroke="#ffffffb8" strokeWidth="2" transform={"rotate("+(n%2?24:-12)+" 72 50)"}/>)}
      {Array.from({length:28},(_,i)=><circle key={i} cx={40+i*17%62} cy={(stem?53:38)+i*13%(stem?38:80)} r={i%3*.7+.45} fill="#fff" opacity=".65"/>)}
      <rect width="120" height="138" fill={"url(#"+key+"g)"}/>
    </g>
    <path d={glass} fill="none" stroke="#fff" strokeWidth="2.6"/>
    <path d={stem?"M46 29Q34 70 49 79":"M43 26L49 105"} fill="none" stroke="white" strokeLinecap="round" opacity=".84" strokeWidth="3.4"/>
    {ale && <path fill="#fff9df" d="M32 34Q18 13 41 14Q54-1 71 12Q91-2 105 15Q121 15 111 34Q98 43 79 36Q60 41 32 34"/>}
    {kind==="fresh" && <Slice/>}
    {kind==="soft" && <Slice orange/>}
    {kind==="bloom" && <Flowers/>}
    {kind==="rich" && [[111,106],[130,106],[98,122],[119,123],[140,122],[109,136],[131,136]].map(([x,y])=><g key={x} transform={"translate("+x+" "+y+")"}><circle r="11" fill={"url(#"+key+"l)"}/><ellipse cx="-4" cy="-5" rx="4" ry="2" fill="#ffe0f0" opacity=".65"/></g>)}
    {kind==="bitter" && [0,1,2,3].map(i=><g key={i} transform={"translate(121 "+(132-i*12)+") scale("+(i===0?.72:1)+")"}>{[-38,0,38].map(r=><path key={r} transform={"rotate("+r+")"} fill={i%2?"#a4b333":"#7c9827"} stroke="#dbec88" d="M0-12Q-20-4 0 14Q20-4 0-12"/>)}</g>)}
    <path fill={accent} d="M17 51q0 10 9 10-9 0-9 10 0-10-9-10 9 0 9-10M134 5q0 8 7 8-7 0-7 8 0-8-7-8 7 0 7-8"/>
  </svg>;
}

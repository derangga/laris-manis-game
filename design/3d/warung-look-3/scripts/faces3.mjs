import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("@playwright/test");
// 1024 square = 0.5 m of the front of a head, middle of the head at 512,512
const eye=(x,y,o={})=>{const {w=62,h=92,iris="#5b3420",light="#a8693c",lash=0,flip=1}=o;
 return `<g transform="translate(${x} ${y}) scale(${flip} 1)">
 <ellipse rx="${w}" ry="${h}" fill="#fffaf2"/>
 <clipPath id="c${x}"><ellipse rx="${w}" ry="${h}"/></clipPath>
 <g clip-path="url(#c${x})"><ellipse cx="-4" cy="6" rx="${w*0.9}" ry="${h*0.95}" fill="${iris}"/>
 <ellipse cx="-4" cy="${h*0.5}" rx="${w*0.6}" ry="${h*0.42}" fill="${light}"/>
 <ellipse cx="-4" cy="2" rx="${w*0.4}" ry="${h*0.5}" fill="#1f1210"/>
 <rect x="-90" y="${-h-10}" width="180" height="${h*0.42}" fill="#2a1512" opacity=".28"/></g>
 <ellipse cx="${-22*flip}" cy="${-h*0.38}" rx="19" ry="24" fill="#fff"/><circle cx="${22*flip}" cy="${h*0.42}" r="10" fill="#fff" opacity=".9"/>
 <path d="M${-w-4} ${-h*0.35} Q${-w*0.6} ${-h-16} 6 ${-h-10} Q${w*0.8} ${-h-4} ${w+10} ${-h*0.2} Q${w*0.7} ${-h*0.72} 4 ${-h*0.82} Q${-w*0.6} ${-h*0.8} ${-w-4} ${-h*0.35}Z" fill="#2a1714"/>
 ${lash?`<path d="M${w-2} ${-h*0.5} q22 -10 30 -30 q2 26 -18 48z M${w-14} ${-h*0.75} q14 -14 16 -34 q12 26 -4 48z" fill="#2a1714"/>`:""}
 <path d="M${-w*0.5} ${h+4} Q0 ${h+14} ${w*0.55} ${h}" stroke="#7a4630" stroke-width="6" fill="none" stroke-linecap="round" opacity=".55"/></g>`};
const smileEye=(x,y,w=66)=>`<path d="M${x-w} ${y+18} Q${x} ${y-62} ${x+w} ${y+18}" stroke="#2a1714" stroke-width="20" fill="none" stroke-linecap="round"/>`;
const brow=(x,y,flip,c="#3a211a",t=0,s=16)=>`<path d="M${x-60*flip} ${y+t} Q${x} ${y-26} ${x+62*flip} ${y+6}" stroke="${c}" stroke-width="${s}" fill="none" stroke-linecap="round"/>`;
const blush=(y=640)=>`<ellipse cx="262" cy="${y}" rx="62" ry="36" fill="#f0705c" opacity=".38"/><ellipse cx="762" cy="${y}" rx="62" ry="36" fill="#f0705c" opacity=".38"/>`;
const nose=`<path d="M500 606 q14 14 28 0" stroke="#a5613c" stroke-width="11" fill="none" stroke-linecap="round"/>`;
const smile=(y=684,w=52)=>`<path d="M${512-w} ${y} Q512 ${y+46} ${512+w} ${y}" stroke="#7c2f25" stroke-width="13" fill="none" stroke-linecap="round"/>`;
const open=(y=668,w=66)=>`<path d="M${512-w} ${y} Q512 ${y+14} ${512+w} ${y} Q${512+w*0.8} ${y+88} 512 ${y+90} Q${512-w*0.8} ${y+88} ${512-w} ${y}Z" fill="#8c2b26"/><path d="M${512-w*0.55} ${y+62} Q512 ${y+30} ${512+w*0.55} ${y+62} Q512 ${y+104} ${512-w*0.55} ${y+62}Z" fill="#ef7f78"/>`;
const E1=[355,512],E2=[669,512];

const sadMouth=(y=694)=>`<path d="M466 ${y+14} Q488 ${y-22} 512 ${y} T560 ${y-8}" stroke="#7c2f25" stroke-width="13" fill="none" stroke-linecap="round"/>`;
const shut=(x,y,w=62)=>`<path d="M${x-w} ${y+8} Q${x} ${y+52} ${x+w} ${y+8}" stroke="#2a1714" stroke-width="17" fill="none" stroke-linecap="round"/>`;
const sadBrow=(x,y,flip,c,s)=>`<path d="M${x-58*flip} ${y-26} Q${x} ${y-14} ${x+60*flip} ${y+22}" stroke="${c}" stroke-width="${s}" fill="none" stroke-linecap="round"/>`;
const who={
 tala:{e:{lash:1,w:64,h:94},b:["#3a211a",16],by:372}, ibu:{e:{lash:1,w:58,h:84,iris:"#4a2c1d"},b:["#4a2a20",13],by:384},
 bimo:{e:{w:62,h:90,iris:"#3a2417",light:"#7d4a2c"},b:["#2f1c18",21],by:370}, kid:{e:{w:64,h:90,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",20],by:368}, bapak:{e:{w:50,h:68,iris:"#33221a",light:"#6b452e"},b:["#5e5752",24],by:400,m:1}, nenek:{e:{w:46,h:60,iris:"#4a3a33",light:"#8a6a55"},b:["#b9b5b2",16],by:396,n:1},
 // the market
 ojek:{e:{w:58,h:82,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",23],by:388}, koki:{e:{w:62,h:88,iris:"#3a2417",light:"#7d4a2c"},b:["#2f1c18",19],by:374}, tante:{e:{lash:1,w:60,h:84,iris:"#3a2417",light:"#8a5230"},b:["#3a211a",12],by:366,lip:"#d3283a",mole:1},
 kakek:{e:{w:46,h:58,iris:"#3d2f2a",light:"#7a5a46"},b:["#fbf7f0",30],by:410,beard:1}, adik:{e:{lash:1,w:66,h:96,iris:"#3a2417",light:"#8a5230"},b:["#2a1916",15],by:362,freckles:1},
 // the bakery. tache is a thick moustache in that color, grin a wider open mouth when happy
 pos:{e:{w:56,h:76,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",26],by:392,tache:"#2e1c18"}, guru:{e:{lash:1,w:50,h:68,iris:"#3a2417",light:"#7d4a2c"},b:["#3a211a",13],by:376,lip:"#c23a4c"},
 kribo:{e:{w:66,h:94,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",20],by:364,grin:1}, mempelai:{e:{lash:1,w:62,h:90,iris:"#4a2c1d"},b:["#3a211a",11],by:374,lip:"#d3283a",brides:1}, pengantin:{e:{w:56,h:78,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",18],by:384},
 // the minimarket
 satpam:{e:{w:52,h:70,iris:"#33221a",light:"#6b452e"},b:["#241513",30],by:396,tache:"#241513"}, dino:{e:{w:70,h:100,iris:"#3a2417",light:"#8a5230"},b:["#2a1916",15],by:378,freckles:1},
 lari:{e:{lash:1,w:62,h:88,iris:"#3a2417",light:"#8a5230"},b:["#2f1c18",15],by:372}, koper:{e:{w:52,h:72,iris:"#3a2417",light:"#7d4a2c"},b:["#77727c",22],by:392,goatee:"#aaa6b2"}, pantai:{e:{lash:1,w:60,h:84,iris:"#3a2417",light:"#8a5230"},b:["#6b3719",13],by:378,lip:"#d9424a"},
 // the hypermarket. sleepy is heavy lids and a yawn when calm. kembar is both twins
 kupon:{e:{lash:1,w:60,h:86,iris:"#4a2c1d"},b:["#6b3719",15],by:380,lip:"#c8434f"}, kembar:{e:{w:66,h:94,iris:"#3a2417",light:"#8a5230"},b:["#2a1916",17],by:366},
 gamer:{e:{w:60,h:86,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",19],by:376}, kuat:{e:{w:54,h:74,iris:"#33221a",light:"#6b452e"},b:["#2b1a15",34],by:390,stubble:1},
 piyama:{e:{w:56,h:76,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",20],by:366,sleepy:1}};
const whiskers=(m)=>`<path d="M96 560 C150 640 214 664 300 652 C380 640 430 628 512 630 C594 628 644 640 724 652 C810 664 874 640 928 560 L960 1024 H64Z" fill="#f4efe8"/><path d="M512 634 C450 596 372 626 330 690 C392 704 462 694 512 668 C562 694 632 704 694 690 C652 626 574 596 512 634Z" fill="#fffdf8" stroke="#d9d0cc" stroke-width="6"/>`;
const tache=(c)=>`<path d="M512 628 C486 604 432 606 396 650 C368 684 330 690 296 668 C308 726 372 748 430 716 C462 698 490 690 512 694 C534 690 562 698 594 716 C652 748 716 726 728 668 C694 690 656 684 628 650 C592 606 538 604 512 628Z" fill="${c}"/><path d="M490 588 q22 20 44 0" stroke="#8a4c30" stroke-width="13" fill="none" stroke-linecap="round"/>`;
// a heavy lid over the top of an eye, down to `k` of its height: the eye is cut off there, so no skin is painted
const lid=(eye,x,y,w,h,k)=>{const Y=y-h+2*h*k, l=x-w-60, r=x+w+60; return `<clipPath id="clid${x}"><path d="M${l} ${Y} Q${x} ${Y+52} ${r} ${Y} V${y+h+60} H${l}Z"/></clipPath><g clip-path="url(#clid${x})">${eye}</g><path d="M${x-w-4} ${Y+2} Q${x} ${Y+52} ${x+w+4} ${Y+2}" stroke="#2a1714" stroke-width="19" fill="none" stroke-linecap="round"/>`};
const yawn=`<ellipse cx="512" cy="716" rx="40" ry="50" fill="#8c2b26" stroke="#7c2f25" stroke-width="10"/><ellipse cx="512" cy="744" rx="24" ry="17" fill="#ef7f78"/>`;
const stubble=`<path d="M236 660 C262 800 388 868 512 868 S762 800 788 660 C742 704 700 716 660 716 C610 790 414 790 364 716 C324 716 282 704 236 660Z" fill="#3a211a" opacity=".2"/>`;
const face=(p,mood)=>{const o=who[p]; const [c,sw]=o.b; let s="";
 const closed=mood==="blink"||(mood==="happy"&&(o.m||o.n||o.beard));
 s+= mood==="blink"?shut(...E1,o.e.w)+shut(...E2,o.e.w): closed?smileEye(...E1,60)+smileEye(...E2,60): o.sleepy?[E1,E2].map(([x,y],i)=>lid(eye(x,y,{...o.e,flip:i?1:-1}),x,y,o.e.w,o.e.h,mood==="happy"?.2:.46)).join(""): eye(...E1,{...o.e,flip:-1})+eye(...E2,o.e);
 s+= mood==="sad"?sadBrow(350,o.by,-1,c,sw)+sadBrow(674,o.by,1,c,sw):brow(350,o.by-(mood==="happy"?14:0),-1,c,0,sw)+brow(674,o.by-(mood==="happy"?14:0),1,c,0,sw);
 if(o.beard) s+=whiskers();
 if(o.stubble) s+=stubble;
 s+=blush(o.beard?606:636);
 const my=o.m?24:o.beard?44:o.tache?58:o.goatee?-22:0;
 s+= mood==="sad"?sadMouth(696+my): mood==="happy"?open(674+my,o.m||o.tache?52:o.grin?84:64): o.sleepy&&mood==="calm"?yawn: smile(684+my+(o.m?8:0),o.m||o.tache?42:52);
 s+= o.m?`<path d="M512 640 C470 606 400 640 372 694 C430 676 470 690 512 676 C554 690 594 676 652 694 C624 640 554 606 512 640Z" fill="#6d6763"/><path d="M490 596 q22 20 44 0" stroke="#8a4c30" stroke-width="13" fill="none" stroke-linecap="round"/>`:nose;
 if(o.tache) s=s.replace(nose,tache(o.tache));
 if(o.brides) s+=`<path d="M512 300 q18 30 0 52 q-18 -22 0 -52Z" fill="#c9861c"/>`;
 if(o.goatee) s+=`<path d="M416 722 Q452 768 512 746 Q572 768 608 722 Q628 836 512 884 Q396 836 416 722Z" fill="${o.goatee}"/><path d="M466 778 q8 40 30 66 M558 778 q-8 40 -30 66" stroke="#c9c6cf" stroke-width="10" fill="none" stroke-linecap="round"/>`;
 if(o.n) s+=`<path d="M414 660 q-22 30 -6 62 M610 660 q22 30 6 62" stroke="#b0714c" stroke-width="7" fill="none" stroke-linecap="round" opacity=".6"/>`;
 if(o.lip) s=s.replaceAll("#7c2f25",o.lip).replaceAll('stroke-width="13"','stroke-width="19"').replaceAll('fill="#8c2b26"/>',`fill="#8c2b26" stroke="${o.lip}" stroke-width="15" stroke-linejoin="round"/>`);
 if(o.mole) s+=`<circle cx="634" cy="700" r="11" fill="#5a2c20"/>`;
 if(o.freckles) for(const [x,y] of [[222,610],[262,596],[300,612],[724,612],[762,596],[802,610]]) s+=`<circle cx="${x}" cy="${y}" r="8" fill="#a5613c" opacity=".75"/>`;
 return s};
// calm, happy / sad, blink: the picture of a mood is a quarter of the file
const atlas=(p)=>["calm","happy","sad","blink"].map((m,i)=>`<g transform="translate(${(i%2)*1024} ${i<2?0:1024})">${face(p,m).replaceAll('id="c','id="'+m+'c').replaceAll('url(#c','url(#'+m+'c')}</g>`).join("");
const sign=`<rect x="8" y="8" width="1008" height="240" rx="28" fill="#f8e7c0"/><rect x="26" y="26" width="972" height="204" rx="18" fill="none" stroke="#c23a2c" stroke-width="10"/><text x="512" y="172" font-size="132" text-anchor="middle" fill="#b32f24" font-family="G" font-weight="800">Warung Nenek</text>`;
const kaw=()=>{let s=`<rect width="512" height="512" fill="#14716c"/>`;
 for(const [x,y] of [[128,128],[384,128],[128,384],[384,384],[256,256],[0,0],[512,0],[0,512],[512,512],[256,0],[0,256],[512,256],[256,512]]) for(const a of [45,135,225,315]) s+=`<g transform="translate(${x} ${y}) rotate(${a})"><ellipse cx="0" cy="-58" rx="27" ry="50" fill="#f6e3b6"/><ellipse cx="0" cy="-58" rx="7" ry="28" fill="#c98a2c"/></g>`;
 return s};
const batik=()=>{let s=`<rect width="512" height="512" fill="#6d2f1f"/>`;
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=j*128+(i%2)*64,y=i*128+64;for(const dx of [0,-512,512]) s+=`<g transform="translate(${x+dx} ${y})">`+[0,72,144,216,288].map(a=>`<ellipse transform="rotate(${a})" cy="-24" rx="13" ry="20" fill="#eab64a"/>`).join("")+`<circle r="10" fill="#fbeec8"/><path d="M34 34 q24 -4 30 20" stroke="#c98a3a" stroke-width="6" fill="none"/></g>`;}
 return s};
// the market: the names of the other stalls, corn, the numbers on the notes, and the flowered cloth of Tante Rol
const board=(t,c)=>`<rect width="512" height="160" fill="#fff6e2"/><rect x="10" y="10" width="492" height="140" rx="16" fill="none" stroke="${c}" stroke-width="9"/><text x="256" y="117" font-size="112" text-anchor="middle" fill="${c}" font-family="G" font-weight="800">${t}</text>`;
const value=(t,c,d)=>`<rect width="512" height="288" fill="${c}"/><rect x="16" y="16" width="480" height="256" rx="18" fill="none" stroke="#fff8e8" stroke-width="10"/><ellipse cx="256" cy="144" rx="142" ry="106" fill="#fff8e8"/><text x="256" y="202" font-size="164" text-anchor="middle" fill="${d}" font-family="G" font-weight="800">${t}</text>`;
const corn=()=>{let s=`<rect width="256" height="256" fill="#e8a51c"/>`; for(let i=0;i<8;i++)for(let j=0;j<8;j++) s+=`<rect x="${i*32+3}" y="${j*32+3}" width="26" height="26" rx="10" fill="#ffd23f"/><rect x="${i*32+7}" y="${j*32+6}" width="12" height="8" rx="4" fill="#fff0a8"/>`; return s};
const kembang=()=>{let s=`<rect width="512" height="512" fill="#f2857c"/>`;
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=j*128+(i%2)*64,y=i*128+64,k=(i+j)%2?1:.72; for(const dx of [0,-512,512]) s+=`<g transform="translate(${x+dx} ${y}) scale(${k})">`+[0,72,144,216,288].map(a=>`<ellipse transform="rotate(${a})" cy="-26" rx="16" ry="22" fill="#fff6e2"/>`).join("")+`<circle r="12" fill="#ffc53d"/></g>`;}
 return s};
const market_=[["sayur",512,160,board("Sayur","#2f8a43")],["roti",512,160,board("Roti","#c23a6e")],["buah",512,160,board("Buah","#2f6fc4")],["jagung",256,256,corn()],["uang10",512,288,value("10","#a77be0","#4b2a86")],["uang20",512,288,value("20","#5cbf7a","#1b5e36")],["kembang",512,512,kembang()]];
const page_=[...market_,...Object.keys(who).map((n)=>['face-'+n,2048,2048,atlas(n)]),["sign",1024,256,sign],["kawung",512,512,kaw()],["batik",512,512,batik()],
["mi",256,256,`<rect width="256" height="256" fill="#d8392d"/><rect y="18" width="256" height="10" fill="#ffd45a"/><rect y="228" width="256" height="10" fill="#ffd45a"/><text x="128" y="112" font-size="96" text-anchor="middle" fill="#fff8e4" font-family="G" font-weight="800">Mi</text><path d="M40 146 H216 Q210 214 128 214 Q46 214 40 146Z" fill="#2f6fc4"/><path d="M52 146 q12 -30 26 0 q12 -34 26 0 q12 -34 26 0 q12 -34 26 0 q12 -34 26 0 q10 -28 22 0Z" fill="#ffd45a"/>`],
["kecap",512,128,[0,256].map(x=>`<rect x="${x}" width="256" height="128" fill="#ffd45a"/><rect x="${x}" width="256" height="12" fill="#d8392d"/><rect x="${x}" y="116" width="256" height="12" fill="#d8392d"/><text x="${x+128}" y="84" font-size="62" text-anchor="middle" fill="#4a2216" font-family="G" font-weight="800">Kecap</text>`).join("")],
["sabun",256,128,`<rect width="256" height="128" fill="#ff9cc4"/><rect x="10" y="10" width="236" height="108" rx="14" fill="none" stroke="#fff" stroke-width="6"/><text x="128" y="84" font-size="66" text-anchor="middle" fill="#fff" font-family="G" font-weight="800">Sabun</text>`],
["teh",512,128,[0,256].map(x=>`<rect x="${x}" width="256" height="128" fill="#4fae5a"/><circle cx="${x+128}" cy="64" r="46" fill="#fff4d2"/><path d="M${x+100} 86 q0 -50 56 -50 q0 54 -56 50Z" fill="#2f8a43"/>`).join("")],
["kopi",256,256,`<rect width="256" height="256" fill="#2f9a5f"/><rect y="0" width="256" height="34" fill="#227a49"/><ellipse cx="128" cy="140" rx="74" ry="56" fill="#fff4d2"/><ellipse cx="128" cy="140" rx="24" ry="36" fill="#7a4424"/><path d="M128 106 q14 34 0 68" stroke="#fff4d2" stroke-width="6" fill="none"/>`],
["permen",256,256,`<rect width="256" height="256" fill="#ef5b98"/><rect y="0" width="256" height="34" fill="#c93f7b"/><ellipse cx="128" cy="140" rx="74" ry="56" fill="#fff4d2"/><circle cx="128" cy="140" r="30" fill="#ef5b98"/><path d="M98 140 l-34 -22 v44Z M158 140 l34 -22 v44Z" fill="#ef5b98"/>`],
["oyen",1024,1024,`<ellipse cx="350" cy="520" rx="60" ry="78" fill="#2a1a16"/><ellipse cx="674" cy="520" rx="60" ry="78" fill="#2a1a16"/><circle cx="328" cy="490" r="24" fill="#fff"/><circle cx="652" cy="490" r="24" fill="#fff"/><circle cx="372" cy="556" r="11" fill="#fff"/><circle cx="696" cy="556" r="11" fill="#fff"/><ellipse cx="512" cy="700" rx="150" ry="96" fill="#fff4e2"/><path d="M476 636 h72 q-8 40 -36 42 q-28 -2 -36 -42Z" fill="#7a3a2c"/><path d="M512 678 v24 M512 702 q-34 44 -70 10 M512 702 q34 44 70 10" stroke="#7a3a2c" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M512 190 v150 M420 210 q14 60 6 116 M604 210 q-14 60 -6 116 M130 520 l110 24 M130 620 l110 4 M894 520 l-110 24 M894 620 l-110 4" stroke="#d8691f" stroke-width="34" fill="none" stroke-linecap="round"/><ellipse cx="236" cy="650" rx="56" ry="32" fill="#f0705c" opacity=".4"/><ellipse cx="788" cy="650" rx="56" ry="32" fill="#f0705c" opacity=".4"/>`]];
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:2048,height:2048}});
import { readdirSync, readFileSync } from "node:fs";
const F=new URL("../../../fonts/",import.meta.url).pathname; const f=readdirSync(F).find(x=>/\.(woff2|ttf)$/.test(x));
const font=readFileSync(F+f).toString("base64");
const only=process.argv[2]; // one picture: node faces3.mjs face-bimo
for(const [n,w,h,s] of page_.filter(([n])=>!only||n===only)){ await p.setContent(`<style>@font-face{font-family:G;src:url(data:font/woff2;base64,${font});font-weight:100 900}body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`); await p.evaluate(()=>document.fonts.load("800 100px G")); await p.evaluate(()=>document.fonts.ready);
 await p.locator("svg").screenshot({path:new URL(`tex/${n}.png`,import.meta.url).pathname,omitBackground:true}); }
await b.close();

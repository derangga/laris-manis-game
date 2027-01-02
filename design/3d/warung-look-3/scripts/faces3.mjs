import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("@playwright/test");
// 1024 square = 0.5 m of the front of a head, middle of the head at 512,512
// The iris fills the eye and gets lighter below. w and h are half its size, o.flip is -1 for the eye on the left.
const L="#3a211c";
const eye=(x,y,o={})=>{const {iris="#4a281d",light="#c07a3e",lash=0,flip=1}=o, w=(o.w??62)*.83, h=(o.h??92)*.84;
 return `<linearGradient id="cg${x}" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="${iris}"/><stop offset="1" stop-color="${light}"/></linearGradient><g transform="translate(${x} ${y}) scale(${flip} 1)">
 <path d="M${-w-9} ${-h*.35} Q${-w-6} ${h*.72} 0 ${h} Q${w+9} ${h*.72} ${w+11} ${-h*.35}Z" fill="#fffaf4"/><ellipse rx="${w}" ry="${h}" fill="url(#cg${x})"/><ellipse cy="-6" rx="${w*.46}" ry="${h*.5}" fill="#2a1512"/>
 <ellipse cx="${-w*.3*flip}" cy="${-h*.36}" rx="${w*.28}" ry="${h*.24}" fill="#fff"/>
 ${o.boy?`<path d="M${-w-2} ${-h*.62} Q0 ${-h-14} ${w+4} ${-h*.62}" stroke="${L}" stroke-width="11" fill="none" stroke-linecap="round"/></g>`:`<path d="M${-w-10} ${-h*.42} Q${-w*.55} ${-h-13} 2 ${-h-11} Q${w*.8} ${-h-8} ${w+15} ${-h*.36} ${lash?"l20 -8 q-6 26 -26 34":""} Q${w*.7} ${-h*.72} 0 ${-h*.76} Q${-w*.6} ${-h*.74} ${-w-10} ${-h*.42}Z" fill="${L}"/></g>`}`};
const smileEye=(x,y,w=56)=>`<path d="M${x-w} ${y+24} Q${x} ${y-44} ${x+w} ${y+24}" stroke="${L}" stroke-width="17" fill="none" stroke-linecap="round"/>`;
const brow=(x,y,flip,c="#3a211a",t=0,s=16)=>`<path d="M${x-50*flip} ${y+t} Q${x} ${y-20} ${x+52*flip} ${y+7}" stroke="${c}" stroke-width="${s*.8}" fill="none" stroke-linecap="round"/>`;
// a boy: thick brows that are almost level
const boyBrow=(x,y,flip,c,t,s)=>`<path d="M${x-52*flip} ${y} Q${x} ${y-12} ${x+52*flip} ${y+3}" stroke="${c}" stroke-width="${s*.8}" fill="none" stroke-linecap="round"/>`;
const blush=(y=664)=>`<radialGradient id="cb"><stop offset=".2" stop-color="#f2705f" stop-opacity=".5"/><stop offset="1" stop-color="#f2705f" stop-opacity="0"/></radialGradient><ellipse cx="282" cy="${y}" rx="84" ry="54" fill="url(#cb)"/><ellipse cx="742" cy="${y}" rx="84" ry="54" fill="url(#cb)"/>`;
const nose=`<path d="M504 612 q8 7 16 0" stroke="#b56e4e" stroke-width="8" fill="none" stroke-linecap="round"/>`;
const smile=(y=684,w=52)=>`<path d="M${512-w*.68} ${y} Q512 ${y+28} ${512+w*.68} ${y}" stroke="#7c2f25" stroke-width="11" fill="none" stroke-linecap="round"/>`;
const open=(y=668,w=66)=>`<g transform="translate(${512-512*.76} ${y-y*.76}) scale(.76)"><path d="M${512-w} ${y} Q512 ${y+14} ${512+w} ${y} Q${512+w*0.8} ${y+88} 512 ${y+90} Q${512-w*0.8} ${y+88} ${512-w} ${y}Z" fill="#8c2b26"/><path d="M${512-w*0.55} ${y+62} Q512 ${y+30} ${512+w*0.55} ${y+62} Q512 ${y+104} ${512-w*0.55} ${y+62}Z" fill="#ef7f78"/></g>`;
const E1=[368,546],E2=[656,546];

const sadMouth=(y=694)=>`<path d="M480 ${y+10} Q512 ${y-16} 544 ${y+10}" stroke="#7c2f25" stroke-width="11" fill="none" stroke-linecap="round"/>`;
const shut=(x,y,w=62)=>`<path d="M${x-w*.84} ${y+8} Q${x} ${y+46} ${x+w*.84} ${y+8}" stroke="${L}" stroke-width="15" fill="none" stroke-linecap="round"/>`;
const sadBrow=(x,y,flip,c,s)=>`<path d="M${x-50*flip} ${y-22} Q${x} ${y-14} ${x+52*flip} ${y+20}" stroke="${c}" stroke-width="${s*.8}" fill="none" stroke-linecap="round"/>`;
const who={
 tala:{e:{lash:1,w:64,h:94},b:["#3a211a",16],by:372}, ibu:{e:{lash:1,w:58,h:84,iris:"#4a2c1d"},b:["#4a2a20",13],by:384},
 bimo:{boy:1,grin:1,e:{boy:1,w:48,h:60,iris:"#2a1a15",light:"#4a2e22"},b:["#2a1714",38],by:400}, kid:{e:{w:64,h:90,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",20],by:368}, bapak:{e:{w:50,h:68,iris:"#33221a",light:"#6b452e"},b:["#5e5752",24],by:400,m:1}, nenek:{e:{w:46,h:60,iris:"#4a3a33",light:"#8a6a55"},b:["#b9b5b2",16],by:396,n:1},
 // the market
 ojek:{e:{w:58,h:82,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",23],by:388}, koki:{e:{w:62,h:88,iris:"#3a2417",light:"#7d4a2c"},b:["#2f1c18",19],by:374}, tante:{e:{lash:1,w:60,h:84,iris:"#3a2417",light:"#8a5230"},b:["#3a211a",12],by:366,lip:"#d3283a",mole:1},
 kakek:{e:{w:46,h:58,iris:"#3d2f2a",light:"#7a5a46"},b:["#fbf7f0",30],by:410,beard:1}, adik:{e:{lash:1,w:66,h:96,iris:"#3a2417",light:"#8a5230"},b:["#2a1916",15],by:362,freckles:1},
 // the bakery. tache is a thick moustache in that color, grin a wider open mouth when happy
 pos:{e:{w:56,h:76,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",26],by:392,tache:"#2e1c18"}, guru:{glasses:1,e:{lash:1,w:50,h:68,iris:"#3a2417",light:"#7d4a2c"},b:["#3a211a",13],by:376,lip:"#c23a4c"},
 kribo:{e:{w:66,h:94,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",20],by:364,grin:1}, mempelai:{e:{lash:1,w:62,h:90,iris:"#4a2c1d"},b:["#3a211a",11],by:374,lip:"#d3283a",brides:1}, pengantin:{e:{w:56,h:78,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",18],by:384},
 // Mbak Ayu after the wedding, only in the ending: her face of the bakery without the mark on her forehead
 ayu:{e:{lash:1,w:62,h:90,iris:"#4a2c1d"},b:["#3a211a",11],by:374,lip:"#c23a4c"},
 // only in the story of the bakery. old: lines of age, and a moustache with an edge, or white is lost on the skin
 opa:{old:1,e:{w:50,h:64,iris:"#3d2f2a",light:"#7a5a46"},b:["#f4f1ee",30],by:398,tache:"#fdfbf8"},
 // the minimarket
 satpam:{e:{w:52,h:70,iris:"#33221a",light:"#6b452e"},b:["#241513",30],by:396,tache:"#241513"}, dino:{e:{w:70,h:100,iris:"#3a2417",light:"#8a5230"},b:["#2a1916",15],by:378,freckles:1},
 lari:{e:{lash:1,w:62,h:88,iris:"#3a2417",light:"#8a5230"},b:["#2f1c18",15],by:372}, koper:{e:{w:52,h:72,iris:"#3a2417",light:"#7d4a2c"},b:["#77727c",22],by:392,goatee:"#aaa6b2"}, pantai:{e:{lash:1,w:60,h:84,iris:"#3a2417",light:"#8a5230"},b:["#6b3719",13],by:378,lip:"#d9424a"},
 // the hypermarket. sleepy is heavy lids and a yawn when calm. kembar is both twins
 kupon:{e:{lash:1,w:60,h:86,iris:"#4a2c1d"},b:["#6b3719",15],by:380,lip:"#c8434f"}, kembar:{e:{w:66,h:94,iris:"#3a2417",light:"#8a5230"},b:["#2a1916",17],by:366},
 gamer:{e:{w:60,h:86,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",19],by:376}, kuat:{e:{w:54,h:74,iris:"#33221a",light:"#6b452e"},b:["#2b1a15",34],by:390,stubble:1},
 piyama:{e:{w:56,h:76,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",20],by:366,sleepy:1},
 // the branches. tuft is a small goatee in that color, zinc is white sunscreen on the nose and the cheeks
 syal:{e:{lash:1,w:62,h:88,iris:"#3a2417",light:"#8a5230"},b:["#4a2a20",13],by:380}, dalang:{e:{w:52,h:72,iris:"#33221a",light:"#6b452e"},b:["#241513",24],by:390,tuft:"#241513"},
 selancar:{e:{w:56,h:78,iris:"#3a2417",light:"#7d4a2c"},b:["#2f1c18",22],by:388,zinc:1}, konten:{e:{lash:1,w:64,h:92,iris:"#4a2c1d"},b:["#3a211a",12],by:372,lip:"#d9424a"},
 cilik:{e:{w:66,h:92,iris:"#3a2417",light:"#7d4a2c"},b:["#2a1916",18],by:370}};
const whiskers=(m)=>`<path d="M96 560 C150 640 214 664 300 652 C380 640 430 628 512 630 C594 628 644 640 724 652 C810 664 874 640 928 560 L960 1024 H64Z" fill="#f4efe8"/><path d="M512 634 C450 596 372 626 330 690 C392 704 462 694 512 668 C562 694 632 704 694 690 C652 626 574 596 512 634Z" fill="#fffdf8" stroke="#d9d0cc" stroke-width="6"/>`;
const tache=(c,edge="")=>`<path d="M512 628 C486 604 432 606 396 650 C368 684 330 690 296 668 C308 726 372 748 430 716 C462 698 490 690 512 694 C534 690 562 698 594 716 C652 748 716 726 728 668 C694 690 656 684 628 650 C592 606 538 604 512 628Z" fill="${c}" ${edge}/><path d="M490 588 q22 20 44 0" stroke="#8a4c30" stroke-width="13" fill="none" stroke-linecap="round"/>`;
// a heavy lid over the top of an eye, down to `k` of its height: the eye is cut off there, so no skin is painted
const lid=(eye,x,y,w,h,k)=>{const Y=y-h+2*h*k, l=x-w-60, r=x+w+60; return `<clipPath id="clid${x}"><path d="M${l} ${Y} Q${x} ${Y+52} ${r} ${Y} V${y+h+60} H${l}Z"/></clipPath><g clip-path="url(#clid${x})">${eye}</g><path d="M${x-w-4} ${Y+2} Q${x} ${Y+52} ${x+w+4} ${Y+2}" stroke="#2a1714" stroke-width="19" fill="none" stroke-linecap="round"/>`};
const yawn=`<ellipse cx="512" cy="716" rx="40" ry="50" fill="#8c2b26" stroke="#7c2f25" stroke-width="10"/><ellipse cx="512" cy="744" rx="24" ry="17" fill="#ef7f78"/>`;
const stubble=`<path d="M236 660 C262 800 388 868 512 868 S762 800 788 660 C742 704 700 716 660 716 C610 790 414 790 364 716 C324 716 282 704 236 660Z" fill="#3a211a" opacity=".2"/>`;
const face=(p,mood)=>{const o=who[p]; const [c,sw]=o.b; let s="", BY=o.by+(o.n?14:o.glasses?22:46), [e1,e2]=o.n||o.glasses?[[E1[0],514],[E2[0],514]]:[E1,E2];
 const closed=mood==="blink"||(mood==="happy"&&(o.m||o.n||o.beard));
 s+= mood==="blink"?shut(...e1,o.e.w)+shut(...e2,o.e.w): closed?smileEye(...e1)+smileEye(...e2): o.sleepy?[e1,e2].map(([x,y],i)=>lid(eye(x,y,{...o.e,flip:i?1:-1}),x,y,o.e.w,o.e.h,mood==="happy"?.2:.46)).join(""): eye(...e1,{...o.e,flip:-1})+eye(...e2,o.e);
 s+= mood==="sad"?sadBrow(e1[0],BY,-1,c,sw)+sadBrow(e2[0],BY,1,c,sw):(o.boy?boyBrow:brow)(e1[0],BY-(mood==="happy"?14:0),-1,c,0,sw)+(o.boy?boyBrow:brow)(e2[0],BY-(mood==="happy"?14:0),1,c,0,sw);
 if(!o.boy) s+=blush(o.beard?640:664); const eyes=s; s="";
 if(o.stubble) s+=stubble;
 const my=o.m?24:o.beard?44:o.tache?58:o.goatee?-22:0;
 s+= mood==="sad"?sadMouth(696+my): mood==="happy"?open(674+my,o.m||o.tache?52:o.grin?84:64): o.sleepy&&mood==="calm"?yawn: o.boy?open(668,70): smile(684+my+(o.m?8:0),o.m||o.tache?42:52);
 s+= o.m?`<path d="M512 640 C470 606 400 640 372 694 C430 676 470 690 512 676 C554 690 594 676 652 694 C624 640 554 606 512 640Z" fill="#6d6763"/><path d="M490 596 q22 20 44 0" stroke="#8a4c30" stroke-width="13" fill="none" stroke-linecap="round"/>`:nose;
 if(o.tache) s=s.replace(nose,tache(o.tache,o.old?'stroke="#b9aaa6" stroke-width="9" stroke-linejoin="round"':""));
 if(o.tuft) s+=`<path d="M464 784 Q512 764 560 784 Q548 846 512 874 Q476 846 464 784Z" fill="${o.tuft}"/>`;
 if(o.zinc) s=s.replace(nose,`<path d="M472 608 Q478 566 512 566 Q546 566 552 608 Q532 632 512 628 Q492 632 472 608Z" fill="#fffdf8"/><path d="M232 626 L332 654 M792 626 L692 654" stroke="#fffdf8" stroke-width="26" fill="none" stroke-linecap="round"/>`);
 if(o.old) s+=`<path d="M236 520 l-40 -16 M236 556 l-42 8 M788 520 l40 -16 M788 556 l42 8 M430 318 Q512 300 594 318" stroke="#b0714c" stroke-width="9" fill="none" stroke-linecap="round" opacity=".6"/>`;
 if(o.brides) s+=`<path d="M512 300 q18 30 0 52 q-18 -22 0 -52Z" fill="#c9861c"/>`;
 if(o.goatee) s+=`<path d="M416 722 Q452 768 512 746 Q572 768 608 722 Q628 836 512 884 Q396 836 416 722Z" fill="${o.goatee}"/><path d="M466 778 q8 40 30 66 M558 778 q-8 40 -30 66" stroke="#c9c6cf" stroke-width="10" fill="none" stroke-linecap="round"/>`;
 if(o.n) s+=`<path d="M414 660 q-22 30 -6 62 M610 660 q22 30 6 62" stroke="#b0714c" stroke-width="7" fill="none" stroke-linecap="round" opacity=".6"/>`;
 if(o.lip) s=s.replaceAll("#7c2f25",o.lip).replaceAll('stroke-width="11"','stroke-width="16"').replaceAll('fill="#8c2b26"/>',`fill="#8c2b26" stroke="${o.lip}" stroke-width="15" stroke-linejoin="round"/>`);
 if(o.mole) s+=`<circle cx="634" cy="700" r="11" fill="#5a2c20"/>`;
 if(o.freckles) for(const [x,y] of [[222,610],[262,596],[300,612],[724,612],[762,596],[802,610]]) s+=`<circle cx="${x}" cy="${y}" r="8" fill="#a5613c" opacity=".75"/>`;
 const low=o.beard||o.stubble?8:26;
 return (o.beard?whiskers():"")+eyes+`<g transform="translate(0 ${low})">${s}</g>`};
// calm, happy / sad, blink: the picture of a mood is a quarter of the file
const atlas=(p)=>["calm","happy","sad","blink"].map((m,i)=>`<g transform="translate(${(i%2)*1024} ${i<2?0:1024})">${face(p,m).replaceAll('id="c','id="'+m+'c').replaceAll('url(#c','url(#'+m+'c')}</g>`).join("");
const sign=`<rect x="8" y="8" width="1008" height="240" rx="28" fill="#f8e7c0"/><rect x="26" y="26" width="972" height="204" rx="18" fill="none" stroke="#c23a2c" stroke-width="10"/><text x="512" y="172" font-size="132" text-anchor="middle" fill="#b32f24" font-family="G" font-weight="800">Warung Nenek</text>`;
const kaw=()=>{let s=`<rect width="512" height="512" fill="#14716c"/>`;
 for(const [x,y] of [[128,128],[384,128],[128,384],[384,384],[256,256],[0,0],[512,0],[0,512],[512,512],[256,0],[0,256],[512,256],[256,512]]) for(const a of [45,135,225,315]) s+=`<g transform="translate(${x} ${y}) rotate(${a})"><ellipse cx="0" cy="-58" rx="27" ry="50" fill="#f6e3b6"/><ellipse cx="0" cy="-58" rx="7" ry="28" fill="#c98a2c"/></g>`;
 return s};
const batik=()=>{let s=`<rect width="512" height="512" fill="#6d2f1f"/>`;
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=j*128+(i%2)*64,y=i*128+64;for(const dx of [0,-512,512]) s+=`<g transform="translate(${x+dx} ${y})">`+[0,72,144,216,288].map(a=>`<ellipse transform="rotate(${a})" cy="-24" rx="13" ry="20" fill="#eab64a"/>`).join("")+`<circle r="10" fill="#fbeec8"/><path d="M34 34 q24 -4 30 20" stroke="#c98a3a" stroke-width="6" fill="none"/></g>`;}
 return s};
// The sewn borders of the clothes, each on a see-through ground: the color of the cloth shows there. They repeat to the side.
const bloom=(x,y,r,c,k)=>[0,72,144,216,288].map(a=>`<ellipse transform="translate(${x} ${y}) rotate(${a})" cy="${-r}" rx="${r*.62}" ry="${r*.85}" fill="${c}"/>`).join("")+`<circle cx="${x}" cy="${y}" r="${r*.45}" fill="${k}"/>`;
const leaf=(x,y,a,s,c="#6fb35a")=>`<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 0 Q14 -16 0 -40 Q-14 -16 0 0Z" fill="${c}"/>`;
const scallops=(y,n,r,c)=>Array.from({length:n+1},(_,i)=>`<circle cx="${i*256/n}" cy="${y}" r="${r}" fill="${c}"/>`).join("");
const line=(y,h,c)=>`<rect y="${y}" width="256" height="${h}" fill="${c}"/>`;
const sewn_=[["sew-ibu",256,320,scallops(56,4,34,"#ffe9b8")+line(56,264,"#ffe9b8")+scallops(68,4,32,"#7c2f3c")+line(68,252,"#7c2f3c")+bloom(128,168,30,"#ffc94d","#fff3d6")+leaf(78,190,-50,1.2)+leaf(178,190,50,1.2)+bloom(0,150,19,"#ff9db0","#fff3d6")+bloom(256,150,19,"#ff9db0","#fff3d6")+line(244,14,"#ffc94d")+scallops(284,8,8,"#ffe9b8")],
["sew-apron",256,320,line(20,8,"#dd3f33")+`<path d="M0 128 Q64 76 128 128 T256 128" stroke="#5b9d4c" stroke-width="9" fill="none"/>`+leaf(34,106,30,1,"#5b9d4c")+leaf(168,140,30,1,"#5b9d4c")+bloom(64,88,19,"#ef5f6b","#ffd45a")+bloom(192,158,19,"#f5a53b","#fff3d6")+line(208,10,"#dd3f33")+scallops(320,4,46,"#dd3f33")+scallops(320,4,28,"#fff6e2")],
["sew-skirt",256,224,line(140,84,"#dd3f33")+line(126,14,"#ffd45a")+[0,128,256].map(x=>[45,135,225,315].map(a=>`<ellipse transform="translate(${x} 62) rotate(${a})" cy="-32" rx="13" ry="26" fill="#f6e3b6"/>`).join("")).join("")+[64,192].map(x=>bloom(x,62,11,"#ffd45a","#fff")).join("")+scallops(182,8,9,"#fff1d0")],
["sew-nenek",256,192,`<path d="M0 118 Q64 78 128 118 T256 118" stroke="#8fc46a" stroke-width="7" fill="none"/>`+leaf(24,104,40,.9,"#8fc46a")+leaf(152,130,40,.9,"#8fc46a")+bloom(64,92,21,"#ffb7cf","#ffe08a")+bloom(192,134,21,"#fff1cf","#f5a53b")]];
// the market: the names of the other stalls, corn, the numbers on the notes, and the flowered cloth of Tante Rol
const board=(t,c)=>`<rect width="512" height="160" fill="#fff6e2"/><rect x="10" y="10" width="492" height="140" rx="16" fill="none" stroke="${c}" stroke-width="9"/><text x="256" y="117" font-size="112" text-anchor="middle" fill="${c}" font-family="G" font-weight="800">${t}</text>`;
const value=(t,c,d)=>`<rect width="512" height="288" fill="${c}"/><rect x="16" y="16" width="480" height="256" rx="18" fill="none" stroke="#fff8e8" stroke-width="10"/><ellipse cx="256" cy="144" rx="142" ry="106" fill="#fff8e8"/><text x="256" y="202" font-size="164" text-anchor="middle" fill="${d}" font-family="G" font-weight="800">${t}</text>`;
const corn=()=>{let s=`<rect width="256" height="256" fill="#e8a51c"/>`; for(let i=0;i<8;i++)for(let j=0;j<8;j++) s+=`<rect x="${i*32+3}" y="${j*32+3}" width="26" height="26" rx="10" fill="#ffd23f"/><rect x="${i*32+7}" y="${j*32+6}" width="12" height="8" rx="4" fill="#fff0a8"/>`; return s};
const kembang=()=>{let s=`<rect width="512" height="512" fill="#f2857c"/>`;
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=j*128+(i%2)*64,y=i*128+64,k=(i+j)%2?1:.72; for(const dx of [0,-512,512]) s+=`<g transform="translate(${x+dx} ${y}) scale(${k})">`+[0,72,144,216,288].map(a=>`<ellipse transform="rotate(${a})" cy="-26" rx="16" ry="22" fill="#fff6e2"/>`).join("")+`<circle r="12" fill="#ffc53d"/></g>`;}
 return s};
const market_=[["sayur",512,160,board("Sayur","#2f8a43")],["roti",512,160,board("Roti","#c23a6e")],["buah",512,160,board("Buah","#2f6fc4")],["jagung",256,256,corn()],["uang10",512,288,value("10","#a77be0","#4b2a86")],["uang20",512,288,value("20","#5cbf7a","#1b5e36")],["kembang",512,512,kembang()]];
// Oyen: half of his head, half of his body and his tail, as oyen() in scene3.py lays them on. The head has 2560 pixels to a metre, the body 2100
const oyen=(shut)=>{
  const fur="#f7953a",dark="#dc6a1e",cream="#fff3e0",ink="#3b1f1a",K=2560;
  const hx=(x)=>x*K,hy=(z)=>1024-(z+.158)*K,bx=(x)=>470+x*2100,by=(z)=>720-z*2100;
  const e=(cx,cy,rx,ry,fill)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
  const stripe=(x0,y0,cx,cy,x1,y1,w)=>`<path d="M${x0} ${y0-w/2} Q${cx} ${cy-w/2} ${x1} ${y1} Q${cx} ${cy+w/2} ${x0} ${y0+w/2}Z" fill="${dark}" stroke="${dark}" stroke-width="6" stroke-linejoin="round"/>`;
  const line=(x0,z0,cx,cz,x1,z1,w)=>`<path d="M${hx(x0)} ${hy(z0)} Q${hx(cx)} ${hy(cz)} ${hx(x1)} ${hy(z1)}" stroke="${dark}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  const X=hx(.078),Y=hy(-.006);
  // a white stripe between the eyes that widens into the muzzle and the chin
  const head=`<path d="M0 ${hy(.092)} C${hx(.012)} ${hy(.060)} ${hx(.012)} ${hy(.020)} ${hx(.034)} ${hy(-.018)} C${hx(.050)} ${hy(-.040)} ${hx(.072)} ${hy(-.044)} ${hx(.078)} ${hy(-.066)} C${hx(.084)} ${hy(-.095)} ${hx(.060)} ${hy(-.120)} ${hx(.050)} ${hy(-.158)} H0Z" fill="${cream}"/>`
    // inside the ear
    +`<path d="M${hx(.072)} ${hy(.108)} C${hx(.084)} ${hy(.150)} ${hx(.100)} ${hy(.176)} ${hx(.114)} ${hy(.186)} C${hx(.128)} ${hy(.170)} ${hx(.140)} ${hy(.130)} ${hx(.138)} ${hy(.096)} Q${hx(.110)} ${hy(.082)} ${hx(.072)} ${hy(.108)}Z" fill="#ffd9cc"/>`
    // on his cheek, and above his eye
    +line(.122,.000,.146,.004,.168,-.010,22)+line(.104,-.050,.128,-.036,.160,-.050,22)+line(.098,-.080,.118,-.070,.146,-.086,20)
    +line(.024,.126,.032,.100,.030,.070,18)+line(.046,.122,.056,.096,.056,.068,18)+line(.066,.112,.078,.092,.080,.066,16)
    +(shut?`<path d="M${X-80} ${Y} Q${X} ${Y+70} ${X+88} ${Y-6}" stroke="${ink}" stroke-width="22" fill="none" stroke-linecap="round"/>`
    :`<path d="M${X-88} ${Y-22} Q${X-70} ${Y-112} ${X+6} ${Y-112} Q${X+84} ${Y-108} ${X+104} ${Y-52} L${X+80} ${Y-30}Z" fill="${ink}"/>`+e(X,Y,86,104,ink)+e(X,Y+7,77,92,"#d9861a")+e(X,Y+44,62,54,"#ffce4a")+e(X-1,Y+4,57,76,"#1d1416")+e(X-25,Y-38,28,32,"#fff")+e(X+24,Y+44,13,15,"#fff"))
    +`<path d="M0 ${hy(-.024)} H27 Q40 ${hy(-.025)} 30 ${hy(-.034)} Q14 ${hy(-.043)} 0 ${hy(-.043)}Z" fill="#e8647a"/>`
    +`<path d="M0 ${hy(-.041)} V${hy(-.052)} Q10 ${hy(-.066)} 32 ${hy(-.065)} Q56 ${hy(-.063)} 66 ${hy(-.050)}" stroke="#6b3427" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const toe=(x)=>`<path d="M${bx(x)} ${by(.006)} V${by(.024)}" stroke="#c99a86" stroke-width="8" stroke-linecap="round"/>`;
  // the white chest and front leg, and the white back paw
  const body=`<path d="M${bx(0)} ${by(.37)} H${bx(.050)} C${bx(.064)} ${by(.29)} ${bx(.050)} ${by(.24)} ${bx(.052)} ${by(.20)} C${bx(.054)} ${by(.16)} ${bx(.066)} ${by(.13)} ${bx(.0835)} ${by(.120)} V765 H${bx(0)}Z" fill="${cream}"/><path d="M${bx(.080)} 765 V${by(.040)} Q${bx(.116)} ${by(.056)} ${bx(.156)} ${by(.036)} V765Z" fill="${cream}"/>`
    +stripe(870,by(.150),bx(.13),by(.158),bx(.098),by(.146),30)+stripe(870,by(.110),bx(.14),by(.118),bx(.100),by(.106),30)+stripe(870,by(.072),bx(.14),by(.080),bx(.108),by(.068),28)
    +stripe(bx(.094),by(.262),bx(.084),by(.268),bx(.068),by(.256),24)+stripe(bx(.094),by(.222),bx(.082),by(.228),bx(.064),by(.216),24)
    +toe(.034)+toe(.054)+toe(.102)+toe(.122);
  const tail=[.24,.40,.56,.72,.88].map((v)=>`<rect x="890" y="${1024*(1-v)-36}" width="134" height="72" fill="${cream}"/>`).join("");
  return `<rect width="1024" height="1024" fill="${fur}"/><svg x="0" y="0" width="462" height="1024">${head}</svg><svg x="466" y="0" width="414" height="770" viewBox="466 0 414 770">${body}</svg>${tail}`;
};
const page_=[...market_,...sewn_,...Object.keys(who).map((n)=>['face-'+n,2048,2048,atlas(n)]),["sign",1024,256,sign],["kawung",512,512,kaw()],["batik",512,512,batik()],
["mi",256,256,`<rect width="256" height="256" fill="#d8392d"/><rect y="18" width="256" height="10" fill="#ffd45a"/><rect y="228" width="256" height="10" fill="#ffd45a"/><text x="128" y="112" font-size="96" text-anchor="middle" fill="#fff8e4" font-family="G" font-weight="800">Mi</text><path d="M40 146 H216 Q210 214 128 214 Q46 214 40 146Z" fill="#2f6fc4"/><path d="M52 146 q12 -30 26 0 q12 -34 26 0 q12 -34 26 0 q12 -34 26 0 q12 -34 26 0 q10 -28 22 0Z" fill="#ffd45a"/>`],
["kecap",512,128,[0,256].map(x=>`<rect x="${x}" width="256" height="128" fill="#ffd45a"/><rect x="${x}" width="256" height="12" fill="#d8392d"/><rect x="${x}" y="116" width="256" height="12" fill="#d8392d"/><text x="${x+128}" y="84" font-size="62" text-anchor="middle" fill="#4a2216" font-family="G" font-weight="800">Kecap</text>`).join("")],
["sabun",256,128,`<rect width="256" height="128" fill="#ff9cc4"/><rect x="10" y="10" width="236" height="108" rx="14" fill="none" stroke="#fff" stroke-width="6"/><text x="128" y="84" font-size="66" text-anchor="middle" fill="#fff" font-family="G" font-weight="800">Sabun</text>`],
["teh",512,128,[0,256].map(x=>`<rect x="${x}" width="256" height="128" fill="#4fae5a"/><circle cx="${x+128}" cy="64" r="46" fill="#fff4d2"/><path d="M${x+100} 86 q0 -50 56 -50 q0 54 -56 50Z" fill="#2f8a43"/>`).join("")],
["kopi",256,256,`<rect width="256" height="256" fill="#2f9a5f"/><rect y="0" width="256" height="34" fill="#227a49"/><ellipse cx="128" cy="140" rx="74" ry="56" fill="#fff4d2"/><ellipse cx="128" cy="140" rx="24" ry="36" fill="#7a4424"/><path d="M128 106 q14 34 0 68" stroke="#fff4d2" stroke-width="6" fill="none"/>`],
["permen",256,256,`<rect width="256" height="256" fill="#ef5b98"/><rect y="0" width="256" height="34" fill="#c93f7b"/><ellipse cx="128" cy="140" rx="74" ry="56" fill="#fff4d2"/><circle cx="128" cy="140" r="30" fill="#ef5b98"/><path d="M98 140 l-34 -22 v44Z M158 140 l34 -22 v44Z" fill="#ef5b98"/>`],
["oyen",1024,1024,oyen()],["oyen-blink",1024,1024,oyen(true)]];
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:2048,height:2048}});
import { readdirSync, readFileSync } from "node:fs";
const F=new URL("../../../fonts/",import.meta.url).pathname; const f=readdirSync(F).find(x=>/\.(woff2|ttf)$/.test(x));
const font=readFileSync(F+f).toString("base64");
const only=process.argv[2]; // one picture: node faces3.mjs face-bimo
for(const [n,w,h,s] of page_.filter(([n])=>!only||n===only)){ await p.setContent(`<style>@font-face{font-family:G;src:url(data:font/woff2;base64,${font});font-weight:100 900}body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`); await p.evaluate(()=>document.fonts.load("800 100px G")); await p.evaluate(()=>document.fonts.ready);
 await p.locator("svg").first().screenshot({path:new URL(`tex/${n}.png`,import.meta.url).pathname,omitBackground:true}); }
await b.close();

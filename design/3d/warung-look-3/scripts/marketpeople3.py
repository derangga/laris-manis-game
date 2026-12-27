# The five customers of the market. Same head, hands, skeleton and shader as people3.py; run scene3.py first.
CREAM=lambda: toon('cream','#fff1cf')
INK=lambda: toon('ink','#33303f',shade=srgb('#7a72a8'),gloss=.3)
def cover(par,name,mat,out,low,seg=40,rows=10,thick=.018,arc=None):
    "a smooth shell on the head from the top down to low(degrees from the front), for helmets"
    vs=[];fs=[];a0,a1=arc or(0,360); n=seg if not arc else seg+1
    for i in range(rows+1):
        for j in range(n): th=a0+(a1-a0)*j/seg; a=abs((th+180)%360-180); z=1-(1-low(a))*(i/rows)**.9; vs.append(tuple(on_head(th,z,out)))
    for i in range(rows):
        for j in range(seg): a=i*n+j; b=i*n+(j+1)%n; fs.append((a,a+n,b+n,b))
    o=obj(name,(vs,[],fs),mat,parent=par); s=o.modifiers.new('t','SOLIDIFY'); s.thickness=thick; s.offset=-1; return o
def belt(par,name,mat,out,th0,th1,z0,z1,seg=24,thick=.012):
    "a band on the head between two angles and two heights"
    vs=[];fs=[]
    for j in range(seg+1):
        th=th0+(th1-th0)*j/seg
        for z in(z0,(z0+z1)/2,z1): vs.append(tuple(on_head(th,z,out)))
    for j in range(seg):
        for k in(0,1): a=j*3+k; fs.append((a,a+3,a+4,a+1))
    o=obj(name,(vs,[],fs),mat,parent=par); s=o.modifiers.new('t','SOLIDIFY'); s.thickness=thick; s.offset=1; return o
def neck(P,s2): tube('neck',[(0,0,.76),(0,0,.88)],.045,s2,P,n=2)
def ojek(loc,turn):
    P=empty('Ojek',loc,turn,1.06); sk=skin('skin-ojek','#cd8f60','ojek'); s2=skin('skin-ojek-b','#cd8f60')
    org=toon('helmet','#f5832a',shade=srgb('#b8788c'),gloss=.55); oj=toon('jacket','#f5832a',shade=srgb('#b8788c')); nv=toon('jacket-navy','#35507a'); cr=CREAM(); ink=INK(); tr=toon('trousers','#4a4560')
    for s in(-1,1): leg(P,s,s2,shoe=INK(),trouser=tr,x=.08)
    lathe('jk',[(.36,.172,.142),(.385,.178,.148),(.46,.166,.138),(.56,.155,.124),(.66,.152,.114),(.70,.148,.108),(.76,.11,.085),(.80,.06,.055)],oj,parent=P,seg=44)
    lathe('yoke',[(.635,.156,.118),(.70,.152,.112),(.765,.112,.087),(.80,.066,.06)],nv,parent=P,seg=44)
    lathe('hemk',[(.35,.176,.146),(.385,.18,.15)],nv,parent=P,seg=44)
    lathe('stripe',[(.475,.169,.141),(.525,.164,.134)],cr,parent=P,seg=44)
    tube('zip',[(0,-.112,.76),(0,-.128,.62),(0,-.148,.42),(0,-.15,.37)],.0065,ink,P,seg=6,n=10)
    for s in(-1,1): lock('coll',[(s*.012,-.09,.785),(s*.05,-.112,.775),(s*.085,-.095,.80)],.036,oj,P)
    for s in(-1,1): arm(P,(s*.135,0,0),None,None,s2,nv,1.,r=(.068,.062,.056),cuff=oj)
    neck(P,s2); H=headroot(P,(3,0,0)); head(H,sk,False)
    low=lambda a:.40 if a<50 else (.40-(a-50)/26*.98 if a<76 else -.58)
    cover(H,'helmet',org,1.22,low,seg=48)
    # a cream stripe from the forehead over the top to the neck
    vs=[];fs=[]
    for i in range(21):
        f=radians(24+i*(196-24)/20)
        for x in(-.055,0,.055): vs.append((x,-cos(f)*HR[1]*1.245*math.sqrt(1-(x/.29)**2),sin(f)*HR[2]*1.245*math.sqrt(1-(x/.29)**2)))
    for i in range(20):
        for k in(0,1): a=i*3+k; fs.append((a,a+1,a+4,a+3))
    o=obj('stripe2',(vs,[],fs),cr,parent=H); s=o.modifiers.new('t','SOLIDIFY'); s.thickness=.01; s.offset=1
    belt(H,'visor',ink,1.25,-66,66,.40,.58); belt(H,'rimh',ink,1.235,-52,52,.375,.425,thick=.016)
    for s in(-1,1):
        ball('knob',(.022,.036,.036),(s*.284,-.03,.05),ink,H,seg=14)
        tube('strap2',[(s*.236,-.05,-.10),(s*.2,-.10,-.175),(s*.11,-.15,-.228),(0,-.165,-.243)],.0125,ink,H,seg=8,n=12,flatten=.6)
    return P
def koki(loc,turn):
    P=empty('Koki',loc,turn,1.03); sk=skin('skin-koki','#e6ac7e','koki'); s2=skin('skin-koki-b','#e6ac7e'); hair=glossy('hair-dark','#4b2c37','#a9707f'); w=WHITE(); red=red_(); btn=toon('btn-navy','#50587a')
    for s in(-1,1): leg(P,s,s2,shoe=INK(),trouser=toon('trousers','#4a4560'),x=.08)
    lathe('jk',[(.34,.182,.152),(.37,.184,.154),(.46,.170,.142),(.56,.158,.128),(.66,.153,.116),(.70,.148,.108),(.76,.11,.085),(.80,.055,.052)],w,parent=P,seg=44)
    for z in(.67,.59,.51,.43):
        for x in(-.048,.048): y=.114+(.70-z)*.155; ball('btn',.0145,(x,-y*math.sqrt(1-(x/.17)**2),z),btn,P,seg=10)
    tube('flap',[(-.088,-.093,.74),(-.095,-.11,.6),(-.1,-.125,.45),(-.102,-.132,.35)],.0055,toon('fold-w','#c9c3dc'),P,seg=6,n=10)
    for s in(-1,1): arm(P,(s*.135,0,0),None,None,s2,w,1.,r=(.068,.062,.056),cuff=toon('cuff-w','#e3dceb'))
    lathe('scarf',[(.765,.10,.083),(.79,.108,.092),(.815,.09,.078),(.825,.06,.055)],red,parent=P,seg=30)
    ball('knot',(.026,.02,.024),(0,-.102,.765),red,P,seg=12)
    for s in(-1,1): lock('tail2',[(0,-.108,.76),(s*.02,-.125,.72),(s*.045,-.132,.672)],.026,red,P)
    neck(P,s2); H=headroot(P,(2,0,0)); head(H,sk); scalp(H,hair,out=1.04,front=.52,side=-.12,back=-.5)
    for s in(-1,1):
        for k in range(3): lock('sideb',[on_head(s*(78+k*24),.4,1.08),on_head(s*(84+k*24),.05,1.12),on_head(s*(80+k*24),-.34-.07*k,1.09)],.04,hair,H)
    C=empty('toque',(0,.015,.10)); C.parent=H; C.rotation_euler=(radians(-9),0,0)
    lathe('band2',[(0,.245,.236),(.012,.25,.241),(.088,.248,.24),(.096,.24,.232)],w,parent=C,seg=40)
    lathe('puff',[(.085,.236,.228),(.115,.272,.262),(.16,.296,.284),(.205,.285,.273),(.24,.225,.215),(.258,.12,.115),(.262,0,0)],w,parent=C,seg=64,fold=lambda t,h:1+.075*(abs(sin(t*4+.4))-.5)*sin(pi*min(1,h*1.1)))
    return P
def tante(loc,turn):
    P=empty('Tante',loc,turn,1.0); sk=skin('skin-tante','#e9b084','tante'); s2=skin('skin-tante-b','#e9b084'); hair=glossy('hair-dark','#4b2c37','#a9707f'); fl=tex('kembang','kembang.png',(1,1),shade=srgb('#a883b4')); pk=toon('roller','#ee5c9c',shade=srgb('#a878b8')); pl=toon('roller-l','#ffb9d6',shade=srgb('#a878b8')); gold=toon('gold','#f5c542'); cr=CREAM()
    for s in(-1,1): leg(P,s,s2,shoe=pk)
    lathe('dress',[(.15,.215,.185),(.165,.218,.188),(.26,.20,.17),(.38,.178,.148),(.5,.158,.125),(.6,.15,.116),(.70,.145,.106),(.76,.106,.082),(.80,.055,.052)],fl,parent=P,seg=54,fold=lambda t,h:1+.04*(1-h)**1.3*sin(t*10),uv=(4,3.4))
    lathe('hem2',[(.145,.222,.192),(.175,.219,.189)],cr,parent=P,seg=54,fold=lambda t,h:1+.04*sin(t*10))
    for s in(-1,1): tube('v',[(s*.066,-.062,.80),(s*.045,-.112,.735),(0,-.126,.65)],[.022,.018,.01],cr,P,flatten=.35,up=(0,-1,0),seg=8)
    for s in(-1,1): arm(P,(s*.135,0,0),None,None,s2,fl,.96,r=(.07,.07,.06),cuff=cr)
    neck(P,s2); H=headroot(P,(3,0,0)); head(H,sk); scalp(H,hair,out=1.05,front=.44,side=-.2,back=-.55)
    for s in(-1,1):
        lock('front',[on_head(s*3,.9,1.05),on_head(s*22,.68,1.11),on_head(s*44,.42,1.11),on_head(s*66,.08,1.07)],.06,hair,H)
        ball('ering',(.022,.022,.022),(s*.244,-.01,-.10),gold,H,seg=12); ball('ering',(.029,.02,.029),(s*.248,-.012,-.145),gold,H,seg=12)
    def roller(p,d,l=.05,r=.05):
        p=Vector(p); d=Vector(d).normalized(); tube('roller',[p-d*l,p+d*l],r,pk,H,seg=12,n=1)
        for k in(-.45,.45): q=p+d*l*k; tube('rring',[q-d*.007,q+d*.007],r*1.07,pl,H,seg=12,n=1)
    for k in range(6):          # a row over the forehead, from ear to ear, and a second one behind it
        a=radians(12+k*(180-24)/5); roller((cos(a)*.275,-.09+.05*abs(cos(a)),sin(a)*.238+.02),(-sin(a),0,cos(a)))
    for k in range(5):
        a=radians(26+k*(180-52)/4); roller((cos(a)*.255,.075,sin(a)*.25+.02),(-sin(a),0,cos(a)))
    return P
def kakek(loc,turn):
    P=empty('Kakek',loc,turn,1.0); sk=skin('skin-kakek','#bd8056','kakek'); s2=skin('skin-kakek-b','#bd8056'); wh=glossy('hair-white','#e4e0e6','#ffffff'); bd=toon('beard','#f4efe8',shade=srgb('#b3a8c6')); sh=toon('shirt-blue','#5f8fb0'); shd=toon('shirt-blue-d','#4a7492'); cr=CREAM(); red=red_()
    st=WOVEN(); rib=toon('caping-rib','#a8702f')
    for s in(-1,1): leg(P,s,s2,shoe=toon('sandal','#6b3f2c'),trouser=toon('trousers-sand','#a98d6c'),x=.075)
    lathe('shirt',[(.33,.172,.146),(.36,.174,.148),(.48,.162,.138),(.60,.15,.118),(.70,.145,.106),(.76,.106,.083),(.80,.055,.052)],sh,parent=P,seg=44)
    lathe('coll2',[(.775,.082,.07),(.81,.086,.074),(.822,.06,.056)],shd,parent=P,seg=28)
    for s in(-1,1): arm(P,(s*.135,0,0),None,None,s2,sh,.86,r=(.066,.064,.058),cuff=shd)
    # the cloth over his shoulder, with two red lines at its end
    W=lambda pts,w,m,n=16:tube('cloth',pts,w,m,P,seg=10,n=n,flatten=.16,up=(0,-1,.25))
    W([(.075,-.175,.42),(.08,-.165,.54),(.085,-.138,.68),(.087,-.075,.785),(.088,.02,.80)],.056,cr)
    for z,y in((.445,-.1775),(.49,-.1735)): W([(.0765,y,z-.009),(.0768,y,z+.009)],.058,red,1)
    tube('cloth',[(.088,.0,.80),(.088,.08,.77),(.085,.125,.65),(.08,.15,.5)],.056,cr,P,seg=10,n=10,flatten=.16,up=(0,1,.25))
    neck(P,s2); H=headroot(P,(1,0,0)); head(H,sk); scalp(H,wh,out=1.035,front=.60,side=-.1,back=-.5)
    # the beard hangs from the jaw, below the painted mouth
    vs=[];fs=[];n=20;m=8
    for i in range(m+1):
        t=i/m
        for j in range(n+1):
            th=-80+160*j/n; k=max(0,cos(radians(th)*1.06)); z=-.52-.26*k; p=on_head(th,z,1.04); d=.20*k**.55*t+.014*cos(j*pi/2.5)*t; q=1-.34*t*t
            vs.append((p.x*q,p.y*(1-.06*t)-.05*sin(pi*min(1,t*1.1))*k,p.z-d))
    for i in range(m):
        for j in range(n): a=i*(n+1)+j; fs.append((a,a+n+1,a+n+2,a+1))
    o=obj('beard',(vs,[],fs),bd,parent=H); s=o.modifiers.new('t','SOLIDIFY'); s.thickness=.05; s.offset=-1; o.modifiers.new('s','SUBSURF').render_levels=1
    for s in(-1,1): lock('sideb2',[on_head(s*80,.25,1.05),on_head(s*76,-.15,1.10),on_head(s*66,-.62,1.08)],.045,bd,H)
    C=empty('caping',(0,.03,.142)); C.parent=H; C.rotation_euler=(radians(-13),0,0)
    lathe('cone',[(-.012,.335,.335),(0,.352,.352),(.05,.268,.268),(.115,.158,.158),(.175,.06,.06),(.196,.012,.012),(.198,0,0)],st,parent=C,seg=48,uv=(9,14))
    lathe('conein',[(-.006,.332,.332),(.085,.13,.13),(.10,0,0)],rib,parent=C,seg=28)
    tube('crim',[(cos(2*pi*i/24)*.348,sin(2*pi*i/24)*.348,-.004) for i in range(25)],.011,rib,C,seg=6,n=48)
    for k in range(8): a=2*pi*k/8+.39; tube('crib',[(cos(a)*r,sin(a)*r,z) for r,z in((.35,.006),(.268,.057),(.158,.122),(.06,.181),(.0,.2))],.0065,rib,C,seg=5,n=8)
    return P
def adik(loc,turn):
    P=empty('Adik',loc,turn,.90); sk=skin('skin-adik','#d09464','adik'); s2=skin('skin-adik-b','#d09464'); hair=glossy('hair-dark','#4b2c37','#a9707f'); yl=toon('tee-yellow','#ffca3a',shade=srgb('#c48f98')); bl=toon('denim','#2f6fc4'); bd=toon('denim-d','#24559b'); gold=toon('gold','#f5c542'); red=red_()
    for s in(-1,1): leg(P,s,s2,shoe=red,sock=WHITE()); tube('shorts',[(s*.072,0,.43),(s*.078,0,.31),(s*.082,0,.235)],[.095,.092,.092],bl,P,n=6); tube('scuff',[(s*.0815,0,.232),(s*.082,0,.258)],.096,bd,P,n=1)
    lathe('hips',[(.25,.09,.045),(.4,.15,.12),(.46,.148,.118),(.5,.145,.114)],bl,parent=P,cap=True,seg=32)
    torso(P,yl,[(.44,.146,.114),(.54,.138,.108),(.62,.138,.105),(.70,.135,.1),(.76,.105,.08),(.795,.055,.05),(.83,.045,.045)])
    lathe('bib',[(.44,.153,.124),(.54,.146,.118),(.655,.146,.112)],bl,parent=P,arc=(-.86,.86),off=.006,seg=20); o=[k for k in coll(CUR[0]).objects if k.name.startswith('bib')][-1]; s=o.modifiers.new('t','SOLIDIFY'); s.thickness=.01; s.offset=1
    box('pocket2',(.10,.012,.07),(0,-.137,.55),bd,.006,rot=(radians(-4),0,0),parent=P)
    for s in(-1,1):
        tube('strap',[(s*.082,-.108,.64),(s*.085,-.1,.73),(s*.072,-.02,.805),(s*.06,.06,.78),(s*.05,.112,.62),(s*.05,.12,.5)],.0175,bl,P,flatten=.5,seg=8,n=16); ball('btn',.0165,(s*.083,-.122,.645),gold,P,seg=12)
    lathe('collar',[(.785,.072,.064),(.808,.068,.062),(.822,.052,.048)],toon('tee-rib','#dd9a1c'),parent=P,seg=26)
    for s in(-1,1): arm(P,(s*.13,0,0),None,None,s2,yl,.94,r=(.06,.054,.05),cuff=toon('tee-rib','#dd9a1c'))
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk); scalp(H,hair,out=1.05,front=.44,side=-.2,back=-.55)
    for i,(a,b,w,z) in enumerate([(-44,-62,.052,.0),(-27,-38,.055,.23),(-9,-15,.056,.30),(9,15,.056,.30),(27,38,.055,.23),(44,62,.052,.0)]): lock('bang',[on_head(a*.35,.95,1.05),on_head(a*.85,.74,1.13),on_head(b,.45,1.15),on_head(b*1.03,z,1.1)],w,hair,H)
    for s in(-1,1):
        for dx,dy,l,w in((0,0,.30,.072),(.035,.035,.25,.055),(-.02,-.03,.24,.05),(.045,-.02,.22,.045)): lock('pig',[(s*.225,.02,.10),(s*(.315+dx),.02+dy*.6,.075),(s*(.365+dx),.02+dy,-.04),(s*(.345+dx),.015+dy,-.13),(s*(.30+dx*.6),.0+dy,.05-l)],w,hair,H,.8)
        c=Vector((s*.262,-.012,.108)); ball('bow',(.026,.026,.026),c+Vector((0,-.03,0)),red,H,seg=10)
        for k in(-1,1): ball('bow',(.034,.02,.05),c+Vector((s*.012,-.026,k*.055)),red,H,rot=(0,s*k*.35,0),seg=12,shape=lambda q,k=k:(q[0]*(.55+.45*k*q[2]) if True else 0,q[1],q[2]))
    return P
MARKET=dict(Ojek=(ojek,1.06),Koki=(koki,1.03),Tante=(tante,1.0),Kakek=(kakek,1.0),Adik=(adik,.90))

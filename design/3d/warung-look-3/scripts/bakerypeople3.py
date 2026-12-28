# The five customers of the bakery, made as the market's five are. Run scene3.py and marketpeople3.py first.
# A part named pouch... or case... or dinotail... hangs on the hips, so that a leg does not pull it; wrap... goes with the legs.
if '_weigh' not in globals():
    _weigh=weigh
    def weigh(name,head,p):
        if not head and name.startswith(('pouch','case','dinotail')): return {'hips':1}
        if name.startswith('wrap'):     # a short cloth over trousers goes with the legs, or a knee comes through it
            k=1-ss(p[2],.27,.46); l=ss(p[0],-.06,.06); return {'hips':1-k,'thigh.L':k*l,'thigh.R':k*(1-l)}
        return _weigh(name,head,p)
DARK=lambda: glossy('hair-dark','#4b2c37','#a9707f')
GOLD=lambda: toon('gold-shine','#f5c542',gloss=.4)
PEARL=lambda: toon('pearl','#fffaf2',shade=srgb('#b3a8c6'),gloss=.4)
def front(prof,x,z,out=.006):
    "a point on the front of a turned body, `out` in front of it"
    k=next((i for i in range(len(prof)-2) if z<=prof[i+1][0]),len(prof)-2); a,b=prof[k],prof[k+1]; t=min(1,max(0,(z-a[0])/(b[0]-a[0]))); rx=a[1]+(b[1]-a[1])*t; ry=a[2]+(b[2]-a[2])*t
    return Vector((x,-ry*math.sqrt(max(0,1-(x/rx)**2))-out,z))
def beads(name,pts,r,par,mat,count,seg=6):
    "a string of pearls or of jasmine: one tube that swells for each bead, which costs far less than balls"
    return tube(name,pts,lambda t:r*(.45+.65*abs(sin(t*pi*count))**.6),mat,par,seg=seg,n=count*4)
def plate(par,name,mat,points,thick=.008):
    "a flat emblem with a little depth"
    o=obj(name,(points,[],[tuple(range(len(points)))]),mat,parent=par,smooth=False); s=o.modifiers.new('t','SOLIDIFY'); s.thickness=thick; s.offset=0; return o
def star(par,name,mat,c,r,thick=.01):
    return plate(par,name,mat,[(c[0]+sin(i*pi/5)*(r if i%2==0 else r*.46),c[1],c[2]+cos(i*pi/5)*(r if i%2==0 else r*.46)) for i in range(10)],thick)
def open_coat(par,name,mat,prof,gap,uv=None):
    "a jacket that stands open at the front"
    o=lathe(name,prof,mat,parent=par,arc=(gap,2*pi-gap),seg=40,uv=uv); s=o.modifiers.new('t','SOLIDIFY'); s.thickness=.008; s.offset=1; return o
def bun(H,name,c,size,mat,seg=24): return ball(name,size,c,mat,H,seg=seg)
def flatten_top(H,z):
    "hair under a hat stays under it"
    for o in H.children:
        if o.type=='MESH' and o.name.startswith('scalp'):
            for v in o.data.vertices: v.co.z=min(v.co.z,z)
def side_hair(H,mat,low,high=.45,w=.042,n=3):
    for s in(-1,1):
        for k in range(n): lock('sideb',[on_head(s*(80+k*24),high,1.08),on_head(s*(85+k*24),(high+low)/2,1.13),on_head(s*(80+k*24),low-.05*k,1.09)],w,mat,H)
def pos(loc,turn):
    P=empty('Pos',loc,turn,1.06); sk=skin('skin-pos','#c98a5c','pos'); s2=skin('skin-pos-b','#c98a5c'); hair=DARK()
    org=toon('post-orange','#ef8a2f',shade=srgb('#b8788c')); ord_=toon('post-orange-d','#cf6d18',shade=srgb('#b8788c')); nv=toon('post-navy','#35507a'); br=toon('leather','#96602c'); bd=toon('leather-d','#70431f'); w=WHITE(); red=red_(); blk=toon('shoe-black','#3a3f52')
    for s in(-1,1): leg(P,s,s2,shoe=blk,trouser=nv,x=.078)
    B=[(.37,.166,.140),(.46,.160,.134),(.56,.153,.123),(.66,.155,.116),(.70,.152,.110),(.76,.112,.086),(.80,.06,.055)]
    lathe('jk',B,org,parent=P,seg=44); lathe('belt',[(.385,.170,.144),(.42,.168,.142)],blk,parent=P,seg=44); lathe('hips',[(.25,.09,.045),(.375,.160,.134)],nv,parent=P,cap=True,seg=32)
    for s in(-1,1): lock('coll',[(s*.01,-.085,.805),(s*.055,-.115,.788),(s*.09,-.11,.745)],.034,w,P)
    tube('tie',[front(B,0,z,.008) for z in(.785,.73,.64,.55,.50)],[.02,.026,.036,.04,.002],nv,P,seg=8,n=12,flatten=.25,up=(0,-1,0))
    path=[(-.10,-.03,.805),front(B,-.085,.74,.016),front(B,-.01,.64,.016),front(B,.08,.54,.016),(.15,-.11,.46),(.19,-.04,.44)]
    tube('strap',path,.019,br,P,seg=8,n=18,flatten=.45); tube('strap2',[(-.10,-.02,.805),(-.085,.075,.77),(0,.135,.62),(.11,.14,.50),(.19,.04,.44)],.019,br,P,seg=8,n=14,flatten=.45)
    box('pouch',(.095,.15,.135),(.205,-.035,.385),br,.022,parent=P); box('pouch-flap',(.11,.16,.055),(.207,-.035,.445),bd,.016,parent=P)
    box('pouch-letter',(.012,.085,.055),(.26,-.035,.375),w,.004,parent=P); tube('pouch-seal',[(.268,-.072,.398),(.268,-.035,.372),(.268,.002,.398)],.006,red,P,seg=5,n=4)
    for s in(-1,1): arm(P,(s*.135,0,0),None,None,s2,org,.72,r=(.068,.062,.056),cuff=ord_)
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk); scalp(H,hair,out=1.035,front=.52,side=-.12,back=-.5); flatten_top(H,.13); side_hair(H,hair,-.35,.35,.036,2)
    C=empty('cap',(0,.018,.108)); C.parent=H; C.rotation_euler=(radians(-12),0,0)
    lathe('capd',[(0,.248,.240),(.05,.262,.252),(.105,.272,.262),(.15,.235,.226),(.18,.13,.125),(.188,0,0)],nv,parent=C,seg=40)
    lathe('capb',[(-.008,.252,.244),(.045,.266,.256)],org,parent=C,seg=40)
    vs=[];fs=[]
    for i in range(5):
        for j in range(15):
            a=-.95+1.9*j/14; k=i/4; e=.095*k*cos(a*1.4); vs.append((sin(a)*(.248+e*.4),-cos(a)*(.240+e),.004-.035*k*k))
    for i in range(4):
        for j in range(14): a=i*15+j; fs.append((a,a+1,a+16,a+15))
    v=obj('visor',(vs,[],fs),toon('cap-visor','#23222a',gloss=.4),parent=C); s=v.modifiers.new('t','SOLIDIFY'); s.thickness=.016
    box('badge',(.125,.016,.082),(0,-.266,.095),w,.005,rot=(radians(-4),0,0),parent=C)
    tube('badge-v',[(-.055,-.278,.128),(0,-.278,.090),(.055,-.278,.128)],.0085,red,C,seg=5,n=8)
    return P
def guru(loc,turn):
    P=empty('Guru',loc,turn,1.02); sk=skin('skin-guru','#eab48a','guru'); s2=skin('skin-guru-b','#eab48a'); hair=DARK(); w=WHITE(); red=toon('glasses-red','#d8392d',shade=srgb('#8c5f8f'),gloss=.5)
    car=toon('cardigan','#3c8f7c'); card=toon('cardigan-d','#2c7464'); sl=toon('skirt-guru','#8a5a58'); pl=PEARL()
    for s in(-1,1): ball('shoe',(.05,.08,.038),(s*.07,-.06,.036),toon('shoe-guru','#5a3038',gloss=.4),P)
    lathe('skirt',[(.085,.180,.152),(.11,.182,.154),(.22,.168,.142),(.34,.156,.128),(.43,.14,.112),(.48,.132,.102)],sl,parent=P,seg=44,fold=lambda t,h:1+.04*(1-h)*sin(t*12))
    B=[(.45,.138,.108),(.54,.134,.104),(.62,.140,.108),(.70,.136,.102),(.76,.104,.08),(.80,.055,.05)]
    lathe('blouse',B,w,parent=P,seg=40)
    C=[(.37,.168,.142),(.46,.150,.122),(.56,.145,.117),(.64,.152,.120),(.70,.148,.112),(.765,.115,.090),(.798,.068,.062)]
    open_coat(P,'cardi',car,C,.40)
    for s in(-1,1):
        tube('edge',[front(C,s*x,z,.008) for x,z in((.028,.79),(.05,.72),(.058,.64),(.06,.54),(.062,.45),(.066,.375))],.015,card,P,seg=7,n=12,flatten=.5,up=(0,-1,0))
        lock('coll',[(s*.008,-.075,.812),(s*.05,-.11,.79),(s*.082,-.11,.745)],.032,w,P)
    for z in(.62,.54,.46): ball('btn',.014,front(C,.062,z,.018),GOLD(),P,seg=8)
    beads('pearls',[(-.062,-.062,.79),(-.04,-.108,.735),(0,-.124,.71),(.04,-.108,.735),(.062,-.062,.79)],.0145,P,pl,13)
    for s in(-1,1): arm(P,(s*.13,0,0),None,None,s2,car,1.,r=(.062,.056,.05),cuff=card)
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk); scalp(H,hair,out=1.06,front=.56,side=-.42,back=-.62)
    for s in(-1,1):
        lock('fringe',[on_head(-s*8+10,.93,1.06),on_head(s*24,.74,1.13),on_head(s*50,.5,1.13),on_head(s*68,.2,1.1)],.06,hair,H)
        lock('sidehair',[on_head(s*70,.5,1.1),on_head(s*84,.05,1.15),on_head(s*86,-.4,1.14),on_head(s*76,-.78,1.08)],.058,hair,H)
    bun(H,'bun',(0,.045,.315),(.128,.118,.112),hair); lathe('bunring',[(-.012,.085,.082),(.012,.092,.088),(.028,.078,.074)],toon('cardigan','#3c8f7c'),(0,.035,.232),parent=H,seg=24)
    a,b=Vector((-.24,-.02,.25)),Vector((.21,.01,.40)); d=(b-a).normalized()
    tube('pencil',[a,b],.022,toon('pencil','#ffcf3f'),H,seg=6,n=2); tube('tip',[a,a-d*.065],[.022,.002],toon('wood-tip','#f3d2a0'),H,seg=6,n=2); ball('lead',.008,a-d*.06,toon('lead','#33303f'),H,seg=6); tube('rub',[b,b+d*.035],.023,toon('rubber','#ee7f8e'),H,seg=8,n=1)
    for s in(-1,1):
        c=[]
        for i in range(20):
            q=2*pi*i/20; x=s*.086+cos(q)*.070; z=-.022+sin(q)*.066; c.append((x,-.240+abs(x)**2*1.7,z))
        tube('gl',c+[c[0]],.0095,red,H,seg=6,n=32); tube('gs',[(s*.154,-.205,-.004),(s*.222,-.1,.004),(s*.242,.005,-.02)],.008,red,H,seg=5,n=8)
    tube('gbridge',[(-.020,-.240,-.008),(0,-.246,.004),(.020,-.240,-.008)],.008,red,H,seg=5,n=6)
    return P
def puff(par,name,mat,c,R,hole,bottom,lumps=46,deep=.13,seg=44):
    "curls all round the head: a ball of lumps, open where the face is"
    GA=pi*(3-5**.5); L=[]
    for i in range(lumps):
        z=1-2*(i+.5)/lumps; r=math.sqrt(1-z*z); L.append(Vector((r*cos(i*GA),r*sin(i*GA),z)))
    rows=seg*2//3; vs=[];fs=[]
    for i in range(rows+1):
        for j in range(seg):
            a=2*pi*j/seg; t=pi*i/rows; d=Vector((sin(t)*sin(a),-sin(t)*cos(a),cos(t))); k=max(0,max(1-(math.acos(max(-1,min(1,d.dot(q))))/.36)**2 for q in L))
            vs.append(Vector(c)+Vector((d.x*R[0],d.y*R[1],d.z*R[2]))*(1-deep*.5+deep*k**.5))
    for i in range(rows):
        for j in range(seg):
            q=(i*seg+j,(i+1)*seg+j,(i+1)*seg+(j+1)%seg,i*seg+(j+1)%seg); m=sum((vs[k] for k in q),Vector())/4
            if not(m.z<bottom or(m.y<.02 and hole(m))): fs.append(q)
    used=sorted({k for q in fs for k in q}); at={k:i for i,k in enumerate(used)}
    o=obj(name,([tuple(vs[k]) for k in used],[],[tuple(at[k] for k in q) for q in fs]),mat,parent=par); s=o.modifiers.new('t','SOLIDIFY'); s.thickness=.025; s.offset=-1; return o
def kribo(loc,turn):
    P=empty('Kribo',loc,turn,1.03); sk=skin('skin-kribo','#b9784c','kribo'); s2=skin('skin-kribo-b','#b9784c'); hair=glossy('hair-dark','#4b2c37','#a9707f'); w=WHITE()
    bl=toon('tee-sky','#6fb6ee'); bld=toon('tee-sky-d','#4a90d4'); je=toon('jeans','#35507a'); yl=toon('star-yellow','#ffd23f',shade=srgb('#c48f98'))
    for s in(-1,1): leg(P,s,s2,shoe=w,trouser=je,x=.078); ball('sole',(.056,.092,.016),(s*.078,-.028,.012),bld,P,seg=16)
    lathe('hips',[(.25,.09,.045),(.4,.146,.116),(.45,.146,.114)],je,parent=P,cap=True,seg=32)
    B=[(.41,.158,.128),(.46,.150,.120),(.56,.142,.112),(.66,.150,.114),(.70,.146,.108),(.76,.11,.084),(.80,.058,.052)]
    lathe('shirt',B,bl,parent=P,seg=44); lathe('hemb',[(.41,.162,.132),(.435,.160,.130)],bld,parent=P,seg=44)
    lathe('collar',[(.768,.104,.082),(.80,.078,.068),(.815,.056,.05)],w,parent=P,seg=28)
    star(P,'star',yl,front(B,0,.61,.014),.066)
    for s in(-1,1): arm(P,(s*.135,0,0),None,None,s2,bl,.68,r=(.064,.056,.05),cuff=bld)
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk); scalp(H,hair,out=1.03,front=.55,side=-.2,back=-.55)
    puff(H,'afro',hair,(0,.035,.095),(.335,.29,.285),lambda m:(m.x/.212)**2+((m.z+.055)/.205)**2<1,-.15)
    for a,z in((-38,.55),(-20,.63),(0,.66),(20,.63),(38,.55)): ball('curl',.052,on_head(a,z,1.08),hair,H,seg=10)
    return P
def mempelai(loc,turn):
    P=empty('Mempelai',loc,turn,1.02); sk=skin('skin-mempelai','#edb98f','mempelai'); s2=skin('skin-mempelai-b','#edb98f'); hair=DARK(); pl=PEARL(); gold=GOLD()
    kb=toon('kebaya-white','#fff3f6',shade=srgb('#c9a9c4')); kbd=toon('kebaya-rose','#f0c3d4',shade=srgb('#b98fb4')); jm=toon('jasmine','#fffdf4',shade=srgb('#b8c3a8'))
    bat=tex('batik-mempelai','batik.png',(1,1),shade=srgb('#9a84b4')); pink=toon('flower-pink','#ee5c9c',shade=srgb('#a878b8'))
    for s in(-1,1): ball('shoe',(.048,.08,.036),(s*.066,-.07,.034),toon('shoe-gold','#d8a436',gloss=.5),P)
    lathe('kain',[(.065,.148,.124),(.09,.150,.126),(.22,.146,.122),(.34,.150,.124),(.44,.146,.116),(.48,.134,.104)],bat,parent=P,seg=44,uv=(4,4))
    lathe('kain-gold',[(.072,.153,.129),(.10,.153,.129)],gold,parent=P,seg=44)
    tube('kain-fold',[front([(.065,.150,.126),(.48,.146,.118)],x,z,.004) for x,z in((.0,.45),(.012,.3),(.03,.1))],.012,gold,P,seg=6,n=8,flatten=.35,up=(0,-1,0))
    B=[(.39,.176,.150),(.43,.160,.134),(.52,.130,.102),(.62,.138,.106),(.70,.138,.102),(.76,.104,.08),(.80,.055,.05)]
    lathe('kebaya',B,kb,parent=P,seg=44); lathe('hemk',[(.385,.181,.155),(.402,.176,.150)],gold,parent=P,seg=44)
    for s in(-1,1):
        tube('lapel',[(s*.062,-.05,.805),front(B,s*.056,.74,.008),front(B,s*.03,.66,.008),front(B,s*.012,.54,.008),front(B,s*.016,.41,.008)],.017,kbd,P,seg=7,n=14,flatten=.35,up=(0,-1,0))
        tube('gedge',[front(B,s*x,z,.016) for x,z in((.05,.755),(.022,.66),(.005,.58))],.0075,gold,P,seg=5,n=8)
    star(P,'brooch',gold,front(B,0,.565,.022),.036,.014); ball('brooch-c',.012,front(B,0,.565,.032),pink,P,seg=8)
    for s in(-1,1): arm(P,(s*.13,0,0),None,None,s2,kb,.95,r=(.054,.047,.042),cuff=gold)
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk); scalp(H,hair,out=1.05,front=.57,side=-.3,back=-.58)
    for s in(-1,1):
        lock('wing',[on_head(s*2,.9,1.06),on_head(s*30,.72,1.11),on_head(s*55,.5,1.11),on_head(s*74,.12,1.09),on_head(s*86,-.3,1.06)],.048,hair,H)
        ball('ering',(.026,.022,.026),(s*.246,-.012,-.095),gold,H,seg=10); ball('ering',(.034,.024,.042),(s*.25,-.016,-.158),gold,H,seg=10)
    bun(H,'bun',(0,.055,.29),(.135,.115,.105),hair)
    beads('pin-jasmine',[(cos(a)*.128,.035+sin(a)*.108,.238-.016*sin(a)) for a in[2*pi*i/16 for i in range(17)]],.027,H,jm,22)
    band=[on_head(a,.66-.0006*abs(a),1.125) for a in range(-66,67,22)]
    tube('pin-tiara',band,.014,gold,H,seg=6,n=18)
    for a,h in((-40,.065),(-20,.085),(0,.11),(20,.085),(40,.065)):
        p=on_head(a,.66-.0006*abs(a),1.14); q=p+Vector((p.x*.25,-.015,h)); tube('pin-stem',[p,q],.0075,gold,H,seg=5,n=2); star(H,'pin-flower',gold,q+Vector((0,-.006,0)),.046 if a==0 else .036,.016); ball('pin-pearl',.009,q+Vector((0,-.018,0)),pl,H,seg=6)
    # one string of jasmine at the side, down to the shoulder, with a red bud at its end
    st=[(.215,-.03,.18),(.268,-.06,.02),(.262,-.11,-.14),(.232,-.15,-.27),(.205,-.17,-.34)]
    beads('pin-string',st,.022,H,jm,16); ball('pin-bud',(.027,.027,.04),Vector(st[-1])+Vector((-.004,-.004,-.045)),pink,H,seg=10)
    return P
def pengantin(loc,turn):
    P=empty('Pengantin',loc,turn,1.07); sk=skin('skin-pengantin','#c4854f','pengantin'); s2=skin('skin-pengantin-b','#c4854f'); hair=DARK(); gold=GOLD(); pl=toon('jasmine','#fffdf4',shade=srgb('#b8c3a8'))
    bk=toon('beskap','#3b3346',shade=srgb('#8a7cab')); tr=toon('beskap-trousers','#2e2a3c',shade=srgb('#8a7cab')); bat=tex('batik-pengantin','batik.png',(1,1),shade=srgb('#9a84b4')); red=red_(); w=WHITE()
    for s in(-1,1): leg(P,s,s2,shoe=toon('selop','#2b2430',gloss=.6),trouser=tr,x=.078); ball('shoe',(.03,.012,.02),(s*.078,-.112,.055),gold,P,seg=8)
    lathe('wrap',[(.20,.170,.144),(.23,.170,.144),(.33,.164,.138),(.43,.158,.128),(.47,.146,.114)],bat,parent=P,seg=44,uv=(4,4))
    lathe('wrap-gold',[(.198,.175,.149),(.225,.175,.149)],gold,parent=P,seg=44)
    B=[(.41,.178,.150),(.45,.170,.140),(.56,.156,.124),(.66,.160,.118),(.71,.156,.112),(.765,.116,.088),(.805,.064,.058)]
    lathe('beskap',B,bk,parent=P,seg=44); lathe('hemg',[(.407,.183,.155),(.428,.180,.152)],gold,parent=P,seg=44)
    lathe('collg',[(.785,.075,.066),(.83,.062,.056)],bk,parent=P,seg=28); lathe('collg2',[(.825,.066,.06),(.84,.064,.058)],gold,parent=P,seg=28)
    plate(P,'shirt',w,[tuple(front(B,x,z,.01)) for x,z in((0,.66),(.036,.73),(.042,.775),(0,.79),(-.042,.775),(-.036,.73))])
    tube('gedge',[front(B,0,z,.014) for z in(.66,.57,.50,.43)],.0095,gold,P,seg=6,n=10)
    for z in(.60,.52,.45): ball('btn',.015,front(B,.028,z,.016),gold,P,seg=8)
    for s in(-1,1):
        path=[(s*.072,-.05,.815),front(B,s*.096,.73,.022),front(B,s*.098,.63,.026),front(B,s*.06,.54,.03),front(B,0,.50,.034)]
        beads('melati',path,.027,P,pl,12)
        tube('sleeve-gold',[front(B,s*.06,.78,.006),front(B,s*.036,.71,.012),front(B,0,.66,.018)],.008,gold,P,seg=5,n=8)
    ball('rose',(.034,.026,.034),front(B,0,.485,.05),red,P,seg=10); beads('melati2',[front(B,0,.47,.045),front(B,0,.40,.05),(0,-.175,.36)],.017,P,pl,7)
    for s in(-1,1): arm(P,(s*.14,0,0),None,None,s2,bk,1.,r=(.07,.064,.056),cuff=gold)
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk); scalp(H,hair,out=1.03,front=.5,side=-.12,back=-.48); flatten_top(H,.14); side_hair(H,hair,-.3,.3,.032,2)
    # the kuluk: a tall cap with a flat top and a gold band, which no other man wears
    C=empty('kuluk',(0,.012,.105)); C.parent=H; C.rotation_euler=(radians(-7),0,0)
    lathe('cap',[(0,.245,.236),(.05,.242,.232),(.15,.218,.210),(.215,.192,.184),(.235,.150,.144),(.24,0,0)],bat,parent=C,seg=40,uv=(5,4))
    lathe('capg',[(-.006,.250,.241),(.036,.251,.241)],gold,parent=C,seg=40); lathe('capg2',[(.19,.208,.200),(.215,.199,.191)],gold,parent=C,seg=40)
    plate(C,'jewel',gold,[(0,-.262,.195),(.048,-.258,.105),(0,-.256,.025),(-.048,-.258,.105)],.016); ball('jewel-red',.018,(0,-.272,.108),red,C,seg=8)
    lock('plume',[(0,-.245,.18),(0,-.24,.27),(0,-.20,.345),(0,-.13,.375)],.042,w,C,.5)
    return P
BAKERY=dict(Pos=(pos,1.06),Guru=(guru,1.02),Kribo=(kribo,1.03),Mempelai=(mempelai,1.02),Pengantin=(pengantin,1.07))
def opa(loc,turn):
    "Opa Roti, the baker who retires. Only the story has him, so he is not in BAKERY and in no model. A low cap: Mas Koki's hat is high"
    P=empty('Opa',loc,turn,1.02); sk=skin('skin-opa','#e9ab80','opa'); s2=skin('skin-opa-b','#e9ab80'); wh=glossy('hair-white','#e4e0e6','#ffffff'); w=WHITE()
    pk=toon('opa-pink','#e8619c',shade=srgb('#a8609c')); cr=toon('opa-cream','#fff6e2',shade=srgb('#bda9cb')); sh=toon('opa-shirt','#7fa9c9'); shd=toon('opa-shirt-d','#5c87ab')
    for s in(-1,1): leg(P,s,s2,shoe=toon('shoe-opa','#6b3f2c',gloss=.4),trouser=toon('trousers-opa','#7a5c4a'),x=.08)
    B=[(.34,.176,.148),(.37,.178,.150),(.46,.166,.140),(.56,.156,.128),(.66,.152,.116),(.70,.147,.108),(.76,.108,.084),(.80,.055,.052)]
    lathe('jk',B,sh,parent=P,seg=44)
    # the apron, in stripes: each is its own strip of cloth, the skirt under the belt and the bib over it
    def stripes(prof,half,n):
        for i in range(n): lathe('apron',prof,pk if i%2==0 else cr,parent=P,arc=(-half+2*half*i/n,-half+2*half*(i+1)/n),off=.014,seg=3)
    stripes([(.27,.196,.168),(.37,.182,.154),(.49,.164,.138)],1.15,9); stripes([(.49,.164,.138),(.58,.156,.128),(.67,.153,.116)],.72,5)
    lathe('band',[(.475,.169,.143),(.51,.166,.140)],pk,parent=P,off=.018,seg=40)
    for s in(-1,1): tube('strap',[front(B,s*.09,.66,.022),front(B,s*.085,.75,.018),(s*.06,-.02,.815),(s*.05,.06,.775)],.014,pk,P,flatten=.5,seg=8,n=10)
    for s in(-1,1): lock('coll',[(s*.012,-.085,.80),(s*.05,-.11,.782),(s*.085,-.1,.755)],.03,w,P)
    for s in(-1,1): arm(P,(s*.135,0,0),None,None,s2,sh,.9,r=(.068,.062,.056),cuff=shd)
    neck(P,s2); H=headroot(P,(4,0,0)); head(H,sk); scalp(H,wh,out=1.035,front=.66,side=-.05,back=-.5); flatten_top(H,.13)
    for s in(-1,1):
        for k in range(3): lock('sideb',[on_head(s*(74+k*24),.45,1.08),on_head(s*(82+k*24),.08,1.14),on_head(s*(78+k*24),-.30-.07*k,1.1)],.046,wh,H)
    C=empty('bakercap',(0,.012,.105)); C.parent=H; C.rotation_euler=(radians(-9),0,0)
    lathe('band2',[(0,.247,.238),(.008,.252,.243),(.052,.25,.241),(.06,.24,.232)],pk,parent=C,seg=48)
    lathe('top',[(.055,.24,.232),(.085,.268,.258),(.118,.258,.248),(.14,.19,.182),(.148,.0,.0)],w,parent=C,seg=48,fold=lambda t,h:1+.02*(abs(sin(t*6))-.5))
    return P

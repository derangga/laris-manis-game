# The five customers of the hypermarket. Run scene3.py, marketpeople3.py, bakerypeople3.py and minimarketpeople3.py first.
# Si Kembar are one customer and two bodies, Kembar and Kembar_2, with one face picture between them.
def kupon(loc,turn):
    P=empty('Kupon',loc,turn,1.02); sk=skin('skin-kupon','#f0bb90','kupon'); s2=skin('skin-kupon-b','#f0bb90'); w=WHITE(); gold=GOLD()
    bl=toon('blouse-purple','#8a63b8',shade=srgb('#8478b8')); bld=toon('blouse-purple-d','#6f4a9c',shade=srgb('#8478b8')); sk_=toon('skirt-plum','#553f70',shade=srgb('#8478b8')); yl=toon('tee-yellow','#ffca3a',shade=srgb('#c48f98'))
    sc=toon('scarf-yellow','#f4b92e',shade=srgb('#c48f98')); scd=toon('scarf-yellow-d','#d1930f',shade=srgb('#b8788c')); dot=CREAM(); hb=toon('rambut','#8a4b2a',shade=srgb('#8c6a98'),gloss=.25)
    for s in(-1,1): leg(P,s,s2,shoe=toon('shoe-guru','#5a3038',gloss=.4),x=.072)
    lathe('skirt',[(.20,.190,.160),(.23,.192,.162),(.33,.168,.142),(.43,.146,.118),(.48,.134,.104)],sk_,parent=P,seg=44,fold=lambda t,h:1+.04*(1-h)*sin(t*12))
    B=[(.43,.156,.128),(.47,.146,.116),(.56,.140,.112),(.66,.150,.118),(.70,.146,.110),(.76,.108,.084),(.80,.056,.05)]
    lathe('blouse',B,bl,parent=P,seg=44); lathe('hemb',[(.43,.161,.133),(.455,.156,.127)],bld,parent=P,seg=44)
    for s in(-1,1): lock('coll',[(s*.008,-.08,.81),(s*.062,-.12,.79),(s*.115,-.105,.74)],.05,w,P)
    for z in(.66,.58,.50): ball('btn',.016,front(B,0,z,.01),yl,P,seg=8)
    for s in(-1,1): arm(P,(s*.13,0,0),None,None,s2,bl,.66,r=(.066,.06,.054),cuff=bld)
    # the coupons, fanned out in the hand that does not pay. A part named palm goes with that hand alone
    green=toon('coupon-green','#2f9460'); red=red_(); blue=toon('coupon-blue','#2a62b8')
    for i,(a,m) in enumerate(((32,green),(3,red),(-26,blue))):      # degrees out from the body
        C=empty('fan',(-.345,-.040-i*.017,.452),0,1.16); C.parent=P; C.rotation_euler=(0,radians(-a),radians(-18))     # turned a little, to be seen on the counter too
        plate(C,'palm',m,[(-.040,0,-.01),(.040,0,-.01),(.040,0,.185),(-.040,0,.185)],.006)
        for x in(-.025,0,.025): tube('palm',[(x-.008,-.005,.050),(x+.008,-.005,.050)],.0055,w,C,seg=4,n=1)
        star(C,'palm',w,(0,-.0095,.128),.034,.004)     # one plain shape: figures do not survive the lowering
    neck(P,s2); H=headroot(P,(3,0,0)); head(H,sk); scalp(H,hb,out=1.035,front=.50,side=-.28,back=-.55)
    # curls under the edge of the scarf, and at the temples
    for th,z,r in((-54,.55,.047),(-33,.64,.050),(-11,.68,.050),(12,.68,.050),(34,.63,.048),(55,.53,.045)): ball('curl',(r,r*.62,r*.9),on_head(th,z,1.07),hb,H,seg=12)
    for s in(-1,1):
        lock('sidecurl',[on_head(s*68,.45,1.08),on_head(s*76,.1,1.12),on_head(s*72,-.16,1.11)],.036,hb,H)
        ball('ering',(.03,.024,.03),(s*.247,-.025,-.105),gold,H,seg=10)
    low=lambda a:.70 if a<50 else (.70-(a-50)/55*.68 if a<105 else max(-.30,.02-(a-105)/60*.32))
    cover(H,'scarf',sc,1.15,low,seg=48)
    tube('scarfrim',[on_head(a,low(abs(a)),1.155) for a in range(-90,91,10)],.017,scd,H,seg=8,n=36)
    for th,z in((-62,.62),(-28,.82),(8,.84),(42,.80),(68,.56),(-5,.96),(100,.45),(-100,.45),(140,.25),(-140,.25),(180,.6)): ball('dot',.021,on_head(th,z,1.158),dot,H,seg=8)
    # the bow on top
    for s in(-1,1):
        tube('bow',[(0,-.03,.285),(s*.07,-.04,.345),(s*.15,-.04,.385),(s*.195,-.035,.36)],[.022,.062,.058,.004],sc,H,seg=10,n=10,flatten=.45,up=(0,1,0))
        ball('dot',.016,(s*.12,-.072,.368),dot,H,seg=8)
    ball('knot',(.052,.045,.042),(0,-.035,.29),scd,H,seg=14)
    return P
def twin(name,loc,turn,girl):
    P=empty(name,loc,turn,.91); sk=skin('skin-kembar','#d99a68','kembar'); s2=skin('skin-kembar-b','#d99a68'); hair=glossy('hair-dark','#4b2c37','#a9707f'); w=WHITE()
    bl=toon('twin-blue','#3f6fb0'); yl=toon('tee-yellow','#ffca3a',shade=srgb('#c48f98')); navy=toon('navy','#294a86'); pink=toon('flower-pink','#ee5c9c',shade=srgb('#a878b8'))
    shirt,band=(yl,bl) if girl else (bl,yl)
    for s in(-1,1):
        leg(P,s,s2,shoe=pink if girl else red_(),sock=w,x=.072)
        if not girl: tube('shorts',[(s*.07,0,.42),(s*.078,0,.27)],[.088,.09],navy,P,n=4)
    if girl: lathe('skirt',[(.28,.19,.162),(.31,.188,.160),(.39,.166,.138),(.445,.158,.128),(.475,.148,.118)],navy,parent=P,seg=48,fold=lambda t,h:1+.05*(1-h)*sin(t*12))
    else: lathe('hips',[(.25,.09,.045),(.4,.142,.112),(.45,.14,.11)],navy,parent=P,cap=True,seg=32)
    B=[(.42,.148,.118),(.46,.146,.116),(.56,.136,.108),(.66,.142,.108),(.72,.128,.096),(.77,.09,.074),(.80,.052,.05)]
    lathe('shirt',B,shirt,parent=P,seg=44)     # its stripes are cut into it later, by lighten_children
    lathe('collar',[(.772,.094,.078),(.80,.072,.064),(.815,.054,.05)],CREAM(),parent=P,seg=28)
    for s in(-1,1):
        arm(P,(s*.13,0,0),None,None,s2,shirt,.62,r=(.064,.058,.052))
        sh,el,wr=REST(s); d=(el-sh).normalized(); p=sh.lerp(el,.62); tube('sleeve',[p-d*.024,p+d*.014],.078,band,P,n=2)
    neck(P,s2); H=headroot(P,(0,0,4 if girl else -4)); head(H,sk); scalp(H,hair,out=1.045,front=.5,side=-.2 if girl else -.12,back=-.55)
    if girl:
        for a,b,wd,z in [(-44,-58,.05,.14),(-24,-34,.055,.30),(-5,-14,.055,.38),(16,8,.05,.44),(36,42,.05,.36),(54,62,.046,.12)]:
            lock('bang',[on_head(a*.5,.93,1.05),on_head(a*.85,.74,1.13),on_head(b,.52,1.14),on_head(b*1.04,z,1.09)],wd,hair,H)
        for s in(-1,1):
            lock('sidelock',[on_head(s*72,.45,1.09),on_head(s*82,.05,1.13),on_head(s*76,-.34,1.10)],.036,hair,H)
            c=Vector((s*.172,.015,.232)); ball('bun',(.092,.088,.09),c+Vector((s*.02,0,.035)),hair,H,seg=20)
            tube('band',[c+Vector((s*(-.018+.040*sin(t)),cos(t)*.070,.012-.040*sin(t)*.9)) for t in[2*pi*i/16 for i in range(17)]],.017,pink,H,seg=6,n=24)
    else:
        for a,b,wd,z in [(-46,-58,.044,.12),(-28,-34,.048,.34),(-10,-14,.05,.44),(10,8,.05,.42),(28,34,.048,.36),(48,60,.044,.12)]:
            lock('bang',[on_head(a*.5,.93,1.04),on_head(a*.85,.76,1.11),on_head(b,.55,1.12),on_head(b*1.04,z,1.08)],wd,hair,H)
        for s in(-1,1):
            for k in range(3): lock('sideb',[on_head(s*(80+k*24),.42,1.08),on_head(s*(86+k*24),.05,1.12),on_head(s*(80+k*24),-.3-.07*k,1.09)],.04,hair,H)
        # the little tuft that stands up
        tube('quiff',[(.0,-.03,.235),(-.035,-.045,.325),(.0,-.055,.385),(.06,-.055,.375)],[.055,.048,.03,.003],hair,H,seg=10,n=12,flatten=.6,up=(0,1,0))
    return P
def kembar(loc,turn): return twin('Kembar',loc,turn,False)
def kembar_2(loc,turn): return twin('Kembar_2',loc,turn,True)
def gamer(loc,turn):
    P=empty('Gamer',loc,turn,1.04); sk=skin('skin-gamer','#d99a68','gamer'); s2=skin('skin-gamer-b','#d99a68'); hair=DARK(); w=WHITE(); red=red_()
    hd=toon('hoodie','#4a4766',shade=srgb('#8478b8')); hdd=toon('hoodie-d','#35324c',shade=srgb('#8478b8')); cy=toon('lari','#16a3b4'); yl=toon('tee-yellow','#ffca3a',shade=srgb('#c48f98'))
    ink=toon('ink','#33303f',shade=srgb('#7a72a8'),gloss=.3); band=toon('headset-band','#4a4857',gloss=.5); ph=toon('headset-red','#d8392d',shade=srgb('#8c5f8f'),gloss=.5); je=toon('jeans','#35507a')
    for s in(-1,1): leg(P,s,s2,shoe=w,trouser=je,x=.078); ball('sole',(.056,.092,.016),(s*.078,-.028,.012),red,P,seg=14)
    lathe('hips',[(.25,.09,.045),(.4,.146,.116),(.45,.146,.114)],je,parent=P,cap=True,seg=32)
    B=[(.39,.174,.146),(.43,.170,.142),(.52,.160,.132),(.63,.162,.126),(.70,.156,.116),(.76,.116,.090),(.80,.060,.055)]
    lathe('hoodie',B,hd,parent=P,seg=44); lathe('hemb',[(.385,.178,.150),(.425,.175,.147)],hdd,parent=P,seg=44)
    # the hood lies round the neck and down the back
    lathe('collar',[(.735,.135,.105),(.775,.128,.102),(.815,.098,.085),(.835,.064,.058)],hdd,parent=P,seg=32)
    ball('hoodback',(.135,.07,.09),(0,.115,.72),hdd,P,seg=20)
    for s in(-1,1):
        tube('cord',[front(B,s*.045,.755,.028),front(B,s*.052,.70,.016),front(B,s*.056,.63,.012)],.0095,CREAM(),P,seg=6,n=8); ball('cordend',.015,front(B,s*.056,.62,.014),CREAM(),P,seg=8)
    # a game pad on the chest
    y=front(B,0,.545,.014).y
    box('pad',(.135,.016,.082),(0,y,.545),yl,.03,parent=P)
    for size in((.042,.006,.014),(.014,.006,.042)): box('padkey',size,(-.033,y-.011,.548),ink,.002,parent=P)
    ball('padred',.012,(.030,y-.008,.562),red,P,seg=8); ball('padblue',.012,(.044,y-.008,.536),toon('coupon-blue','#2a62b8'),P,seg=8)
    for s in(-1,1): arm(P,(s*.14,0,0),None,None,s2,hd,1.,r=(.072,.064,.056),cuff=hdd)
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk,False); scalp(H,hair,out=1.05,front=.55,side=-.15,back=-.55)
    for a,b,wd,z in [(-48,-62,.05,.06),(-30,-40,.056,.30),(-13,-22,.058,.36),(50,62,.046,.14)]:
        lock('bang',[on_head(a*.5,.93,1.05),on_head(a*.85,.76,1.13),on_head(b,.54,1.15),on_head(b*1.04,z,1.10)],wd,hair,H)
    # the cyan lock, swept over the forehead
    lock('dyed',[on_head(-16,.96,1.08),on_head(6,.86,1.17),on_head(20,.66,1.19),on_head(26,.34,1.15),on_head(24,.14,1.11)],.070,cy,H)
    lock('bang',[on_head(30,.93,1.07),on_head(48,.72,1.14),on_head(57,.45,1.13),on_head(62,.18,1.10)],.05,hair,H)
    for pts,wd in(([(-.14,-.05,.18),(-.04,-.08,.245),(.08,-.06,.26),(.18,-.03,.21)],.075),([(-.1,.06,.19),(.02,.07,.25),(.13,.08,.24),(.22,.10,.17)],.072)): lock('mop',pts,wd,hair,H,.55)
    # the big headset
    for s in(-1,1):
        ball('cup',(.058,.082,.108),(s*.252,.0,-.01),ph,H,seg=20); ball('cushion',(.038,.092,.118),(s*.224,.0,-.01),ink,H,seg=18)
        tube('glow',[(s*.308,-.012,.040),(s*.313,-.014,-.008),(s*.308,-.012,-.058)],.015,yl,H,seg=8,n=6)
    tube('headset',[(cos(t)*.262,.012,sin(t)*.288) for t in[pi*i/12 for i in range(13)]],.030,band,H,seg=10,n=32,flatten=.65,up=(0,1,0))
    tube('mic',[(-.262,-.05,-.06),(-.245,-.15,-.14),(-.17,-.222,-.17),(-.10,-.235,-.172)],.0095,ink,H,seg=6,n=16); ball('foam',(.034,.028,.028),(-.09,-.236,-.172),ink,H,seg=12)
    return P
def mighty(P,s,sk):
    """Bang Kuat's arm, on the same bones as everyone's. It is thick on the side that is away from the body: the
    tubes run outside the line of the bones, by `o` meters."""
    sh,el,wr=REST(s); d=(wr-el).normalized(); n=Vector((s*.80,0,.60)); at=lambda a,b,t,o:a.lerp(b,t)+n*o
    # a name of 'sleeve' blends into the chest at the shoulder. The path stays nearly straight: a kink sharper than the
    # tube is thick folds its inner side into a spur
    tube('sleeve',[Vector((s*.075,0,.745)),at(sh,el,0,.022),at(sh,el,.5,.040),at(el,wr,0,.033),at(el,wr,.45,.037),at(el,wr,.98,.018)],[.045,.080,.086,.062,.088,.046],sk,P,seg=18,n=40)
    ball('sleeve',(.072,.072,.070),at(sh,el,.12,.026),sk,P,seg=20)
    h=hand(P,wr-d*.006+n*.006,d,sk,BACK(s),s=1.6,mirror=s<0); ball('palm',(.046,.042,.034),(0,.030,0),sk,h,seg=14)
def kuat(loc,turn):
    P=empty('Kuat',loc,turn,1.12); sk=skin('skin-kuat','#c98a5c','kuat'); s2=skin('skin-kuat-b','#c98a5c'); w=WHITE()
    top=toon('tank-tomato','#e2492f',shade=srgb('#8c5f8f')); topd=toon('tank-tomato-d','#b8301e',shade=srgb('#8c5f8f')); pants=toon('gym-grey','#3c3b47',shade=srgb('#8478b8')); red=red_()
    for s in(-1,1):
        leg(P,s,s2,shoe=w,sock=w,x=.078); ball('sole',(.056,.092,.016),(s*.078,-.028,.012),red,P,seg=14)
        tube('shorts',[(s*.068,0,.43),(s*.082,0,.33),(s*.084,0,.255)],[.082,.084,.070],pants,P,n=6)
    lathe('hips',[(.33,.115,.095),(.40,.128,.102),(.45,.122,.096)],pants,parent=P,cap=True,seg=32)
    lathe('belt',[(.42,.133,.108),(.455,.129,.104)],toon('black-leather','#23222a',gloss=.5),parent=P,seg=36)
    B=[(.445,.122,.098),(.50,.112,.092),(.58,.130,.108),(.66,.156,.130),(.71,.158,.126),(.75,.140,.108)]
    lathe('tank',B,top,parent=P,seg=44)
    # the bare top of the chest, the shoulders and the thick neck
    T=[(.70,.152,.118),(.75,.141,.108),(.785,.125,.094),(.815,.092,.078),(.84,.072,.066)]
    lathe('chest',T,s2,parent=P,seg=36)
    for s in(-1,1):
        tube('strap',[front(B,s*.098,.745,.004),front(T,s*.090,.772,.012),(s*.080,-.038,.815),(s*.078,.03,.820),(s*.092,.088,.77),(s*.10,.108,.73)],.022,top,P,seg=8,n=14,flatten=.45)
    tube('neckline',[front(B,x,z,.006) for x,z in((-.10,.752),(-.055,.728),(0,.718),(.055,.728),(.10,.752))],.010,topd,P,seg=6,n=14)
    # the barbell on his chest
    y=lambda x,z:front(B,x,z,.010)
    tube('barbell',[y(x,.622) for x in(-.064,-.032,0,.032,.064)],.0115,w,P,seg=6,n=10)
    for s in(-1,1):
        for x,h in((.052,.044),(.073,.031)): tube('barbell',[y(s*x,.622-h),y(s*x,.622),y(s*x,.622+h)],.0095,w,P,seg=6,n=4)
    for s in(-1,1): mighty(P,s,s2)
    tube('neck',[(0,0,.77),(0,0,.89)],.074,s2,P,n=3)
    H=headroot(P,(3,0,0)); head(H,sk)
    # a small shine on the bald head
    lock('shine',[on_head(-46,.66,1.002),on_head(-34,.78,1.006),on_head(-18,.84,1.002)],.013,toon('shine-kuat','#ecc2a0',shade=srgb('#c48f98')),H,.18)
    return P
def piyama(loc,turn):
    P=empty('Piyama',loc,turn,1.08); sk=skin('skin-piyama','#c98a5c','piyama'); s2=skin('skin-piyama-b','#c98a5c'); hair=DARK(); w=WHITE()
    pj=toon('pajamas','#8fbfe4',shade=srgb('#8e96c4')); pjd=toon('pajamas-d','#6fa0cc',shade=srgb('#8e96c4')); om=toon('om-blue','#4d79c4'); cap=toon('nightcap','#4f86c0'); capd=toon('nightcap-d','#3a6a9e'); yl=toon('tee-yellow','#ffca3a',shade=srgb('#c48f98'))
    slip=toon('slipper','#f28c28',shade=srgb('#b8788c'))
    for s in(-1,1):
        leg(P,s,s2,shoe=slip,trouser=pj,x=.082)
        ball('shoe',.028,(s*.082,-.115,.066),w,P,seg=8)
        tube('tr',[(s*.082,-.085,.46),(s*.082,-.078,.25),(s*.082,-.071,.08)],.0065,w,P,seg=5,n=10)
    lathe('hips',[(.33,.125,.104),(.40,.160,.132),(.43,.160,.132)],pj,parent=P,cap=True,seg=32)
    B=[(.38,.176,.150),(.44,.168,.144),(.54,.162,.134),(.64,.160,.122),(.70,.154,.112),(.76,.112,.088),(.80,.062,.056)]
    lathe('shirt',B,pj,parent=P,seg=44); lathe('hemb',[(.376,.180,.155),(.40,.178,.153)],pjd,parent=P,seg=44)
    for x in(-.108,-.063,.063,.108): tube('stripe',[front(B,x,z,.0035) for z in(.385,.45,.54,.64,.70,.75 if abs(x)<.08 else .715)],.0075,w,P,seg=5,n=14,flatten=.5,up=(0,-1,0))
    for a in(150,180,210,255,105): tube('stripe',[Vector((sin(radians(a))*(p[1]+.003),-cos(radians(a))*(p[2]+.003),p[0])) for p in B[:5]],.0075,w,P,seg=4,n=8)
    tube('placket',[front(B,0,z,.006) for z in(.68,.56,.46,.39)],.010,pjd,P,seg=6,n=10,flatten=.4,up=(0,-1,0))
    for z in(.62,.53,.45): ball('btn',.0165,front(B,0,z,.014),om,P,seg=8)
    for s in(-1,1): lock('coll',[(s*.006,-.092,.73),(s*.065,-.125,.775),(s*.095,-.09,.805)],.046,w,P)
    for s in(-1,1):
        arm(P,(s*.14,0,0),None,None,s2,pj,1.,r=(.072,.065,.058),cuff=w)
        sh,el,wr=REST(s); n=Vector((0,-1,0)); tube('sleeve',[sh.lerp(el,.35)+n*.066,el+n*.064,el.lerp(wr,.8)+n*.058],.007,w,P,seg=5,n=10)
    neck(P,s2); H=headroot(P,(4,-4,0)); head(H,sk); scalp(H,hair,out=1.03,front=.56,side=-.22,back=-.55)
    for s in(-1,1):
        for k in range(2): lock('sideb',[on_head(s*(68+k*26),.45,1.07),on_head(s*(78+k*26),.1,1.13),on_head(s*(72+k*26),-.2-.1*k,1.11)],.04,hair,H)
    lock('messy',[on_head(-6,.66,1.08),on_head(-20,.55,1.14),on_head(-32,.50,1.11)],.032,hair,H)
    low=lambda a:.62 if a<55 else (.62-(a-55)/45*.34 if a<100 else max(.0,.28-(a-100)/50*.3))
    cover(H,'nightcap',cap,1.12,low,seg=48)
    # the long end of the cap flops down beside his head, with its bobble
    tube('captail',[(0,.03,.205),(.10,.08,.285),(.21,.12,.245),(.285,.13,.13),(.305,.12,.0),(.300,.11,-.06)],[.14,.11,.08,.056,.034,.022],cap,H,seg=16,n=24,flatten=.8)
    ball('bobble',.062,(.300,.105,-.095),w,H,seg=18)
    tube('capband',[on_head(a,low(abs((a+180)%360-180))+.035,1.135) for a in range(0,361,15)],.038,w,H,seg=10,n=56)
    for th,z in((-44,.80),(-6,.90),(30,.78),(-70,.60),(150,.55),(-150,.6)): ball('dot',.017,on_head(th,z,1.128),yl,H,seg=8)
    return P
HYPERMARKET=dict(Kupon=(kupon,1.02),Kembar=(kembar,.91),Kembar_2=(kembar_2,.91),Gamer=(gamer,1.04),Kuat=(kuat,1.12),Piyama=(piyama,1.08))
STRIPES=((.51,.56),(.61,.66),(.71,.76))     # heights on a body, after the legs are lifted
def lighten_children():
    """after light.py's lighter(): the twins are two bodies on the screen at once, so each has fewer triangles.
    Their stripes are cut in after that, or the lowering would tear their edges."""
    import bmesh
    for n,(shirt,band) in(('Kembar',('twin-blue','tee-yellow')),('Kembar_2',('tee-yellow','twin-blue'))):
        b=bpy.data.objects.get(n+'_Body')
        if not b or 'less' not in b.modifiers: continue
        b.modifiers['less'].ratio*=3200/4500; arms=b.modifiers['Skeleton']; arms.show_viewport=False; bpy.context.view_layer.update()
        me=bpy.data.meshes.new_from_object(b.evaluated_get(bpy.context.evaluated_depsgraph_get()),preserve_all_data_layers=True,depsgraph=bpy.context.evaluated_depsgraph_get())
        b.modifiers.remove(b.modifiers['less']); arms.show_viewport=True; b.data=me
        shirt,band=shirt+'.person',band+'.person'; names=[m.name for m in me.materials]; at=names.index(shirt)
        if band not in names: me.materials.append(bpy.data.materials[band]); names.append(band)
        bm=bmesh.new(); bm.from_mesh(me)
        for z in sorted({z for pair in STRIPES for z in pair}):
            faces=[f for f in bm.faces if f.material_index==at and abs(f.calc_center_median().x)<.15]     # not the sleeves
            bmesh.ops.bisect_plane(bm,geom=list({x for f in faces for x in(f,*f.edges,*f.verts)}),plane_co=(0,0,z),plane_no=(0,0,1))
        for f in bm.faces:
            if f.material_index==at and abs(f.calc_center_median().x)<.15 and any(lo<f.calc_center_median().z<hi for lo,hi in STRIPES): f.material_index=names.index(band)
        bm.to_mesh(me); bm.free()

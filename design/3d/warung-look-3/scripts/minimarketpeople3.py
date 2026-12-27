# The five customers of the minimarket. Run scene3.py, marketpeople3.py and bakerypeople3.py first.
def satpam(loc,turn):
    P=empty('Satpam',loc,turn,1.10); sk=skin('skin-satpam','#a96c45','satpam'); s2=skin('skin-satpam-b','#a96c45'); hair=DARK(); gold=GOLD(); red=red_(); w=WHITE()
    kh=toon('khaki','#b98f5a'); khd=toon('khaki-d','#94703f'); dk=toon('satpam-trousers','#35384e'); blk=toon('black-leather','#23222a',gloss=.5); ink=toon('ink','#33303f',shade=srgb('#7a72a8'),gloss=.3); nv=toon('beret','#2f4a80',shade=srgb('#8478b8'))
    for s in(-1,1): leg(P,s,s2,shoe=blk,trouser=dk,x=.085)
    lathe('hips',[(.33,.13,.106),(.40,.165,.136),(.43,.165,.136)],dk,parent=P,cap=True,seg=32)
    B=[(.41,.166,.138),(.46,.160,.132),(.56,.160,.126),(.66,.172,.124),(.71,.170,.118),(.765,.124,.092),(.80,.066,.06)]
    lathe('shirt',B,kh,parent=P,seg=44); lathe('belt',[(.40,.175,.147),(.445,.172,.144)],blk,parent=P,seg=44)
    box('buckle',(.06,.014,.044),(0,-.150,.422),gold,.006,parent=P)
    tube('placket',[front(B,0,z,.004) for z in(.76,.66,.56,.45)],.009,khd,P,seg=6,n=10,flatten=.4,up=(0,-1,0))
    for z in(.69,.60,.51): ball('btn',.011,front(B,0,z,.012),gold,P,seg=8)
    for s in(-1,1):
        lock('coll',[(s*.01,-.09,.805),(s*.058,-.122,.79),(s*.098,-.115,.745)],.038,khd,P)
        box('epaulette',(.085,.06,.022),(s*.135,0,.782),red,.008,rot=(0,s*radians(24),0),parent=P); ball('epbtn',.011,(s*.115,-.03,.797),gold,P,seg=8)
    tube('cord',[(-.14,-.03,.785),front(B,-.125,.70,.018),front(B,-.095,.61,.018),front(B,-.05,.60,.018),front(B,-.01,.66,.014)],.0125,red,P,seg=6,n=18)
    box('nameplate',(.085,.012,.036),front(B,.078,.64,.008),w,.004,rot=(0,0,radians(24)),parent=P); tube('nameline',[front(B,.05,.64,.022),front(B,.105,.64,.022)],.0055,ink,P,seg=5,n=4)
    plate(P,'pocket',gold,[tuple(front(B,x,z,.012)) for x,z in((-.085,.70),(-.055,.69),(-.058,.655),(-.085,.635),(-.112,.655),(-.115,.69))])
    for s in(-1,1): arm(P,(s*.15,0,0),None,None,s2,kh,.72,r=(.072,.066,.06),cuff=khd)
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk); scalp(H,hair,out=1.03,front=.56,side=-.12,back=-.48); flatten_top(H,.13); side_hair(H,hair,-.32,.3,.034,2)
    # the beret, pulled to one side, with its band straight on the head
    C=empty('beret',(0,.012,.108)); C.parent=H; C.rotation_euler=(radians(-8),0,0)
    lathe('band',[(-.006,.246,.237),(.045,.248,.239)],blk,parent=C,seg=40)
    o=lathe('crown',[(.03,.250,.242),(.075,.295,.270),(.115,.285,.262),(.15,.20,.19),(.168,.08,.08),(.17,0,0)],nv,parent=C,seg=40)
    for v in o.data.vertices:     # it leans to one side, but its lower edge stays inside the band
        if v.co.z>.04: v.co=Matrix.Rotation(radians(9),3,'Y')@v.co+Vector((.022,0,0))
    ball('nub',(.014,.014,.028),(.05,0,.178),nv,C,seg=8)
    plate(C,'shield',gold,[(x,-.288+.02*abs(x),z) for x,z in((-.11,.148),(-.02,.148),(-.022,.09),(-.065,.045),(-.108,.09))],.016)
    star(C,'badge-star',red,(-.065,-.302,.106),.033,.01)
    return P
def dino(loc,turn):
    P=empty('Dino',loc,turn,.91); sk=skin('skin-dino','#d99a68','dino'); s2=skin('skin-dino-b','#d99a68'); hair=DARK(); w=WHITE()
    g=toon('dino','#7fc14f',shade=srgb('#8b86b8')); gd=toon('dino-d','#5e9d35',shade=srgb('#8b86b8')); cr=toon('dino-belly','#fff1cf',shade=srgb('#c48f98')); org=toon('dino-spike','#f28c28',shade=srgb('#b8788c')); ink=toon('ink','#33303f',shade=srgb('#7a72a8'),gloss=.3)
    for s in(-1,1): leg(P,s,s2,shoe=gd,trouser=g,x=.078); ball('shoe',(.062,.098,.05),(s*.078,-.03,.042),gd,P,seg=16,shape=lambda c:(c[0],c[1],max(c[2],-.75)))
    for s in(-1,1):
        for x in(-.028,0,.028): ball('shoe',.013,(s*.078+x,-.125,.028),cr,P,seg=6)
    lathe('hips',[(.33,.13,.106),(.40,.162,.136),(.45,.162,.134)],g,parent=P,cap=True,seg=32)
    B=[(.41,.166,.138),(.46,.168,.142),(.54,.160,.134),(.62,.148,.118),(.70,.140,.106),(.76,.11,.085),(.80,.06,.055)]
    lathe('suit',B,g,parent=P,seg=44); o=lathe('belly',B[:5],cr,parent=P,arc=(-.62,.62),off=.005,seg=14); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.008; m.offset=1
    for z in(.49,.56,.63): tube('rib',[front(B,x,z-(.0 if x else .006),.016) for x in(-.07,0,.07)],.0065,org,P,seg=5,n=8)
    for s in(-1,1): arm(P,(s*.13,0,0),None,None,s2,g,1.,r=(.066,.06,.056),cuff=gd)
    tube('dinotail',[(0,.10,.42),(0,.20,.34),(0,.27,.25),(0,.335,.22),(0,.39,.245)],[.075,.064,.046,.028,.004],g,P,seg=12,n=14)
    for y,z,r in((.205,.40,.04),(.27,.31,.034),(.335,.262,.027)): tube('dinotail-spike',[(0,y,z-.02),(0,y+.025,z+.045)],[r,.003],org,P,seg=8,n=3,flatten=.5,up=(1,0,0))
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk,False); scalp(H,hair,out=1.025,front=.5,side=-.1,back=-.5)
    low=lambda a:.54-.10*(a/48)**2 if a<48 else max(-.74,.44-(a-48)/24*1.18)
    cover(H,'hood',g,1.17,low,seg=48,rows=12,thick=.022)
    tube('rim',[on_head(a,low(abs((a+180)%360-180)),1.18) for a in range(-80,81,8)],.022,gd,H,seg=8,n=48)
    lathe('hoodneck',[(.755,.13,.105),(.80,.115,.095),(.845,.09,.08)],g,parent=P,seg=30)
    for a in(-36,-18,0,18,36):
        p=on_head(a,low(abs(a)),1.215); tube('tooth',[p+Vector((0,-.004,.008)),p+Vector((0,-.012,-.058))],[.029,.002],w,H,seg=8,n=3)
    for s in(-1,1):
        c=on_head(s*34,.83,1.24); ball('eye-w',.068,c,w,H,seg=16); d=Vector((s*.12,-1,.12)).normalized(); ball('eye-p',.036,c+d*.046,ink,H,seg=12); ball('eye-g',.011,c+d*.08+Vector((-.012,0,.016)),w,H,seg=6)
        ball('nostril',(.012,.008,.016),on_head(s*9,.69,1.215),gd,H,seg=8)
    for z,a,h in((.985,180,.135),(.80,180,.13),(.45,180,.115),(.05,180,.095),(.985,0,.11)):
        p=on_head(a,z,1.14); d=Vector((0,p.y*.9,p.z)).normalized() if a else Vector((0,.1,1)).normalized()
        tube('spike',[p,p+d*h*.55,p+d*h],[.062,.04,.006],org,H,seg=8,n=5,flatten=.55,up=(1,0,0))
    return P
def lari(loc,turn):
    P=empty('Lari',loc,turn,1.04); sk=skin('skin-lari','#e8a672','lari'); s2=skin('skin-lari-b','#e8a672'); hair=DARK(); w=WHITE()
    tl=toon('lari','#16a3b4'); tld=toon('lari-d','#0f7f8d'); yl=toon('tee-yellow','#ffca3a',shade=srgb('#c48f98')); lg=toon('leggings','#2c3550',shade=srgb('#8478b8')); tw=toon('towel','#f6fbff',shade=srgb('#9fb4d6'))
    for s in(-1,1):
        leg(P,s,s2,shoe=w,sock=w,x=.074); tube('shorts',[(s*.070,0,.43),(s*.076,0,.33),(s*.078,0,.265)],[.084,.074,.066],lg,P,n=6)
        ball('sole',(.058,.096,.017),(s*.074,-.028,.012),tl,P,seg=16); ball('shoe',(.02,.05,.018),(s*.122,-.035,.05),yl,P,seg=8)
    lathe('hips',[(.25,.09,.045),(.4,.142,.114),(.45,.14,.11)],lg,parent=P,cap=True,seg=32)
    B=[(.42,.142,.114),(.47,.132,.104),(.55,.124,.098),(.64,.142,.114),(.70,.138,.104),(.76,.104,.08),(.80,.055,.05)]
    lathe('top',B,tl,parent=P,seg=44); lathe('hemt',[(.42,.147,.119),(.447,.143,.115)],w,parent=P,seg=44)
    for dz,m in((0,yl),(-.055,w)): tube('stripe',[front(B,x,z+dz,.006) for x,z in((-.11,.70),(-.05,.66),(.02,.60),(.10,.53))],.0185,m,P,seg=7,n=14,flatten=.3,up=(0,-1,0))
    for s in(-1,1): arm(P,(s*.13,0,0),None,None,s2,tl,.42,r=(.056,.05,.045),cuff=w)
    # a towel round the neck, both ends down the front
    T=[front(B,-.085,.57,.022),front(B,-.088,.68,.022),(-.10,-.085,.79),(-.075,.035,.825),(0,.075,.83),(.075,.035,.825),(.10,-.085,.79),front(B,.088,.68,.022),front(B,.085,.57,.022)]
    tube('towel',T,.036,tw,P,seg=10,n=40,flatten=.5)
    for s in(-1,1): tube('towel-band',[front(B,s*.085,.585,.022),front(B,s*.0855,.605,.022)],.04,tl,P,seg=10,n=1,flatten=.55,up=(0,-1,0))
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk); scalp(H,hair,out=1.05,front=.55,side=-.2,back=-.55)
    for s in(-1,1):
        lock('fringe',[on_head(s*4,.93,1.06),on_head(s*32,.77,1.12),on_head(s*60,.55,1.12),on_head(s*82,.25,1.1)],.046,hair,H)
        lock('wisp',[on_head(s*72,.4,1.1),on_head(s*80,-.1,1.14),on_head(s*74,-.6,1.1)],.022,hair,H)
    belt(H,'headband',w,1.085,-180,180,.42,.66,seg=48,thick=.016); belt(H,'headstripe',tl,1.162,-180,180,.505,.575,seg=48,thick=.006)
    # the ponytail: up from the crown and down beside the head, to the right of the picture
    ball('tie-l',(.06,.06,.06),(.09,.10,.26),tl,H,seg=12)
    tube('pony',[(.08,.09,.25),(.19,.13,.34),(.30,.13,.27),(.34,.12,.10),(.31,.10,-.06),(.35,.09,-.17)],[.055,.095,.105,.088,.055,.004],hair,H,seg=14,n=24,flatten=.75)
    return P
def koper(loc,turn):
    P=empty('Koper',loc,turn,1.06); sk=skin('skin-koper','#bd7f55','koper'); s2=skin('skin-koper-b','#bd7f55'); gr=glossy('hair-grey','#8b8794','#c9c6cf'); w=WHITE(); gold=GOLD()
    om=toon('om-blue','#4d79c4'); omd=toon('om-blue-d','#38599a'); tr=toon('trousers-sand','#a98d6c'); org=toon('case-orange','#f28c28',shade=srgb('#b8788c'),gloss=.35); orgd=toon('case-orange-d','#c75e12',shade=srgb('#8c5f8f'))
    blk=toon('black-leather','#23222a',gloss=.5); dk=toon('camera-grey','#3c3b47',gloss=.5); lens=toon('lens','#35507a',gloss=.8); yl=toon('tee-yellow','#ffca3a',shade=srgb('#c48f98')); met=toon('metal','#c9c3dc',gloss=.6)
    for s in(-1,1): leg(P,s,s2,shoe=toon('sandal','#6b3f2c'),trouser=tr,x=.08)
    lathe('hips',[(.33,.125,.104),(.40,.160,.132),(.43,.160,.132)],tr,parent=P,cap=True,seg=32)
    B=[(.37,.180,.156),(.44,.176,.152),(.54,.170,.140),(.64,.166,.126),(.70,.156,.114),(.76,.114,.088),(.80,.064,.058)]
    lathe('shirt',B,om,parent=P,seg=44); lathe('hemb',[(.37,.185,.161),(.392,.184,.160)],omd,parent=P,seg=44)
    for s in(-1,1): lock('coll',[(s*.01,-.082,.805),(s*.06,-.118,.788),(s*.10,-.108,.74)],.04,om,P)
    def flower(x,z,r=.026,back=False):
        p=front(B,x,z,.006); n=Vector((p.x*1.2,p.y*1.6,0)).normalized()
        if back: p.y=-p.y; n.y=-n.y
        u=n.cross(Vector((0,0,1))).normalized()
        for i in range(5): a=2*pi*i/5+x*9; ball('petal',(r*.62,r*.62,r*.62),p+(u*cos(a)+Vector((0,0,sin(a))))*r*.8+n*(-r*.34),w,P,seg=6)
        ball('pistil',r*.46,p+n*r*.3,yl,P,seg=6)
    for x,z in((-.10,.67),(.11,.62),(-.12,.47),(.09,.44),(.0,.40),(.135,.73)): flower(x,z)
    for x,z in((-.08,.60),(.09,.50),(-.03,.45)): flower(x,z,back=True)
    # the camera on its strap, at the chest
    for s in(-1,1): tube('strap',[(s*.072,.0,.82),front(B,s*.082,.73,.016),front(B,s*.074,.64,.03),(s*.06,-.17,.585)],.011,blk,P,seg=6,n=12,flatten=.5)
    box('camera',(.15,.062,.095),(0,-.180,.555),dk,.012,parent=P); box('camera-top',(.064,.05,.03),(-.012,-.180,.615),blk,.008,parent=P); box('camera-bar',(.154,.066,.022),(0,-.180,.590),met,.006,parent=P)
    tube('lens',[(0,-.20,.548),(0,-.245,.548)],.040,blk,P,seg=16,n=1); ball('glass',(.029,.012,.029),(0,-.247,.548),lens,P,seg=12); ball('shutter',.012,(.052,-.18,.612),red_(),P,seg=8)
    for s in(-1,1): arm(P,(s*.14,0,0),None,None,s2,om,.66,r=(.072,.064,.058),cuff=omd)
    # the suitcase stands on the ground at his right, to the left of the picture, and moves with him
    cx,cy=-.385,.055
    box('case',(.17,.125,.31),(cx,cy,.20),org,.035,parent=P)
    for x in(-.042,.042): box('case-rib',(.022,.137,.25),(cx+x,cy,.20),orgd,.008,parent=P)
    tube('case-handle',[(cx-.04,cy,.34),(cx-.04,cy,.43),(cx+.04,cy,.43),(cx+.04,cy,.34)],.012,dk,P,seg=8,n=24)
    for x in(-.055,.055):
        for y in(-.038,.038): ball('case-wheel',.022,(cx+x,cy+y,.028),blk,P,seg=8)
    plate(P,'case-sticker',yl,[(cx+.02+cos(2*pi*i/10)*.034,cy-.073,.25+sin(2*pi*i/10)*.034) for i in range(10)]); plate(P,'case-sticker2',toon('lari','#16a3b4'),[(cx-.04+x,cy-.071,.13+z) for x,z in((-.03,-.02),(.03,-.028),(.036,.024),(-.026,.03))])
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk); scalp(H,gr,out=1.045,front=.64,side=-.08,back=-.45)
    # combed to one side, up and back from a parting
    for pts,wd in(([(-.14,-.155,.15),(-.02,-.19,.20),(.11,-.17,.195),(.21,-.10,.13)],.062),([(-.16,-.11,.19),(-.02,-.135,.265),(.13,-.10,.245),(.24,-.03,.14)],.072),([(-.15,-.02,.22),(0,-.03,.285),(.14,0,.255),(.245,.05,.12)],.075),([(-.12,.07,.215),(.02,.09,.265),(.15,.10,.20),(.22,.13,.08)],.068)): lock('comb',pts,wd,gr,H,.55)
    side_hair(H,gr,-.34,.4,.04,3)
    # the tip of the goatee, on the chin and below the painted mouth
    lock('goatee',[on_head(0,-.70,1.02),on_head(0,-.83,1.07),on_head(0,-.93,1.12)+Vector((0,-.006,-.012)),on_head(0,-.95,1.1)+Vector((0,-.01,-.028))],.04,gr,H,.6)
    return P
def pantai(loc,turn):
    P=empty('Pantai',loc,turn,1.02); sk=skin('skin-pantai','#f0bb90','pantai'); s2=skin('skin-pantai-b','#f0bb90'); w=WHITE(); gold=GOLD(); pl=PEARL(); red=red_()
    hb=toon('rambut','#8a4b2a',shade=srgb('#8c6a98'),gloss=.25); fl=tex('kembang','kembang.png',(1,1),shade=srgb('#a883b4')); cr=CREAM(); straw=toon('straw','#eac377'); straw2=toon('straw-d','#dcb96c',shade=srgb('#d9b9a8')); blk=toon('shades','#23222a',gloss=.9)
    for s in(-1,1): leg(P,s,s2,shoe=toon('sandal-red','#d8392d',gloss=.4),x=.07)
    D=[(.17,.235,.200),(.185,.236,.201),(.28,.206,.174),(.40,.170,.140),(.50,.134,.106),(.60,.140,.112),(.70,.140,.104),(.755,.112,.086),(.775,.09,.07)]
    lathe('dress',D,fl,parent=P,seg=54,fold=lambda t,h:1+.045*(1-h)**1.3*sin(t*9),uv=(2,1.7))     # flowers twice as large as Tante's
    lathe('hem2',[(.163,.243,.208),(.19,.240,.205)],cr,parent=P,seg=54,fold=lambda t,h:1+.045*sin(t*9))
    lathe('chest',[(.74,.112,.086),(.775,.09,.07),(.81,.05,.046)],s2,parent=P,seg=30); lathe('neckline',[(.752,.117,.091),(.772,.10,.079)],cr,parent=P,seg=40)
    lathe('sash',[(.475,.144,.116),(.52,.141,.113)],toon('sash-red','#e2492f',shade=srgb('#8c5f8f')),parent=P,seg=44)
    beads('pearls',[(-.07,-.06,.795),(-.048,-.108,.735),(0,-.128,.705),(.048,-.108,.735),(.07,-.06,.795)],.0165,P,pl,13)
    for s in(-1,1): arm(P,(s*.13,0,0),None,None,s2,fl,.45,r=(.06,.056,.05),cuff=cr)
    neck(P,s2); H=headroot(P,(0,0,0)); head(H,sk); scalp(H,hb,out=1.055,front=.54,side=-.3,back=-.62)
    for s in(-1,1):
        lock('front',[on_head(-s*4+8,.9,1.06),on_head(s*30,.68,1.13),on_head(s*56,.4,1.13),on_head(s*74,.08,1.09),on_head(s*79,-.26,1.04)],.052,hb,H)
        lock('braid-long',[(s*.20,.03,.09),(s*.225,.11,-.08),(s*.19,.155,-.22),(s*.17,.17,-.33),(s*.12,.165,-.42)],.085,hb,H,.6)     # behind the shoulders, out of the way of her arms
        ball('ering',(.016,.012,.016),(s*.238,-.012,-.082),gold,H,seg=8); tube('hoop',[(s*.242+cos(2*pi*i/12)*.03,-.025,-.12+sin(2*pi*i/12)*.035) for i in range(13)],.0095,gold,H,seg=6,n=24)
    tube('braid-back',[(0,.17,.08),(0,.215,-.12),(0,.19,-.30),(0,.17,-.42)],[.17,.19,.15,.03],hb,H,seg=16,n=14,flatten=.45,up=(0,1,0))
    # the wide straw hat, tipped back so that the camera sees under it, with her dark glasses on it
    C=empty('sunhat',(0,.045,.168)); C.parent=H; C.rotation_euler=(radians(-22),0,0)
    lathe('brim',[(-.018,.43,.415),(-.004,.438,.423),(.004,.34,.33),(.012,.235,.228)],straw,parent=C,seg=48,uv=(9,8))
    lathe('brimunder',[(-.024,.425,.41),(-.008,.235,.228)],straw2,parent=C,seg=40)
    tube('brimedge',[(cos(2*pi*i/24)*.434,sin(2*pi*i/24)*.42,-.012) for i in range(25)],.011,straw2,C,seg=6,n=48)
    lathe('crown',[(0,.238,.230),(.085,.222,.214),(.14,.17,.164),(.165,.09,.087),(.172,0,0)],straw,parent=C,seg=40,uv=(8,8))
    lathe('hatband',[(.012,.244,.236),(.07,.233,.225)],red,parent=C,seg=40)
    for s in(-1,1):
        c=[(s*.072+cos(2*pi*i/16)*.062,-.243+.55*(s*.072+cos(2*pi*i/16)*.062)**2,.074+sin(2*pi*i/16)*.041) for i in range(17)]
        ball('shade-l',(.058,.012,.038),(s*.072,-.243,.074),blk,C,seg=14); tube('shade-r',c,.008,blk,C,seg=6,n=32)
        tube('shade-arm',[(s*.132,-.228,.08),(s*.205,-.13,.075),(s*.23,-.02,.06)],.0065,blk,C,seg=5,n=8)
    tube('shade-b',[(-.014,-.252,.085),(0,-.257,.092),(.014,-.252,.085)],.007,blk,C,seg=5,n=4)
    return P
MINIMARKET=dict(Satpam=(satpam,1.10),Dino=(dino,.91),Lari=(lari,1.04),Koper=(koper,1.06),Pantai=(pantai,1.02))

# The five customers of World 6. Run scene3.py, marketpeople3.py and bakerypeople3.py first.
# A part named palm is held in the hand that does not pay, and goes with it alone. Selancar's board is named
# board...: it goes with the chest, so it does not bend and no arm pulls it.
if '_weigh_board' not in globals():
    _weigh_board=weigh
    def weigh(name,head,p):
        if name.startswith('board'): return {'chest':1}
        return _weigh_board(name,head,p)
from mathutils import Euler
def unlift(z):
    "what lift() makes z of"
    return z if z<.1 else (z+LONG*.1/.32)/(1+LONG/.32) if z<.42+LONG else z-LONG
def in_hand(K):
    """What is under K is built where it is while the arm hangs, as Idle of rig.py has it. This moves it to
    where it belongs in the pose that the skeleton is made in."""
    sh,el,wr=REST(-1); u,f=(Vector(v) for v in hang(-1,3,.34,.35)); back=Vector((-1,.15,.1)); up=Vector((0,0,LONG))
    turn=lambda d,rest: frame3(d,back)@frame3(rest,BACK(-1)).transposed()
    T=turn(f,wr-el); wrist=sh+up+turn(u,el-sh)@(el-sh)+T@(wr-el)
    for o in K.children:
        o.data.transform(o.matrix_basis); o.matrix_basis=Matrix()
        for v in o.data.vertices: p=wr+up+T.transposed()@(v.co-wrist); v.co=(p.x,p.y,unlift(p.z))
def holds(P): K=empty('held',(0,0,0)); K.parent=P; return K
GRIP=Vector((-.215,-.085,.445))     # the middle of the hanging hand
def ring(name,z,rx,ry,r,mat,par,n=32):
    "a thin line around a body"
    return tube(name,[(sin(2*pi*i/16)*rx,-cos(2*pi*i/16)*ry,z) for i in range(17)],r,mat,par,seg=5,n=n,cap=False)
def syal(loc,turn):
    P=empty('Syal',loc,turn,1.0); sk=skin('skin-syal','#eab087','syal'); s2=skin('skin-syal-b','#eab087'); hair=glossy('hair-dark','#4b2c37','#a9707f'); w=CREAM()
    blue=toon('knit-blue','#3a82ae',shade=srgb('#8478b8')); blued=toon('knit-blue-d','#2c648c',shade=srgb('#8478b8')); red=toon('scarf-red','#c8385c',shade=srgb('#8c5f8f'))
    coat=toon('coat-mustard','#dc9c36',shade=srgb('#b8788c')); coatd=toon('coat-mustard-d','#b57c22',shade=srgb('#b8788c'))
    for s in(-1,1): leg(P,s,s2,shoe=toon('leather','#96602c'),trouser=toon('jeans','#35507a'),x=.078)
    B=[(.34,.186,.156),(.37,.186,.156),(.46,.170,.142),(.56,.154,.124),(.66,.156,.116),(.70,.150,.110),(.76,.112,.086),(.80,.06,.055)]
    lathe('coat',B,coat,parent=P,seg=44); lathe('hemb',[(.338,.191,.161),(.37,.191,.161)],coatd,parent=P,seg=44)
    tube('placket',[front(B,-.012,z,.006) for z in(.68,.56,.46,.35)],.008,coatd,P,seg=5,n=10,flatten=.4,up=(0,-1,0))
    for z in(.57,.47): ball('btn',.018,front(B,-.045,z,.012),red,P,seg=8)
    for s in(-1,1): arm(P,(s*.135,0,0),None,None,s2,coat,1.,r=(.07,.064,.056),cuff=coatd)
    neck(P,s2)
    # the scarf, two thick turns up to the chin
    lathe('scarf',[(.665,.17,.14),(.69,.238,.196),(.732,.262,.214),(.772,.24,.199),(.788,.232,.192),(.808,.246,.20),(.84,.234,.19),(.86,.17,.13),(.864,.07,.05)],red,parent=P,seg=48)
    ring('scarfline',.732,.256,.209,.012,w,P); ring('scarfline',.822,.238,.193,.011,w,P)
    for x,x1,z1,y in((.064,.095,.43,-.182),(.004,.008,.53,-.20)):
        path=[(x*.8,-.20,.72),(x,-.212,.66),((x+x1)/2,y-.008,(z1+.66)/2),(x1,y,z1)]
        tube('scarfend',path,[.038,.042,.045,.047],red,P,seg=10,n=10,flatten=.3,up=(0,-1,0))
        for z in(z1+.028,z1+.06): tube('scarfline',[(x1-.045,y-.012,z),(x1,y-.017,z),(x1+.045,y-.012,z)],.0085,w,P,seg=5,n=4)
        for k in(-.028,0,.028): tube('fringe',[(x1+k,y,z1+.004),(x1+k*1.15,y,z1-.03)],[.01,.006],red,P,seg=4,n=2)
    H=headroot(P,(3,0,0)); head(H,sk)
    scalp(H,hair,out=1.035,front=.50,side=-.2,back=-.6)
    for a,b,wd,z in[(-30,-48,.045,.30),(-10,-18,.048,.40),(14,22,.048,.40),(34,50,.045,.30)]:
        lock('bang',[on_head(a*.6,.48,1.0),on_head(a,.45,1.05),on_head((a+b)/2,.39,1.09),on_head(b,z,1.08)],wd,hair,H)
    for s in(-1,1): lock('sidelock',[on_head(s*68,.30,1.08),on_head(s*76,-.10,1.11),on_head(s*70,-.44,1.11),on_head(s*62,-.68,1.08)],.042,hair,H)
    low=lambda a:.50 if a<45 else (.50-(a-45)/40*.34 if a<85 else max(-.12,.16-(a-85)/55*.28))
    cover(H,'hat',blue,1.13,low,seg=48)
    tube('hatrim',[on_head(a,low(abs((a+180)%360-180)),1.14) for a in range(0,361,15)],.027,blued,H,seg=8,n=48,cap=False)
    # the white zigzag
    vs=[];fs=[];n=36
    for i in range(n+1):
        z=.66+(.075 if i%2 else -.075)
        for dz in(-.05,.05): vs.append(tuple(on_head(360*i/n,z+dz,1.145)))
    for i in range(n): a=i*2; fs.append((a,a+2,a+3,a+1))
    obj('zigzag',(vs,[],fs),w,parent=H,smooth=False)
    # the flaps over her ears, each with a tassel
    for s in(-1,1):
        tube('flap',[on_head(s*84,.34,1.12),on_head(s*86,.0,1.17),on_head(s*82,-.34,1.16),on_head(s*78,-.56,1.12)],[.068,.074,.055,.012],blue,H,seg=10,n=10,flatten=.3,up=(s,0,0))
        ball('tassel',.028,on_head(s*78,-.66,1.13),w,H,seg=8)
    return P
def dalang(loc,turn):
    P=empty('Dalang',loc,turn,1.08); sk=skin('skin-dalang','#b97c50','dalang'); s2=skin('skin-dalang-b','#b97c50'); hair=DARK(); grey=glossy('hair-grey','#8b8794','#c9c6cf')
    lur=toon('lurik','#b08c5a',shade=srgb('#a883b4')); lurd=toon('lurik-d','#553a26',shade=srgb('#8c6a98')); gold=toon('gold','#f5c542'); red=red_()
    for s in(-1,1): leg(P,s,s2,shoe=toon('sandal','#6b3f2c'),trouser=toon('trousers','#4a4560'),x=.078)
    B=[(.36,.172,.144),(.40,.170,.142),(.50,.158,.130),(.60,.150,.118),(.70,.150,.110),(.76,.112,.086),(.80,.056,.052)]
    lathe('lurik',B,lur,parent=P,seg=44); lathe('hemb',[(.358,.176,.148),(.385,.175,.147)],lurd,parent=P,seg=44)
    for x in(-.122,-.085,-.048,.048,.085,.122):
        tube('stripe',[front(B,x,z,.004) for z in(.375,.45,.53,.62,.69,.74 if abs(x)<.09 else .705)],.0095,lurd,P,seg=4,n=8,flatten=.45,up=(0,-1,0))
    for a in(75,105,135,165,195,225,255,285): tube('stripe',[Vector((sin(radians(a))*(p[1]+.004),-cos(radians(a))*(p[2]+.004),p[0])) for p in B[:5]],.0095,lurd,P,seg=4,n=6)
    for s in(-1,1): tube('v',[(s*.068,-.065,.805),(s*.048,-.115,.745),(0,-.128,.665)],[.024,.022,.014],lurd,P,seg=8,n=8,flatten=.4,up=(0,-1,0))
    tube('placket',[front(B,0,z,.009) for z in(.665,.56,.46,.375)],.014,lurd,P,seg=6,n=10,flatten=.35,up=(0,-1,0))
    for z in(.62,.53,.44): ball('btn',.0135,front(B,0,z,.018),gold,P,seg=8)
    for s in(-1,1): arm(P,(s*.135,0,0),None,None,s2,lur,.92,r=(.07,.064,.058),cuff=lurd)
    neck(P,s2); H=headroot(P,(3,0,0)); head(H,sk); scalp(H,hair,out=1.04,front=.56,side=-.12,back=-.66)
    # swept back from the forehead
    for a in(-46,-22,2,24,50): lock('swept',[on_head(a*.7,.58,1.06),on_head(a,.80,1.105),on_head(a*1.6,.90,1.105),on_head(150 if a>0 else -150,.70,1.09)],.05,hair,H)
    # the grey streak lies on them, from his forehead back
    lock('streak',[on_head(-40,.62,1.16),on_head(-30,.78,1.19),on_head(-16,.90,1.19),on_head(14,.96,1.17),on_head(70,.93,1.12)],.028,grey,H,.3)
    for s in(-1,1): lock('sideb',[on_head(s*76,.42,1.07),on_head(s*86,.08,1.10),on_head(s*92,-.22,1.08)],.04,hair,H)
    # tied behind, and the tail over his shoulder
    ball('knot',(.085,.07,.075),(.07,.20,-.07),hair,H,seg=14)
    tube('braid',[(.11,.19,-.07),(.215,.10,-.115),(.262,.0,-.21),(.245,-.06,-.32),(.215,-.085,-.40)],[.045,.052,.046,.032,.004],hair,H,seg=10,n=14)
    tube('tie',[(.195,.125,-.103),(.228,.085,-.130)],.056,red,H,seg=10,n=1)
    # the mouse deer on its stick, at the height of his shoulder
    K=holds(P); tan=toon('kancil','#b06a30',shade=srgb('#8c5f8f')); tand=toon('kancil-d','#7d4520',shade=srgb('#8c5f8f')); spot=toon('kancil-spot','#ffdc8a'); ink=INK(); pink=toon('flower-pink','#ee5c9c',shade=srgb('#a878b8')); w=WHITE(); c=Vector((-.45,-.09,.80))
    tube('palm',[GRIP+Vector((.012,0,-.055)),GRIP,c+Vector((.012,.01,-.03))],.0095,toon('leather-d','#70431f'),K,seg=6,n=4)
    ball('palm',(.092,.048,.054),c,tan,K,seg=16)
    for dx,dz in((-.035,.01),(.0,.026),(.035,.006),(-.008,-.012),(.052,-.014)): ball('palm',.0105,c+Vector((dx,-.047,dz)),spot,K,seg=8)
    ball('palm',.022,c+Vector((.095,0,.016)),w,K,seg=10)
    tube('palm',[c+Vector((-.055,0,.01)),c+Vector((-.085,0,.095))],[.032,.024],tan,K,seg=10,n=4)
    h=c+Vector((-.092,0,.118)); ball('palm',(.05,.04,.042),h,tan,K,seg=14)
    tube('palm',[h+Vector((-.025,0,-.006)),h+Vector((-.085,-.004,-.022))],[.028,.012],tan,K,seg=10,n=4)
    ball('palm',.013,h+Vector((-.09,-.004,-.022)),ink,K,seg=8); ball('palm',.0105,h+Vector((-.022,-.038,.008)),ink,K,seg=8)
    for x,top,m in((-.012,-.028,tan),(.022,.048,tand)):
        tip=h+Vector((top,.004,.10)); tube('palm',[h+Vector((x,.004,.025)),h+Vector(((x+top)/2-.004,0,.07)),tip],[.014,.022,.003],m,K,seg=8,n=6,flatten=.45,up=(0,1,0))
        tube('palm',[h+Vector(((x+top)/2,-.011,.052)),h+Vector(((x*.3+top*.7),-.011,.085))],[.009,.002],pink,K,seg=5,n=3)
    tube('palm',[c+Vector((-.092,-.022,.062)),c+Vector((-.066,-.032,.052)),c+Vector((-.048,-.022,.07))],.0095,toon('tee-yellow','#ffca3a',shade=srgb('#c48f98')),K,seg=6,n=6)
    for dx,k in((-.06,-.012),(-.03,.006),(.032,-.006),(.062,.014)):
        foot=c+Vector((dx+k,0,-.125)); tube('palm',[c+Vector((dx,0,-.03)),foot],[.013,.0075],tand,K,seg=6,n=3); ball('palm',.012,foot,ink,K,seg=8)
    big=Matrix.Translation(c)@Matrix.Scale(1.3,4)@Matrix.Translation(-c)
    for o in list(K.children)[1:]: o.data.transform(big@o.matrix_basis); o.matrix_basis=Matrix()     # all but the stick
    in_hand(K)
    return P
def selancar(loc,turn):
    P=empty('Selancar',loc,turn,1.06); sk=skin('skin-selancar','#c48456','selancar'); s2=skin('skin-selancar-b','#c48456'); w=WHITE()
    hair=toon('surf-hair','#553320',shade=srgb('#8c6a98')); sun=toon('surf-sun','#c8964e',shade=srgb('#b8788c'))
    suit=toon('wetsuit','#2196c8',shade=srgb('#8478b8')); suitd=toon('wetsuit-d','#15709e',shade=srgb('#8478b8')); yl=toon('tee-yellow','#ffca3a',shade=srgb('#c48f98'))
    orange=toon('board-orange','#f6854c',shade=srgb('#b8788c'),gloss=.35); navy=toon('surf-navy','#294a86')
    for s in(-1,1):
        leg(P,s,s2,shoe=toon('slipper','#f28c28',shade=srgb('#b8788c')),x=.086)
        # neither leg of the shorts crosses the middle, or that part would go with the other leg
        tube('shorts',[(s*.082,0,.42),(s*.086,0,.25)],[.080,.084],navy,P,n=5); tube('shorts',[(s*.0855,0,.27),(s*.0852,0,.29)],.0852,yl,P,n=1)
    lathe('hips',[(.25,.09,.045),(.4,.14,.11),(.45,.14,.11)],navy,parent=P,cap=True,seg=32)
    B=[(.41,.150,.120),(.46,.140,.112),(.56,.138,.108),(.66,.158,.118),(.70,.156,.114),(.76,.116,.088),(.80,.056,.052)]
    lathe('suit',B,suit,parent=P,seg=44); lathe('hemb',[(.408,.154,.124),(.435,.152,.122)],suitd,parent=P,seg=44)
    lathe('collar',[(.775,.092,.076),(.81,.068,.064),(.822,.055,.052)],suitd,parent=P,seg=28)
    for s in(-1,1): tube('seam',[front(B,s*.082,z,.006) for z in(.755,.68,.58,.48,.43)],.0075,yl,P,seg=5,n=10,flatten=.5,up=(0,-1,0))
    tube('wave',[front(B,x,.59+.022*sin(x*90),.012) for x in(-.052,-.035,-.017,0,.017,.035,.052)],.0105,w,P,seg=6,n=18)
    for s in(-1,1): arm(P,(s*.14,0,0),None,None,s2,suit,1.,r=(.07,.062,.052),cuff=suitd)
    neck(P,s2); H=headroot(P,(2,0,0)); head(H,sk); scalp(H,hair,out=1.045,front=.55,side=-.2,back=-.65)
    # long, parted a little to one side, the ends by his shoulders
    for a,b,wd,z,m in((-30,-60,.064,.16,hair),(-12,-36,.056,.34,sun),(4,-14,.05,.48,hair),(22,44,.058,.32,hair),(36,66,.052,.08,sun)):
        lock('bang',[on_head(a*.4,.95,1.06),on_head(a,.76,1.15),on_head((a+b)/2,.56,1.16),on_head(b,z,1.11)],wd,m,H)
    for s in(-1,1):
        for th,wd,m,x in((66,.058,hair,.235),(96,.07,hair,.262),(130,.075,hair,.205)):
            lock('sidelock',[on_head(s*th,.62,1.09),on_head(s*(th+6),.0,1.15),(s*x,on_head(s*th,-.3,1.1).y,-.20),(s*(x+.014),on_head(s*th,-.3,1.1).y*.9,-.34)],wd,m,H)
        lock('sidelock',[on_head(s*78,.6,1.13),on_head(s*82,.05,1.20),(s*.262,-.04,-.19),(s*.25,-.06,-.31)],.02,sun,H)
    lock('braid',[on_head(180,.5,1.06),(0,.235,-.08),(0,.165,-.22),(0,.14,-.31)],.11,hair,H,.35)
    # his board, on his back and upright: it shows beside his head and above it
    C=(-.245,.208,.86); R=(radians(-5),radians(-13),0); L=.585
    M=Matrix.Translation(C)@Euler(R).to_matrix().to_4x4()
    wide=lambda t:.14*max(0,1-abs(t)**(2.2 if t<0 else 1.8))**.62
    prof=[(t*L,wide(t)+.004,.006+.018*(1-t*t)) for t in(-1,-.93,-.8,-.6,-.35,-.1,.15,.4,.62,.8,.93,1)]
    lathe('board',prof,orange,C,seg=20,parent=P,rot=R)
    for z0,z1,m in((-.085,-.02,w),(-.14,-.10,suit)):
        lathe('boardband',[(z,wide(z/L)+.009,.0275) for z in(z0,z1)],m,C,seg=20,parent=P,rot=R)
    tube('boardline',[M@Vector((0,-.027,t*L)) for t in(-.82,-.5,-.1,.3,.6,.9)],.0065,w,P,seg=4,n=10)
    for k in range(5):
        a=2*pi*k/5; ball('boardpetal',(.031,.008,.031),M@Vector((sin(a)*.033,-.032,.335+cos(a)*.033)),w,P,seg=10,rot=R)
    ball('boardeye',(.019,.01,.019),M@Vector((0,-.041,.335)),yl,P,seg=8)
    strap=toon('leather-d','#70431f')
    tube('strap',[(-.115,.15,.70),(-.11,.075,.79),(-.092,-.035,.805),front(B,-.062,.72,.014),front(B,.01,.62,.014),front(B,.085,.52,.014),(.142,-.06,.455),(.14,.05,.45),(.04,.13,.47),(-.09,.165,.50)],.019,strap,P,seg=8,n=30,flatten=.45)
    box('strap-buckle',(.044,.018,.04),front(B,-.028,.667,.022),yl,.006,rot=(0,radians(-35),0),parent=P)
    return P
def konten(loc,turn):
    P=empty('Konten',loc,turn,1.0); sk=skin('skin-konten','#f2bd96','konten'); s2=skin('skin-konten-b','#f2bd96'); w=WHITE(); red=red_()
    hair=toon('lilac','#b88fe0',shade=srgb('#8478b8'),gloss=.3); hd=toon('lilac-d','#9a70c8',shade=srgb('#8478b8')); mint=toon('mint','#72d0b6',shade=srgb('#7c86b8')); mintd=toon('mint-d','#48ab92',shade=srgb('#7c86b8')); teal=toon('lari','#16a3b4'); yl=toon('tee-yellow','#ffca3a',shade=srgb('#c48f98'))
    skirt=toon('skirt-plum','#553f70',shade=srgb('#8478b8'))
    for s in(-1,1): leg(P,s,s2,shoe=w,sock=w,x=.072); ball('shoe',(.054,.090,.016),(s*.072,-.028,.012),mintd,P,seg=14)
    lathe('skirt',[(.29,.182,.158),(.31,.180,.156),(.43,.142,.116),(.46,.136,.108)],skirt,parent=P,seg=44,fold=pleats(10,.05))
    B=[(.44,.138,.110),(.50,.128,.100),(.58,.128,.102),(.66,.140,.110),(.70,.136,.102),(.76,.102,.080),(.80,.052,.048)]
    lathe('tee',B,w,parent=P,seg=44)
    J=[(.43,.158,.130),(.50,.146,.118),(.58,.144,.118),(.66,.156,.124),(.70,.152,.116),(.76,.114,.090),(.805,.064,.058)]
    open_coat(P,'jk',mint,J,.50)
    for s in(-1,1): tube('lapel',[(s*.055,-.072,.805),front(J,s*.078,.73,.008),front(J,s*.072,.60,.008),front(J,s*.076,.445,.008)],[.020,.023,.016,.014],mintd,P,seg=8,n=12,flatten=.35,up=(0,-1,0))
    plate(P,'play',red,[(-.030,front(B,0,.625,.012).y,.662),(.042,front(B,0,.625,.012).y,.622),(-.030,front(B,0,.625,.012).y,.582)],.008)
    for s in(-1,1): arm(P,(s*.135,0,0),None,None,s2,mint,1.,r=(.066,.06,.054),cuff=mintd)
    neck(P,s2); H=headroot(P,(3,0,0)); head(H,sk,False); scalp(H,hair,out=1.06,front=.56,side=-.3,back=-.7)
    for a,z in[(-52,.30),(-32,.40),(-11,.44),(10,.44),(31,.40),(52,.30)]:
        lock('bang',[on_head(a*.35,.96,1.07),on_head(a*.8,.80,1.17),on_head(a,.60,1.18),on_head(a*1.04,z,1.11)],.064,hair,H)
    for s in(-1,1):
        lock('sidelock',[on_head(s*62,.66,1.10),on_head(s*76,.05,1.17),(s*.246,-.07,-.20),(s*.235,-.095,-.36),(s*.20,-.115,-.45)],.066,hair,H,.55)
        lock('sidelock',[on_head(s*100,.66,1.09),on_head(s*104,.0,1.18),(s*.272,.07,-.20),(s*.262,.05,-.34),(s*.235,.03,-.44)],.085,hair,H,.55)
        ball('ering',(.028,.028,.028),(s*.243,-.075,-.085),teal,H,seg=10)
    tube('braid',[on_head(180,.55,1.06),(0,.245,-.05),(0,.19,-.24),(0,.155,-.40),(0,.15,-.47)],[.09,.19,.17,.13,.03],hd,H,seg=14,n=14,flatten=.32,up=(0,1,0))
    # the pin with a star
    pin=on_head(43,.60,1.19); ball('pin',(.044,.02,.044),pin,yl,H,seg=14,rot=(radians(-25),0,radians(35)))
    n=Vector((sin(radians(40))*.8,-cos(radians(40))*.8,.45)).normalized(); c=pin+n*.024; x=n.cross(Vector((0,0,1))).normalized(); z=x.cross(n)
    plate(H,'pinstar',red,[tuple(c+(x*sin(i*pi/5)+z*cos(i*pi/5))*(.040 if i%2==0 else .018)) for i in range(10)],.008)
    # her phone on a stick, over her shoulder
    K=holds(P); ink=INK(); steel=toon('steel','#a7b0c4',gloss=.5); sky=toon('screen','#bfe4f4',shade=srgb('#8e96c4')); c=Vector((-.455,-.075,1.075))
    tube('palm',[GRIP+Vector((.02,0,-.055)),GRIP,c+Vector((.012,0,-.09))],.0105,steel,K,seg=6,n=6)
    tube('palm',[GRIP+Vector((.022,0,-.062)),GRIP+Vector((-.026,0,.052))],.019,ink,K,seg=8,n=3)
    box('palm',(.128,.028,.215),c,ink,.014,parent=K); box('palm',(.104,.006,.172),c+Vector((0,-.016,.006)),sky,.002,parent=K)
    ball('palm',(.026,.005,.026),c+Vector((-.004,-.021,.028)),hair,K,seg=10); ball('palm',(.017,.006,.019),c+Vector((-.004,-.023,.022)),s2,K,seg=8)
    ball('palm',(.033,.005,.035),c+Vector((-.004,-.019,-.038)),mint,K,seg=10); ball('palm',.011,c+Vector((0,-.018,-.094)),red,K,seg=8)
    for x,z in((.024,.066),(.040,.066)): ball('palm',(.013,.004,.013),c+Vector((x,-.020,z)),toon('flower-pink','#ee5c9c',shade=srgb('#a878b8')),K,seg=8)
    in_hand(K)
    return P
def cilik(loc,turn):
    P=empty('Cilik',loc,turn,.86); sk=skin('skin-cilik','#d99a68','cilik'); s2=skin('skin-cilik-b','#d99a68'); hair=glossy('hair-dark','#4b2c37','#a9707f'); w=WHITE(); red=red_(); gold=toon('gold','#f5c542')
    suit=toon('suit-navy','#33446e',shade=srgb('#8478b8')); suitd=toon('suit-navy-d','#232f52',shade=srgb('#8478b8'))
    # wider than the trousers are thick (.085): what crosses the middle would go with the other leg
    for s in(-1,1): leg(P,s,s2,shoe=toon('black-leather','#23222a',gloss=.5),trouser=suitd,x=.087)
    lathe('hips',[(.25,.09,.045),(.4,.14,.11),(.45,.14,.11)],suitd,parent=P,cap=True,seg=32)
    B=[(.39,.170,.140),(.46,.158,.130),(.56,.146,.118),(.66,.152,.114),(.70,.148,.108),(.76,.11,.085),(.80,.056,.052)]
    lathe('jk',B,suit,parent=P,seg=44)
    # the white V of his shirt, on the curve of the jacket
    vs=[];fs=[];zs=(.60,.66,.72,.77,.80)
    for z in zs:
        half=.075*min(1,(z-.60)/.16)*(1 if z<.79 else .7)
        for k in(-1,-.5,0,.5,1): vs.append(tuple(front(B,k*half,z,.005)))
    for i in range(len(zs)-1):
        for k in range(4): a=i*5+k; fs.append((a,a+1,a+6,a+5))
    obj('shirtfront',(vs,[],fs),w,parent=P)
    for s in(-1,1): tube('lapel',[(s*.052,-.07,.805),front(B,s*.082,.75,.009),front(B,s*.060,.68,.009),front(B,s*.004,.595,.009)],[.016,.027,.02,.006],suitd,P,seg=8,n=12,flatten=.32,up=(0,-1,0))
    for z in(.54,.47): ball('btn',.013,front(B,0,z,.008),gold,P,seg=8)
    plate(P,'square',red,[tuple(front(B,x,z,.012)) for x,z in((.062,.655),(.108,.655),(.088,.625))],.006)
    for s in(-1,1): tube('collarw',[(s*.008,-.082,.808),(s*.05,-.105,.80),(s*.072,-.098,.778)],[.012,.018,.006],w,P,seg=6,n=6,flatten=.45,up=(0,-1,0))
    # the bow tie, red with dots
    y=front(B,0,.752,.026).y
    for s in(-1,1):
        tube('bowtie',[(0,y,.752),(s*.04,y-.006,.752),(s*.092,y+.012,.752)],[.015,.036,.042],red,P,seg=10,n=8,flatten=.34,up=(0,-1,0))
        for x,z in((.048,.766),(.074,.742)): ball('dot',.0075,(s*x,y-.020+x*.1,z),CREAM(),P,seg=6)
    ball('bowknot',(.022,.018,.026),(0,y-.008,.752),toon('red-dark','#b52a24',shade=srgb('#8c5f8f')),P,seg=10)
    for s in(-1,1):
        arm(P,(s*.135,0,0),None,None,s2,suit,.94,r=(.068,.062,.056),cuff=w)
    neck(P,s2); H=headroot(P,(2,0,0)); head(H,sk); scalp(H,hair,out=1.04,front=.60,side=-.05,back=-.55)
    # slick, parted on one side
    for a,z0,z1 in((-20,.66,.42),(-2,.74,.50),(18,.82,.56)):
        lock('slick',[on_head(-42,z0,1.06),on_head(a,z0+.14,1.13),on_head(a+34,z0+.04,1.13),on_head(a+62,z1,1.08)],.064,hair,H,.4)
    lock('slick',[on_head(-40,.70,1.07),on_head(-58,.66,1.11),on_head(-74,.46,1.09),on_head(-84,.18,1.06)],.055,hair,H,.4)
    lock('part',[on_head(-33,.60,1.075),on_head(-46,.80,1.10),on_head(-80,.90,1.09),on_head(-135,.84,1.07)],.011,toon('part-skin','#d9a070',shade=srgb('#c48f98')),H,.3)
    for s in(-1,1): lock('sideb',[on_head(s*78,.46,1.07),on_head(s*86,.12,1.09),on_head(s*88,-.12,1.07)],.035,hair,H)
    # the briefcase hangs from the hand that does not pay
    K=holds(P); brown=toon('leather','#96602c'); dark=toon('leather-d','#70431f'); c=Vector((-.272,-.095,.315))
    box('palm',(.172,.068,.128),c,brown,.018,parent=K); box('palm',(.176,.074,.040),c+Vector((0,0,.047)),dark,.012,parent=K)
    box('palm',(.034,.012,.040),c+Vector((0,-.040,.022)),gold,.004,parent=K)
    tube('palm',[c+Vector((-.035,0,.062)),c+Vector((-.022,0,.108)),GRIP+Vector((-.01,0,-.012)),GRIP+Vector((.014,0,-.012)),c+Vector((.048,0,.062))],.0105,dark,K,seg=8,n=16)
    in_hand(K)
    return P
BRANCH=dict(Syal=(syal,1.0),Dalang=(dalang,1.08),Selancar=(selancar,1.06),Konten=(konten,1.0),Cilik=(cilik,.86))

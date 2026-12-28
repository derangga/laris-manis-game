# The market of World 2: the stall, the street with the other stalls, and the goods. Run scene3.py and marketpeople3.py first.
GREEN='#2e9560'
def plain(name,c,**k): return toon(name,c,**k)
def picture(name,file,par,w,h,loc,rot=(0,0,0)):
    "a flat picture that faces -y"
    o=obj(name,([(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[],[(0,1,2,3)]),label('l-'+file,file+'.png'),loc,parent=par,smooth=False,rot=rot); l=o.data.uv_layers.new(name='uv')
    for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]): l.data[i].uv=q
    return o
def leaf(par,pts,w,mat,fl=.22,up=(0,1,0)): return tube('leaf',pts,[w*.35,w,w*.8,.002],mat,par,seg=8,n=8,flatten=fl,up=up)
# ---- the goods, larger than those of the warung: they have no name on them ----
def pisang(e):
    y=[plain('banana','#ffd23c',gloss=.35),plain('banana-tip','#7a5a2a'),plain('banana-stem','#b0a23a')]
    for k,(a,d) in enumerate(((-52,.03),(-20,-.035),(14,-.045),(48,.015))):
        s=sin(radians(a)); P=[(s*.012,.02,.292),(s*.075,.0+d*.6,.235),(s*.155,-.02+d,.145),(s*.185+.012*k-.02,-.045+d,.048)]; tube('ban',P,[.017,.041,.047,.041,.014],y[0],e,seg=10,n=12); c=spline(P,12); tube('bt',[c[-1]+(c[-1]-c[-2])*-.25,c[-1]+(c[-1]-c[-2])*.45],[.0155,.010],y[1],e,seg=8,n=1)
    tube('bs',[(0,.022,.268),(0,.03,.31),(.008,.035,.345)],[.034,.027,.022],y[2],e,seg=10,n=4); tube('bt',[(.008,.035,.342),(.0085,.036,.352)],.0225,y[1],e,seg=10,n=1)
def tomat(e):
    ball('to',(.145,.138,.118),(0,0,.116),plain('tomato','#e83e30',gloss=.8),e,seg=28,shape=lambda c:(c[0]*(1+.035*cos(5*math.atan2(c[1],c[0]))*abs(c[2])),c[1],c[2]-(.17*max(0,1-math.hypot(c[0],c[1])*2.4) if c[2]>0 else 0)))
    g=plain('leaf-d','#3f8f3c')
    for k in range(6): a=2*pi*k/6+.3; lock('leaf',[(0,0,.222),(cos(a)*.05,sin(a)*.05,.236),(cos(a)*.092,sin(a)*.09,.212),(cos(a)*.118,sin(a)*.112,.188)],.026,g,e,.35)
    tube('bs',[(0,0,.215),(.004,.0,.25),(.018,0,.278)],[.013,.011,.013],g,e,seg=8,n=4)
def wortel(e):
    o=plain('carrot','#f58a2a',gloss=.35); d=plain('carrot-d','#cf6a16'); g=[plain('leaf','#5daa45'),plain('leaf-d','#3f8f3c')]
    for x,a,y in((-.066,-13,.01),(.066,13,.01),(0,0,-.05)):
        t=empty('w',(x,y,.02),0); t.parent=e; t.rotation_euler=(radians(-14),radians(a),0)
        tube('ca',[(0,0,.0),(0,0,.09),(0,0,.17),(0,0,.212)],[.008,.036,.054,.05,.024],o,t,seg=12,n=12)
        for z,s in((.07,1),(.115,-1),(.15,1)): r=.012+z*.27; tube('cl',[(s*r*.05,-r*1.02,z),(s*r*.62,-r*.80,z+.003)],.0045,d,t,seg=5,n=3)
        for k in range(5): q=(k-2)*.42; l=.150-.014*abs(k-2); leaf(t,[(0,0,.200),(sin(q)*l*.35,.008*(k%2),.200+cos(q)*l*.4),(sin(q)*l*.75,.012*(k%2),.200+cos(q)*l*.78),(sin(q)*l*1.12,.0,.200+cos(q)*l)],.021,g[k%2],.45)
def jagung(e):
    c=tex('jagung','jagung.png',(1,1),shade=srgb('#c48f98'),gloss=.25); g=[plain('husk','#7cc04e'),plain('leaf','#5daa45')]
    o=lathe('co',[(.02,.055,.055),(.07,.083,.083),(.14,.092,.092),(.21,.084,.084),(.27,.062,.062),(.315,.03,.03),(.325,0,0)],c,parent=e,seg=24,uv=(2,5.6))
    for a,l,w,k in((-62,.225,.078,0),(62,.225,.078,0),(180,.27,.085,1),(-16,.115,.07,1),(20,.105,.066,0)):
        r=radians(a); x,y=sin(r),-cos(r); lock('husk',[(x*.02,y*.02,.0),(x*.095,y*.095,.055),(x*.118,y*.118,l*.62),(x*(.135+.05*(l>.2)),y*.135,l)],w,g[k],e,.28)
def cabai(e):
    r=plain('chili','#e02a22',gloss=.85); g=plain('leaf-d','#3f8f3c')
    for x,l,b,y in((-.088,.27,-.05,.01),(.0,.30,-.035,-.03),(.088,.27,-.01,.01)):
        tube('ch',[(x+.028,y+.02,l),(x+.03,y,l*.70),(x+.014,y-.01,l*.36),(x+b,y-.015,.018)],[.031,.039,.034,.024,.004],r,e,seg=12,n=14)
        ball('cap',(.034,.034,.021),(x+.028,y+.02,l+.004),g,e,seg=12); tube('bs',[(x+.028,y+.02,l+.01),(x+.034,y+.022,l+.04),(x+.052,y+.024,l+.068)],[.012,.010,.012],g,e,seg=7,n=4)
def ikan(e):
    b=plain('fish','#5aa0cf',gloss=.7); w=plain('fish-w','#e6f3fa'); d=plain('fish-d','#2f6f9f'); lf=plain('leaf','#5daa45'); ld=plain('leaf-d','#3f8f3c')
    # it lies on a banana leaf, its side turned to the child
    lock('leaf',[(-.185,-.02,.020),(-.08,-.03,.014),(.08,-.03,.014),(.185,-.02,.022)],.095,lf,e,.10); tube('cl',[(-.17,-.045,.028),(0,-.062,.026),(.17,-.045,.030)],.005,ld,e,seg=5,n=6)
    t=empty('f',(-.012,0,.103)); t.parent=e; t.rotation_euler=(radians(-24),radians(-7),0)
    body=lambda c:(c[0],c[1]*(1-.25*max(0,c[0])),c[2]*(1-.42*max(0,c[0])**1.5))
    ball('fb',(.158,.054,.083),(-.02,0,0),b,t,seg=28,shape=body); ball('fw',(.140,.0485,.062),(-.022,-.0085,-.021),w,t,seg=24,shape=body)
    for s in(1,-1): tube('fin',[(.105,0,0),(.150,0,s*.030),(.196,0,s*.072),(.214,0,s*.104)],[.022,.036,.034,.006],d,t,seg=8,n=8,flatten=.25,up=(0,1,0))
    tube('fin',[(-.075,0,.060),(-.03,0,.086),(.03,0,.082),(.085,0,.050)],[.010,.036,.034,.006],d,t,seg=8,n=8,flatten=.25,up=(0,1,0)); tube('fin',[(-.050,-.050,-.010),(-.018,-.062,-.024),(.014,-.060,-.044),(.03,-.056,-.054)],[.010,.026,.024,.004],d,t,seg=8,n=8,flatten=.35,up=(0,1,0))
    tube('cl',[(-.090,-.0465,.050),(-.074,-.053,.012),(-.086,-.049,-.034)],.0058,d,t,seg=6,n=8)
    ball('ew',(.0205,.010,.0205),(-.122,-.040,.020),plain('white','#fdf8ee'),t,seg=14); ball('eb',(.0125,.008,.0135),(-.125,-.0485,.020),plain('eye','#2a1a16',gloss=.9),t,seg=12); tube('cl',[(-.176,-.012,-.008),(-.155,-.031,-.017),(-.140,-.037,-.012)],.0045,d,t,seg=5,n=5)
def kelapa(e):
    br=plain('coco','#7d4f30',gloss=.25); dk=plain('coco-d','#4c2d1b'); wh=plain('coco-w','#fffaf0'); wa=plain('coco-in','#cfeef0',gloss=.6)
    ball('kb',(.118,.114,.118),(.082,.095,.118),br,e,seg=24)
    for a in range(9): q=2*pi*a/9; tube('cl',[(.082+sin(q)*.1195*sin(t),.095-cos(q)*.1155*sin(t),.118+.1195*cos(t)) for t in(.35,.8,1.3,1.8)],.0045,dk,e,seg=5,n=8)
    for x,z in((-.022,.012),(.022,.012),(0,-.024)): v=Vector((.02+x*1.2,-.62,.62+z*4)).normalized(); ball('ke',(.0125,.0125,.0125),(.082+v.x*.115,.095+v.y*.111,.118+v.z*.115),dk,e,seg=10)
    h=empty('half',(-.070,-.068,.096)); h.parent=e; h.rotation_euler=(radians(58),0,radians(-12))        # the open half looks at the child
    lathe('ks',[(-.085,.0,.0),(-.080,.045,.045),(-.058,.085,.085),(-.026,.107,.107),(.0,.113,.113)],br,parent=h,seg=28); lathe('kr',[(.0,.113,.113),(.006,.108,.108),(.006,.101,.101)],dk,parent=h,seg=28)
    lathe('kw',[(.006,.103,.103),(.007,.074,.074),(-.018,.066,.066)],wh,parent=h,seg=28); lathe('ki',[(-.012,.0675,.0675),(-.013,.0,.0)],wa,parent=h,seg=28)
GOODS=dict(pisang=pisang,ikan=ikan,kelapa=kelapa,jagung=jagung,wortel=wortel,tomat=tomat,cabai=cabai)
def good(kind,loc,turn=0): e=empty(kind,loc,turn); GOODS[kind](e); return e
def uang(n,loc,w=.1,h=.056):
    "the note of 10 or 20, with its number on both sides"
    e=empty('uang%d'%n,loc); box('no',(2*w,.008,2*h),(0,0,0),plain('note%d'%n,{10:'#8a5fcb',20:'#3f9f5f'}[n]),.003,parent=e)
    picture('nn','uang%d'%n,e,2*w-.004,2*h-.004,(0,-.0048,0)); picture('nn','uang%d'%n,e,2*w-.004,2*h-.004,(0,.0048,0),(0,0,pi)); return e
# ---- the stall ----
def bamboo(name,a,b,r=.036):
    a,b=Vector(a),Vector(b); m=plain('bamboo','#d9b45a',shade=srgb('#b08aa0'),gloss=.3); tube(name,[a,b],r,m,seg=10,n=1); L=(b-a).length; d=(b-a)/L
    for k in range(1,int(L/.42)+1): p=a+d*(.42*k-.1); tube('node',[p-d*.012,p+d*.012],r*1.16,plain('bamboo-d','#a87f35'),seg=10,n=1)
def awning(x0,x1,ya,za,yb,zb,cols,c1,c2='#fff3da',par=None,flap=.12,sag=.05,m=8,ns=4):
    "stripes that sag a little, with round flaps in front"
    vs=[];fs=[];mi=[];w=x1-x0
    for j in range(m+1):
        t=j/m
        for i in range(cols*ns+1): q=(i%ns)/ns; vs.append((x0+w*i/(cols*ns),ya+(yb-ya)*t,za+(zb-za)*t-sag*sin(pi*t)-.012*sin(pi*q)))
    n=cols*ns+1
    for j in range(m):
        for i in range(cols*ns): fs.append((j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i)); mi.append((i//ns)%2)
    mats=[plain('cloth'+c1,c1,shade=srgb('#8f82b8')),plain('cloth'+c2,c2,shade=srgb('#a99fcb'))]
    a=obj('awning',(vs,[],fs),mats,parent=par); a.data.polygons.foreach_set('material_index',mi); a.modifiers.new('t','SOLIDIFY').thickness=.02
    vs=[];fs=[];mi=[]; q=w/cols
    for c in range(cols):
        l=x0+c*q; i=len(vs); vs+=[(l,ya,za),(l+q,ya,za),(l+q,ya-.015,za-flap)]
        for k in range(1,8): g=pi*k/8; vs.append((l+q/2+cos(g)*q/2,ya-.02,za-flap-sin(g)*q*.36))
        vs.append((l,ya-.015,za-flap)); fs.append(tuple(range(i,len(vs)))); mi.append(c%2)
    a=obj('flaps',(vs,[],fs),mats,smooth=False,parent=par); a.data.polygons.foreach_set('material_index',mi); a.modifiers.new('t','SOLIDIFY').thickness=.014
def heap(par,kind,x,y,z,w,d,n,r,seed=1):
    "a pile of round things"
    R=random.Random(seed); c={'tomato':'#ea4a36','orange':'#f59a2e','lime':'#8cc63f','cabbage':'#a5d46a','bun':'#e2a35a','eggplant':'#7a4a9c','mango':'#f7b23a','melon':'#3f8f4a','chili':'#e02a22'}[kind]; m=plain('fr-'+kind,c,gloss=.5)
    for i in range(n):
        k=i/n; q=1-k*.62; ball('fr',(r,r,r*(.8 if kind in('bun','cabbage') else .95)),(x+R.uniform(-1,1)*(w/2-r)*q,y+R.uniform(-1,1)*(d/2-r)*q,z+r*.5+k*r*1.5),m,par,seg=12)
def crate(x,y,turn,kind,n=16,r=.085,z=0,par=None,tilt=0):
    e=empty('crate',(x,y,z),turn); e.parent=par; e.rotation_euler[0]=radians(tilt); w=wood('wood-top','#f2b95c','#ffd383',0); d=wood('wood-dark','#b9713a','#d28b4c',0)
    for h in(.07,.19,.31):
        for q in(-1,1): box('cr',(.74,.03,.095),(0,q*.25,h),w,.008,parent=e); box('cr',(.03,.5,.095),(q*.37,0,h),w,.008,parent=e)
    for a in(-1,1):
        for b in(-1,1): box('cp',(.055,.055,.37),(a*.345,b*.225,.185),d,.008,parent=e)
    box('cb',(.70,.46,.02),(0,0,.26),d,.004,parent=e); heap(e,kind,0,0,.27,.7,.46,n,r,int(abs(x*7+y*3))+1); return e
def stand(x,y,turn,sign,color,heaps,w=2.1):
    "one of the other stalls"
    e=empty('stand',(x,y,0),turn); up=wood('wood-up','#b9713a','#d28b4c',2); top=wood('wood-top','#f2b95c','#ffd383',0); cr=CREAM(); H=.62
    box('sb',(w,.62,H),(0,0,H/2),up,.015,parent=e); box('st',(w+.14,.74,.05),(0,0,H+.02),top,.012,parent=e); box('trim',(w+.02,.02,.09),(0,-.315,H-.10),plain('cloth'+color,color),.005,parent=e)
    for k in(-1,1): tube('sp',[(k*(w/2-.03),-.30,H),(k*(w/2-.03),-.30,1.53)],.026,plain('bamboo','#d9b45a',shade=srgb('#b08aa0'),gloss=.3),e,seg=8,n=1); tube('sp',[(k*(w/2-.03),.42,0),(k*(w/2-.03),.42,1.86)],.026,plain('bamboo','#d9b45a',shade=srgb('#b08aa0'),gloss=.3),e,seg=8,n=1)
    awning(-w/2-.16,w/2+.16,-.52,1.52,.55,1.98,9,color,par=e,flap=.09,sag=.03,m=5,ns=3)
    b=empty('sg',(0,-.565,1.79)); b.parent=e; b.rotation_euler=(radians(-12),0,0); box('board',(1.0,.045,.33),(0,.03,0),up,.02,parent=b); picture('name',sign,b,.93,.29,(0,.004,0))
    q=(w-.1)/len(heaps)
    for i,(k,n,r) in enumerate(heaps): heap(e,k,-w/2+.05+q*(i+.5),0,H+.04,q-.02,.56,n,r,i+3)
    return e
def market_stall():
    into('Stall'); top=wood('wood-top','#f2b95c','#ffd383',0); dk=wood('wood-dark','#b9713a','#d28b4c',0); up=wood('wood-up','#b9713a','#d28b4c',2); W=2.9
    for i in range(3): box('plank',(W+.16,.205,.045),(0,-.21+.21*i,CT-.022),top,.012)
    box('edge',(W+.2,.05,.09),(0,-.335,CT-.04),dk,.015); box('base',(W-.05,.5,CT-.09),(0,0,(CT-.09)/2+.02),up,.01); box('foot',(W+.05,.56,.07),(0,0,.035),dk,.012)
    n=13
    for i in range(n): w=(W-.1)/n; box('slat',(w-.018,.03,CT-.16),(-(W-.1)/2+w*(i+.5),-.262,(CT-.16)/2+.075),up if i%2 else dk,.008)
    # a cloth over the edge, in the colors of the roof
    cols=15; vs=[];fs=[];mi=[]; w=(W+.02)/cols
    for c in range(cols):
        l=-(W+.02)/2+c*w; i=len(vs); vs+=[(l,-.366,CT-.06),(l+w,-.366,CT-.06),(l+w,-.374,CT-.115)]
        for k in range(1,8): g=pi*k/8; vs.append((l+w/2+cos(g)*w/2,-.376,CT-.115-sin(g)*.055))
        vs.append((l,-.374,CT-.115)); fs.append(tuple(range(i,len(vs)))); mi.append(c%2)
    a=obj('valance',(vs,[],fs),[plain('cloth'+GREEN,GREEN,shade=srgb('#8f82b8')),plain('cloth#fff3da','#fff3da',shade=srgb('#a99fcb'))],smooth=False); a.data.polygons.foreach_set('material_index',mi); a.modifiers.new('t','SOLIDIFY').thickness=.008
    # the roof is high, and open on the left: from there the customers come out of the street
    X0,X1,Y0,Y1=-1.52,2.0,.32,1.62
    for x in(X0,X1): bamboo('post',(x,Y0,0),(x,Y0,2.66)); bamboo('post',(x,Y1,0),(x,Y1,2.84))
    bamboo('beam',(X0-.43,-.23,2.545),(X1+.43,-.23,2.545),.022)
    awning(X0-.45,X1+.45,-.30,2.60,1.80,2.98,14,GREEN,sag=.03)
    # what hangs from the beam: bananas and garlic
    B=empty('sisir',(-1.02,-.25,2.16)); tube('bs',[(0,0,.42),(0,0,0)],.012,plain('banana-stem','#b0a23a'),B,seg=6,n=1); ye=plain('banana','#ffd23c',gloss=.35)
    for r in range(3):
        for k in range(6): a=2*pi*k/6+r*.5; tube('ban',[(0,0,-r*.10),(cos(a)*.08,sin(a)*.08,-.02-r*.10),(cos(a)*.125,sin(a)*.125,.055-r*.10),(cos(a)*.13,sin(a)*.13,.125-r*.10)],[.010,.027,.029,.025,.008],ye,B,seg=8,n=6)
    for x in(-.66,1.52):
        tube('string',[(x,-.25,2.56),(x,-.25,1.90)],.006,plain('string','#6b5a4a'),n=1,seg=5)
        for k in range(6): ball('garlic',(.058,.056,.066),(x+(.036 if k%2 else -.036),-.255,1.91+k*.082),plain('garlic','#fbf3e6',shade=srgb('#c9b4c0'),gloss=.3),seg=14,rot=(0,(-.55 if k%2 else .55),0),shape=lambda c:(c[0]*(1+.10*cos(6*math.atan2(c[1],c[0])))*(1-.62*max(0,c[2])**1.2),c[1]*(1-.62*max(0,c[2])**1.2),c[2]*(1.35 if c[2]>0 else .8)))
        lock('straw',[(x-.02,-.27,1.90),(x+.02,-.275,2.08),(x-.015,-.275,2.24),(x+.01,-.26,2.40)],.022,plain('straw','#c9b36a'),empty('garlics',(0,0,0)),.6)
    # boxes of vegetables behind the cousins
    box('bench',(2.3,.5,.05),(.55,1.62,.16),dk,.01)
    for x in(-.4,1.5): box('leg2',(.06,.44,.14),(x,1.62,.07),up,.01)
    crate(-.20,1.62,0,'tomato',z=.185,n=14); crate(.62,1.62,2,'cabbage',z=.185,n=9,r=.12); crate(1.42,1.62,-2,'orange',z=.185,n=14)
def paving(area=(-12,12,-5.5,18),more=None):
    "sand and large warm tiles, laid by hand. No grass: this is a market. more: the finer paint of grounds.py"
    into('Ground'); x0,x1,y0,y1=area
    def f(n):
        p=n.add('ShaderNodeNewGeometry').outputs['Position']; nn=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':1.6}); sc=n.add('ShaderNodeVectorMath',operation='SCALE',ins={0:nn.outputs[1]}); sc.inputs[3].default_value=.16; v=n.add('ShaderNodeVectorMath',operation='ADD',ins={0:p,1:sc.outputs[0]}).outputs[0]
        b=n.add('ShaderNodeTexBrick',offset=.5,ins={'Vector':v,'Color1':(0,0,0,1),'Color2':(1,1,1,1),'Mortar':(.5,.5,.5,1),'Scale':1.,'Mortar Size':.015,'Mortar Smooth':.25,'Brick Width':.94,'Row Height':.62}); t=n.add('ShaderNodeRGBToBW',ins={'Color':b.outputs[0]}).outputs[0]
        c=n.mix(n.smooth(t,.1,.9),srgb('#e9c998'),srgb('#dcb184')); c=n.mix(n.math('MULTIPLY',n.smooth(t,.62,.7),.55),c,srgb('#e6bfa0'))
        m=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':5.,'Detail':5.}).outputs[0]; c=n.mix(n.math('MULTIPLY',n.smooth(m,.5,.75),.4),c,srgb('#f6e3bd')); c=n.mix(n.math('MULTIPLY',n.smooth(m,.48,.25),.25),c,srgb('#b98f78')); joint=b.outputs[1]; d=n.mix(n.smooth(m,.4,.7),srgb('#e3bd84'),srgb('#efd6a4'))
        if more: c,d,joint=more(n,p,v,b,c,d,joint)
        c=n.mix(joint,c,srgb('#c39c72'))
        a=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':.55,'Detail':3.}).outputs[0]; return n.mix(n.smooth(a,.56,.62),c,d)
    obj('ground',([(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0)],[],[(0,1,2,3)]),toon('ground-fine' if more else 'ground',f,rim=0,ao=.7,soft=(.05,.35)))
def speaker(x,y,h=3.0):
    into('Street'); tube('pole2',[(x,y,0),(x,y,h)],.045,wood('wood-up','#b9713a','#d28b4c',2),n=1,seg=10); m=plain('horn','#dfe6ea',shade=srgb('#8f9ac0'),gloss=.4)
    for s in(-1,1): tube('horn',[(x+s*.06,y-.03,h-.18),(x+s*.2,y-.10,h-.17),(x+s*.36,y-.18,h-.14)],[.04,.07,.16],m,seg=16,n=8); ball('hornin',(.03,.02,.03),(x+s*.33,y-.17,h-.145),plain('iron','#3b4a63'),seg=10)
def street():
    into('Street')
    stand(-4.75,6.3,9,'sayur','#f2c530',[('tomato',12,.09),('cabbage',7,.125),('eggplant',9,.085)]); stand(.55,6.8,0,'roti','#e8619c',[('bun',10,.105),('bun',9,.115)]); stand(4.7,6.0,-12,'buah','#6fa8e6',[('orange',12,.09),('melon',4,.15),('mango',11,.085)])
    crate(-1.35,6.3,10,'tomato'); crate(2.35,6.2,-8,'lime'); crate(-6.1,3.1,20,'orange'); crate(-5.95,2.2,12,'cabbage',n=9,r=.12); crate(2.85,.55,6,'orange'); crate(3.75,.75,-8,'cabbage',n=9,r=.12); crate(3.3,.65,2,'tomato',z=.40)
    speaker(-1.95,7.2)
    into('Village'); house(-7.4,10.8,10,3.4,2.2,'#d9efe6','#ea8f3c',('#c96a4a','#b4553c')); house(-3.0,11.4,2,3.6,2.2,'#fbe3b8','#2aa39b'); house(1.3,11.2,-3,3.4,2.2,'#ffd9c4','#4a7fc4'); house(5.6,10.8,-10,3.4,2.2,'#fbe3b8','#ea8f3c',('#c96a4a','#b4553c'))
    for x,y,r in((-5.2,9.3,.5),(-.8,9.6,.5),(3.6,9.3,.55)): leaves('bush',(x,y,r*.6),r,n=int(420*r/.6),size=.12)
    into('Flags'); bunting((-1.96,-.25,2.60),(-6.8,3.4,3.0),13,.30); bunting((-5.8,6.6,2.45),(-1.95,7.2,2.75),11,.30); bunting((-1.95,7.2,2.75),(5.8,6.2,2.5),19,.35)
def market():
    paving(); market_stall(); street(); into('Goods')
    for x in(-.95,-.35): tray(x,-.1,CT,r=.185)
    into('Sky'); obj('sky',([(-40,30,-6),(40,30,-6),(40,30,20),(-40,30,20)],[],[(0,1,2,3)]),flat('sky','#a9dff0'),smooth=False)

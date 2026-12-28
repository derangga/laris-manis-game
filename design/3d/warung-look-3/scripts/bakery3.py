# The bakery of World 3, "Toko Roti": a room with the counter of the market, shelves of bread, a window on the town,
# the door of the customers and a work table in front. Run scene3.py, marketpeople3.py and market3.py first.
# bakery() builds the place, PARTS holds what the game draws on its own, and the five breads are also for bakerygoods.py.
PINK='#e8619c'; ROSE='#f2b3cf'; BOXC='#fbd3e3'; WHITEC='#fffaf2'; CRUST='#e2a04e'; CRUSTD='#c17d30'; CRUSTL='#f2c27c'; CRUMB='#fbe7c0'; CHOCO='#6b3a22'
def named(c,k): return c+''.join('%s%s'%(n,str(v).replace('.','p')) for n,v in k.items())     # one material for each set of values
def P(c,**k): return toon('bk'+named(c,k),c,**k)
def W(c,**k): return toon('bkw'+named(c,k),c,shade=srgb('#d6c4da'),**k)      # walls and shelves: a soft shade, so that they stay pale

# ---- the work table: its far edge is at y=212 of 360 in the drawer view of the smallest phone ----
TABLE_Y=-1.95
def table_height(at=212):
    "the drawer view looks from Look_Count, lower by .056, with 533.6 pixels of focal length on a 408x360 scene"
    pitch=math.atan2(3.47-1.53,5.94-.99)+.056; return 3.47-(TABLE_Y+5.94)*math.tan(pitch+math.atan((at-180)/533.6))
def table():
    into('Stall'); z=table_height(); y0=-6.6
    box('tt',(11,TABLE_Y-y0,.08),(-1,(TABLE_Y+y0)/2,z-.04),P('#f8e8cc',rim=0,ao=0),.01)
    box('tb',(11,.085,.012),(-1,TABLE_Y-.0425,z+.004),P(ROSE,ao=0),.004)
    for i in range(70):     # the scallops of the cloth
        x=-6.45+i*.156; obj('ts',([(x+cos(pi+pi*k/8)*.078,TABLE_Y-.084+sin(pi+pi*k/8)*.05,z+.003) for k in range(9)],[],[tuple(range(9))]),P(ROSE,ao=0),smooth=False)

# ---- the five breads, about 1 wide, standing on z=0. They are larger than life on the page only ----
def circle(r,z,n=24): return [(cos(2*pi*i/n)*r,sin(2*pi*i/n)*r,z) for i in range(n+1)]
def sus(e):
    ball('b',(.45,.41,.22),(0,0,.2),P(CRUST,gloss=.25),e,seg=28,shape=lambda c:(c[0],c[1],max(c[2],-.16)))
    for i in range(10): a=2*pi*i/10; ball('cr',(.14,.13,.105),(cos(a)*.31,sin(a)*.28,.39+.02*(i%2)),P(WHITEC,rim=.3),e,seg=12)
    ball('cr',(.3,.27,.1),(0,0,.42),P(WHITEC),e,seg=16)
    ball('t',(.41,.37,.25),(.02,.0,.64),P(CRUST,gloss=.35),e,seg=28,rot=(radians(-6),radians(8),0),shape=lambda c:(c[0],c[1],c[2] if c[2]>-.05 else -.05+(c[2]+.05)*.25))
    for x,y in((-.12,-.14),(.14,.02),(-.06,.14)): tube('k',[(x-.08,y,.865),(x,y-.04,.892),(x+.08,y+.01,.87)],[.006,.028,.006],P(CRUSTL),e,seg=8,n=6)
def donat(e):
    tube('d',circle(.31,.17),.17,P(CRUST,gloss=.25),e,seg=14,n=40,cap=False)
    tube('i',circle(.31,.265),lambda t:.152+.016*sin(t*2*pi*9),P('#ef6fa8',gloss=.5),e,seg=14,n=54,flatten=.62,up=(0,0,1),cap=False)
    R=random.Random(4)
    for i in range(16):
        a=2*pi*i/16+R.uniform(-.1,.1); r=.31+R.uniform(-.09,.09); b=R.uniform(0,pi); x,y=cos(a)*r,sin(a)*r; z=.265+.094*math.cos((r-.31)/.15*1.3)+.008
        tube('s',[(x-cos(b)*.04,y-sin(b)*.04,z),(x+cos(b)*.04,y+sin(b)*.04,z)],.018,P(('#ffd84a','#ffffff','#7ac8e8')[i%3]),e,seg=8,n=1)
def cokelat(e):
    A,B,H=.54,.31,.25
    ball('l',(A,B,H),(0,0,.24),P(CRUST,gloss=.35),e,seg=32,shape=lambda c:(c[0],c[1],max(c[2],-.2)))
    top=lambda x,y:.24+H*math.sqrt(max(0,1-(x/A)**2-(y/B)**2))+.012
    for x in(-.27,-.02,.23):    # three slanting stripes of chocolate over its back
        pts=[(x+.10*t,B*.86*t,top(x+.10*t,B*.86*t)) for t in(-1,-.66,-.33,0,.33,.66,1)]; tube('c',pts,[.02,.058,.062,.064,.062,.058,.02],P(CHOCO,gloss=.45),e,seg=10,n=18)
LOAF=[(-.34,.0),(.34,.0),(.385,.06),(.385,.56),(.46,.66),(.47,.79),(.40,.89),(.22,.95),(0,.965),(-.22,.95),(-.40,.89),(-.47,.79),(-.46,.66),(-.385,.56),(-.385,.06)]
def slab(par,pts,y0,y1,mat,bevel=.03):
    "an upright shape, from the front at y0 to the back at y1"
    n=len(pts); o=obj('sl',([(x,y0,z) for x,z in pts]+[(x,y1,z) for x,z in pts],[],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]),mat,parent=par,smooth=False)
    if bevel: m=o.modifiers.new('b','BEVEL'); m.width=bevel; m.segments=2; m.limit_method='ANGLE'
    return o
def tawar(e):
    t=empty('tw',(0,0,0)); t.parent=e; t.rotation_euler=(radians(-18),0,radians(-12))
    slab(t,LOAF,-.11,.11,P(CRUSTD))
    slab(t,[(x*.82,.075+z*.86) for x,z in LOAF],-.135,-.09,P(CRUMB,rim=0),.008)
    for x,z,r in((-.19,.66,.028),(.08,.72,.022),(.19,.5,.03),(-.13,.38,.022),(.03,.24,.028),(-.22,.2,.018),(.2,.22,.018)): ball('h',(r,.008,r*.85),(x,-.135,z),P(CRUSTL,rim=0),t,seg=10)
def bolu(e):
    # the cake of the 2D bread: a striped paper, a sponge, cream and a cherry
    cup=lambda th,t:1+.045*cos(16*th)
    lathe('c',[(0,.0,.0),(.001,.30,.30),(.34,.43,.43)],P('#e2463d'),parent=e,seg=64,fold=cup)
    for i in range(10): a=2*pi*(i+.5)/10; tube('st',[(cos(a)*.308,sin(a)*.308,.015),(cos(a)*.440,sin(a)*.440,.34)],.016,P(WHITEC),e,seg=6,n=1)
    ball('s',(.47,.47,.27),(0,0,.36),P('#f2b64e',gloss=.2),e,seg=32,shape=lambda c:(c[0],c[1],max(c[2],-.1)))
    o=ball('i',(.34,.34,.17),(0,0,.52),P(WHITEC,rim=.25),e,seg=36,shape=lambda c:(c[0],c[1],max(c[2],-.1-.22*max(0,sin(5*math.atan2(c[1],c[0])))**2)))
    ball('ch',(.13,.13,.12),(0,0,.77),P('#d92f3c',gloss=.8),e,seg=18); tube('sm',[(0,0,.86),(.04,0,.95),(.13,0,1.0)],.018,P('#3f8f3c'),e,seg=8,n=8)
BREADS=dict(sus=sus,donat=donat,cokelat=cokelat,tawar=tawar,bolu=bolu)

# ---- the simple breads of the shelves: soft colors, so that they stay behind the people ----
def loaf(par,x,y,z,turn=0,c='#e8bf86'):
    ball('lo',(.15,.085,.085),(x,y,z+.07),P(c,gloss=.2),par,seg=14,rot=(0,0,turn),shape=lambda q:(q[0],q[1],max(q[2],-.07)))
    for k in(-.06,.0,.06): tube('ls',[(x+k-.012,y-.05,z+.135),(x+k+.012,y+.05,z+.15)],.012,P('#f6dcae'),par,seg=6,n=1)
def roll(par,x,y,z,c='#d6a76a',r=.075): ball('bu',(r,r,r*.75),(x,y,z+r*.65),P(c,gloss=.3),par,seg=12)
def stick(par,x,y,z,lean=0): tube('bg',[(x-lean,y,z),(x,y,z+.25),(x+lean,y,z+.5)],[.035,.05,.035],P('#d99f5c',gloss=.2),par,seg=8,n=4)
def hamper(par,x,y,z,r=.16,h=.13,sticks=False,seed=1):
    lathe('bk',[(0,r*.72,r*.6),(h,r,r*.8),(h+.025,r*1.07,r*.86)],P('#c49c70'),(x,y,z),parent=par,seg=16); R=random.Random(seed)
    if sticks:
        for k in range(4): stick(par,x+(k-1.5)*r*.35,y+(k%2)*.04,z+.04,(k-1.5)*.05)
    else:
        for k in range(6): roll(par,x+R.uniform(-.6,.6)*r,y+R.uniform(-.4,.4)*r,z+h*.55+R.uniform(0,.05),('#d6a76a','#e8bf86','#d99f5c')[k%3],.065)
def shelf_row(par,x0,x1,y,z,kind,seed):
    R=random.Random(seed); step=dict(loaf=.34,bun=.19,basket=.44,ring=.24)[kind]; n=int((x1-x0)/step)
    for i in range(n):
        x=x0+(x1-x0)*(i+.5)/n
        if kind=='loaf': loaf(par,x,y,z,R.uniform(-.25,.25),('#efc58a','#e6b476')[i%2])
        elif kind=='bun': roll(par,x,y-.04,z); roll(par,x+.04,y+.07,z,'#e8bf86'); roll(par,x,y+.0,z+.08,'#d99f5c',.06)
        elif kind=='ring': tube('ri',[(x+cos(a)*.065,y,z+.085+sin(a)*.065) for a in[2*pi*k/10 for k in range(11)]],.032,P('#e8bf86'),par,seg=8,n=10,cap=False); tube('ic',[(x+cos(a)*.065,y-.022,z+.085+sin(a)*.065) for a in[2*pi*k/10 for k in range(11)]],.022,P(('#f2b3cf','#b98f78','#fbe7c0')[i%3]),par,seg=6,n=10,cap=False)
        else: hamper(par,x,y,z,.17,.12,False,seed+i)
ROWS=('basket','loaf','bun','ring')
def shelves(x0,x1,y,first=0,name='shelf',turn=0,at=(0,0,0)):
    e=empty(name,at,turn); w=x1-x0; wood_=W('#e6c49c'); dark=W('#d3ac82')
    for x in(x0+.03,x1-.03): box('su',(.06,.3,1.95),(x,y,.975),dark,.012,parent=e)
    box('sk',(w,.03,1.95),((x0+x1)/2,y+.14,.975),W('#f9e4d0',ao=.25),.005,parent=e)
    for k,z in enumerate((.42,.82,1.22,1.62)):
        box('sb',(w+.04,.34,.05),((x0+x1)/2,y-.01,z),wood_,.01,parent=e)
        shelf_row(e,x0+.08,x1-.08,y-.05,z+.025,ROWS[(k+first)%4],int(abs(x0*7))+k)
    for i in range(int(w/.5)): hamper(e,x0+.3+i*.55,y,1.975,.17,.13,i%2==0,i)

# ---- the counter: where the market's is, in warm wood and pink ----
def counter():
    into('Stall'); top=wood('wood-top','#f2b95c','#ffd383',0); dk=wood('wood-dark','#b9713a','#d28b4c',0); W=2.9
    for i in range(3): box('plank',(W+.16,.205,.045),(0,-.21+.21*i,CT-.022),top,.012)
    box('edge',(W+.2,.05,.09),(0,-.335,CT-.04),dk,.015); box('base',(W-.05,.5,CT-.09),(0,0,(CT-.09)/2+.02),P('#f6c6d2'),.01); box('foot',(W+.05,.56,.07),(0,0,.035),dk,.012)
    for i in range(12): box('tile',(.02,.03,CT-.19),(-1.32+i*.24,-.262,(CT-.19)/2+.08),P(WHITEC),.004)
    cols=15; vs=[];fs=[];mi=[]; w=(W+.02)/cols
    for c in range(cols):
        l=-(W+.02)/2+c*w; i=len(vs); vs+=[(l,-.366,CT-.06),(l+w,-.366,CT-.06),(l+w,-.374,CT-.115)]
        for k in range(1,8): g=pi*k/8; vs.append((l+w/2+cos(g)*w/2,-.376,CT-.115-sin(g)*.055))
        vs.append((l,-.374,CT-.115)); fs.append(tuple(range(i,len(vs)))); mi.append(c%2)
    a=obj('valance',(vs,[],fs),[P(PINK),P('#fff3da')],smooth=False); a.data.polygons.foreach_set('material_index',mi); a.modifiers.new('t','SOLIDIFY').thickness=.008
    # what always stands on it: a basket of buns, where no cake, box or note goes
    hamper(empty('cb',(0,0,0)),.16,.11,CT,.2,.09,False,9)

# ---- the room, without a roof, so that the sun of the market is in it ----
WALL_Y=3.6; FACE=WALL_Y-.08; HIGH=3.3; LEFT=-3.38; DOOR=-6.65; RIGHT=3.1; WIN=(-1.75,.75,.78,2.2)    # the window: x from, x to, z from, z to
def wall_piece(x0,x1,z0,z1):
    box('wa',(x1-x0,.16,z1-z0),((x0+x1)/2,WALL_Y,(z0+z1)/2),W('#fbe9d8',ao=.3),.004)
    x=LEFT+.2
    while x<RIGHT:
        if x0<x-.07 and x+.07<x1: box('pa',(.13,.01,z1-z0),(x,FACE-.004,(z0+z1)/2),W('#f7e0d2',ao=0),0)
        x+=.42
def niche():
    "between the door and the left shelves, where people walk close by: a high shelf, and under it only a flat board"
    x=(LEFT-2.8)/2+.02
    box('nb',(.5,.24,.045),(x,FACE-.12,1.79),W('#e6c49c'),.01)
    for s in(-1,1): box('nk',(.04,.14,.08),(x+s*.19,FACE-.07,1.75),W('#d3ac82'),.008)
    hamper(None,x,FACE-.13,1.82,.17,.13,True,3)
    box('nf',(.44,.03,.62),(x,FACE-.015,1.19),P(PINK),.008); box('nm',(.37,.01,.55),(x,FACE-.033,1.19),W('#fff8ec'),.003)
    for z,c in((1.34,'#e8bf86'),(1.19,'#d99f5c'),(1.04,'#e8bf86')):
        ball('nl',(.12,.012,.05),(x,FACE-.04,z),P(c),None,seg=16)
        for k in(-.05,.0,.05): tube('ns',[(x+k-.012,FACE-.055,z-.02),(x+k+.012,FACE-.055,z+.025)],.008,P(CRUMB),seg=6,n=1)
def room():
    into('Room'); a,b,c,d=WIN
    wall_piece(LEFT,a,0,HIGH); wall_piece(b,RIGHT,0,HIGH); wall_piece(a,b,0,c); wall_piece(a,b,d,HIGH)
    rail=W(ROSE); cream=P('#fff8ec')
    for x0,x1 in((LEFT,a),(b,RIGHT),(a,b)): box('lw',(x1-x0,.02,.7),((x0+x1)/2,FACE-.012,.35),W('#f4cfc8'),.004); box('rl',(x1-x0,.05,.06),((x0+x1)/2,FACE-.02,.72),rail,.012)
    box('co',(RIGHT-LEFT,.24,.14),((LEFT+RIGHT)/2,WALL_Y,HIGH+.05),rail,.025)
    for x in(a,b): box('wf',(.1,.24,d-c+.14),(x,WALL_Y,(c+d)/2),cream,.015)
    for z in(c,d): box('wg',(b-a+.2,.24,.09),((a+b)/2,WALL_Y,z),cream,.015)
    box('sill',(b-a+.3,.34,.07),((a+b)/2,FACE-.06,c-.02),P('#d9b48a'),.015); box('mu',(.05,.06,d-c),((a+b)/2,WALL_Y,(c+d)/2),cream,.006); box('mh',(b-a,.06,.05),((a+b)/2,WALL_Y,c+(d-c)*.68),cream,.006)
    # curtains at both sides of the window, tied back
    for x,s in((a+.08,1),(b-.08,-1)): tube('cu',[(x+s*.1,FACE-.07,d),(x,FACE-.07,(c+d)/2),(x+s*.07,FACE-.07,c+.06)],[.17,.075,.12],P('#f2b3cf'),seg=10,n=12,flatten=.3,up=(0,1,0)); ball('tie',(.095,.05,.04),(x,FACE-.08,(c+d)/2),P(PINK),seg=10)
    # the name of the shop, over the window
    s=empty('tsign',((a+b)/2,FACE-.06,2.98)); box('bd',(1.24,.05,.42),(0,.012,0),P(PINK),.02,parent=s); picture('nn','toko-sign',s,1.16,.3625,(0,-.02,0))
    shelves(-2.8,-1.87,FACE-.16,0); niche(); shelves(.98,2.98,FACE-.2,2)
    # the right wall, and its shelves that look into the room
    box('rw',(.16,3.5,HIGH),(RIGHT+.08,1.85,HIGH/2),W('#fbe9d8',ao=.3),.004); box('rwl',(.02,3.4,.7),(RIGHT-.008,1.85,.35),W('#f4cfc8'),.004); box('rwc',(.24,3.55,.14),(RIGHT+.08,1.85,HIGH+.05),rail,.025)
    shelves(-1.05,1.05,0,1,'rshelf',-90,(RIGHT-.2,1.9,0))
    # the door: two posts and a beam, open to the street
    for x in(DOOR,LEFT): box('dp',(.16,.2,2.4),(x,WALL_Y,1.2),P('#d9b48a'),.025)
    box('dl',(LEFT-DOOR+.2,.3,.18),((DOOR+LEFT)/2,WALL_Y,2.44),P('#c49c70'),.03)
    # sacks of flour and a pot, out of everyone's way
    for x,y,sc in((2.55,.55,1.),(2.72,1.0,.85)):
        lathe('sk',[(0,.2,.17),(.08,.23,.2),(.3,.2,.17),(.38,.1,.09),(.45,.14,.12)],P('#f1e3c8'),(x,y,0),seg=14); lathe('sb',[(.36,.115,.1),(.4,.11,.095)],P(PINK),(x,y,0),seg=14)
    pot(2.7,-.25,.95,'#ff7fa6'); pot(-7.0,2.95,1.0,'#ff7fa6')
def lamps():
    into('Room')
    for x,y,z in((-1.32,2.85,1.6),(-3.05,2.6,1.8)):
        tube('lc',[(x,y,z+.2),(x,y,3.3)],.008,P('#8a6a52'),seg=5,n=1); lathe('ls',[(.0,.2,.2),(.05,.19,.19),(.14,.11,.11),(.2,.035,.035)],P('#f5b23e',gloss=.5),(x,y,z),seg=18)
        ball('lb',(.085,.085,.07),(x,y,z),toon('bk-bulb','#fff0b8',rim=0,ao=0),seg=10)
def roofed(x,y,turn,wall,roof,w=1.5,h=1.0,d=.9):
    "a small house of the town behind the window"
    e=empty('h',(x,y,0),turn); box('hw',(w,d,h),(0,0,h/2),P(wall),.01,parent=e); r=h+.5
    obj('hr',([(-w/2-.12,-d/2-.12,h),(w/2+.12,-d/2-.12,h),(w/2+.12,0,r),(-w/2-.12,0,r),(w/2+.12,d/2+.12,h),(-w/2-.12,d/2+.12,h)],[],[(0,1,2,3),(3,2,4,5),(1,4,2),(0,3,5)]),P(roof),parent=e,smooth=False)
    box('hd',(.28,.03,.6),(0,-d/2-.012,.3),P('#8f5a38'),.006,parent=e)
    for s in(-1,1): box('hwf',(.34,.03,.34),(s*w*.3,-d/2-.01,.6),P('#fff8ec'),.006,parent=e); box('hwg',(.26,.04,.26),(s*w*.3,-d/2-.012,.6),P('#8fd3e0',rim=0),.004,parent=e)
def outside():
    into('Village')
    roofed(-2.1,7.4,6,'#d9efe6','#dc6b40'); roofed(-.2,8.2,-3,'#fbe3b8','#4a7fc4',1.6,1.1); roofed(1.7,7.1,-8,'#ffd9c4','#dc6b40'); roofed(-5.6,7.6,12,'#fbe3b8','#2aa39b',1.7,1.15); roofed(4.9,6.4,-14,'#d9efe6','#c96a4a')
    palm(-1.15,6.4,2.4,.35,8); palm(-4.6,9.5,4.9,-.5,8); palm(3.6,9.0,4.7,.5,8)
    for x,y,z,r in((-1.3,5.2,.25,.4),(.6,5.4,.3,.45),(-6.9,5.8,.4,.65),(4.7,3.2,.35,.55),(4.6,1.2,.3,.45)): leaves('bush',(x,y,z),r,n=int(300*r/.6),size=.13)
    for x,y,z,r in((-7.5,10,3.0,1.6),(6.8,8.5,2.2,1.4)): leaves('tree',(x,y,z),r,('#3f8a45','#7ab94e'),n=300,size=.34)

def paving(more=None):
    "pale square tiles in the room, sand outside. more: the finer paint of grounds.py"
    into('Ground'); x0,x1,y0,y1=(-12,12,-5.5,18)
    def f(n):
        p=n.add('ShaderNodeNewGeometry').outputs['Position']; m=n.add('ShaderNodeMapping',ins={'Vector':p,'Location':(.11,.17,.3),'Scale':(1.9,1.9,0)}).outputs[0]
        c=n.add('ShaderNodeTexChecker',ins={'Vector':m,'Scale':1.,'Color1':srgb('#f0dcc4'),'Color2':srgb('#e6ccae')}).outputs[0]
        s=n.add('ShaderNodeSeparateXYZ',ins={0:p}); out=n.math('MAXIMUM',n.math('GREATER_THAN',s.outputs[1],WALL_Y),n.math('GREATER_THAN',s.outputs[0],RIGHT+.1))
        a=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':1.3,'Detail':3.}).outputs[0]; d=n.mix(n.smooth(a,.4,.65),srgb('#e3bd84'),srgb('#efd6a4'))
        if more: c,d=more(n,p,m,c,d)
        return n.mix(out,c,d)
    obj('ground',([(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0)],[],[(0,1,2,3)]),toon('ground-fine' if more else 'ground',f,rim=0,ao=.7,soft=(.05,.35)))

def bakery():
    paving(); counter(); table(); room(); lamps(); outside()
    into('Stall'); awning(-1.97,2.45,-.30,2.60,1.80,2.98,14,PINK,sag=.03)

# ---- the parts that the game draws on its own ----
def uang50(e):
    box('no',(.2,.008,.112),(0,0,0),P('#4d8fd6'),.003,parent=e)
    picture('nn','bakery-uang50',e,.196,.108,(0,-.0048,0)); picture('nn','bakery-uang50',e,.196,.108,(0,.0048,0),(0,0,pi))
def kotak(e):
    "the closed box with its bow: .34 wide, .2 deep, .2 high"
    box('kb',(.325,.19,.15),(0,0,.075),P(BOXC),.012,parent=e); box('kl',(.34,.2,.052),(0,0,.17),P(BOXC),.012,parent=e); box('ks',(.33,.195,.012),(0,0,.142),P('#d98fb0'),.002,parent=e)
    box('kr',(.046,.205,.2),(0,0,.1),P(PINK),.004,parent=e)
    for s in(-1,1): tube('kw',[(0,0,.2),(s*.05,0,.248),(s*.098,0,.232),(s*.085,0,.202),(0,0,.198)],.017,P(PINK,gloss=.4),e,seg=8,n=14,flatten=.6,up=(0,1,0)); tube('kt',[(0,-.02,.2),(s*.05,-.075,.201),(s*.075,-.105,.15)],.013,P(PINK),e,seg=8,n=8,flatten=.4,up=(0,0,1))
    ball('kk',(.026,.026,.022),(0,0,.207),P('#c94a84'),e,seg=12)
def blind(e):
    "the shutters of the closed shop, down over the window and the door"
    a,b,c,d=WIN
    for x0,x1,z0,z1 in((a-.1,b+.1,c-.08,d+.1),(DOOR+.06,LEFT-.06,.0,2.34)):
        y=FACE-.13; n=int((z1-z0)/.13); h=(z1-z0)/n
        for i in range(n): box('bs',(x1-x0,.035,h+.004),((x0+x1)/2,y,z0+h*(i+.5)),P(('#f2b3cf','#fbd3e3')[i%2]),.012,parent=e)
        box('bt',(x1-x0+.12,.11,.14),((x0+x1)/2,y,z1+.05),P(PINK),.03,parent=e); box('bb',(x1-x0+.02,.06,.06),((x0+x1)/2,y,z0+.03),P(PINK),.01,parent=e)
        ball('bh',(.05,.03,.05),((x0+x1)/2,y-.05,z0+.03),P('#f5c542',gloss=.6),e,seg=10)
def bloom(e,at,r,k):
    "a flower as a shallow cup that faces the camera: a handful of triangles, for there are many"
    c=(WHITEC,'#f590bd',WHITEC,'#fbc4da')[k%4]; x,y,z=at
    for name,R,dy,n,mat in(('pe',r*1.25,0,15,P(c,rim=.3)),('pm',r*.45,-r*.3,7,P('#ffd84a'))):
        ring=[R*(1 if n<15 or i%3 else .5) for i in range(n)]; vs=[(x,y+dy-r*.25,z)]+[(x+cos(2*pi*i/n+k)*ring[i],y+dy,z+sin(2*pi*i/n+k)*ring[i]) for i in range(n)]
        obj(name,(vs,[],[(0,1+i,1+(i+1)%n) for i in range(n)]),mat,parent=e,smooth=False)
def swag(e,a,b,sag,r,n):
    "a garland that hangs from a to b"
    a,b=Vector(a),Vector(b); at=lambda t:a.lerp(b,t)-Vector((0,0,sag*sin(pi*t)))
    tube('gr',[at(i/8) for i in range(9)],r*.55,P('#5f9c39'),e,seg=6,n=16)
    for i in range(n): p=at((i+.5)/n); bloom(e,(p.x,p.y-r*.7,p.z+(r*.3 if i%2 else -r*.3)),r*(1 if i%2 else .8),i)
    for p in(a,b):
        for k in range(3): bloom(e,(p.x+(k-1)*r*.9,p.y-r,p.z-(.0 if k==1 else r*.7)),r*1.2,k)
def flowers_part(e):
    # the garland of the awning starts right of the bun of who waits third, seen through any camera
    for x0,x1 in((-1.55,-.22),(-.22,1.11),(1.11,2.43)): swag(e,(x0,-.37,2.47),(x1,-.37,2.47),.14,.06,9)
    a,b,c,d=WIN
    for x0,x1 in((a,(a+b)/2),((a+b)/2,b)): swag(e,(x0,FACE-.17,1.86),(x1,FACE-.17,1.86),.3,.065,9)
    for x0,x1,sag in((-3.25,-1.9,.18),(.98,2.98,.28)): swag(e,(x0,FACE-.42,2.04),(x1,FACE-.42,2.04),sag,.065,9)
    swag(e,(DOOR+.1,FACE-.2,2.1),(LEFT,FACE-.2,2.1),.2,.07,13)
    for x,y in((-1.2,3.2),(2.75,-.05)):   # standing bouquets
        lathe('va',[(0,.1,.1),(.05,.13,.13),(.34,.09,.09),(.42,.13,.13)],P(ROSE,gloss=.4),(x,y,0),parent=e,seg=14); leaves('plant',(x,y,.55),.2,n=50,size=.09,core=False,parent=e)
        for k in range(9): a_=k*2.4; q=.04+.018*k; bloom(e,(x+cos(a_)*q,y-.14+sin(a_)*q*.4,.72-q*.8),.065,k)
def cake_tier(e,z0,h,r,dot):
    lathe('tc',[(z0,.0,.0),(z0+.001,r,r),(z0+h,r,r)],P(WHITEC,rim=.2),parent=e,seg=24,cap=True)
    lathe('ti',[(z0+h-.014,r+.006,r+.006),(z0+h+.006,r+.004,r+.004),(z0+h+.012,.0,.0)],P('#f2a0c4',gloss=.3),parent=e,seg=24)
    n=int(r*62)
    for i in range(n): a=2*pi*(i+.5)/n; ball('tdr',(.017,.01,.022+.012*(i%2)),(sin(a)*(r+.002),-cos(a)*(r+.002),z0+h-.018-.006*(i%2)),P('#f2a0c4',gloss=.3),e,seg=8,rot=(0,0,a))
    for i in range(n//2): a=2*pi*(i+.25)/(n//2); ball('tdo',(.014,.014,.014),(sin(a)*r,-cos(a)*r,z0+h*.28),P(dot,gloss=.5),e,seg=8)
def cakestand(e): lathe('cs',[(0,.11,.11),(.015,.1,.1),(.03,.035,.035),(.065,.035,.035),(.072,.205,.205),(.092,.21,.21),(.094,.0,.0)],P('#dfe6ea',shade=srgb('#8f9ac0'),gloss=.5),parent=e,seg=28,cap=True)
def cake1(e): cake_tier(e,.092,.125,.185,PINK)
def cake2(e): cake_tier(e,.222,.11,.135,'#f5c542')
def cake3(e): cake_tier(e,.337,.085,.09,PINK)
def caketop(e):
    for s in(-1,1): ball('hb',(.028,.022,.028),(s*.022,0,.478),P('#e2463d',gloss=.7),e,seg=14)
    lathe('hp',[(0,.0,.0),(.03,.033,.02),(.05,.048,.022)],P('#e2463d',gloss=.7),(0,0,.429),parent=e,seg=14)
# name in the game: (prefix of its empty, what builds it)
PARTS=dict(Uang50=('uang50',uang50),Kotak=('kotak',kotak),Blind=('blind',blind),Flowers=('flowers',flowers_part),Cake_Stand=('cakestand',cakestand),Cake_1=('cake1',cake1),Cake_2=('cake2',cake2),Cake_3=('cake3',cake3),Cake_Top=('caketop',caketop))
def part(name,loc=(0,0,0),turn=0):
    into('Goods'); prefix,make=PARTS[name]; e=empty(prefix,loc,turn); make(e); return e
def lines_of(e):
    "the line of the game around a part, but not around the numbers of a note"
    for o in e.children:
        if o.type=='MESH' and not o.name.startswith('nn'): outline(o,.0028)

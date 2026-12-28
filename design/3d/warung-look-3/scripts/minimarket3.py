# The minimarket of World 4: the room, the checkout counter, the work table, and the parts that the game draws
# only sometimes. Run scene3.py and market3.py first. minimarketexport.py writes the model.
# World coordinates: x right, y away from the camera, z up.
PURPLE='#7d4fb3'; LILAC='#b79be0'; CREAMW='#fff7ea'
TABLE_Y=-1.95; TABLE_Z=1.345      # the far top edge of the work table, as in the bakery: y 212 of 360 in the drawer view of a small phone
DOOR=(-5.5,-2.1,2.18); WALL_Y=5.8  # the glass doors: x from, x to, height
LAMP_AT=(-2.17,5.24,1.5)           # the standing lamp by the doors, which glows in the evening
SIGN_AT=(1.3,3.0,1.2)
PASTEL=['#f4a9bd','#a9d8f2','#ffdf86','#b8e2ae','#d6bcef','#ffc49a','#f7f3ea']
def calm(name,c,ao=.25,**k): return toon(name,c,ao=ao,rim=.06,**k)
def WHITEM(): return calm('mm-white','#f3f1f7',shade=srgb('#b3abd2'))
def PURPLEM(): return calm('mm-purple',PURPLE,shade=srgb('#8f82b8'),gloss=.2)
def lit(name,c): return toon(name,c,shade=(1,1,1,1),rim=0,ao=0)        # no sun and no shadow on it: the street and the sky
def block(x0,x1,y0,y1,z0,z1,mat,r=.01,par=None,name='b'):
    return box(name,(x1-x0,y1-y0,z1-z0),((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),mat,r,parent=par)
def quads(mat,faces,par=None,name='p'):
    "many flat faces of one color in one mesh. 'p' keeps light.py from thinning it"
    vs=[];fs=[]
    for q in faces: i=len(vs); vs+=q; fs.append(tuple(range(i,i+len(q))))
    return obj(name,(vs,[],fs),mat,smooth=False,parent=par)
def panel(x0,x1,z0,z1,y): return [(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)]
# ---- floor ----
def tile_floor(area=(-12,12,-5.5,18),more=None):
    "more: the finer paint of grounds.py"
    into('Ground'); x0,x1,y0,y1=area
    def f(n):
        p=n.add('ShaderNodeNewGeometry').outputs['Position']
        b=n.add('ShaderNodeTexBrick',offset=0.,ins={'Vector':p,'Color1':(0,0,0,1),'Color2':(1,1,1,1),'Mortar':(.5,.5,.5,1),'Scale':1.,'Mortar Size':.012,'Mortar Smooth':.2,'Brick Width':.7,'Row Height':.7})
        t=n.add('ShaderNodeRGBToBW',ins={'Color':b.outputs[0]}).outputs[0]; c=n.mix(n.smooth(t,.1,.9),srgb('#e6e3e4'),srgb('#dcdce6'))
        m=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':1.8,'Detail':3.}).outputs[0]; c=n.mix(n.math('MULTIPLY',n.smooth(m,.45,.75),.35),c,srgb('#f0ede8'))
        # the lines fade out before the far picture of the ground, which is too coarse for them
        y=n.add('ShaderNodeSeparateXYZ',ins={0:p}).outputs[1]; fade=n.math('SUBTRACT',1.,n.math('MULTIPLY',n.smooth(y,2.2,3.6),.85)); k=n.math('MULTIPLY',b.outputs[1],fade)
        if more: c=more(n,p,b,c,fade)
        return n.mix(k,c,srgb('#bdb8c8'))
    obj('ground',([(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0)],[],[(0,1,2,3)]),toon('ground-fine' if more else 'ground',f,rim=0,ao=.7,soft=(.05,.35)))
# ---- the counter: the place and size of the market's ----
def counter():
    into('Stall'); w=WHITEM(); p=PURPLEM(); W=2.9
    block(-W/2-.08,W/2+.08,-.335,.31,CT-.055,CT,w,.018)
    block(-W/2-.1,W/2+.1,-.36,-.325,CT-.085,CT-.012,p,.012)
    for x in(-W/2-.085,W/2+.015): block(x,x+.07,-.34,.315,CT-.06,CT+.008,p,.008)
    block(-W/2-.015,W/2+.015,.27,.315,CT-.01,CT+.022,p,.006)
    block(-W/2+.025,W/2-.025,-.25,.25,.06,CT-.05,w,.02); block(-W/2-.02,W/2+.02,-.27,.27,0,.08,p,.012)
    block(-W/2+.02,W/2-.02,-.262,-.245,.30,.40,p,.004); block(-W/2+.02,W/2-.02,-.262,-.245,.245,.275,calm('mm-lilac',LILAC),.004)
# ---- the work table in the foreground: the belt, the goods and the scanner of the page lie on it ----
def work_table():
    into('Table'); top=calm('mm-table','#dddbe6',shade=srgb('#aaa3c8'))
    block(-9,8,-6.6,TABLE_Y-.08,0,TABLE_Z-.02,top,.01)
    block(-9,8,TABLE_Y-.1,TABLE_Y,TABLE_Z-.09,TABLE_Z,PURPLEM(),.02)
    quads(calm('mm-table-line','#c6c0da'),[[(-9,y,TABLE_Z-.018),(8,y,TABLE_Z-.018),(8,y+.025,TABLE_Z-.018),(-9,y+.025,TABLE_Z-.018)] for y in(TABLE_Y-.19,)])
    quads(calm('mm-table-mat','#d2cde2'),[[(-9,-6.6,TABLE_Z-.0185),(8,-6.6,TABLE_Z-.0185),(8,TABLE_Y-.42,TABLE_Z-.0185),(-9,TABLE_Y-.42,TABLE_Z-.0185)]])
# ---- shelves full of packs, without names ----
def packs(R,x0,x1,y,z,hmax,facing,colors,par=None):
    "a row of packs on a shelf. facing: 'y' looks to -y, 'x' to -x, with x0..x1 along y"
    by={}; u=x0+.03
    while u<x1-.12:
        c=R.choice(colors); w=R.uniform(.13,.24); h=hmax*R.uniform(.62,.95); n=R.randint(1,3)
        for _ in range(n):
            if u+w>x1: break
            a,b=u,u+w-.018; d=.16
            if facing=='y':
                f=panel(a,b,z,z+h,y); top=[(a,y,z+h),(b,y,z+h),(b,y+d,z+h),(a,y+d,z+h)]; side=[(b,y,z),(b,y+d,z),(b,y+d,z+h),(b,y,z+h)]; lab=panel(a+.022,b-.022,z+h*.3,z+h*.62,y-.004)
            else:
                f=[(y,b,z),(y,a,z),(y,a,z+h),(y,b,z+h)]; top=[(y,b,z+h),(y,a,z+h),(y+d,a,z+h),(y+d,b,z+h)]; side=[(y,a,z),(y+d,a,z),(y+d,a,z+h),(y,a,z+h)]; lab=[(y-.004,b-.022,z+h*.3),(y-.004,a+.022,z+h*.3),(y-.004,a+.022,z+h*.62),(y-.004,b-.022,z+h*.62)]
            by.setdefault(c,[]).extend([f,top,side]); by.setdefault(CREAMW,[]).append(lab); u+=w
        u+=.035
    for c,fs in by.items(): quads(calm('pk'+c,c,shade=srgb('#b9aed2')),fs,par)
def shelf_unit(x0,x1,y,levels,h,colors=PASTEL,seed=1,back=True):
    "white shelves that face -y, their front at y"
    into('Shelves'); R=random.Random(seed); w=WHITEM(); d=.4
    for x in(x0,x1-.05): block(x,x+.05,y,y+d,0,h,w,.008)
    if back: quads(calm('mm-shelfback','#d9d3ea',ao=.15),[panel(x0,x1,0,h,y+d-.02)])
    step=(h-.12)/levels
    for i in range(levels):
        z=.1+step*i; block(x0,x1,y-.01,y+d,z-.035,z,w,.006); quads(PURPLEM(),[panel(x0+.05,x1-.05,z-.03,z-.012,y-.016)])
        packs(R,x0+.06,x1-.06,y+.06,z,step-.07,'y',colors)
    block(x0-.02,x1+.02,y-.02,y+d,h,h+.06,PURPLEM(),.012)
def side_shelf(x,y0,y1,h,levels=4,seed=9):
    "shelves along the right wall, that face -x"
    into('Shelves'); R=random.Random(seed); w=WHITEM(); d=.45
    for y in(y0,(y0+y1)/2,y1-.05): block(x,x+d,y,y+.05,0,h,w,.008)
    quads(calm('mm-shelfback','#d9d3ea',ao=.15),[[(x+d-.02,y1,0),(x+d-.02,y0,0),(x+d-.02,y0,h),(x+d-.02,y1,h)]])
    step=(h-.12)/levels
    for i in range(levels):
        z=.1+step*i; block(x-.01,x+d,y0,y1,z-.035,z,w,.006); packs(R,y0+.06,y1-.06,x+.06,z,step-.07,'x',PASTEL)
    block(x-.02,x+d,y0-.02,y1+.02,h,h+.06,PURPLEM(),.012)
def fridge(x0,x1,y):
    into('Fridge'); w=WHITEM(); h=1.78
    block(x0,x1,y+.42,y+.52,0,h,w,.01); quads(calm('mm-cold','#cdeaf3',shade=srgb('#9fb4d6'),ao=.1),[panel(x0+.06,x1-.06,.2,h-.22,y+.4)])
    for x in(x0,x1-.08,(x0+x1)/2-.035): block(x,x+.08,y,y+.45,0,h,w,.012)
    block(x0,x1,y,y+.45,0,.2,w,.012); block(x0,x1,y-.02,y+.45,h-.22,h,PURPLEM(),.02)
    cols=['#f28c5a','#6fbf6a','#f26d8b','#f5c23a','#5aa6e0','#b48ae0']; R=random.Random(4)
    for z in(.2,.66,1.12):
        block(x0+.05,x1-.05,y+.05,y+.4,z-.02,z,w,.004)
        for k in range(8):
            x=x0+.13+(x1-x0-.26)*k/7
            if abs(x-(x0+x1)/2)<.08: continue
            c=R.choice(cols); lathe('p',[(0,.05,.05),(.2,.05,.05),(.26,.022,.022),(.3,.022,.022)],calm('pk'+c,c,gloss=.6),(x,y+.18,z),seg=8,cap=True)
    for x in(x0+.14,(x0+x1)/2+.1): quads(lit('mm-glint','#f4fdff'),[[(x,y-.01,.5),(x+.04,y-.01,.5),(x+.2,y-.01,1.2),(x+.16,y-.01,1.2)]])
# ---- the walls, the glass doors, the awning and the lamps ----
def walls():
    into('Room'); wall=calm('mm-wall','#e9e5f3',ao=.3,shade=srgb('#b0a8d0')); band=calm('mm-lilac',LILAC); a,b,h=DOOR; y=WALL_Y; TOP=7.0
    for x0,x1 in((-10,-7.5),(-7.5,a),(b,1.5),(1.5,5.2),(5.2,9)): block(x0,x1,y,y+.12,0,TOP,wall,.004); block(x0,x1,y-.015,y,0,.12,PURPLEM(),.003)
    block(a,b,y,y+.12,h,TOP,wall,.004)
    for x0,x1 in((-10,a),(b,9)): block(x0,x1,y-.02,y,2.34,2.52,band,.004)
    # the right wall, out of reach of the aisle
    block(5.6,5.75,.2,WALL_Y,0,3.2,wall,.004)
    # high windows, seen as a customer walks in
    for x in(-.9,1.7,4.3):
        quads(lit('mm-window','#cfeaf8'),[panel(x-.7,x+.7,2.85,3.75,y-.012)])
        for dx in(-.74,0,.7): block(x+dx,x+dx+.045,y-.04,y,2.82,3.79,WHITEM(),.004)
        for z in(2.81,3.75): block(x-.74,x+.745,y-.04,y,z,z+.05,WHITEM(),.004)
def doors():
    into('Doors'); a,b,h=DOOR; y=WALL_Y; fr=calm('mm-frame','#8d86a8',gloss=.5); m=(a+b)/2
    for x in(a-.05,m-.055,m+.005,b): block(x,x+.05,y-.06,y+.08,0,h,fr,.008)
    block(a-.05,b+.05,y-.06,y+.08,h-.02,h+.08,fr,.01); block(a,b,y-.05,y+.05,0,.07,fr,.006)
    for x0,x1 in((a,m-.055),(m+.055,b)): block(x0,x1,y-.03,y+.02,.74,.775,fr,.004)
    for x in(m-.16,m+.12): tube('handle',[(x,y-.1,.62),(x,y-.1,1.02)],.022,calm('mm-handle','#f5c542',gloss=.7),seg=8,n=1)
    g=lit('mm-glint','#f4fdff')
    for x0 in(a+.12,m+.17):
        for dx,w in((0,.09),(.16,.035)): quads(g,[[(x0+dx,y-.035,1.05),(x0+dx+w,y-.035,1.05),(x0+dx+.42+w,y-.035,1.95),(x0+dx+.42,y-.035,1.95)]])
    # the mat that says where one comes in
    box('mat',(2.4,.62,.012),(m,5.28,.006),PURPLEM(),.004); box('mat',(2.16,.46,.014),(m,5.28,.007),calm('mm-lilac',LILAC),.004)
def mm_awning():
    into('Awning'); awning(-7.0,7.4,5.28,1.98,WALL_Y,2.3,36,PURPLE,CREAMW,flap=.11,sag=.02,m=3,ns=3)
    tube('pipe',[(-7.0,5.28,1.99),(7.4,5.28,1.99)],.022,WHITEM(),seg=8,n=1)
def globe(x,y,z,r=.2):
    "a round lamp on the wall, or on a slim post"
    into('Lamps')
    lathe('cap',[(r*.78,r*.55,r*.55),(r*1.02,r*.42,r*.42),(r*1.2,r*.12,r*.12)],PURPLEM(),(x,y,z),seg=14,cap=True)
    ball('p',r,(x,y,z),toon('mm-lamp','#fff3bd',shade=srgb('#f4e2c8'),rim=.4,ao=0),seg=18)
# ---- what stands on the floor, out of every way ----
def fruit_stand(x0,x1,y0,y1):
    into('Props'); w=WHITEM(); block(x0,x1,y0,y1,0,.45,w,.02); block(x0-.03,x1+.03,y0-.03,y1+.03,.45,.53,PURPLEM(),.015)
    R=random.Random(8); cols=['#e8503f','#f59a2e','#8cc63f']
    for k,c in enumerate(cols):
        m=calm('pk'+c,c,gloss=.6); cx=x0+(x1-x0)*(k+.5)/3; cy=(y0+y1)/2
        for i in range(7): ball('p',.085,(cx+R.uniform(-.1,.1),cy+R.uniform(-.2,.2),.60+(.09 if i>4 else 0)),m,seg=10)
def pot_plant(x,y,s=1.):
    into('Props'); lathe('pot',[(0,.17*s,.17*s),(.4*s,.24*s,.24*s),(.45*s,.27*s,.27*s)],WHITEM(),(x,y,0),seg=14,cap=True); leaves('plant',(x,y,.75*s),.34*s,n=170,size=.11*s)
def room():
    tile_floor(); counter(); work_table(); walls(); doors(); mm_awning()
    # the back: white shelves, and a fridge with drinks
    shelf_unit(-1.95,-.25,5.35,4,1.74,seed=1); shelf_unit(-.2,1.55,5.35,4,1.74,seed=2); fridge(1.65,3.15,5.3); shelf_unit(3.25,5.5,5.35,4,1.74,seed=3); shelf_unit(-7.6,-5.85,5.35,4,1.74,seed=4)
    # a low gondola behind the counter, pale, so that the faces stand out
    pale=['#f3cbd5','#cbe5f3','#fbe8b4','#d3ead0','#e4d8f2','#f7f3ea']
    shelf_unit(-.85,1.05,3.45,2,.86,pale,seed=5); shelf_unit(1.1,2.9,3.45,2,.86,pale,seed=6)
    side_shelf(4.75,.5,4.3,1.7)
    for x in(-3.9,-.6,2.7): globe(x,WALL_Y-.17,2.68)
    globe(*LAMP_AT,r=.19); x,y,z=LAMP_AT; frame=calm('mm-frame-matte','#8d86a8'); tube('post',[(x,y,0),(x,y,z-.15)],.028,frame,seg=8,n=1); lathe('foot',[(0,.17,.17),(.06,.12,.12),(.09,.03,.03)],frame,(x,y,0),seg=14,cap=True)
    fruit_stand(1.95,3.35,1.15,1.95); pot_plant(-5.75,5.12); pot_plant(4.35,5.1,.8)
# ---- the parts that the game draws only sometimes, and the notes ----
def part(name,loc=(0,0,0)): into('Goods'); return empty(name,loc)
def note(n,loc,w=.1,h=.056):
    "as uang() of market3.py, with the pictures of the minimarket for 50 and 100"
    file={20:'uang20'}.get(n,'mini-uang%d'%n); e=part('uang%d'%n,loc)
    box('no',(2*w,.008,2*h),(0,0,0),plain('note%d'%n,{20:'#3f9f5f',50:'#3d7cc9',100:'#de5470'}[n]),.003,parent=e)
    picture('nn',file,e,2*w-.004,2*h-.004,(0,-.0048,0)); picture('nn',file,e,2*w-.004,2*h-.004,(0,.0048,0),(0,0,pi)); return e
def shutter():
    "the rolling door, down. The game slides it from above"
    e=part('shutter'); a,b,h=DOOR; y=WALL_Y-.15; n=13; s=(h+.02)/n
    m=[calm('mm-shut','#c4c0d6',gloss=.35),calm('mm-shut-d','#aca7c2',gloss=.35)]
    for i in range(n): block(a-.08,b+.08,y+(.012 if i%2 else 0),y+.05,i*s,(i+1)*s-.008,m[i%2],.014,e)
    block(a-.1,b+.1,y-.015,y+.05,0,.09,calm('mm-frame-matte','#8d86a8'),.012,e); block((a+b)/2-.18,(a+b)/2+.18,y-.05,y-.01,.14,.2,PURPLEM(),.012,e)
def street_view(name,evening):
    "what is outside the glass doors, as flat cards: the sky, houses, trees and the road"
    e=part(name); k='eve-' if evening else 'day-'; Y=6.5
    def card(c,pts,d=0): quads(lit(k+c,c),[[(x,Y-d,z) for x,z in pts]],e)
    def rect(c,x0,x1,z0,z1,d=0): card(c,[(x0,z0),(x1,z0),(x1,z1),(x0,z1)],d)
    def disc(c,x,z,r,d=0,n=12): card(c,[(x+cos(2*pi*i/n)*r,z+sin(2*pi*i/n)*r) for i in range(n)],d)
    X0,X1=-6.4,-1.2
    for c,z0,z1 in zip(('#ffc27a','#f9957a','#c9749c','#8a5f9e') if evening else ('#d4f0fb','#bce6f8','#a6daf5','#93cfef'),(0,1.05,1.4,1.75),(1.05,1.4,1.75,2.7)): rect(c,X0,X1,z0,z1)
    if evening: disc('#ffe08a',-3.0,1.12,.3,.01,20)
    else:
        for x,z in((-4.9,1.5),(-2.8,1.66)):
            for dx,dz,r in((-.17,0,.12),(0,.05,.17),(.18,0,.12)): disc('#ffffff',x+dx,z+dz,r,.01)
    for x,w,h,wall,roof in((-6.1,.95,.86,'#ffd9b0','#e0684a'),(-4.85,.85,1.02,'#cdeade','#4a86c8'),(-3.65,1.0,.82,'#fbe3b8','#d9683c'),(-2.3,.9,.96,'#f7c9d6','#8a5fcb')):
        if evening: wall,roof='#54406e','#3a2c55'
        rect(wall,x,x+w,.2,h,.05); card(roof,[(x-.08,h-.02),(x+w+.08,h-.02),(x+w-.18,h+.28),(x+.18,h+.28)],.06)
        for wx in(.14,w-.34): rect('#ffd96a' if evening else '#8fd3e0',x+wx,x+wx+.2,.46,.68,.07)
        rect('#2f2448' if evening else '#8f5a38',x+w/2-.09,x+w/2+.09,.2,.52,.07)
    for x,z,r in((-5.02,.55,.22),(-3.82,.5,.19),(-2.55,.57,.23)):
        rect('#4a3050' if evening else '#8f5a38',x-.035,x+.035,.2,z,.09); disc('#35456a' if evening else '#6cbb45',x,z,r,.1); disc('#40527a' if evening else '#86cc55',x-.06,z+.07,r*.55,.11)
    rect('#6a5a86' if evening else '#d9d4dc',X0,X1,0,.2,.12)
    road=[(X0,WALL_Y+.14,.006),(X1,WALL_Y+.14,.006),(X1,Y-.13,.006),(X0,Y-.13,.006)]
    quads(lit(k+'road','#4a3f64' if evening else '#8b90a4'),[road],e)
    quads(lit(k+'line','#cfae7a' if evening else '#fff3da'),[[(x,6.12,.008),(x+.42,6.12,.008),(x+.42,6.19,.008),(x,6.19,.008)] for x in(-5.9,-4.9,-3.9,-2.9,-1.9)],e)
def flags():
    "small paper flags on strings, high over the room, behind everybody"
    e=part('flags'); cs=['#e0453a','#ffc53d','#2f9f97','#8a5fcb','#f47fb0','#5aa6e0']
    for a,b,n,sag in(((-5.8,4.9,1.78),(-1.0,4.9,1.6),15,.32),((-1.0,4.9,1.6),(5.6,4.9,1.75),20,.34),((-6.2,3.2,2.55),(-1.4,3.2,2.3),13,.3),((-1.4,3.2,2.3),(4.6,3.2,2.45),16,.3)):
        a,b=Vector(a),Vector(b); d=(b-a).normalized()
        o=tube('p',[a.lerp(b,i/8)-Vector((0,0,sag*sin(pi*i/8))) for i in range(9)],.009,calm('mm-string','#6b5a6a'),e,seg=4,n=8)
        by={}
        for i in range(n):
            t=(i+.5)/n; c=a.lerp(b,t)-Vector((0,0,sag*sin(pi*t))); by.setdefault(cs[i%6],[]).append([tuple(c-d*.11),tuple(c+d*.11),tuple(c+Vector((0,-.03,-.26)))])
        for c,fs in by.items(): quads(toon('flag'+c,c,ao=0),[f[::-1] for f in fs],e)
def libur():
    "the hanging sign of the last evening before the holiday"
    e=part('libur'); x,y,z=SIGN_AT; b=empty('sg',(x,y,z)); b.parent=e; b.rotation_euler=(radians(-12),0,0)
    box('board',(1.62,.06,1.02),(0,.035,0),PURPLEM(),.03,parent=b); picture('name','mini-libur',b,1.5,.9,(0,-.001,0))
    for dx in(-.62,.62): tube('p',[(x+dx,y+.05,z+.5),(x+dx,y+.05,3.6)],.01,calm('mm-string','#6b5a6a'),e,seg=4,n=1)
NOTES=(20,50,100)
def parts(spot=lambda i:(-3.2+.5*i,-3.8,.06)):
    "every part, under the names of its empties"
    for i,n in enumerate(NOTES): note(n,spot(i))
    shutter(); street_view('view-day',False); street_view('view-eve',True); flags(); libur()
def minimarket():
    room(); parts()
# name in the game: start of the name of its empty
PARTS=dict(Uang20='uang20',Uang50='uang50',Uang100='uang100',Shutter='shutter',View_Day='view-day',View_Evening='view-eve',Flags='flags',Libur='libur')

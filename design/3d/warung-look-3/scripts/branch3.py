# The souvenir shop of a branch of World 6: one shop for the four cities, and for each city its window view, shelf
# goods, floor and hanging things (CITIES). Run scene3.py, market3.py, minimarket3.py (its block, quads and note are
# used here) and branchgoods.py (the souvenirs on the shelves) first. branchexport.py writes the model.
# World coordinates: x right, y away from the camera, z up.
# Run by itself, this file draws scripts/tex/branch-edge.png. From this folder's parent:
#   $B -b --factory-startup -P scripts/branch3.py
import bpy,os,sys,random
from math import sin,cos,pi,radians,sqrt
from mathutils import Vector
from contextlib import contextmanager

if '-P' in sys.argv and os.path.basename(sys.argv[sys.argv.index('-P')+1])=='branch3.py':
    HERE=os.path.dirname(os.path.abspath(__file__))+'/'
    bpy.ops.wm.read_homefile(use_empty=True)
    exec(open(HERE+'kit3.py').read())
    src=open(HERE+'minimarketgoods.py').read(); exec(src[src.index('s=bpy.context.scene'):src.index('def money')])
    def edge(w,h):
        "the batik edge of a box: a row of kawung, the four seeds, between two gold lines"
        poly('b',[(0,0),(w,0),(w,h),(0,h)],0,'#8a4a1f')
        for y in(3,h-7): poly('l',[(0,y),(w,y),(w,y+4),(0,y+4)],-.01,'#f2c230')
        for k in range(4):
            x=w*(k+.5)/4
            for a in(45,135,225,315):
                t=radians(a); poly('s',[(x+cos(t)*16+cos(t)*11*cos(2*pi*i/10)-sin(t)*6*sin(2*pi*i/10),h/2+sin(t)*16*.62+(sin(t)*11*cos(2*pi*i/10)+cos(t)*6*sin(2*pi*i/10))*.62) for i in range(10)],-.02,'#f7cf55')
            poly('d',[(x+16,h/2-3),(x+19,h/2),(x+16,h/2+3),(x+13,h/2)],-.02,'#fff3da')
    texture('branch-edge',256,64,edge)
    sys.exit(0)

SOGAN='#8a4f24'; AWNING_CREAM='#fff1d2'; GOLD='#f4c23a'
WALL_Y=3.0; HIGH=3.3                    # the face of the back wall, and its top
WIN=(-3.25,.65,.36,1.84)                 # the window: x from, x to, z from, z to
SHELVES=((-5.05,-3.62),(1.0,2.43))      # left and right: x from, x to
SHELF_Y=2.66; LEVELS=(.12,.54,.96,1.38); SHELF_TOP=1.82
LAMP_AT=(.8,2.34,1.33)                  # the hanging lamp, which glows at closing time
TABLE_Y=-1.95; TABLE_Z=1.345            # the far top edge of the work table, as in the bakery
BLIND=(2.55,1.14,1.74)                  # the blind of closing time: y, z from, z to. In front of shelves and hanging things
SUN_WAY=Vector((-.27,-.69,.67))         # towards the sun, for the shade that is painted on the far things

def sm(name,c,ao=.3,**k):
    k.setdefault('shade',srgb('#cf9f9a')); return toon('bs-'+name,c,ao=ao,rim=.08,**k)
def WOOD(): return sm('wood','#dda264')
def WOOD_D(): return sm('wood-deep','#b87a45')
def WOOD_L(): return sm('wood-light','#f0c488')
def SOGANM(): return sm('sogan',SOGAN,gloss=.15)
def GOLDM(): return sm('gold',GOLD,gloss=.5,ao=.1)
def CREAMM(): return sm('cream','#fff0cf')
def labels(file,faces,par=None):
    "many flat fronts with one picture, in one mesh"
    o=quads(label('l-'+file,file+'.png'),faces,par); l=o.data.uv_layers.new(name='uv')
    for i,d in enumerate(l.data): d.uv=((0,0),(1,0),(1,1),(0,1))[i%4]
    return o

# ---- the floor: warm boards in the shop, and what each city paints outside, behind the wall ----
def board_floor(c1,c2,joint,outside,more=None):
    "boards that run away from the camera. outside(n,p): the color behind the wall. more: the finer paint of grounds.py"
    into('Ground'); x0,x1,y0,y1=-12,12,-5.5,18
    def f(n):
        p=n.add('ShaderNodeNewGeometry').outputs['Position']
        m=n.add('ShaderNodeMapping',ins={'Vector':p,'Location':(.23,.07,0),'Rotation':(0,0,pi/2)}).outputs[0]
        b=n.add('ShaderNodeTexBrick',offset=.42,ins={'Vector':m,'Color1':(0,0,0,1),'Color2':(1,1,1,1),'Mortar':(.5,.5,.5,1),'Scale':1.,'Mortar Size':.008,'Mortar Smooth':.3,'Brick Width':1.7,'Row Height':.34})
        t=n.add('ShaderNodeRGBToBW',ins={'Color':b.outputs[0]}).outputs[0]; c=n.mix(n.smooth(t,.1,.9),srgb(c1),srgb(c2))
        # the grain runs along a board
        g=n.add('ShaderNodeTexNoise',ins={'Vector':n.add('ShaderNodeMapping',ins={'Vector':p,'Scale':(17,1.6,1)}).outputs[0],'Scale':1.,'Detail':2.}).outputs[0]
        c=n.mix(n.math('MULTIPLY',n.smooth(g,.52,.7),.18),c,srgb(joint))
        s=n.add('ShaderNodeSeparateXYZ',ins={0:p}); fade=n.math('SUBTRACT',1.,n.math('MULTIPLY',n.smooth(s.outputs[1],1.6,3.),.7)); k=n.math('MULTIPLY',b.outputs[1],fade)
        if more: c=more(n,p,m,b,c,fade)
        c=n.mix(k,c,srgb(joint))
        return n.mix(n.math('GREATER_THAN',s.outputs[1],WALL_Y+.08),c,outside(n,p))
    obj('ground',([(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0)],[],[(0,1,2,3)]),toon('ground-fine' if more else 'ground',f,shade=srgb('#d0a8a8'),rim=0,ao=.65,soft=(.05,.35)))

# ---- the counter and the work table: the places and heights of the hypermarket ----
def counter():
    into('Stall'); top=wood('wood-top','#f2b95c','#ffd383',0); dk=wood('wood-dark','#b9713a','#d28b4c',0); W=2.9
    for i in range(3): box('plank',(W+.16,.205,.045),(0,-.21+.21*i,CT-.022),top,.012)
    box('edge',(W+.2,.05,.09),(0,-.335,CT-.04),dk,.015); box('base',(W-.05,.5,CT-.09),(0,0,(CT-.09)/2+.02),CREAMM(),.01); box('foot',(W+.05,.56,.07),(0,0,.035),dk,.012)
    block(-W/2+.04,W/2-.04,-.262,-.25,.09,CT-.1,SOGANM(),.004)
    labels('branch-edge',[panel(-W/2+.06+i*.4636,-W/2+.06+(i+1)*.4636,.25,.37,-.264) for i in range(6)])
    for z in(.085,.235,.385,CT-.095): box('trim',(W-.06,.03,.03),(0,-.262,z),GOLDM(),.006)
def work_table():
    into('Table'); top=sm('table','#f8c251',shade=srgb('#cd9668'))
    block(-9,8,-6.6,TABLE_Y-.08,0,TABLE_Z-.02,top,.01)
    block(-9,8,TABLE_Y-.1,TABLE_Y,TABLE_Z-.09,TABLE_Z,sm('table-edge','#d18a36',shade=srgb('#c28a78')),.02)
    z=TABLE_Z-.018
    quads(sm('table-light','#ffda7c'),[[(-9,TABLE_Y-.19,z),(8,TABLE_Y-.19,z),(8,TABLE_Y-.14,z),(-9,TABLE_Y-.14,z)]])
    # the joints of the boards, running away from the child
    quads(sm('table-line','#e19f34'),[[(x*1.35-.015,-6.6,z),(x*1.35+.015,-6.6,z),(x+.012,TABLE_Y-.2,z),(x-.012,TABLE_Y-.2,z)] for x in(-4.4,-3.3,-2.2,-1.1,0,1.1,2.2)])

# ---- the room, without a roof, so that the sun of the village is in it ----
def walls():
    into('Room'); a,b,c,d=WIN; wall=sm('wall','#fdeecb',ao=.3,shade=srgb('#d6aa9c'))
    for x0,x1,z0,z1 in((-6.6,a,0,HIGH),(b,5.2,0,HIGH),(a,b,0,c),(a,b,d,HIGH)): block(x0,x1,WALL_Y,WALL_Y+.16,z0,z1,wall,.004)
    # a low band of boards under the window, with its rail
    low=sm('low','#efc58c',ao=.3); y=WALL_Y-.02
    x0,x1=-6.6,5.2
    block(x0,x1,y,WALL_Y,0,c-.09,low,.004); block(x0,x1,y-.012,y,0,.07,WOOD_D(),.004)
    quads(sm('low-line','#dca86f'),[[(x-.008,y-.002,.07),(x+.008,y-.002,.07),(x+.008,y-.002,c-.09),(x-.008,y-.002,c-.09)] for x in[x0+.3*i for i in range(1,int((x1-x0)/.3))]])
    # the edge of the roof, and a rail under it
    block(-6.7,5.3,WALL_Y-.08,WALL_Y+.24,HIGH,HIGH+.16,SOGANM(),.03); block(-6.7,5.3,WALL_Y-.085,WALL_Y-.07,HIGH+.02,HIGH+.05,GOLDM(),.004)
    block(-6.6,5.2,WALL_Y-.05,WALL_Y,2.34,2.42,WOOD(),.008)
    # small framed batik on the upper wall, for a tall screen and as one walks in
    cloth=tex('kawung','kawung.png',(1,1),shade=srgb('#8f82b8'))
    for i,x in enumerate((-4.3,-2.75,-1.3,.15,1.7)):
        w,h=.5,.5 if i%2 else .42; z=2.86
        block(x-w/2-.045,x+w/2+.045,WALL_Y-.035,WALL_Y,z-h/2-.045,z+h/2+.045,WOOD_D(),.008)
        o=quads(cloth,[panel(x-w/2,x+w/2,z-h/2,z+h/2,WALL_Y-.038)]); l=o.data.uv_layers.new(name='uv')
        for k,q in enumerate(((0,0),(1.5,0),(1.5,1.5*h/w),(0,1.5*h/w))): l.data[k].uv=q
def window():
    into('Room'); a,b,c,d=WIN; m=(a+b)/2; y0,y1=WALL_Y-.07,WALL_Y+.18; w=WOOD()
    for x0,x1 in((a-.1,a),(b,b+.1)): block(x0,x1,y0,y1,c-.06,d+.05,w,.015)
    block(a-.1,b+.1,y0,y1,d,d+.06,w,.015)
    block(a-.2,b+.2,WALL_Y-.2,y1,c-.085,c,WOOD_L(),.018); block(a-.14,b+.14,WALL_Y-.09,WALL_Y,c-.15,c-.085,WOOD_D(),.008)
    block(m-.035,m+.035,y0+.02,WALL_Y+.08,c,d,w,.008)
    # a thin light lip inside the frame
    lip=WOOD_L()
    for x in(a,b-.025): block(x,x+.025,y0+.03,y0+.06,c,d,lip,.003)
def awning_front(x0=-5.9,x1=4.3,n=24):
    "batik brown and cream, with a gold edge along its scallops"
    into('Awning'); ya,za,yb,zb=2.2,1.73,2.6,1.98; w=(x1-x0)/n; drop=.03; deep=.085
    cloth=[sm('awn-s',SOGAN,shade=srgb('#b98a92')),sm('awn-c',AWNING_CREAM,shade=srgb('#d8aca4'))]; gold=sm('awn-gold',GOLD,gloss=.6,ao=0)
    for i in range(n):
        a,b=x0+i*w,x0+(i+1)*w; m=(a+b)/2
        quads(cloth[i%2],[[(a,ya,za),(b,ya,za),(b,yb,zb),(a,yb,zb)]])
        arc=[(m-cos(pi*k/8)*w/2,za-drop-sin(pi*k/8)*deep) for k in range(9)]
        quads(cloth[i%2],[[(a,ya,za)]+[(x,ya-.012,z) for x,z in arc]+[(b,ya,za)]])
        inner=[(m+(x-m)*.86,z+.026) for x,z in arc]
        quads(gold,[[(p[0],ya-.018,p[1]),(q[0],ya-.018,q[1]),(s[0],ya-.018,s[1]),(r[0],ya-.018,r[1])] for p,q,r,s in zip(arc,arc[1:],inner,inner[1:])])
    block(x0,x1,ya-.03,ya+.02,za-.012,za+.02,gold,.008)
def box_of_kraft(x,y,z,w,h,d,parts,side):
    "a kraft box with a lid of batik: its front, its top and the side that the camera sees. parts gathers the faces"
    x0,x1,z1=x-w/2,x+w/2,z+h; s=x1 if side>0 else x0; lid=z1-h*.3
    parts['kraft'].append(panel(x0,x1,z,lid,y))
    parts['edge'].append(panel(x0-.006,x1+.006,lid,z1,y-.008))
    parts['lid'].append([(x0-.006,y-.008,z1),(x1+.006,y-.008,z1),(x1+.006,y+d,z1),(x0-.006,y+d,z1)])
    q=[(s,y,z),(s,y+d,z),(s,y+d,z1),(s,y,z1)]; parts['side'].append(q if side>0 else q[::-1])
def shelf_frames():
    into('Shelves'); w=WOOD(); back=sm('shelf-back','#fbe0ae',ao=.15); edge=WOOD_L()
    for x0,x1 in SHELVES:
        for x in(x0,x1-.07): block(x,x+.07,SHELF_Y-.02,WALL_Y-.02,0,SHELF_TOP+.04,w,.012)
        quads(back,[panel(x0,x1,0,SHELF_TOP,WALL_Y-.028)])
        for z in(*LEVELS,SHELF_TOP):
            block(x0,x1,SHELF_Y,WALL_Y-.02,z-.045,z,w,.006); quads(edge,[panel(x0+.07,x1-.07,z-.016,z-.002,SHELF_Y-.003)])
        block(x0-.05,x1+.05,SHELF_Y-.07,WALL_Y-.02,SHELF_TOP+.04,SHELF_TOP+.11,SOGANM(),.015)
def cell_at(side,level,cell):
    "the middle of one of three places on a board"
    x0,x1=SHELVES[side]; w=(x1-x0-.14)/3
    return x0+.07+w*(cell+.5),LEVELS[level],w
def shelf_boxes(taken):
    "kraft boxes in every place that no souvenir has"
    into('Shelves'); R=random.Random(6); parts=dict(kraft=[],edge=[],lid=[],side=[])
    for side in(0,1):
        see=1 if side==0 else -1
        for level in range(4):
            for cell in range(3):
                if (side,level,cell) in taken: continue
                x,z,w=cell_at(side,level,cell); y=SHELF_Y+.05+R.uniform(0,.03)
                if R.random()<.45:
                    b=w*.46
                    for dx in(-.245,.245): box_of_kraft(x+dx*w,y+R.uniform(-.015,.015),z,b,R.uniform(.19,.22),.2,parts,see)
                else:
                    b=w*.8; h=R.uniform(.17,.2); box_of_kraft(x,y,z,b,h,.22,parts,see)
                    if R.random()<.6: box_of_kraft(x+R.uniform(-.04,.04),y+.04,z+h,b*.62,.13,.18,parts,see)
    quads(sm('kraft','#e3ad6e'),parts['kraft']); quads(sm('kraft-side','#c68f55'),parts['side']); quads(sm('lid','#a7622c'),parts['lid'])
    labels('branch-edge',parts['edge'])
def souvenir(maker,at,scale,turn=0):
    "a souvenir of branchgoods.py. Without a line: the export of a place keeps lines only on its parts"
    into('Shelves'); made=maker(at,turn); made[0].scale=(scale,)*3
def lamp():
    "an orange shade on a long cord, with a warm bulb under it"
    into('Lamps'); x,y,z=LAMP_AT
    tube('p',[(x,y,z+.16),(x,y,1.81)],.008,sm('cord','#6d4330'),seg=4,n=1)
    lathe('p',[(.0,.17,.17),(.035,.165,.165),(.13,.085,.085),(.17,.03,.03)],sm('shade','#f48a2c',gloss=.5),(x,y,z),seg=14,cap=False)
    ball('p',(.07,.07,.065),(x,y,z-.005),toon('bs-bulb','#fff2b4',shade=(1,1,1,1),rim=0,ao=0),seg=10)

# ---- the far things, which have their shade painted on: no sun and no shadow of the wall on them ----
def shaded(e,name,tones,faces,cuts=(.35,.68)):
    "faces in up to three tones, by how much each turns to the sun. tones: dark, middle, light"
    by={}
    for q in faces:
        a,b,c=(Vector(v) for v in q[:3]); n=(b-a).cross(c-a)
        if len(q)>3: n+=(Vector(q[2])-a).cross(Vector(q[3])-a)
        n.normalize()
        if n.y>0: n=-n
        k=n.dot(SUN_WAY); by.setdefault(0 if k<cuts[0] else 1 if k<cuts[1] else 2,[]).append(q)
    for i,fs in by.items(): quads(lit(name+str(i),tones[i]),fs,e)
def dome(x,y,rx,h,bulge,n=16,rows=5):
    "a round hill seen from the front: at(u,v) with u from -1 to 1 and v from its foot to its crest, and its faces"
    def at(u,v):
        k=sqrt(max(0,1-u*u))**1.3
        return (x+rx*u, y-bulge*(1-v*v)*k, h*k*v)
    return at,[[at(-1+2*i/n,j/rows),at(-1+2*(i+1)/n,j/rows),at(-1+2*(i+1)/n,(j+1)/rows),at(-1+2*i/n,(j+1)/rows)] for j in range(rows) for i in range(n)]
def fir(e,at,h,tones,n=8):
    "a fir of three tiers"
    x,y,z=at
    for k in range(3):
        a=z+h*(.12+.24*k); top=z+h*(.56+.22*k); r=h*(.25-.05*k)
        ring=[(x+cos(2*pi*i/n)*r,y+sin(2*pi*i/n)*r*.6,a) for i in range(n)]
        shaded(e,'fir',tones,[[ring[i],ring[(i+1)%n],(x,y,top)] for i in range(n)],(.05,.55))
    quads(lit('fir-foot'+tones[0],'#7a5238'),[panel(x-h*.03,x+h*.03,z,z+h*.16,y-.01)],e)

# ---- Bandung: hills of tea, firs and a house with a red roof ----
TEA=dict(
    day=dict(sky=('#e9f7ee','#d3f0f4','#b9e6f4'),cloud='#ffffff',peak=('#8fc2bc','#a4d3c8','#b9e2d2'),far=('#79bd92','#8fcd9c','#a8dca8'),
        mid=('#56a066','#6bb46c','#8aca73'),midrow='#4f945d',near=('#458f4a','#63ad50','#9ed05f'),soil='#5c9a4a',
        fir=('#2f6e4c','#3d855a','#5aa368'),roof=('#c8412f','#de5640','#f0714f'),wall='#fff1d6',wallside='#e8cfae',door='#96592f',glass='#8fd3e0',path='#e8c992'),
    eve=dict(sky=('#fff6b8','#ffd784','#ffb482'),cloud='#ffe6bc',peak=('#9c7aa4','#b98dac','#d6a3ac'),far=('#8d8a92','#a89c8e','#c8b286'),
        mid=('#86985a','#a8a558','#d4ba60'),midrow='#77844c',near=('#6a8246','#93974a','#d6bc56'),soil='#7a8a48',
        fir=('#3d5650','#52685a','#7c8062'),roof=('#a83c40','#c4503f','#e87048'),wall='#f8d2b0',wallside='#d0a494',door='#7a452f',glass='#ffee80',path='#d8aa82'))
def bandung_view(name,time):
    "tea hills in three layers behind the window, a volcano with a flat top in three tones, blue by day and purple in the evening, and the sky. Flat colors, with real depth"
    e=part(name); p=TEA[time]
    def card(c,pts,y,tag): quads(lit(tag+time+c,c),[[(x,y,z) for x,z in pts]],e)
    def disc_(c,x,z,r,y,tag): card(c,[(x+cos(2*pi*i/12)*r,z+sin(2*pi*i/12)*r) for i in range(12)],y,tag)
    X0,X1=-4.6,2.0
    for c,z0,z1 in zip(p['sky'],(0,.74,.98),(.74,.98,1.6)): card(c,[(X0,z0),(X1,z0),(X1,z1),(X0,z1)],6.0,'sky')
    for x,z in((-2.55,.86),(.1,.93)):
        for dx,dz,r in((-.17,0,.075),(-.04,.035,.11),(.12,.012,.085),(.23,-.008,.055)): disc_(p['cloud'],x+dx,z+dz,r,5.98-r*.02,'cloud')
    if time=='eve': disc_('#fff3b0',-.5,.66,.2,5.97,'sun')
    # the volcano, with its long flat top, in two soft blues
    ridge=[(-4.6,.34),(-3.7,.46),(-3.0,.64),(-2.55,.72),(-2.3,.69),(-2.0,.735),(-1.6,.72),(-1.3,.74),(-.85,.55),(-.35,.45),(.3,.56),(.95,.66),(1.5,.5),(2.0,.55)]
    card(p['peak'][1],[(X0,0)]+ridge+[(X1,0)],5.72,'peak')
    card(p['peak'][2],[(-3.0,.64),(-2.55,.72),(-2.3,.69),(-2.42,.45),(-2.9,.3),(-3.6,.2)],5.71,'peak-l')
    card(p['peak'][0],[(-1.3,.74),(-.85,.55),(-.35,.45),(-.55,.2),(-1.05,.42)],5.71,'peak-d')
    for x,rx,h in((-3.35,1.5,.47),(.75,1.45,.52),(-1.15,1.15,.33)):
        at,faces=dome(x,5.45,rx,h,.18,n=14,rows=4); shaded(e,'far'+time,p['far'],faces)
    # the hills of the house and of the firs
    for x,y,rx,h in((-.45,5.0,1.6,.44),(-2.75,5.1,1.25,.34)):
        at,faces=dome(x,y,rx,h,.3); shaded(e,'mid'+time,p['mid'],faces)
        for v in(.34,.6,.82):     # rows of tea along the slope
            us=[-.9+1.8*i/14 for i in range(15)]
            def lift(u,d): q=at(u,v); return (q[0],q[1]-.012,q[2]+d*(1-u*u))
            quads(lit('midrow'+time,p['midrow']),[[lift(a,0),lift(b,0),lift(b,.022),lift(a,.022)] for a,b in zip(us,us[1:])],e)
    bandung_house(e,p,(-.33,4.68,.3))
    for x,y,z,h in((-2.95,4.85,.2,.5),(-2.62,4.95,.22,.4),(.3,4.8,.2,.56),(.6,4.7,.14,.44),(-3.6,4.6,.1,.42),(1.05,4.9,.2,.46),(-.95,5.0,.34,.24)): fir(e,(x,y,z),h,p['fir'])
    # the near rows of tea: round bushes in long curved rows
    quads(lit('soil'+time,p['soil']),[[(X0,3.3,.004),(X1,3.3,.004),(X1,4.62,.1),(X0,4.62,.1)]],e)
    for k,(y,z) in enumerate(((4.3,.09),(3.98,.065),(3.66,.042),(3.34,.022))):
        # one row: round bushes side by side, their tops lit and their feet in shade
        def lumps(lift,d):
            pts=[]
            for i in range(20):
                x=-4.1+.28*(i+(.5 if k%2 else 0)); arc=z-.17*((x+1.3)/1.9)**2*(y-3.2)
                pts+=[(x+.28*j/4,y-d,max(.006,arc)+lift+.05*sin(pi*(j+.5)/5)) for j in range(4)]
            return pts
        for tone,lift,under,d in((0,.012,None,0),(1,.012,-.022,.004),(2,.012,-.012,.008)):
            top=lumps(lift,d)
            low=[(x,v,.004) for x,v,_ in top] if under is None else [(x,v,h+under) for x,v,h in top]
            quads(lit('near'+time+str(tone),p['near'][tone]),[[a_,b_,c_,d_] for a_,b_,c_,d_ in zip(low,low[1:],top[1:],top)],e)
    # a path up to the house
    quads(lit('path'+time,p['path']),[[(x-w,y,z),(x+w,y,z),(x2+w2,y2,z2),(x2-w2,y2,z2)] for (x,y,z,w),(x2,y2,z2,w2) in zip(((-.86,3.2,.006,.12),(-.62,3.82,.17,.085),(-.45,4.3,.2,.06)),((-.62,3.82,.17,.085),(-.45,4.3,.2,.06),(-.34,4.62,.3,.04)))],e)
    if time=='day': bandung_hills()
def bandung_house(e,p,at):
    x,y,z=at; w,h,r=.46,.2,.17
    def q(c,pts,d=0.): quads(lit('house'+c,c),[[(x+a,y-d,z+b) for a,b in pts]],e)
    q(p['wall'],[(-w/2,-.12),(w/2,-.12),(w/2,h),(-w/2,h)])
    q(p['wallside'],[(w/2,-.12),(w/2+.09,-.08),(w/2+.09,h+.02),(w/2,h)],-.01)
    q(p['door'],[(-.035,-.06),(.045,-.06),(.045,.12),(-.035,.12)],.004)
    for s in(-.15,.155): q(p['glass'],[(s-.045,.04),(s+.045,.04),(s+.045,.13),(s-.045,.13)],.004)
    q(p['roof'][1],[(-w/2-.07,h-.01),(w/2+.04,h-.01),(w/2-.09,h+r),(-w/2+.06,h+r)],.012)
    q(p['roof'][0],[(w/2+.04,h-.01),(w/2+.14,h+.015),(w/2-.02,h+r+.012),(w/2-.09,h+r)],.01)
    q(p['roof'][2],[(-w/2+.06,h+r-.028),(w/2-.09,h+r-.028),(w/2-.09,h+r),(-w/2+.06,h+r)],.016)
    q(p['roof'][0],[(-w/2-.07,h-.01),(w/2+.04,h-.01),(w/2+.04,h+.012),(-w/2-.07,h+.012)],.018)
def bandung_hills():
    "what stands behind the shop, over its wall, for the one who walks in: more hills of tea and tall firs"
    into('Village'); greens=('#4f9a54','#66ae5a','#8cc766')
    for x,y,rx,h in((-6.4,10.5,4.2,2.3),(.4,12.5,4.8,2.9),(6.0,10,3.6,2.1),(-1.8,9,2.6,1.4)):
        at,faces=dome(x,y,rx,h,.9,n=14,rows=4); shaded(None,'back',greens,faces)
        for v in(.45,.7,.9):
            us=[-.92+1.84*i/12 for i in range(13)]
            def up(u,d): q=at(u,v); return (q[0],q[1]-.03,q[2]+d*(1-u*u))
            quads(lit('backrow','#4c8c4e'),[[up(a,0),up(b,0),up(b,.09),up(a,.09)] for a,b in zip(us,us[1:])])
    for x,y,h in((-6.1,4.4,4.1),(-4.9,6.2,3.3),(-.9,7.2,2.9),(2.9,4.5,3.9),(4.6,6.4,3.4),(1.9,8.6,3.1)): fir(None,(x,y,0),h,('#35764f','#468f5e','#65ab6b'),10)
def bandung_goods():
    "jackets and scarves. (side, level, place) of a shelf: maker, size, turn"
    J,S=(jaket3,.5,0),(syal3,.56,0)
    return {(0,2,1):J,(0,2,2):S,(0,1,2):J,(0,3,1):S,(1,2,0):S,(1,2,1):J,(1,1,0):J,(1,3,0):S}
def bandung_floor(more=None):
    def outside(n,p):
        s=n.add('ShaderNodeSeparateXYZ',ins={0:p}).outputs; bend=n.math('MULTIPLY',n.math('POWER',n.math('ADD',s[0],1.3),2.),.035)
        t=n.math('FRACT',n.math('MULTIPLY',n.math('ADD',s[1],bend),2.2))
        return n.mix(n.math('MULTIPLY',n.smooth(t,.12,.34),n.smooth(t,.9,.68)),srgb('#5f9c48'),srgb('#83bd57'))
    board_floor('#eecd97','#e3bd86','#c08c5c',outside,more)
def angklung(x,y,top):
    "a bamboo angklung: a thick base tube, three sounding tubes from long to short with their open tongues, and a thin frame"
    into('Hanging'); b=sm('bamboo','#efc066',gloss=.4); node=sm('bamboo-node','#a86f2c'); hole=sm('bamboo-hole','#7a4b22'); cord=sm('rattan','#8a5a2c')
    w,h=.36,.4; z=top-h
    def pole(pts,r,mat,seg=6,flat_=1): tube('p',pts,r,mat,seg=seg,n=max(1,len(pts)-1),flatten=flat_,up=(0,1,0) if flat_!=1 else None)
    for s in(-1,1): pole([(x+s*w*.47,y,z),(x+s*w*.34,y,top)],.011,cord,5)
    pole([(x-w*.4,y,top),(x+w*.4,y,top)],.017,node,6)
    pole([(x-w/2-.04,y,z+.02),(x+w/2+.04,y,z+.02)],.036,b,8)
    for dx in(-.11,.11): pole([(x+dx-.012,y,z+.02),(x+dx+.012,y,z+.02)],.041,node,8)
    for k,(body,tongue) in enumerate(((.175,.165),(.135,.14),(.095,.115))):
        u=x-.093+.093*k; r=.038-.003*k; a=z+.04
        pole([(u,y-.012,a),(u,y-.012,a+body)],r,b,7)
        pole([(u,y-.012,a+body-.01),(u,y-.012,a+body+.02)],r+.005,node)
        # the upper half of the tube is cut away: a tongue that ends round, dark inside below it
        quads(hole,[[(u+cos(pi*i/6)*r*.8,y-.02-r,a+body-.012-sin(pi*i/6)*.07) for i in range(7)]])
        pole([(u,y+.005,a+body),(u,y+.005,a+body+tongue*.7),(u,y+.005,a+body+tongue)],[r*.95,r*.9,r*.6],sm('bamboo-cut','#f9d994'),6,.45)
    tube('p',[(x,y,top),(x,y,WIN[3])],.006,cord,seg=3,n=1)
def bandung_hanging():
    "angklung in both upper corners of the window"
    for x,top in((-2.99,1.5),(-2.56,1.44),(-.06,1.44),(.37,1.5)): angklung(x,WALL_Y-.28,top)

# ---- the other cities are composed in one flat picture of the window and then moved apart in depth ----
def far_at(X,Z,y):
    "the point at depth y that the camera of the shift sees at (X,Z) of the window plane (y=3)"
    k=(y+5.94)/8.94; return (-1.3+(X+1.3)*k,y,3.47-(3.47-Z)*k)
class View:
    "flat shapes of one view, in the colors of its time of day"
    def __init__(s,name,time,pal): s.e=part(name); s.time=time; s.p=pal[time]
    def col(s,c): return s.p.get(c,c)
    def card(s,c,pts,y): c=s.col(c); quads(lit('v-'+c,c),[[far_at(X,Z,y) for X,Z in pts]],s.e)
    def many(s,c,shapes,y): c=s.col(c); quads(lit('v-'+c,c),[[far_at(X,Z,y) for X,Z in pts] for pts in shapes],s.e)
    def rect(s,c,x0,x1,z0,z1,y): s.card(c,[(x0,z0),(x1,z0),(x1,z1),(x0,z1)],y)
    def disc(s,c,X,Z,r,y,n=12,rz=None): s.card(c,[(X+cos(2*pi*i/n)*r,Z+sin(2*pi*i/n)*(rz or r)) for i in range(n)],y)
    def line(s,c,pts,r,y):
        "a stroke of even width along points"
        out=[]
        for (a,b),(c_,d) in zip(pts,pts[1:]):
            L=sqrt((c_-a)**2+(d-b)**2) or 1; u,v=-(d-b)/L*r,(c_-a)/L*r
            out.append([(a-u,b-v),(c_-u,d-v),(c_+u,d+v),(a+u,b+v)])
        s.many(c,out,y)
    def sky(s,bands,clouds=()):
        for c,z0,z1 in zip(bands,(-.4,.86,1.14),(.86,1.14,2.6)): s.rect(c,-4.9,2.3,z0,z1,6.0)
        for x,z,k in clouds:
            for dx,dz,r in((-.14,0,.06),(-.035,.03,.095),(.095,.01,.07),(.19,-.008,.045)): s.disc('cloud',x+dx*k,z+dz*k,r*k,5.98-r*.02)
SQUASH=.35      # lower_evening leaves this much of a height, and all of a width
@contextmanager
def stands(v,x,z,y,k=1.,to=None):
    """One standing thing around (x,z) of the window plane at depth y. In the evening it is k times larger and as much
    narrower as lower_evening will make it lower, with its middle at `to`, a world x"""
    old=set(v.e.children); yield
    if v.time!='eve': return
    bx,_,bz=far_at(x,z,y)
    for o in set(v.e.children)-old:
        for p_ in o.data.vertices: p_.co.x=(bx if to is None else to)+(p_.co.x-bx)*k*SQUASH; p_.co.z=bz+(p_.co.z-bz)*k
def ground_outside(v,c,far,z,near=WALL_Y+.17,at=.006):
    "lit ground from the wall to the far things, without the shade of the wall"
    quads(lit('v-'+v.col(c),v.col(c)),[[(-4.6,near,at),(2.,near,at),(2.,far,z),(-4.6,far,z)]],v.e)

# ---- Yogyakarta: joglo houses, globe lamps, an andong, and a volcano with a white top ----
YOGYA=dict(
    day=dict(sky0='#fbeedd',sky1='#d5f0f4',sky2='#b9e6f4',cloud='#ffffff',mount='#7fa9b8',mountd='#678fa6',snow='#ffffff',snowd='#d6e6f0',smoke='#f4f4f6',
        hill='#9fd08a',hilld='#83bb78',green='#5fa055',greenl='#7cbd5c',roof='#d2503a',roofd='#a8382c',roofl='#ee7555',wall='#fff0d2',walld='#e6c9a4',wood='#9a5a34',
        road='#e9c79a',roadd='#d2a878',dash='#fff6e2',curb='#c98f68',post='#4c7f86',globe='#fff3b8',glow='#fbe6a8',
        horse='#a5602f',horsed='#7d4520',mane='#45261a',muzzle='#c98a58',eye='#241510',red='#e0453a',cart='#2f9a62',cartd='#21754a',hood='#7a4524',hoodd='#5c3019',gold='#ffc93c',wheel='#6b3a1c',white='#ffffff'),
    eve=dict(sky0='#ffd784',sky1='#ffb482',sky2='#c9809c',cloud='#ffd9b0',mount='#7d5f8c',mountd='#674d7c',snow='#ffe2d0',snowd='#e2b8c0',smoke='#e8c4c8',
        hill='#96955c',hilld='#7c8050',green='#5a6a42',greenl='#78864a',roof='#a83c40',roofd='#82283a',roofl='#cc5a46',wall='#f6caa8',walld='#d09c90',wood='#6e3a2c',
        road='#d0997a',roadd='#b07c6c',dash='#f8dcc0',curb='#9c6458',post='#3c4c66',globe='#fff06a',glow='#ffd060',
        horse='#8c4a28',horsed='#66331c',mane='#341a16',muzzle='#ae6e48',eye='#1c0e0c',red='#c4383c',cart='#2a7656',cartd='#1c5842',hood='#5e3222',hoodd='#44221a',gold='#f8b030',wheel='#50281a',white='#ffeedd'))
def joglo(v,x,z,y,k=1.):
    "a wide low roof under a high steep one with a short ridge, on a porch with posts"
    Q=lambda pts:[(x+a*k,z+b*k) for a,b in pts]
    v.card('wall',Q([(-.27,0),(.27,0),(.27,.2),(-.27,.2)]),y); v.card('walld',Q([(.27,0),(.33,.02),(.33,.21),(.27,.2)]),y)
    for a in(-.25,-.09,.09,.25): v.card('wood',Q([(a-.014,0),(a+.014,0),(a+.014,.2),(a-.014,.2)]),y-.02)
    v.card('wood',Q([(-.045,0),(.045,0),(.045,.13),(-.045,.13)]),y-.02)
    v.card('walld',Q([(-.32,-.025),(.36,-.025),(.36,.012),(-.32,.012)]),y-.03)
    v.card('roof',Q([(-.42,.19),(.42,.19),(.19,.3),(-.19,.3)]),y-.04); v.card('roofd',Q([(.42,.19),(.49,.21),(.23,.305),(.19,.3)]),y-.04)
    v.card('roofd',Q([(-.42,.19),(.42,.19),(.42,.215),(-.42,.215)]),y-.05)
    v.card('roof',Q([(-.2,.29),(.2,.29),(.085,.47),(-.085,.47)]),y-.06); v.card('roofd',Q([(.2,.29),(.245,.305),(.115,.47),(.085,.47)]),y-.06)
    v.card('roofl',Q([(-.2,.29),(-.165,.29),(-.06,.47),(-.085,.47)]),y-.07); v.card('roofl',Q([(-.1,.47),(.12,.47),(.12,.493),(-.1,.493)]),y-.08)
def globe_lamp(v,x,z,top,y):
    "a post with two arms, three round globes"
    v.line('post',[(x,z),(x,top)],.016,y); v.line('post',[(x-.13,top-.11),(x-.08,top-.07),(x,top-.1),(x+.08,top-.07),(x+.13,top-.11)],.01,y-.01)
    v.disc('post',x,z+.02,.04,y-.02,rz=.025)
    for dx,dz in((-.13,-.075),(.13,-.075),(0,.045)):
        v.disc('glow',x+dx,top+dz,.066,y-.03); v.disc('globe',x+dx,top+dz,.052,y-.04); v.disc('white',x+dx-.016,top+dz+.016,.013,y-.05,8)
def wheel(v,x,z,r,y):
    n=16
    ring=lambda a,b,c,d_:v.many(c,[[(x+cos(2*pi*i/n)*b,z+sin(2*pi*i/n)*b),(x+cos(2*pi*(i+1)/n)*b,z+sin(2*pi*(i+1)/n)*b),(x+cos(2*pi*(i+1)/n)*a,z+sin(2*pi*(i+1)/n)*a),(x+cos(2*pi*i/n)*a,z+sin(2*pi*i/n)*a)] for i in range(n)],d_)
    ring(r*.72,r,'wheel',y)
    for i in range(6): a=pi*i/3+.3; v.line('gold',[(x,z),(x+cos(a)*r*.76,z+sin(a)*r*.76)],r*.07,y+.004)
    v.disc('gold',x,z,r*.2,y-.01,8)
def andong(v,x,z,y):
    "the green horse cart and its brown horse, which faces right. x,z: between the two, on the road"
    k=1.12
    def Q(pts,ox=0.): return [(x+(a+ox)*k,z+b*k) for a,b in pts]
    H=.17     # where the horse stands
    def leg(c,pts,d): v.card(c,Q(pts,H),y+d); xs=[a for a,b in pts if b<.03]; v.card('mane',Q([(min(xs)-.006,.0),(max(xs)+.012,.0),(max(xs)+.004,.035),(min(xs),.035)],H),y+d-.002)
    v.disc('roadd',x+(H-.02)*k,z,.27*k,y+.06,rz=.03); v.disc('roadd',x-.33*k,z,.25*k,y+.061,rz=.03)
    leg('horsed',[(.11,.21),(.155,.23),(.2,.12),(.21,.02),(.175,.02),(.165,.11)],.03)
    leg('horsed',[(-.11,.23),(-.05,.22),(-.055,.11),(-.04,.02),(-.075,.02),(-.095,.11)],.03)
    v.card('mane',Q([(-.14,.31),(-.21,.3),(-.245,.22),(-.25,.09),(-.225,.06),(-.21,.19),(-.14,.24)],H),y+.02)
    leg('horse',[(.055,.23),(.12,.23),(.115,.11),(.125,.02),(.087,.02),(.075,.11)],-.02)
    leg('horse',[(-.155,.23),(-.075,.21),(-.1,.11),(-.11,.02),(-.145,.02),(-.14,.11)],-.02)
    v.disc('horse',x+(H-.085)*k,z+.255*k,.09*k,y-.01,14,.085*k); v.disc('horse',x+(H+.075)*k,z+.26*k,.085*k,y-.011,14,.09*k)
    v.card('horse',Q([(-.1,.17),(.09,.17),(.09,.33),(-.1,.34)],H),y-.012)
    v.card('horse',Q([(.055,.3),(.16,.47),(.235,.47),(.165,.25)],H),y-.02)
    v.card('mane',Q([(.02,.335),(.085,.4),(.145,.5),(.2,.515),(.18,.48),(.115,.39),(.075,.3)],H),y-.03)
    v.card('horse',Q([(.155,.47),(.19,.515),(.245,.5),(.345,.385),(.33,.35),(.29,.345),(.225,.405),(.17,.42)],H),y-.04)
    v.card('muzzle',Q([(.3,.425),(.345,.385),(.33,.35),(.29,.345),(.275,.375)],H),y-.05)
    v.card('horsed',Q([(.185,.505),(.178,.575),(.218,.515)],H),y-.035); v.card('horse',Q([(.205,.505),(.225,.57),(.245,.495)],H),y-.055)
    v.disc('eye',x+(H+.235)*k,z+.45*k,.014*k,y-.06,8)
    v.line('gold',Q([(.24,.5),(.265,.4),(.33,.38)],H),.007,y-.062)
    v.card('red',Q([(-.085,.335),(.035,.33),(.02,.22),(-.075,.23)],H),y-.07); v.line('gold',Q([(-.075,.232),(.02,.222)],H),.009,y-.075)
    v.line('gold',Q([(.07,.33),(.11,.2)],H),.01,y-.076); v.disc('red',x+(H+.185)*k,z+.545*k,.022*k,y-.08,8)
    # the cart: a low green body, a hood on posts, a shaft to the horse and the driver's seat
    v.line('wood',Q([(-.2,.21),(.12,.245)]),.012,y-.03)
    v.card('cart',Q([(-.53,.19),(-.22,.17),(-.17,.3),(-.2,.33),(-.27,.29),(-.5,.31),(-.55,.34)]),y-.09)
    v.card('cartd',Q([(-.53,.19),(-.22,.17),(-.21,.205),(-.535,.225)]),y-.095)
    v.line('gold',Q([(-.55,.34),(-.5,.31),(-.27,.29),(-.2,.33)]),.011,y-.1)
    for a,b in((-.515,.3),(-.385,.3),(-.255,.29)): v.line('hoodd',Q([(a,b),(a,.52)]),.011,y-.085)
    v.card('hood',Q([(-.6,.505),(-.555,.57),(-.46,.6),(-.3,.595),(-.21,.56),(-.17,.505)]),y-.11)
    v.line('gold',Q([(-.6,.505),(-.17,.505)]),.012,y-.12)
    wheel(v,x-.44*k,z+.14*k,.14*k,y-.14); wheel(v,x-.2*k,z+.095*k,.095*k,y-.145)
def yogya_view(name,time):
    "joglo houses along a street with globe lamps and an andong, under a volcano with a white top"
    v=View(name,time,YOGYA)
    v.sky(('sky0','sky1','sky2'),((-2.7,1.27,.9),(-.25,1.2,.75)))
    # the volcano, right of the middle of the window
    top=-1.5
    with stands(v,top,.5,5.8,1.25,-2.3):
        v.card('mount',[(-3.4,.5),(-2.3,.9),(top-.14,1.33),(top+.12,1.33),(-.95,.98),(.3,.5)],5.8)
        v.card('mountd',[(top+.02,1.33),(top+.12,1.33),(-.95,.98),(.3,.5),(-.75,.5),(top+.02,1.05)],5.78)
        v.card('snow',[(top-.14,1.33),(top+.12,1.33),(top+.3,1.19),(top+.2,1.21),(top+.13,1.13),(top+.03,1.22),(top-.08,1.12),(top-.17,1.22),(top-.33,1.17)],5.75)
        v.card('snowd',[(top+.04,1.33),(top+.12,1.33),(top+.3,1.19),(top+.2,1.21),(top+.13,1.13)],5.74)
        for dx,dz,r in((0,1.38,.035),(.05,1.42,.05),(.13,1.44,.04)): v.disc('smoke',top+dx,dz,r,5.72)
    for x,z,rx,rz,c in((-2.9,.55,.95,.3,'hill'),(.25,.55,.85,.33,'hill'),(-1.35,.55,.8,.2,'hilld')): v.disc(c,x,z,rx,5.5-rx*.02,24,rz)
    for x,z,r in((-3.1,.72,.13),(-1.62,.73,.12),(-1.42,.7,.09),(-.02,.73,.14),(.5,.72,.16)):
        v.disc('green',x,z,r,5.05); v.disc('greenl',x-r*.25,z+r*.25,r*.6,5.04)
    for x,z,y,k,to in((-2.38,.66,4.9,1.02,-2.85),(-.8,.67,5.0,.86,-1.25),(.2,.66,4.85,.95,.12)):
        with stands(v,x,z,y,1.5,to): joglo(v,x,z,y,k)
    # the street
    v.rect('curb',-4.6,2.0,-.3,.66,4.6); v.rect('road',-4.6,2.0,-.3,.62,4.5)
    v.many('dash',[[(x,.585),(x+.13,.585),(x+.13,.601),(x,.601)] for x in[-4.3+.27*i for i in range(22)]],4.45)
    ground_outside(v,'curb' if time=='eve' else 'road',4.45,.05); ground_outside(v,'hill',5.46,.06,4.45,.05)
    for x,z,top,y,to in((-2.93,.55,1.06,4.2,-3.05),(-1.93,.6,1.02,4.4,-1.95),(.27,.55,.97,4.1,.2)):
        with stands(v,x,z,y,1.4,to): globe_lamp(v,x,z,top,y)
    with stands(v,-.66,.43,3.9,1.9,-.62): andong(v,-.66,.43,3.9)
    if time=='day': yogya_far()
def yogya_far():
    "what stands behind the shop, over its wall, for the one who walks in: the volcano and green hills with palms"
    into('Village'); Y=12.
    card=lambda c,pts,y: quads(lit('yf-'+c,c),[[(x,y,z) for x,z in pts]])
    card('#7fa9b8',[(-7,0),(-1.4,5.0),(-.4,5.0),(6,0)],Y); card('#678fa6',[(-.8,5.0),(-.4,5.0),(6,0),(1.2,0)],Y-.02)
    card('#ffffff',[(-1.4,5.0),(-.4,5.0),(.4,4.35),(-.1,4.45),(-.5,4.0),(-.9,4.45),(-1.4,4.05),(-2.1,4.38)],Y-.04)
    for x,y,rx,h in((-6.4,10.5,4.2,2.2),(.4,11,4.8,1.9),(6.0,10,3.6,2.1)):
        at,faces=dome(x,y,rx,h,.9,n=12,rows=3); shaded(None,'back',('#4f9a54','#66ae5a','#8cc766'),faces)
    for x,y,h in((-6.1,4.4,3.6),(-3.6,6.4,3.3),(2.9,4.5,3.4),(4.8,6.4,3.0)): palm_tree(x,y,0,h,('#8a5f3c','#a87a50','#c99a68'),('#3f8a48','#58a852'))
def bakpia_plate(loc,turn=0):
    "three bakpia on a small cream plate that leans to the room. Fewer corners than bakpia3, which light.py would cut to diamonds"
    e=empty('plate',(loc[0],loc[1],loc[2]+.07),turn); e.rotation_euler.x=radians(20)
    def turned(rings,mats,at,seg):
        o=lathe('p',[(z,r,r) for z,r in rings],mats,at,seg=seg,cap=True,parent=e)
        for f in o.data.polygons: f.material_index=f.index//seg if f.index<seg*(len(rings)-1) else 0
    cream=sm('plate','#fff6e0',ao=.1)
    turned(((0,.19),(.022,.215)),[cream],(0,0,-.022),16)
    crust=[sm('bakpia%d'%i,c,ao=0) for i,c in enumerate(('#eebc62','#fad67e','#f6c96c','#dd9a42','#b96c24'))]
    for x,y,z in((-.092,-.05,0),(.092,-.05,0),(0,.075,.035)):
        turned(((0,.072),(.018,.094),(.058,.096),(.08,.078),(.092,.045),(.094,.001)),crust,(x,y,z),12)
    return [e]
def yogya_goods():
    B,T=(bakpia_plate,1,0),(batik3,.5,0)
    return {(0,2,1):B,(0,2,2):T,(0,3,1):T,(1,2,0):T,(1,2,1):B,(1,3,0):T}
def plain_outside(a,b,size=2.4):
    def outside(n,p):
        m=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':size,'Detail':3.}).outputs[0]; return n.mix(n.smooth(m,.42,.6),srgb(a),srgb(b))
    return outside
def yogya_floor(more=None): board_floor('#eebca4','#e2ab93','#bd7f6a',plain_outside('#e6c093','#d9ae82'),more)
def cloth_grid(nx,nz,at):
    "the faces of a sheet: at(u,w), u across and w down, both 0 to 1"
    return [[at(i/nx,j/nz),at(i/nx,(j+1)/nz),at((i+1)/nx,(j+1)/nz),at((i+1)/nx,j/nz)] for i in range(nx) for j in range(nz)]
def smooth_sheet(mat,faces,par=None):
    "a sheet with one corner for each place, so that its folds are soft"
    vs=[];idx={};fs=[]
    for q in faces:
        f=[]
        for p in q:
            k=tuple(round(c,5) for c in p)
            if k not in idx: idx[k]=len(vs); vs.append(p)
            f.append(idx[k])
        fs.append(tuple(f))
    return obj('p',(vs,[],fs),mat,parent=par)
def batik_cloth(x,y,top,base,motif,edge):
    "a batik cloth over a bamboo rod, in soft folds, with its slanting waves"
    into('Hanging'); W,H=.44,.45
    def at(u,w,lift=0.): return (x+(u-.5)*W*(1+.04*w),y-lift+.022*sin(u*pi*4+.5)*(.4+.6*w),top-.03-H*w-.012*sin(u*pi*4+.5)**2*w)
    smooth_sheet(sm('batik'+base,base,ao=0),cloth_grid(12,4,at))
    def band(c,pts,half):
        "a broad stroke along points of (u,w) on the cloth"
        side=[]
        for i,(a,b) in enumerate(pts):
            (p0,q0),(p1,q1)=pts[max(i-1,0)],pts[min(i+1,len(pts)-1)]; du,dw=(p1-p0)*W,(q1-q0)*H; L=sqrt(du*du+dw*dw) or 1
            side.append((at(a-dw/L*half/W,b+du/L*half/H,.008),at(a+dw/L*half/W,b-du/L*half/H,.008)))
        smooth_sheet(lit('motif'+c,c),[[a,b,d,c_] for (a,b),(c_,d) in zip(side,side[1:])])
    # long S curls side by side, as on the mockup: short ones read as money signs
    for u in(.2,.5,.8): band(motif,[(u+.075*sin(i/24*3*pi),.15+.7*i/24) for i in range(25)],.02)
    for b in(.035,.94): band(edge,[(i/12,b) for i in range(13)],.014)
    tube('p',[(x-W/2-.03,y,top-.02),(x+W/2+.03,y,top-.02)],.018,sm('bamboo-node','#a86f2c'),seg=6,n=1)
    for d in(-.16,.16): tube('p',[(x+d,y,top-.02),(x+d,y,WIN[3])],.006,sm('rattan','#8a5a2c'),seg=3,n=1)
def yogya_hanging():
    batik_cloth(-2.86,WALL_Y-.28,1.56,'#7a4218','#ffcf3f','#fff0cf'); batik_cloth(.25,WALL_Y-.28,1.56,'#26477c','#fff3d8','#ffcf3f')

# ---- Bali: the beach and the sea, two palms, a red parasol and kites ----
BALI=dict(
    day=dict(sky0='#fdf3dc',sky1='#d3f1f4',sky2='#aee2f4',cloud='#ffffff',sea0='#2f9fc4',sea1='#4fbcd2',sea2='#86d8da',foam='#ffffff',sand='#f8dc9a',sandl='#fdeab4',sandd='#e8c47c',
        isle='#6fae8a',red='#e5483a',white='#fff6e6',yellow='#ffc93c',pink='#f06aa0',string='#7a6a6a',pole='#8a5a34',shadow='#dfb972',star='#f07a4a'),
    eve=dict(sky0='#ffe38a',sky1='#ffb070',sky2='#d97c96',cloud='#ffd2b0',sea0='#5a5c9a',sea1='#7a6ea4',sea2='#b8849c',foam='#ffe8d8',sand='#e0a878',sandl='#efbc86',sandd='#c48c6e',
        isle='#5a4a72',red='#bc3440',white='#f8d8c4',yellow='#f8a830',pink='#c8508c',string='#5a3a4a',pole='#5e3426',shadow='#b47c68',star='#c85a40'))
def palm_tree(x,y,z,h,trunk,leaf,e=None,lean=.18):
    "a coconut palm: a bent trunk with rings, leaves that arch and hang, and three nuts"
    pts=[(x,y,z),(x+lean*h*.25,y,z+h*.4),(x+lean*h,y,z+h)]
    tube('p',pts,[h*.05,h*.034,h*.028],lit('palm'+trunk[1],trunk[1]),e,seg=7,n=8)
    c=spline(pts,8)
    for i in range(1,8): tube('p',[c[i],c[i]+(c[i+1]-c[i])*.18],h*(.05-.003*i),lit('palm'+trunk[0],trunk[0]),e,seg=7,n=1)
    top=Vector(pts[-1])
    for k,a in enumerate((8,48,135,172,215,325,268)):
        a=radians(a); d=Vector((cos(a),-.25 if k%2 else .1,0)); L=h*.5; up=max(0,sin(a))
        line=[top+d*(L*t)+Vector((0,-.004*k,L*(.55*up*sin(pi*t*.6)+.3*sin(pi*t)-.55*t*t))) for t in(i/8 for i in range(9))]
        side=Vector((0,0,1)); fs=[]
        wid=[L*.2*sin(pi*min(1,.1+i/8*.9))**.8*(1 if i%2 else .72) for i in range(9)]
        for i in range(8):
            for sgn in(1,-1):
                q=[tuple(line[i]),tuple(line[i+1]),tuple(line[i+1]-side*(wid[i+1]*(.95 if sgn>0 else -.45))),tuple(line[i]-side*(wid[i]*(.95 if sgn>0 else -.45)))]
                fs.append((q,sgn))
        for sgn,c_ in((1,leaf[0]),(-1,leaf[1])): quads(lit('leaf'+c_,c_),[q for q,s_ in fs if s_==sgn],e)
    for dx,dz in((-.035,-.035),(.04,-.045),(0,-.075)): ball_at(top+Vector((dx*h,-.03,dz*h)),h*.038,lit('nut'+trunk[0],trunk[0]),e)
def ball_at(c,r,mat,e,n=8):
    "a ball with its points in the world, as the parts of a view need"
    ring=lambda j:[(c[0]+cos(2*pi*i/n)*r*sin(pi*j/5),c[1]+sin(2*pi*i/n)*r*sin(pi*j/5),c[2]-r*cos(pi*j/5)) for i in range(n)]
    fs=[]
    for j in range(5):
        a,b=ring(j),ring(j+1); fs+=[[a[i],a[(i+1)%n],b[(i+1)%n],b[i]] for i in range(n)]
    return smooth_sheet(mat,fs,e)
def kite(v,x,z,s,c,y,tail):
    v.card(c,[(x,z+.13*s),(x+.085*s,z+.02*s),(x,z-.12*s),(x-.085*s,z+.02*s)],y)
    v.line('white',[(x,z+.13*s),(x,z-.12*s)],.006,y-.01); v.line('white',[(x-.085*s,z+.02*s),(x+.085*s,z+.02*s)],.006,y-.012)
    pts=[(x+tail*(i*.02)+.03*sin(i*1.7),z-.12*s-.045*i) for i in range(7)]
    v.line('string',pts,.004,y+.01)
    for i,(a,b) in enumerate(pts[1:]):
        if i%2==0: v.card('yellow' if c!='yellow' else 'red',[(a-.028,b+.018),(a,b),(a-.028,b-.018)],y-.015); v.card('yellow' if c!='yellow' else 'red',[(a+.028,b+.018),(a,b),(a+.028,b-.018)],y-.015)
def parasol(v,x,z,y):
    "a red parasol with white wedges on a pole, over a beach mat"
    v.disc('shadow',x+.05,z,.34,y+.05,rz=.035)
    v.card('pink',[(x+.04,z-.02),(x+.36,z-.025),(x+.31,z+.035),(x+.0,z+.04)],y+.03); v.line('white',[(x+.11,z-.022),(x+.075,z+.038)],.012,y+.02); v.line('white',[(x+.25,z-.024),(x+.215,z+.036)],.012,y+.02)
    v.line('pole',[(x,z-.01),(x-.05,z+.38)],.013,y)
    cx,cz=x-.055,z+.33; R,H=.34,.19; n=6
    rim=[(cx+R*cos(pi-pi*i/n),cz+.0) for i in range(n+1)]
    arc=lambda i: [(cx+R*cos(pi-pi*i/n)*cos(t),cz+H*sin(t)) for t in(j/5*pi/2 for j in range(6))]
    for i in range(n):
        c='red' if i%2==0 else 'white'
        a,b=arc(i),arc(i+1); v.card(c,a+b[::-1][1:],y-.02-.001*i)
        m=((rim[i][0]+rim[i+1][0])/2,cz-.035); v.card(c,[rim[i],m,rim[i+1]],y-.03)
    v.disc('yellow',cx,cz+H+.012,.022,y-.05,8)
def bali_view(name,time):
    "the beach: sea to the horizon, waves, sand, two palms, a red parasol and kites"
    v=View(name,time,BALI)
    v.sky(('sky0','sky1','sky2'),((-2.55,1.3,.75),(-.55,1.18,.95)))
    if time=='eve': v.disc('#fff0a0',-1.75,.94,.17,5.96,24)
    v.card('isle',[(-1.2,.9),(-.95,.99),(-.75,.975),(-.55,1.04),(-.2,.97),(.15,.9)],5.9)
    for c,z,y in(('sea0',.9,5.7),('sea1',.8,5.5),('sea2',.69,5.3)):
        v.card(c,[(-4.7,-.4),(2.1,-.4)]+[(2.1-6.8*i/40,z+.012*sin(i*1.3)*(z<.85)) for i in range(41)],y)
    for x,z,w in((-2.9,.84,.16),(-2.05,.855,.11),(-1.35,.84,.2),(-.5,.86,.13),(-1.9,.75,.2),(-.75,.745,.17),(.1,.77,.14),(-2.65,.73,.14)):
        v.card('foam',[(x,z),(x+w*.5,z+.009),(x+w,z),(x+w*.5,z-.006)],5.2)
    shore=lambda off:[(2.1-6.8*i/48,.625+off+.028*sin(i*.62)) for i in range(49)]
    for c,off,y in(('foam',.028,4.9),('sandd',0,4.8),('sand',-.04,4.7)): v.card(c,[(-4.7,-.4),(2.1,-.4)]+shore(off),y)
    v.card('sandl',[(-4.7,-.4),(2.1,-.4),(2.1,.43),(.6,.47),(-.6,.44),(-2.0,.49),(-3.3,.45),(-4.7,.48)],4.6)
    ground_outside(v,'sand',4.69,.03); ground_outside(v,'sea2',5.32,.006,4.9,.005); ground_outside(v,'sea1',5.695,.008,5.32,.006)
    # a starfish and two shells on the sand
    v.card('star',[(-1.05+(.05 if i%2==0 else .02)*cos(pi/2+pi*i/5),.53+(.04 if i%2==0 else .017)*sin(pi/2+pi*i/5)) for i in range(10)],4.5)
    for x,z in((-2.2,.52),(-.82,.52)): v.card('white',[(x,z-.015)]+[(x+.035*cos(pi*i/6),z+.03*sin(pi*i/6)) for i in range(7)],4.5)
    with stands(v,-1.78,.5,4.1,1.9,-.8): parasol(v,-1.78,.5,4.1)
    for x,z,k,c,y,tail,to in((-1.62,1.25,1.0,'red',5.6,1,-2.15),(-.82,1.16,.8,'pink',5.62,-1,-.35),(-1.05,1.33,.55,'yellow',5.64,1,-1.15)):
        with stands(v,x,z,y,1.3,to): kite(v,x,z,k,c,y,tail)
    trunk,leaf=(('#8a5f3c','#b4804e'),('#2f8a48','#58ae4c')) if time=='day' else (('#4e2f34','#70453c'),('#33483e','#4c6444'))
    for X,Z,lean,y,H,to in((-2.58,.42,.12,4.0,.74,-2.75),(.06,.44,-.2,3.9,.72,0.)):
        a=far_at(X,Z,y)
        with stands(v,X,Z,y,1.4,to): palm_tree(a[0],y,a[2],H*(y+5.94)/8.94,trunk,leaf,v.e,lean)
    if time=='day': bali_far()
def bali_far():
    "behind the shop: the sea and tall palms"
    into('Village')
    for c,z,y in(('#2f9fc4',1.5,13.),('#4fbcd2',.9,12.)): quads(lit('bf-'+c,c),[[(-14,y,0),(14,y,0),(14,y,z),(-14,y,z)]])
    for x,y,h,l in((-6.1,4.4,4.0,.14),(-4.4,6.4,3.2,-.12),(-.6,7.5,2.8,.1),(3.0,4.6,3.8,-.14),(5.0,6.4,3.2,.12)):
        palm_tree(x,y,0,h,('#8a5f3c','#b4804e'),('#2f8a48','#58ae4c'),None,l)
def bali_goods():
    G,K=(gelang3,.52,0),(kain3,.52,0)
    return {(0,2,1):G,(0,2,2):K,(1,2,0):K,(1,2,1):G,(1,1,0):G}
def bali_floor(more=None): board_floor('#f8cd90','#eebd7c','#c08a52',plain_outside('#f6da98','#ecca84',1.6),more)
def shell(x,y,z,r,mat,line):
    "a scallop that faces the room, its hinge above"
    hinge=(x,y,z+r*.55)
    rim=[(x+r*cos(pi+pi*i/10),y-.012*(i%2),z+r*.15+r*.95*sin(pi+pi*i/10)-(r*.1 if i%2 else 0)) for i in range(11)]
    rim=[(x-r,y,z+r*.15)]+rim[1:-1]+[(x+r,y,z+r*.15)]
    quads(mat,[[hinge,rim[i],rim[i+1]] for i in range(10)])
    for i in(2,4,6,8): p=Vector(rim[i]); h=Vector(hinge); quads(line,[[tuple(h+Vector((-.003,-.014,0))),tuple(p+Vector((-.004,-.008,.004))),tuple(p+Vector((.004,-.008,.004))),tuple(h+Vector((.003,-.014,0)))]])
    quads(line,[[(x-r*.3,y-.016,z+r*.5),(x+r*.3,y-.016,z+r*.5),(x+r*.2,y-.016,z+r*.68),(x-r*.2,y-.016,z+r*.68)]])
def bali_hanging():
    "chimes of shells and glass beads under a stick of driftwood, in both upper corners"
    into('Hanging'); y=WALL_Y-.28
    shells=[sm('shell-w','#fff3e2',ao=0),sm('shell-p','#ffc4ac',ao=0),sm('shell-y','#ffe2a0',ao=0)]; line=sm('shell-line','#d9826a',ao=0); wood_=sm('drift','#b98858'); cord=sm('rattan','#8a5a2c')
    beads=[sm('bead-t','#2fa9b4',gloss=.6),sm('bead-m','#e25a9a',gloss=.6),sm('bead-o','#ff9a3c',gloss=.6)]
    for x in(-2.82,.21):
        tube('p',[(x-.24,y,1.53),(x,y,1.55),(x+.24,y,1.525)],.022,wood_,seg=7,n=6)
        tube('p',[(x,y,1.55),(x,y,WIN[3])],.006,cord,seg=3,n=1)
        for k,(dx,drop) in enumerate(((-.17,.3),(-.057,.42),(.057,.32),(.17,.39))):
            low=1.53-drop
            tube('p',[(x+dx,y,1.53),(x+dx,y,low+.06)],.0045,cord,seg=3,n=1)
            for j in range(2): ball_at((x+dx,y-.005,1.5-j*(drop-.13)*.55-.02),.021,beads[(k+j)%3],None,7)
            shell(x+dx,y-.02-.004*(k%2),low+.008,.075,shells[k%3],line)

# ---- Jakarta: tall buildings, Monas with its golden flame, a white and red train on a bridge, and trees ----
JAKARTA=dict(
    day=dict(sky0='#fff0e0',sky1='#d9f1f8',sky2='#bfe5f6',cloud='#ffffff',haze='#c3dbe6',hazew='#e2eef2',
        pink='#f6b7b0',pinkd='#da948e',peach='#ffd3a0',peachd='#e4b07c',mint='#aedcc4',mintd='#88bba2',blue='#a9cbee',blued='#86a8d0',lilac='#cdbbec',lilacd='#a996cc',butter='#fde9a0',butterd='#dfc678',
        glass='#f2fbff',roofc='#8f9cb0',white='#ffffff',shade='#cfd6e4',edge='#7f90b4',gold='#ffc21c',golda='#ff8a1e',goldl='#fff09a',
        deck='#b9bcc8',deckd='#9295a6',rail='#7d8092',train='#ffffff',traind='#d8dce8',red='#e63e34',pane='#3f6f9a',leaf='#4f9e4c',leafl='#78c056',trunk='#8a5a38',grass='#9ecf7c',path='#f3e2bc'),
    eve=dict(sky0='#ffcf8a',sky1='#f08c8c',sky2='#80639c',cloud='#e8a8b0',haze='#8a6a94',hazew='#a080a4',
        pink='#8c5a80',pinkd='#6e4468',peach='#9a6478',peachd='#7a4a64',mint='#4e6c80',mintd='#3c546a',blue='#54608c',blued='#414a72',lilac='#705c92',lilacd='#584678',butter='#9c7670',butterd='#7c5a60',
        glass='#ffe070',roofc='#4a4468',white='#f4dce4',shade='#c4a8c0',edge='#3a3052',gold='#ffd21c',golda='#ff9a1e',goldl='#fff6b0',
        deck='#80708c',deckd='#605470',rail='#4e4462',train='#e8d8e4',traind='#bca8c0',red='#c4343c',pane='#ffe070',leaf='#355650',leafl='#48705a',trunk='#4a3040',grass='#566a58',path='#a89080'))
def tower(v,x,w,top,c,y,roof=0):
    "a tall building with a darker side and rows of windows"
    v.rect(c,x,x+w,.3,top,y); v.rect(c+'d',x+w,x+w+w*.22,.3,top-.035,y+.01)
    v.rect('roofc',x-.012,x+w+.012,top,top+.022,y-.01)
    if roof==1: v.rect(c,x+w*.22,x+w*.78,top+.02,top+.085,y-.02); v.line('roofc',[(x+w*.5,top+.08),(x+w*.5,top+.19)],.007,y-.03)
    if roof==2: v.card(c+'d',[(x,top+.02),(x+w,top+.02),(x+w,top+.1)],y-.02)
    n=max(2,int(w/.085)); step=(w-.03)/n
    v.many('glass',[[(x+.015+step*i+step*.2,z),(x+.015+step*i+step*.8,z),(x+.015+step*i+step*.8,z+.052),(x+.015+step*i+step*.2,z+.052)] for i in range(n) for z in[top-.09-.095*j for j in range(int((top-.62)/.095)+1)]],y-.04)
def round_tree(v,x,z,r,y):
    v.rect('trunk',x-r*.13,x+r*.13,z-r*1.5,z,y+.01)
    for dx,dz,k in((-.55,-.1,.7),(.55,-.05,.72),(0,.35,.9)): v.disc('leaf',x+dx*r,z+dz*r,r*k,y-.002*k)
    v.disc('leafl',x-r*.22,z+r*.5,r*.52,y-.02); v.disc('leafl',x+r*.45,z+r*.12,r*.3,y-.022)
def monas(v,x,y):
    "a wide cup on a foot, a tall white pillar, and the golden flame on its plate"
    def both(c,cd,hw0,z0,hw1,z1,d):
        v.card('edge',[(x-hw0-.014,z0-.012),(x+hw0+.014,z0-.012),(x+hw1+.014,z1+.012),(x-hw1-.014,z1+.012)],y+.02)
        v.card(c,[(x-hw0,z0),(x,z0),(x,z1),(x-hw1,z1)],y-d); v.card(cd,[(x,z0),(x+hw0,z0),(x+hw1,z1),(x,z1)],y-d)
    both('white','shade',.24,.4,.22,.5,0); both('white','shade',.075,.5,.055,.9,.01)
    both('white','shade',.1,.885,.19,.995,.03); both('shade','edge',.1,.885,.114,.902,.035); both('white','shade',.19,.995,.19,1.015,.04)
    both('white','shade',.047,1.015,.026,1.25,.05)
    both('gold','golda',.04,1.235,.072,1.27,.06)
    v.card('golda',[(x-.048,1.27),(x-.077,1.31),(x-.067,1.355),(x-.037,1.33),(x-.03,1.39),(x+.006,1.45),(x+.015,1.39),(x+.052,1.365),(x+.054,1.4),(x+.078,1.33),(x+.07,1.29),(x+.043,1.27)],y-.07)
    v.card('gold',[(x-.045,1.273),(x-.059,1.31),(x-.027,1.31),(x-.009,1.39),(x+.022,1.33),(x+.045,1.345),(x+.054,1.3),(x+.034,1.273)],y-.08)
    v.card('goldl',[(x-.022,1.276),(x-.024,1.31),(x+.002,1.345),(x+.024,1.3),(x+.015,1.276)],y-.09)
def train(v,x0,x1,z,y):
    "a white train with a red band, its round nose to the right. z: the top of the bridge"
    h=.14
    v.card('train',[(x0,z),(x1-.09,z),(x1-.015,z+.025),(x1,z+.055),(x1-.05,z+.085),(x1-.13,z+.12),(x1-.22,z+h),(x0,z+h)],y)
    v.rect('traind',x0,x1-.25,z+h,z+h+.018,y-.01)
    v.card('red',[(x0,z+.025),(x1-.015,z+.025),(x1,z+.055),(x1-.02,z+.064),(x0,z+.064)],y-.02)
    n=int((x1-x0-.28)/.125)
    v.many('pane',[[(a,z+.075),(a+.085,z+.075),(a+.085,z+.118),(a,z+.118)] for a in[x1-.34-.125*i for i in range(n)]],y-.03)
    v.card('pane',[(x1-.2,z+.075),(x1-.07,z+.075),(x1-.13,z+.115),(x1-.2,z+.12)],y-.03)
    for a in(a for a in(x1-.82,x1-1.57) if a>x0): v.line('deckd',[(a,z+.005),(a,z+h)],.009,y-.04)
def jakarta_view(name,time):
    "pastel towers, Monas, trees, and a white and red train on its bridge"
    v=View(name,time,JAKARTA)
    v.sky(('sky0','sky1','sky2'),((-2.6,1.3,.8),(-.3,1.33,.6)))
    for x,w,top in((-3.6,.2,.98),(-3.05,.24,1.1),(-2.4,.16,.92),(-1.75,.22,1.04),(-1.0,.2,1.14),(-.55,.18,.9),(.55,.25,1.0)):
        with stands(v,x+w/2,.4,5.8,1.2): v.rect('haze' if int(x*7)%2 else 'hazew',x,x+w,.3,top,5.8)
    for x,w,top,c,roof in((-3.35,.3,1.2,'peach',0),(-2.85,.27,1.36,'blue',1),(-2.38,.34,1.04,'pink',2),(-1.82,.28,1.25,'mint',1),(-1.34,.3,1.1,'butter',0),(-.84,.26,1.32,'lilac',2),(-.47,.2,.82,'peach',0),(.46,.28,1.2,'pink',1),(.82,.3,1.0,'blue',0)):
        with stands(v,x+w/2,.4,5.2,1.25): tower(v,x,w,top,c,5.2+.02*roof,roof)
    v.rect('grass',-4.6,2.0,-.4,.52,4.9)
    for x,z,r in((-3.1,.6,.11),(-2.45,.57,.09),(-1.55,.6,.1),(-.62,.58,.09),(.42,.6,.12)):
        with stands(v,x,z-r*1.5,4.7,1.2): round_tree(v,x,z,r,4.7)
    with stands(v,.12,.4,4.4,1.3,-.75): monas(v,.12,4.4)
    for x,z,r in((-.3,.52,.07),(.36,.5,.08)):
        with stands(v,x,z-r*1.5,4.0,1.2): round_tree(v,x,z,r,4.0)
    # a park under the bridge, with a light path
    ground_outside(v,'grass',5.75,.02)
    quads(lit('v-'+v.col('path'),v.col('path')),[[(-4.6,3.35,.009),(2.,3.35,.009),(2.,3.62,.013),(-4.6,3.62,.013)]],v.e)
    # in the evening a shorter and larger train on a higher bridge, left of Monas and clear of the pots, so that it shows over the sill
    deck,end,x0,x1=(.66,-1.44,-2.7,-1.5) if time=='eve' else (.43,2.0,-3.4,-.32)
    for x in(a for a in(-3.3,-2.45,-1.6,-.75,.1,.95) if a<end): v.card('deck',[(x-.04,-.3),(x+.04,-.3),(x+.04,deck-.07),(x+.085,deck-.04),(x-.085,deck-.04),(x-.04,deck-.07)],3.62)
    v.rect('deck',-4.6,end,deck-.033,deck,3.55); v.rect('deckd',-4.6,end,deck-.045,deck-.033,3.54)
    with stands(v,(x0+x1)/2,deck,3.52,3,-2.52): train(v,x0,x1,deck,3.52)
    for x in(-2.75,-2.05,-1.02,-.3,.33): v.disc('leaf',x,.37,.062,3.3); v.disc('leafl',x-.015,.395,.038,3.29)
    for x in[-4.4+.19*i for i in range(32) if -4.4+.19*i<end]: v.line('rail',[(x,deck-.04),(x,deck+.005)],.006,3.46)
    v.line('rail',[(-4.6,deck+.008),(end,deck+.008)],.008,3.45)
    if time=='day': jakarta_far()
def jakarta_far():
    "behind the shop: towers in pastel colors"
    into('Village')
    for x,y,w,h,c,cd in((-7.2,11,1.3,3.6,'#a9cbee','#86a8d0'),(-5.3,9.5,1.1,4.4,'#f6b7b0','#da948e'),(-3.6,11.5,1.2,3.2,'#aedcc4','#88bba2'),(-1.4,10,1.0,4.9,'#cdbbec','#a996cc'),(.5,12,1.4,3.5,'#ffd3a0','#e4b07c'),(2.6,9,1.1,4.2,'#fde9a0','#dfc678'),(4.4,11,1.3,3.3,'#a9cbee','#86a8d0'),(6.3,10,1.0,4.0,'#f6b7b0','#da948e')):
        quads(lit('jf-'+c,c),[[(x,y,0),(x+w,y,0),(x+w,y,h),(x,y,h)]]); quads(lit('jf-'+cd,cd),[[(x+w,y+.02,0),(x+w*1.2,y+.02,0),(x+w*1.2,y+.02,h-.15),(x+w,y+.02,h-.15)]])
        quads(lit('jf-glass','#f2fbff'),[[(x+w*(.12+.3*i),y-.03,z),(x+w*(.3+.3*i),y-.03,z),(x+w*(.3+.3*i),y-.03,z+.25),(x+w*(.12+.3*i),y-.03,z+.25)] for i in range(3) for z in[.5+.5*j for j in range(int((h-.8)/.5)+1)]])
def jakarta_goods():
    J,M,T=(bajaj3,.52,0),(gantungan_monas3,.5,0),(batik3,.5,0)
    return {(0,2,1):J,(0,2,2):M,(0,1,2):T,(0,3,1):M,(1,2,0):M,(1,2,1):J,(1,1,0):J,(1,3,0):T}
def jakarta_floor(more=None): board_floor('#dedbd6','#d0ccc8','#a29b9a',plain_outside('#c4c6cc','#b4b6be',1.4),more)
def jakarta_hanging():
    "three balloons on strings in both upper corners"
    into('Hanging'); y=WALL_Y-.27; cord=sm('rattan','#8a5a2c')
    reds,blue,yel=(toon('bs-balloon'+c,c,gloss=.7,ao=0,shade=srgb('#cf9f9a')) for c in('#ff6357','#4fa0f0','#ffcb30'))
    shine=lit('shine','#ffffff')
    for x,s,cs in((-2.9,1,(reds,yel,blue)),(.52,-1,(blue,yel,reds))):
        knot=(x,y,1.08)
        for k,(dx,dz,dy) in enumerate(((-.09*s,1.36,0),(.008*s,1.47,.05),(.09*s,1.31,-.04))):
            c=(x+dx,y+dy,dz)
            ball('p',(.085,.074,.106),c,cs[k],seg=14)
            ball('p',(.017,.008,.03),(x+dx-.038,y+dy-.078,dz+.045),shine,seg=8,rot=(0,radians(25),0))
            quads(cs[k],[[(c[0]-.022,c[1],c[2]-.135),(c[0]+.022,c[1],c[2]-.135),(c[0],c[1],c[2]-.108)]])
            tube('p',[(c[0],c[1],c[2]-.13),((c[0]+x)/2+.012,y,(c[2]-.13+knot[2])/2),knot],.004,cord,seg=3,n=4)
        tube('p',[knot,(x,y,1.02)],.008,cord,seg=3,n=1)

# ---- the sign of 6-4: a board on two ropes, a cloth over each of its words, and the same board for the counter ----
BRANCH_SIGN_AT=(-1.36,1.7,1.35); SIGN_W,SIGN_H=2.17,.72
# the sign after a passed shift: its top is where the page hangs "Tutup" from the counter, moved nearer to the camera, over the work table
COUNTER_SIGN_AT=(.09,-3.0,1.87); COUNTER_SIGN_SCALE=.52
def sign_board(e):
    box('board',(SIGN_W,.05,SIGN_H),(0,0,0),sm('sign-wood','#5a2f14'),.02,parent=e)
    w,h=SIGN_W-.02,SIGN_H-.02
    picture('name','jakarta-sign',e,w,h,(0,-.028,0))
    gold=GOLDM()
    for s in(-1,1):
        box('rim',(SIGN_W+.04,.035,.035),(0,-.02,s*SIGN_H/2),gold,.012,parent=e); box('rim',(.035,.035,SIGN_H+.04),(s*SIGN_W/2,-.02,0),gold,.012,parent=e)
def cloth(name,px0,px1,pz0,pz1,colors,front):
    "a cloth over one word, in soft folds with a light and a dark side. px, pz: its box in the picture of the sign, 512 x 170"
    w,h=(px1-px0)/512*SIGN_W,(pz1-pz0)/170*SIGN_H; cx=((px0+px1)/2/512-.5)*SIGN_W; cz=(.5-(pz0+pz1)/2/170)*SIGN_H
    e=placed(name,(BRANCH_SIGN_AT[0]+cx,BRANCH_SIGN_AT[1]-front,BRANCH_SIGN_AT[2]+cz))
    folds=2 if w<1 else 3; n=folds*8
    # the hem only hangs lower than the box, so that no word shows
    def at(u,v,lift=0.): return ((u-.5)*w,-lift+.022*sin(u*pi*2*folds)*(.3+.7*v),h/2-v*h-.045*sin(u*pi*folds)**2*v**3)
    by={}
    for i in range(n):
        slope=cos((i+.5)/n*pi*2*folds); tone=2 if slope>.6 else 0 if slope<-.6 else 1
        by.setdefault(tone,[]).extend([at(i/n,j/4),at(i/n,(j+1)/4),at((i+1)/n,(j+1)/4),at((i+1)/n,j/4)] for j in range(4))
    for tone,faces in by.items(): smooth_sheet(lit('cloth'+colors[tone],colors[tone]),faces,e)
    smooth_sheet(GOLDM(),[[at(i/n,.8,.004),at(i/n,.9,.004),at((i+1)/n,.9,.004),at((i+1)/n,.8,.004)] for i in range(n)],e)
    tube('p',[(-w/2,0,h/2),(w/2,0,h/2)],.016,lit('cloth'+colors[0],colors[0]),e,seg=6,n=1)
# name, box in the picture, dark side, middle and light side, and how far in front of the board
CLOTHS=(('cloth-laris',44,253,5,82,('#b9322c','#e5483a','#ff7a62'),.084),('cloth-manis',259,468,5,82,('#e09a14','#ffc62e','#ffe27a'),.084),
    ('cloth-jakarta',104,408,84,163,('#137c7c','#22a9a4','#52d0c4'),.06))
def placed(name,at):
    "a part whose empty is at the origin, as the signs of the other places, so that the game draws it where it is built"
    e=empty('sg',at); e.parent=part(name); return e
def sign():
    e=placed('sign-hang',BRANCH_SIGN_AT); sign_board(e)
    rope=sm('rope','#a5713a')
    for dx in(-.82,.82):
        tube('p',[(dx,0,SIGN_H/2),(dx,.455,.385)],.016,rope,e,seg=6,n=1)
        for at in((dx,-.01,SIGN_H/2+.012),(dx,.455,.385)): ball('knot',.032,at,GOLDM(),parent=e,seg=10)
    for c in CLOTHS: cloth(*c)
    k=COUNTER_SIGN_SCALE; e=placed('sign-counter',COUNTER_SIGN_AT); b=empty('sg',(0,0,-(SIGN_H/2)*k),scale=k); b.parent=e; sign_board(b)
    for dx in(-.82,.82): tube('p',[(dx*k,0,0),(dx*k,0,.09)],.012,rope,e,seg=5,n=1); ball('knot',.022,(dx*k,-.012,.09),GOLDM(),parent=e,seg=8)

# name of the city: its window view (name of the part, 'day' or 'eve'), shelf goods, floor and hanging things
CITIES=dict(bandung=(bandung_view,bandung_goods,bandung_floor,bandung_hanging),
    yogya=(yogya_view,yogya_goods,yogya_floor,yogya_hanging),
    bali=(bali_view,bali_goods,bali_floor,bali_hanging),
    jakarta=(jakarta_view,jakarta_goods,jakarta_floor,jakarta_hanging))

def room(city):
    view,goods,floor,hanging=CITIES[city]; taken=goods()
    floor(); counter(); work_table(); walls(); window(); awning_front(); shelf_frames(); shelf_boxes(taken)
    for (side,level,cell),(maker,scale,turn) in taken.items():
        x,z,w=cell_at(side,level,cell); souvenir(maker,(x,SHELF_Y+.09,z),scale,turn)
    lamp(); hanging()
    for x,c in((-1.62,'#ff6f61'),(.4,'#ffd34d')): into('Props'); pot(x,WALL_Y-.12,.6,c,WIN[2])
    into('Props'); pot(-5.45,2.55,1.5); pot(2.82,2.45,1.35)

# ---- the parts that the game draws only sometimes ----
def blind():
    "the bamboo blind of closing time, down over the upper third of the whole back. The game slides it from above"
    e=part('blind'); x0,x1=-5.9,4.3; y,low,high=BLIND
    cane=[sm('cane','#e3b35e'),sm('cane-d','#c99245')]; n=int((high-low)/.052); h=(high-low)/n
    for i in range(n):
        z=low+i*h
        quads(cane[i%2],[panel(x0,x1,z+.008,z+h,y)],e)
    # one panel behind the slats, which shows in their gaps: strips of their own let light through at their edges
    quads(sm('cane-gap','#8f6236'),[panel(x0,x1,low,high,y+.004)],e)
    cord=sm('cord-b','#8a4f24')
    for i in range(10): x=x0+.2+i*(x1-x0-.4)/9; quads(cord,[panel(x-.014,x+.014,low-.02,high,y-.006)],e)
    tube('p',[(x0,y,low-.02),(x1,y,low-.02)],.055,sm('blind-rail','#6b3a1a'),e,seg=8,n=1)
    tube('p',[(x0,y,high),(x1,y,high)],.055,cane[1],e,seg=8,n=1)
def lower_evening():
    """The evening view is only seen behind the result of a failed shift, from higher up and under the blind: each
    point moves nearer and lower, so that its sky and hills are in what that camera sees of the window"""
    bpy.context.view_layer.update()
    def sight_z(eye_y,eye_z,z,at_y,y): return eye_z-(eye_z-z)*(y-eye_y)/(at_y-eye_y)     # how high the sight line through (at_y,z) is at y
    e=next(o for o in coll('Goods').objects if o.type=='EMPTY' and o.name.startswith('view-eve'))
    for o in e.children:
        for v in o.data.vertices:
            x,y,z=v.co; near=3.2+(y-3.2)*.4
            # from the sill to the awning at the counter, and from the sill to the blind behind the result
            counter_low,counter_high=sight_z(-5.94,3.47,.36,3.,y),sight_z(-5.94,3.47,2.1,2.56,y)
            result_low,result_high=sight_z(-11.6,6.,.36,3.,near),sight_z(-11.6,6.,BLIND[1],BLIND[0],near)
            v.co=(x,near,result_low+(z-counter_low)/(counter_high-counter_low)*(result_high-result_low))
def parts(city,spot=lambda i:(-3.2+.5*i,-3.8,.06)):
    "every part, under the names of its empties"
    view=CITIES[city][0]
    for i,n in enumerate((50,100)): note(n,spot(i))
    blind(); view('view-day','day'); view('view-eve','eve'); lower_evening()
    if city=='jakarta':
        sign(); PARTS.update(Sign='sign-hang',Cloth_Laris='cloth-laris',Cloth_Manis='cloth-manis',Cloth_Jakarta='cloth-jakarta',Sign_Counter='sign-counter')
def branch(city):
    room(city); parts(city)
# name in the game: start of the name of its empty
PARTS=dict(Uang50='uang50',Uang100='uang100',Blind='blind',View_Day='view-day',View_Evening='view-eve')

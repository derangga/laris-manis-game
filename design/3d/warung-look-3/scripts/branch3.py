# The souvenir shop of a branch of World 6: one shop for the four cities, and for each city its window view, shelf
# goods, floor and hanging things (CITIES). Run scene3.py, market3.py, minimarket3.py (its block, quads and note are
# used here) and branchgoods.py (the souvenirs on the shelves) first. branchexport.py writes the model.
# World coordinates: x right, y away from the camera, z up.
# Run by itself, this file draws scripts/tex/branch-edge.png. From this folder's parent:
#   $B -b --factory-startup -P scripts/branch3.py
import bpy,os,sys,random
from math import sin,cos,pi,radians,sqrt
from mathutils import Vector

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

# name of the city: its window view (name of the part, 'day' or 'eve'), shelf goods, floor and hanging things
CITIES=dict(bandung=(bandung_view,bandung_goods,bandung_floor,bandung_hanging))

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
def branch(city):
    room(city); parts(city)
# name in the game: start of the name of its empty
PARTS=dict(Uang50='uang50',Uang100='uang100',Blind='blind',View_Day='view-day',View_Evening='view-eve')

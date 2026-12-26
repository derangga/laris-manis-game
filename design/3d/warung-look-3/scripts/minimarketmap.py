# The map of World 4 in the village look: the wide street with its crossing, from the minimarket to the
# hypermarket that is not open yet. The walk of the children on it is the one that marketmap.py makes.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/minimarketmap.py -- /tmp/mini ../../../apps/web/src/map
# Writes minimarket.blend and the large picture to the first folder. With a second one, it also writes the
# files of the game there: the map and its road. It needs ffmpeg. SCALE=1 makes a draft.
import os,sys,json,subprocess
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'; GAME=os.path.abspath(ARGS[1])+'/' if len(ARGS)>1 else None; os.makedirs(OUT,exist_ok=True)
SCALE=int(os.environ.get('SCALE',2))
import bpy, numpy as np; bpy.ops.wm.read_homefile(use_empty=True)
for f in('scene3','marketpeople3','market3','bakerypeople3','minimarketpeople3','minimarket3'): exec(open(HERE+f+".py").read())
s=bpy.context.scene; D=bpy.data.objects
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for n in s.world.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
exec(open(HERE+"mapkit.py").read())

# ---- the road ----
SPOTS=[(214,314),(344,226),(474,316),(600,226)]                      # spots of apps/web/src/world/minimarket-map.ts
WAY=[(108,236),(122,290)]+[(x,y+18) for x,y in SPOTS]+[(660,258),(704,254),(732,250)]
ROAD=smooth_road(WAY)
def off_road(x,y): return min(math.hypot(x-p.x,(y-p.y)) for p in ROAD)

def nenek_counter():
    "her counter before the minimarket, with fruit on it and Oyen"
    counter()
    for k,(x,c) in enumerate(((-1.0,'#e8503f'),(-.45,'#f59a2e'),(.1,'#8cc63f'))):
        for i in range(5): ball('fr',.11,(x+(i%3-1)*.13+(.06 if i>2 else 0),-.08,CT+.1+(.13 if i>2 else 0)),calm('pk'+c,c,gloss=.6),seg=10)
    oyen((1.02,-.03,CT),-14,1.0)

def hypermarket(w=3.1):
    "big, white and blue, its shutters down, and still with a bamboo scaffold: not open yet. Its front is at y=0"
    e=empty('hm',(0,0,0)); wall=toon('hm-wall','#f2f5fb',shade=srgb('#aab0d4')); blue=toon('hm-blue','#2f6fb3',gloss=.2); sky=toon('hm-sky','#cfe4f7'); yellow=toon('hm-yellow','#ffc53d'); H=2.95
    box('w',(w,1.2,H),(0,.6,H/2),wall,.02,parent=e); box('c',(w+.2,1.36,.2),(0,.6,H+.08),blue,.04,parent=e); box('l',(w+.04,1.24,.09),(0,.6,H-.11),yellow,.01,parent=e)
    # the calm wall above, where the sign of the page hangs
    box('p',(w*.8,.04,.82),(0,-.01,H-.66),sky,.03,parent=e)
    box('sb',(w*.82,.08,.5),(0,-.07,1.62),blue,.05,parent=e); words(e,'Hypermarket',(0,-.125,1.615),.36,'#ffffff',w*.74)
    box('lip',(w+.12,.4,.09),(0,-.14,1.3),yellow,.02,parent=e)
    m=[toon('hm-shut','#c4c6da',gloss=.35),toon('hm-shut-d','#a9abc6',gloss=.35)]
    for q in(-1,0,1):
        x=q*w*.31; box('fr',(w*.28,.05,1.18),(x,-.01,.6),blue,.01,parent=e)
        for i in range(9): box('s',(w*.25,.04,.115),(x,-.045-(i%2)*.012,.09+i*.122),m[i%2],.012,parent=e)
    # bamboo at the right corner, where the last workers were
    b=toon('hm-bamboo','#d9b45a',gloss=.3)
    for x in(w/2-.3,w/2+.18): tube('pl',[(x,-.3,0),(x,-.3,H+.25)],.04,b,e,seg=8,n=1)
    for z in(.9,1.95): tube('pl2',[(w/2-.4,-.3,z),(w/2+.28,-.3,z)],.035,b,e,seg=8,n=1); box('pk',(.62,.24,.05),(w/2-.06,-.18,z+.05),wood('wood-top','#f2b95c','#ffd383',0),.01,parent=e)
    tube('x',[(w/2-.3,-.31,.9),(w/2+.18,-.31,1.95)],.025,b,e,seg=6,n=1)
    for o in e.children:
        if o.type=='MESH' and not o.name.startswith('nn'): outline(o,.008)
    return e
def cone(x,y):
    lathe('cn',[(0,.14,.14),(.04,.11,.11),(.42,.025,.025)],toon('cone','#f26a2e',gloss=.3),(x,y,.03),seg=12,cap=True); lathe('cb',[(.16,.085,.085),(.25,.062,.062)],toon('cone-w','#fff7ea'),(x,y,.03),seg=12)
    box('cf',(.32,.32,.04),(x,y,.02),toon('cone','#f26a2e'),.01)
def angkot():
    "the little bus of the town, side on"
    e=empty('ak',(0,0,0)); body=toon('angkot','#3fb6c9',gloss=.4); glass=toon('glass','#8fd3e0',rim=0); white=toon('mmf-wall','#f3f1f7')
    box('b',(1.9,.9,.5),(0,0,.45),body,.14,parent=e); box('t',(1.45,.86,.46),(-.14,0,.9),body,.18,parent=e); box('r',(1.3,.8,.06),(-.14,0,1.14),white,.03,parent=e)
    for x in(-.62,-.17,.28): box('g',(.36,.04,.28),(x,-.43,.91),glass,.03,parent=e)
    box('st',(1.92,.02,.09),(0,-.455,.52),toon('gold','#f5c542'),.005,parent=e)
    k=toon('tyre','#4a4258')
    for x in(-.6,.6):
        for name,r,d,mat in(('wh',.23,-.44,k),('hub',.09,-.54,white)): ball(name,(r,.09,r),(x,d,.23),mat,e,seg=16)
    ball('hl',(.05,.08,.06),(.95,-.3,.48),toon('lamp-y','#fff0b8',rim=0,ao=0),e,seg=8)

def ruko(px,py,turn,i):
    "a tall shop house of the town"
    walls=('#fbe3b8','#d9efe6','#ffd9c4','#e7ddf6','#cfe4f7'); trims=('#2aa39b','#ea8f3c','#4a7fc4','#c96a4a','#8a5fcb')
    p=ground_at(px,py); e=empty('rk',(p.x,p.y,0),turn); wall=toon('wall'+walls[i%5],walls[i%5],shade=srgb('#a893bd')); trim=toon('rk'+trims[i%5],trims[i%5]); cream=toon('cream','#fff1cf'); glass=toon('glass','#8fd3e0',rim=0)
    w=2.2; H=2.5+.35*(i%2); d=1.6
    box('w',(w,d,H),(0,0,H/2),wall,.02,parent=e); box('c',(w+.14,d+.14,.14),(0,0,H+.05),trim,.03,parent=e); box('m',(w+.04,d+.04,.09),(0,0,1.25),cream,.01,parent=e)
    for x in(-.5,.5):
        box('wf',(.66,.05,.74),(x,-d/2-.01,H-.66),cream,.01,parent=e); box('wg',(.54,.06,.62),(x,-d/2-.012,H-.66),glass,.005,parent=e); box('wb',(.04,.07,.62),(x,-d/2-.016,H-.66),cream,.003,parent=e)
    box('aw',(w-.1,.42,.07),(0,-d/2-.18,1.14),trim,.02,rot=(radians(16),0,0),parent=e)
    box('dr',(w*.34,.05,.92),(-w*.22,-d/2-.01,.46),wood('wood-door','#8f5a38','#ab7147',2),.01,parent=e); box('gf',(w*.4,.05,.62),(w*.22,-d/2-.01,.68),cream,.01,parent=e); box('gg',(w*.35,.06,.52),(w*.22,-d/2-.012,.68),glass,.005,parent=e)

def pavement():
    "pale square slabs, warmer than the floor of the shop, with patches of grass"
    into('Ground')
    def f(n):
        p=n.add('ShaderNodeNewGeometry').outputs['Position']
        b=n.add('ShaderNodeTexBrick',offset=0.,ins={'Vector':p,'Color1':srgb('#e3d9cd'),'Color2':srgb('#d3cbc8'),'Mortar':srgb('#b7adb6'),'Scale':1.,'Mortar Size':.016,'Brick Width':.55,'Row Height':.55,'Mortar Smooth':.3})
        m=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':3.,'Detail':3.}).outputs[0]; return n.mix(n.math('MULTIPLY',n.smooth(m,.5,.75),.3),b.outputs[0],srgb('#f1eae0'))
    obj('map-ground',([(-24,-5,0),(24,-5,0),(24,44,0),(-24,44,0)],[],[(0,1,2,3)]),toon('map-ground',f,rim=0,ao=.7,soft=(.05,.35)))
def lawn(px0,py0,px1,py1):
    "a patch of grass with a kerb, between two points of the drawing"
    a,b=ground_at(px0,py0),ground_at(px1,py1); w,d=b.x-a.x,abs(a.y-b.y); c=((a.x+b.x)/2,(a.y+b.y)/2)
    box('kerb',(w+.14,d+.14,.05),(*c,.02),toon('cap','#e9dac6'),.02); box('turf',(w,d,.05),(*c,.035),toon('turf','#86bd45',rim=0),.01)
def zebra(px):
    "white bars across the road, where it passes this x of the drawing"
    i=min(range(len(ROAD)),key=lambda i:abs(pixel((ROAD[i].x,ROAD[i].y,0))[0]-px)); d=(ROAD[i+2]-ROAD[i-2]).normalized(); n=Vector((-d.y,d.x,0)); white=toon('zebra','#fffaf0',rim=0,ao=0)
    for k in range(-2,3):
        c=ROAD[i]+d*k*.2; box('z',(.1,.82,.012),(c.x,c.y,.046),white,.003,rot=(0,0,math.atan2(d.y,d.x)))

def world():
    G=lambda x,y:ground_at(x,y)
    pavement()
    band(ROAD,'road-edge',.66,.024,toon('road-edge','#fffaf0',rim=0,ao=0)); band(ROAD,'road',.55,.032,toon('road','#aaa6bd',rim=0,ao=0))
    into('Street'); zebra(410)
    # ---- the minimarket at the left, with Nenek behind a counter and Oyen on it ----
    into('Shop'); built(minimarket_front,148,184,9,.88)
    into('Stall'); built(nenek_counter,128,220,9,.5)
    movements(rigged(nenek,'Proxy',1.,'Proxy')); coll('Proxy').hide_render=True
    into('Folk'); q=G(122,220); n=rigged(nenek,'Nenek',.98*.72); put(n,q.x-.06,q.y+.36,10); pose(n,'Counter',9,1)
    # ---- the hypermarket at the end of the street ----
    into('Shop'); built(hypermarket,704,240,-5,.8)
    into('Folk'); person('Satpam',*MINIMARKET['Satpam'],524,170,-8); person('Dino',*MINIMARKET['Dino'],396,166,14)
    into('Props'); built(angkot,462,160,0,.9)
    for px,py in((796,254),(790,280),(630,236)): p=G(px,py); cone(p.x,p.y)
    # ---- the town ----
    into('Village')
    R_=random.Random(9)
    for i,(px,py,t) in enumerate(((20,130,10),(268,116,4),(360,112,0),(452,108,-2),(544,112,-4),(628,118,-8),(836,132,-12))): ruko(px,py,t,i)
    for px,py in((64,48),(214,56),(372,44),(540,52),(690,46),(830,60)): ruko(px,py,R_.uniform(-8,8),int(px/100))
    R=random.Random(4)
    for i in range(100):
        px,py=R.uniform(-30,874),R.uniform(-125,22)
        p=G(px,py); r=R.uniform(.9,1.45); leaves('tree',(p.x,p.y,r*1.2),r,('#3f8a45','#7ab94e'),n=430,size=.22)
    for px,py,h,l in((14,172,3.0,-.3),(316,92,3.2,-.4),(594,90,3.4,.4),(836,196,3.0,.35),(120,24,3.4,.4),(470,18,3.3,-.4)): p=G(px,py); palm(p.x,p.y,h,l)
    into('Green')
    for a in((-10,336,72,392),(258,356,420,392),(520,356,690,392),(770,300,860,392),(322,292,368,312),(450,238,498,254)): lawn(*a)
    for px,py,r in((28,366,.5),(300,376,.34),(392,382,.3),(548,376,.3),(668,378,.34),(814,336,.5),(806,390,.4)): p=G(px,py); leaves('bush',(p.x,p.y,r*.6),r,n=int(520*r/.4),size=.075)
    # ---- on the pavement: lamps, young trees in planters and benches ----
    into('Props'); p=G(244,166); lamp(p.x,p.y); p=G(570,166); lamp(p.x,p.y)
    for px,py in((268,166),(56,262),(774,344)):
        p=G(px,py); box('pl',(.6,.6,.28),(p.x,p.y,.14),toon('mmf-purple',MM_PURPLE),.05); leaves('crown',(p.x,p.y,.55),.3,n=200,size=.09)
    into('Flowers')
    for px,py,sx,sy,n_,c in((36,372,.35,.2,34,['#ff9fc0','#ffffff','#ffd84a']),(340,376,.5,.1,30,['#ffffff','#ffd84a','#7db8f2']),(604,376,.55,.1,34,['#ff9fc0','#ffffff']),(808,366,.25,.3,28,['#ffd84a','#ff7fa6']),(345,302,.14,.07,12,['#ffd84a','#ffffff']),(474,246,.14,.06,12,['#ff9fc0','#ffffff'])): p=G(px,py); flowers(p.x,p.y,sx,sy,n_,c,h=.16,z=.05)
    skyline()

sunlight(); world(); far_light(('Goods','Cat','Props'))
s.camera=cam; road=road_points(ROAD)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'minimarket.blend')
shot(OUT+'minimarket.png',W,TALL,SCALE)
if GAME and SCALE==2: webp(OUT+'minimarket.png',GAME+'minimarket.webp',30,'scale=1440:-2:flags=lanczos'); open(GAME+'minimarket-road.json','w').write(json.dumps(road)+'\n')

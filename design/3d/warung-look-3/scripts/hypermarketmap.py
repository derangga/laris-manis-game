# The map of World 5 in the village look: the road through the park, from the hypermarket to the bus station, with
# the city all round. The walk of the children on it is the one that marketmap.py makes.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/hypermarketmap.py -- /tmp/hyper ../../../apps/web/src/map
# Writes hypermarket.blend and the large picture to the first folder. With a second one, it also writes the
# files of the game there: the map, what moves on it (life.py) and its road. It needs ffmpeg. SCALE=1 makes a draft.
import os,sys,json,subprocess,math,random
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'; GAME=os.path.abspath(ARGS[1])+'/' if len(ARGS)>1 else None; os.makedirs(OUT,exist_ok=True)
SCALE=int(os.environ.get('SCALE',4))
import bpy, numpy as np; bpy.ops.wm.read_homefile(use_empty=True)
for f in('scene3','marketpeople3','market3','bakerypeople3','minimarketpeople3','minimarket3','hypermarketpeople3'): exec(open(HERE+f+".py").read())
s=bpy.context.scene; D=bpy.data.objects
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for n in s.world.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
exec(open(HERE+"mapkit.py").read()); exec(open(HERE+"life.py").read())

# ---- the road ----
SPOTS=[(214,314),(344,226),(474,316),(600,226)]                      # the stages of World 5, as World 4 has them
WAY=[(118,246),(130,296)]+[(x,y+18) for x,y in SPOTS]+[(650,226),(682,217),(718,214)]
ROAD=smooth_road(WAY)

def lawn_ground():
    "soft grass with lighter patches, from the park to the city"
    into('Ground')
    def f(n):
        p=n.add('ShaderNodeNewGeometry').outputs['Position']
        m=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':.55,'Detail':2.}).outputs[0]; c=n.mix(n.smooth(m,.42,.6),srgb('#9bcb68'),srgb('#aed676'))
        k=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':7.,'Detail':2.}).outputs[0]; return n.mix(n.math('MULTIPLY',n.smooth(k,.52,.72),.35),c,srgb('#86bb55'))
    obj('map-ground',([(-60,-5,0),(60,-5,0),(60,70,0),(-60,70,0)],[],[(0,1,2,3)]),toon('map-ground',f,rim=0,ao=.6,soft=(.05,.35)))
def across(name,py0,py1,z,mat):
    "a strip over the whole width, between two heights of the drawing"
    a,b=ground_at(422,py0),ground_at(422,py1); box(name,(90,a.y-b.y,.02),(0,(a.y+b.y)/2,z),mat,.004)
def city_street():
    into('Street')
    across('walk',128,171,.012,toon('hmm-walk','#e9e0d2',rim=0,ao=0)); across('tar',138,162,.024,toon('hmm-tar','#bdb8cb',rim=0,ao=0))
    white=toon('zebra','#fffaf0',rim=0,ao=0); y=ground_at(422,149).y
    for i in range(-18,19): box('dash',(.45,.07,.012),(i*1.1,y,.04),white,.003)
def wheels(e,xs,y,r=.23):
    k=toon('tyre','#4a4258'); w=toon('hmm-hub','#f3f1f7')
    for x in xs:
        for name,q,d,mat in(('wh',r,y,k),('hub',r*.4,y-.1,w)): ball(name,(q,.09,q),(x,d,r),mat,e,seg=16)
def car(c):
    e=empty('car',(0,0,0)); body=toon('car'+c,c,gloss=.5); glass=toon('glass','#8fd3e0',rim=0)
    box('b',(1.5,.8,.4),(0,0,.4),body,.14,parent=e); box('t',(.86,.76,.36),(-.1,0,.74),body,.16,parent=e)
    for x in(-.3,.12): box('g',(.34,.04,.22),(x,-.39,.75),glass,.03,parent=e)
    wheels(e,(-.45,.45),-.4,.2); return e
def bus():
    "the bus to the branches, side on: red below, cream above"
    e=empty('bus',(0,0,0)); red=toon('bus-red','#e0453a',gloss=.4); cream=toon('bus-cream','#fff3df',shade=srgb('#c7a59a')); glass=toon('glass','#8fd3e0',rim=0)
    box('b',(2.15,.8,.42),(0,0,.45),red,.1,parent=e); box('u',(2.1,.78,.5),(0,0,.9),cream,.12,parent=e); box('r',(1.9,.72,.07),(0,0,1.17),red,.03,parent=e)
    for i in range(4): box('g',(.34,.04,.3),(-.72+i*.41,-.4,.93),glass,.04,parent=e)
    box('d',(.3,.05,.68),(.88,-.405,.64),glass,.03,parent=e); box('st',(2.17,.02,.07),(0,-.41,.6),toon('gold','#f5c542'),.005,parent=e)
    wheels(e,(-.66,.6),-.4); ball('hl',(.05,.08,.06),(1.08,-.24,.46),toon('lamp-y','#fff0b8',rim=0,ao=0),e,seg=8)
    return e
def terminal():
    "the bus station: a long roof on posts, a ticket window, a clock and its name"
    e=empty('term',(0,0,0)); wall=toon('tm-wall','#fbe7c4',shade=srgb('#c7a59a')); teal=toon('tm-teal','#1fa3b4',gloss=.3); dark=toon('tm-deep','#147f8e'); glass=toon('glass','#8fd3e0',rim=0); white=toon('tm-white','#fff7ea')
    box('w',(2.5,.7,1.5),(0,.45,.75),wall,.02,parent=e)
    for x in(-.85,-.25,.35,.95): box('g',(.42,.04,.55),(x,.09,.75),glass,.02,parent=e)
    box('roof',(3.0,.95,.14),(0,.4,1.58),dark,.05,parent=e)
    # the round top
    lathe('arch',[(0,1.5,.55),(.12,1.36,.5),(.24,1.05,.38),(.32,.55,.2),(.34,0,0)],teal,(0,.3,1.66),seg=32,parent=e)
    box('sb',(1.9,.08,.4),(0,-.11,1.4),white,.05,parent=e); words(e,'TERMINAL',(0,-.16,1.395),.3,'#147f8e',1.75)
    for x in(-1.36,1.36): tube('post',[(x,.02,0),(x,.02,1.55)],.06,white,e,seg=8,n=1)
    ball('clock',(.22,.06,.22),(0,-.02,2.1),white,e,seg=20); tube('nnh',[(0,-.09,2.22),(0,-.09,2.1),(.1,-.09,2.06)],.016,toon('tyre','#4a4258'),e,seg=5,n=8)
    return e     # far_light() outlines the things of 'Props'
def tower(px,py,w,floors,i):
    "a tall building of the city, far off: pale, with rows of windows"
    walls=('#f4d9c2','#d5e6e6','#f6e4bd','#e2daf0','#f5d5d6','#d3e2f4'); caps=('#d98a6a','#7fb6b4','#d9a25a','#9d8cc4')
    p=ground_at(px,py); e=empty('tw',(p.x,p.y,0)); H=floors*.62+.3; glass=toon('tw-glass','#a9d6e6',rim=0,ao=.1)
    box('w',(w,1.6,H),(0,0,H/2),toon('tw'+walls[i%6],walls[i%6],shade=srgb('#b7a4c4')),.03,parent=e); box('c',(w+.12,1.72,.16),(0,0,H+.06),toon('twc'+caps[i%4],caps[i%4]),.03,parent=e); box('top',(w*.4,.8,.3),(0,0,H+.28),toon('tw'+walls[i%6],walls[i%6]),.03,parent=e)
    n=int((w-.2)/.48)
    for f in range(floors):
        for k in range(n): box('g',(.3,.05,.32),((k-(n-1)/2)*.48,-.8,.55+f*.62),glass,0,parent=e)
def ruko(px,py,turn,i):
    "a shop house across the street, lower than the towers"
    walls=('#fbe3b8','#d9efe6','#ffd9c4','#e7ddf6','#cfe4f7'); trims=('#2aa39b','#ea8f3c','#4a7fc4','#c96a4a','#8a5fcb')
    p=ground_at(px,py); e=empty('rk',(p.x,p.y,0),turn); wall=toon('wall'+walls[i%5],walls[i%5],shade=srgb('#a893bd')); trim=toon('rk'+trims[i%5],trims[i%5]); cream=toon('cream','#fff1cf'); glass=toon('glass','#8fd3e0',rim=0)
    w=1.9; H=1.7+.25*(i%2); d=1.2
    box('w',(w,d,H),(0,0,H/2),wall,.02,parent=e); box('c',(w+.14,d+.14,.14),(0,0,H+.05),trim,.03,parent=e)
    for x in(-.44,.44): box('wf',(.56,.05,.5),(x,-d/2-.01,H-.42),cream,.01,parent=e); box('wg',(.46,.06,.4),(x,-d/2-.012,H-.42),glass,.005,parent=e)
    box('aw',(w-.1,.4,.07),(0,-d/2-.17,.86),trim,.02,rot=(radians(16),0,0),parent=e)
    box('dr',(w*.3,.05,.7),(-w*.22,-d/2-.01,.35),wood('wood-door','#8f5a38','#ab7147',2),.01,parent=e); box('gg',(w*.36,.06,.44),(w*.2,-d/2-.012,.5),glass,.005,parent=e)
def trolley(px,py,turn):
    e=empty('tro',(0,0,0)); m=toon('hmm-steel','#aab6c6',gloss=.6)
    for z,a in((.62,.26),(.34,.19)): tube('fr',[(-a,-.15,z),(a+.05,-.15,z),(a+.05,.15,z),(-a,.15,z),(-a,-.15,z)],.022,m,e,seg=5,n=24,cap=False)
    for x in(-.19,.06,.3):
        for y in(-.15,.15): tube('fr',[(x*.8,y,.34),(x,y,.62)],.014,m,e,seg=4,n=1)
    tube('fr',[(-.19,0,.34),(-.24,0,.12),(.2,0,.12)],.022,m,e,seg=5,n=8); tube('fr',[(-.26,-.15,.62),(-.38,-.15,.78),(-.38,.15,.78),(-.26,.15,.62)],.022,toon('bus-red','#e0453a'),e,seg=6,n=12)
    for x,c in((-.08,'#f9a04a'),(.14,'#5aa6e0')): box('g',(.19,.2,.22),(x,0,.56),toon('hmm-pack'+c,c),.03,parent=e)
    for x in(-.2,.2): ball('wh',(.06,.04,.06),(x,-.13,.07),toon('tyre','#4a4258'),e,seg=8)
    p=ground_at(px,py); return placed([e],p.x,p.y,turn,.8)
def crown(px,py,r):
    "a young tree of the park: a round crown on a short trunk"
    p=ground_at(px,py); tube('tk',[(p.x,p.y,0),(p.x,p.y,r*1.5)],r*.16,wood('wood-up','#b9713a','#d28b4c',2),n=1,seg=8); leaves('crown',(p.x,p.y,r*2.),r,('#4f9a3c','#86c24a'),n=int(360*r/.4),size=.1)

def world():
    G=lambda x,y:ground_at(x,y)
    lawn_ground()
    band(ROAD,'road-edge',.62,.024,toon('road-edge','#fffaf0',rim=0,ao=0)); band(ROAD,'road',.51,.032,toon('road','#e9c78b',rim=0,ao=0))
    city_street()
    # ---- the hypermarket at the left, open ----
    into('Shop'); built(lambda:hypermarket_front(3.0,2.5),176,214,8,1.0)
    movements(rigged(nenek,'Proxy',1.,'Proxy')); coll('Proxy').hide_render=True
    into('Folk'); person('Kupon',*HYPERMARKET['Kupon'],374,192,-12); person('Kembar',*HYPERMARKET['Kembar'],420,185,8); person('Kembar_2',*HYPERMARKET['Kembar_2'],442,187,-8); person('Piyama',*HYPERMARKET['Piyama'],626,188,14)
    # ---- the bus station at the end of the road ----
    into('Props'); built(terminal,714,195,-4,.74); built(bus,712,210,0,.72)
    for px,py,c,turn in((452,152,'#3f8fd6',0),(560,145,'#ffc53d',0),(322,145,'#e0685c',0)): built(lambda c=c:car(c),px,py,turn,.72)
    for px,py,t in((306,379,12),(606,373,-20)): trolley(px,py,t)
    # ---- the city behind the street ----
    into('Village')
    R_=random.Random(9)
    for i,(px,py,t) in enumerate(((36,122,8),(306,122,0),(374,120,0),(442,122,0),(510,120,0),(578,122,-3),(862,126,-10))): ruko(px,py,t,i)
    # no tower behind the sign of the gate, from 643 to 793
    for i,(px,py,w,n) in enumerate(((2,96,2.1,6),(70,84,1.8,8),(146,100,2.2,4),(236,92,1.9,7),(330,78,2.1,7),(420,96,2.4,4),(520,80,1.9,8),(596,96,1.7,5),(848,90,2.1,7),(920,100,1.8,5))): tower(px,py,w,n,i)
    R=random.Random(4)
    for i in range(80):
        px,py=R.uniform(-30,874),R.uniform(-120,14)
        p=G(px,py); r=R.uniform(.9,1.45)
        if 610<px<830 and py>-45: continue      # calm behind the sign of the gate
        leaves('tree',(p.x,p.y,r*1.0),r,('#3f8a45','#7ab94e'),n=430,size=.22)
    # ---- the park ----
    into('Green')
    for px,py,r in((58,306,.4),(92,340,.34),(442,250,.3),(710,296,.42),(752,334,.36),(792,240,.34),(30,226,.34)): crown(px,py,r)
    for px,py,r in((24,372,.5),(182,404,.34),(400,382,.3),(526,388,.3),(668,378,.34),(822,344,.5),(806,390,.4)): p=G(px,py); leaves('bush',(p.x,p.y,r*.6),r,n=int(520*r/.4),size=.075)
    into('Props'); p=G(330,178); lamp(p.x,p.y); p=G(600,178); lamp(p.x,p.y)
    into('Flowers')
    for px,py,sx,sy,n_,c in((36,378,.4,.2,34,['#ff9fc0','#ffffff','#ffd84a']),(330,380,.5,.1,32,['#ffffff','#ffd84a','#7db8f2']),(604,376,.55,.1,34,['#ff9fc0','#ffffff']),(808,366,.25,.3,28,['#ffd84a','#ff7fa6']),(344,314,.14,.1,16,['#ffd84a','#ffffff']),(644,306,.25,.1,16,['#ff9fc0','#ffffff']),(192,252,.14,.08,12,['#ffffff','#ffd84a']),(778,206,.2,.06,12,['#ff9fc0','#ffffff'])): p=G(px,py); flowers(p.x,p.y,sx,sy,n_,c,h=.16,z=.05)
    skyline()

sunlight(); world(); far_light(('Goods','Cat','Props'))
s.camera=cam; road=road_points(ROAD)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'hypermarket.blend')
shot(OUT+'hypermarket.png',W,TALL,SCALE)
if GAME and SCALE==4: map_files(OUT+'hypermarket.png','hypermarket'); open(GAME+'hypermarket-road.json','w').write(json.dumps(road)+'\n')
if SCALE==4:
    freeze()
    life_files('hypermarket',[folk('Kupon',(200,1500)),person_mover('kembar',[bpy.data.objects['Kembar'],bpy.data.objects['Kembar_2']],(100,900)),folk('Piyama',(600,2200)),*balloon_movers()],(GAME or OUT)+'life/')

# The map of World 2 in the village look: the road from Nenek's stall, between the other stalls of the
# market, to the bakery. And the walk of both children with 40 pictures a round, whose feet never slip.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/marketmap.py -- /tmp/pasar ../../../apps/web/src/map
# Writes pasar.blend and the large pictures to the first folder. With a second one, it also writes the
# files of the game there: the map, its road and both strips. It needs ffmpeg.
# ONLY=map or ONLY=walk makes one of the two, and SCALE=1 a draft of the map.
import os,sys,json,subprocess
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'; GAME=os.path.abspath(ARGS[1])+'/' if len(ARGS)>1 else None; os.makedirs(OUT,exist_ok=True)
ONLY=os.environ.get('ONLY'); SCALE=int(os.environ.get('SCALE',2))
import bpy, numpy as np; bpy.ops.wm.read_homefile(use_empty=True)
exec(open(HERE+"scene3.py").read()); exec(open(HERE+"marketpeople3.py").read()); exec(open(HERE+"market3.py").read())
s=bpy.context.scene; D=bpy.data.objects
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for n in s.world.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
# the children first: storykit.py bends Tala's legs for the walk
BASKET.clear(); KIDS={n:rigged(f,n,1.,'Kids') for n,f in(('Bimo',bimo),('Tala',tala))}; movements(KIDS['Tala'])
W,H,TALL,BELOW=844,390,740,0
exec(open(HERE+"storykit.py").read())
T=HERE+"tex/"                             # where kit3.py looks for textures: storykit.py used the name
exec(open(HERE+"mapkit.py").read())     # after storykit.py: its camera and its shot() are the map's
# as the walk of the story, but they look where they go
for i in range(STEPS): u=i/STEPS; moves('MapWalk%d'%i,*child((foot_at(u),foot_at((u+.5)%1)),cos(2*pi*u),SINK+BOB*cos(4*pi*u),look=0))

# ---- the road ----
SPOTS=[(240,224),(356,308),(484,214),(612,300)]                      # spots of apps/web/src/world/market-map.ts
WAY=[(112,234),(168,254)]+[(x,y+18) for x,y in SPOTS]+[(686,276),(708,246),(716,226)]
ROAD=spline([tuple(ground_at(*p)) for p in WAY],160)
# round the turns, or the band folds over itself in them
for _ in range(14): ROAD=[ROAD[0],*[(a+b*2+c)/4 for a,b,c in zip(ROAD,ROAD[1:],ROAD[2:])],ROAD[-1]]
def off_road(x,y): return min(math.hypot(x-p.x,(y-p.y)) for p in ROAD)

def placed(objects,x,y,turn,scale):
    "moves several things as one"
    e=empty('place',(0,0,0))
    for o in objects:
        if o.parent is None and o is not e: o.parent=e
    e.location=(x,y,0); e.rotation_euler=(0,0,radians(turn)); e.scale=(scale,)*3; return e
def band(name,half,z,colour):
    "the road: round stamps of packed sand along ROAD, which cannot fold over itself in a turn"
    into('Road'); mat=toon(name,colour,rim=0,ao=0); n=32; vs=[];fs=[]
    for p,q in zip(ROAD,ROAD[1:]):
        for c in(p,(p+q)/2):
            r=half*(1+.06*nz(c.x,c.y,2.2,3)); k=len(vs); h=z-len(fs)*1e-6
            vs+=[(c.x+cos(2*pi*i/n)*r,c.y+sin(2*pi*i/n)*r,h) for i in range(n)]; fs.append(tuple(range(k,k+n)))
    obj(name,(vs,[],fs),mat,smooth=False)
def person(n,x,y,turn,mood=1,move='Idle',frame=20):
    f,sc=WHO[n]; o=rigged(f,n,sc*.78); put(o,x,y,turn); pose(o,move,frame,mood); return o
WHO={**MARKET,'Nenek':(nenek,.98)}

def shophouse(G,px,py,turn,i):
    looks=(((3.4,2.2,'#d9efe6','#ea8f3c',('#c96a4a','#b4553c'))),(3.6,2.2,'#fbe3b8','#2aa39b'),(3.4,2.2,'#ffd9c4','#4a7fc4'),(3.2,2.2,'#e7ddf6','#ea8f3c'))
    p=G(px,py); house(p.x,p.y,turn,*looks[i%4])

def world():
    G=lambda x,y:ground_at(x,y)
    paving((-30,30,-6,48))
    band('road-edge',.50,.006,'#c4915f'); band('road',.43,.012,'#f7e3b5')
    # ---- Nenek's stall at the left, with her behind the counter and Oyen on it ----
    before=set(D)
    market_stall(); into('Goods')
    for x,k in((-1.0,'pisang'),(-.45,'tomat'),(.1,'jagung')): tray(x,-.1,CT,r=.2); good(k,(x,-.1,CT+.012))
    oyen((1.12,-.03,CT),-14,.92)
    q=G(124,190); placed([o for o in D if o not in before],q.x,q.y,10,.66)
    n=rigged(nenek,'Nenek',.98*.72); put(n,q.x-.12,q.y+.40,10); pose(n,'Counter',9,1)
    # ---- the other stalls, each with who sells there ----
    into('Street')
    for px,py,t,sign,col,heaps,sc,who in(
        (320,140,6,'sayur','#f2c530',[('tomato',12,.09),('cabbage',7,.125),('eggplant',9,.085)],.72,'Tante'),
        (556,138,-6,'buah','#6fa8e6',[('orange',12,.09),('melon',4,.15),('mango',11,.085)],.72,'Kakek'),
    ):
        p=G(px,py); before=set(D); stand(0,0,0,sign,col,heaps); placed([o for o in D if o not in before],p.x,p.y,t,sc); into('Street')
        q=G(px-68,py+14); person(who,q.x,q.y,t,1); into('Street')
    # ---- the bakery at the top right: a house, and its counter with bread in front of it ----
    into('Village'); p=G(756,150); house(p.x,p.y+.9,-8,3.0,2.0,'#ffd9c4','#ea8f3c',('#c96a4a','#b4553c'))
    into('Street'); p=G(704,194); before=set(D); stand(0,0,0,'roti','#e8619c',[('bun',12,.11),('bun',10,.12)],w=1.9); placed([o for o in D if o not in before],p.x,p.y,-10,.78); into('Street')
    q=G(638,206); person('Koki',q.x,q.y,14,1)
    q=G(376,156); person('Adik',q.x,q.y,-14,1)
    # ---- the village around the market ----
    into('Village')
    HOUSES=((118,96,9),(262,88,3),(424,92,-2),(622,90,-6),(40,44,12),(190,36,6),(352,40,2),(520,40,-4),(690,36,-10),(850,70,-12))
    for i,(px,py,t) in enumerate(HOUSES): shophouse(G,px,py,t,i)
    for px,py,h,l in((12,150,3.0,-.3),(500,70,3.4,.4),(826,190,3.0,.35),(330,30,3.3,-.4),(150,26,3.4,.4),(660,16,3.3,-.4)): p=G(px,py); palm(p.x,p.y,h,l)
    R=random.Random(4)
    for i in range(120):
        px,py=R.uniform(-30,874),R.uniform(-125,22)
        p=G(px,py); r=R.uniform(.9,1.45); leaves('tree',(p.x,p.y,r*1.2),r,('#3f8a45','#7ab94e'),n=430,size=.22)
    for px,py in((190,104),(345,108),(496,106),(690,120)): p=G(px,py); leaves('bush',(p.x,p.y,.26),.42,n=380,size=.09)
    speaker(*G(424,142).xy,2.4)
    into('Market')
    for px,py,c in((200,128,'#ef7fae'),(440,124,'#7db8f2'),(668,120,'#ffc53d')): p=G(px,py); umbrella(p.x,p.y,c,'#fff3da',1.6,.8); crate(p.x+.1,p.y-.2,-6,('tomato','lime','orange')[px%3],n=12)
    # crates, baskets and pots beside the road, and a few chickens
    into('Props')
    for px,py,t,k,sc in((420,238,8,'orange',.62),(446,246,-10,'cabbage',.6),(546,344,8,'tomato',.66),(285,372,-8,'mango',.66),(44,296,14,'orange',.7),(72,310,-6,'cabbage',.68),(790,300,-12,'tomato',.66),(818,318,6,'lime',.66),(706,372,10,'melon',.66),(268,232,6,'eggplant',.55)):
        p=G(px,py); before=set(D); crate(0,0,0,k,n=13,r=.09 if k!='melon' else .13); placed([o for o in D if o not in before],p.x,p.y,t,sc); into('Props')
    for px,py,k in((60,352,'mango'),(424,366,'tomato'),(764,344,'lime'),(228,362,'lime')): p=G(px,py); basket(p.x,p.y,k)
    for px,py,c in((28,226,'#ffd84a'),(196,218,'#ff7fa6'),(664,186,'#ff7fa6'),(822,258,'#ffd84a'),(150,338,'#ff7fa6'),(482,384,'#ffd84a'),(640,374,'#ff7fa6')): p=G(px,py); pot(p.x,p.y,.9,c)
    h=G(236,330); hen(h.x,h.y,-50,.9); h=G(258,340); hen(h.x,h.y,40,.5,'#ffd95a'); h=G(500,312); hen(h.x,h.y,60,.8)
    # flags on bamboo poles, along the back of the market
    into('Flags')
    poles=[(G(px,py),h_) for px,py,h_ in((16,208,2.2),(220,150,2.3),(432,150,2.3),(652,150,2.3),(838,168,2.2))]
    for p,h_ in poles: bamboo('flagpole',(p.x,p.y,0),(p.x,p.y,h_),.04)
    for (a,ha),(b,hb) in zip(poles,poles[1:]): bunting((a.x,a.y,ha-.05),(b.x,b.y,hb-.05),17,.34)
    skyline()

if ONLY!='walk':
    coll('Kids').hide_render=True; sunlight(); world(); far_light(('Stall','Goods','Cat','Props','Market','Street'))
    s.camera=cam; road=road_points(ROAD)
    bpy.ops.wm.save_as_mainfile(filepath=OUT+'pasar.blend')
    shot(OUT+'pasar.png',W,TALL,SCALE)
    if GAME and SCALE==2: webp(OUT+'pasar.png',GAME+'pasar.webp',45,'scale=1440:-2:flags=lanczos'); open(GAME+'pasar-road.json','w').write(json.dumps(road)+'\n')
else: sunlight(); far_light(())   # the haze of this distance, or the children look pale

# ---- the walk: 40 pictures of two steps, up the road, along it and down it, 10 to a row ----
if ONLY!='map':
    coll('Kids').hide_render=False; kid_camera()
    for name,k in KIDS.items():
        for o in KIDS.values(): o.children[0].hide_render=o is not k
        d=OUT+name.lower()+'-stride/'; os.makedirs(d,exist_ok=True)
        for q in range(3*STEPS): put(k,0,0,TURNS[q//STEPS]); pose(k,'MapWalk%d'%(q%STEPS)); shot(d+'%03d.png'%q,*CELL,3,True,16)
        # few steps of clear, as the story's strips, which keeps the file small
        if GAME: webp(d+'%03d.png',GAME+name.lower()+'-stride-walk.webp',45,'scale=152:-1:flags=lanczos','tile=10x12',"lutrgb=a='round(val/51)*51'")

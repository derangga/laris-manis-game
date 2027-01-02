# The map of World 3 in the village look: the road from the bakery, down a street of houses and flowers, to the
# minimarket. The walk of the children on it is the one that marketmap.py makes.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/bakerymap.py -- /tmp/roti ../../../apps/web/src/map
# Writes bakery.blend and the large picture to the first folder. With a second one, it also writes the
# files of the game there: the map, what moves on it (life.py) and its road. It needs ffmpeg. SCALE=1 makes a draft.
import os,sys,json,subprocess,math,random
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'; GAME=os.path.abspath(ARGS[1])+'/' if len(ARGS)>1 else None; os.makedirs(OUT,exist_ok=True)
SCALE=int(os.environ.get('SCALE',4))
import bpy, numpy as np; bpy.ops.wm.read_homefile(use_empty=True)
for f in('scene3','marketpeople3','market3','bakerypeople3','bakery3'): exec(open(HERE+f+".py").read())
bakery_counter=counter                                  # minimarket3.py has a counter() too
exec(open(HERE+"minimarket3.py").read())
s=bpy.context.scene; D=bpy.data.objects
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for n in s.world.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
exec(open(HERE+"mapkit.py").read()); exec(open(HERE+"life.py").read())

# ---- the road ----
SPOTS=[(232,306),(356,214),(486,304),(612,212)]                      # spots of apps/web/src/world/bakery-map.ts
WAY=[(108,236),(130,286)]+[(x,y+18) for x,y in SPOTS]+[(660,240),(704,250),(744,250)]
ROAD=smooth_road(WAY)
def off_road(x,y): return min(math.hypot(x-p.x,(y-p.y)) for p in ROAD)
ROAD_HALF=.55
K=1.4     # the chickens, bigger than hen() of scene3.py, or nobody sees on a phone that they peck
Bird('hen',[(366,364,-50),(388,339)],.9*K); Bird('chick',[(301,384,40),(278,384)],.5*K,'#ffd95a'); Bird('hen',[(611,332,60),(647,350)],.85*K)
# grass, with a sidewalk of stones along the houses
walk0,walk1=ground_at(422,214).y,ground_at(422,150).y
def stone_at(x,y): return min(y-walk0,walk1-y)+.12*nz(x,y,1.7,5)
def dirt_at(x,y): return .2-off_road(x,y)*.4+.1*nz(x,y,1.3,9)

# ---- the bakery from outside: the pink, the cream awning and the sign of its room ----
def bakery_front(w=2.7):
    e=empty('bkf',(0,0,0)); wall=toon('bkf-wall','#ffd9c4',shade=srgb('#b892b8')); pink=P(PINK); cream=P('#fff1cf'); H=1.95; d=1.3
    box('w',(w,d,H),(0,d/2,H/2),wall,.02,parent=e); box('l',(w+.04,d+.04,.34),(0,d/2,.17),P(ROSE),.01,parent=e)
    sl=math.hypot(d/2+.3,.75); a=math.atan2(.75,d/2+.3); zt=H+.72
    tiles(e,'roof',w+.5,sl,(0,d/2,zt),(a,0,0),('#e0684a','#c9503a')); tiles(e,'roof',w+.5,sl,(0,d/2,zt),(a,0,pi),('#e0684a','#c9503a'))
    tube('ridge',[(-w/2-.26,d/2,zt+.02),(w/2+.26,d/2,zt+.02)],.075,P('#c9503a'),e,n=1)
    for q in(-1,1): obj('gable',([(q*w/2,0,H),(q*w/2,d,H),(q*w/2,d/2,zt-.06)],[],[(0,1,2)]),wall,parent=e,smooth=False)
    b=empty('sg',(0,-.12,1.74)); b.parent=e; box('bd',(1.82,.06,.57),(0,.015,0),pink,.03,parent=b); picture('nn','toko-sign',b,1.72,.5375,(0,-.025,0))
    awning(-w/2-.08,w/2+.08,-.55,1.14,0.,1.46,11,PINK,'#fff3da',par=e,flap=.08,sag=.015,m=3,ns=3)
    # the window full of bread, and the door
    x0,x1=-w/2+.16,.3
    box('wf',(x1-x0+.12,.06,.94),((x0+x1)/2,-.01,.72),cream,.02,parent=e); box('wi',(x1-x0,.02,.82),((x0+x1)/2,-.045,.72),P('#8f5a38',rim=0),.005,parent=e)
    for k,z in enumerate((.34,.66)):
        box('sh',(x1-x0,.2,.04),((x0+x1)/2,-.14,z),P('#e6c49c'),.006,parent=e)
        for i in range(5):
            x=x0+.14+(x1-x0-.28)*i/4
            if (i+k)%3==2: roll(e,x,-.16,z+.02,'#d99f5c',.11)
            else:
                o=empty('lf',(x,-.16,z+.02),0,1.35); o.parent=e; loaf(o,0,0,0,.0,('#efc58a','#d99f5c')[(i+k)%2])
    box('df',(.74,.07,1.22),(w/2-.52,-.01,.66),cream,.02,parent=e); box('dr',(.6,.07,1.12),(w/2-.52,-.03,.61),wood('wood-door','#8f5a38','#ab7147',2),.015,parent=e); box('dg',(.34,.075,.34),(w/2-.52,-.04,.86),toon('glass','#8fd3e0',rim=0),.01,parent=e); ball('kn',.035,(w/2-.72,-.09,.6),toon('gold','#f5c542'),e,seg=10)
    for o in e.children:
        if o.type=='MESH' and not o.name.startswith(('nn','roof')): outline(o,.008)
    return e
def nenek_counter():
    "her counter before the bakery, with three breads and Oyen on it"
    bakery_counter()
    for x,k,sc in((-.95,'tawar',.42),(-.35,'bolu',.4),(.25,'donat',.5)):
        e=empty('br',(x,-.08,CT),0,sc); BREADS[k](e)
    oyen((1.02,-.03,CT),-14,1.0)

def fence(a,b,h=.5):
    a,b=Vector(a),Vector(b); L=(b-a).length; n=max(2,round(L/.25)); t=math.atan2(b.y-a.y,b.x-a.x); w=toon('fence','#fff6e4',shade=srgb('#a99ac4'))
    for z in(.17,.36): m=(a+b)/2; box('rail',(L+.1,.05,.07),(m.x,m.y+.03,z),w,.01,rot=(0,0,t))
    for i in range(n+1):
        p=a.lerp(b,i/n); box('pale',(.1,.05,h),(p.x,p.y,h/2),w,.03,rot=(0,0,t))
def garden_house(px,py,turn,i):
    looks=((3.2,2.2,'#d9efe6','#ea8f3c',('#c96a4a','#b4553c')),(3.4,2.2,'#fbe3b8','#2aa39b'),(3.2,2.2,'#cfe4f7','#4a7fc4'),(3.0,2.2,'#e7ddf6','#ea8f3c',('#c96a4a','#b4553c')))
    p=ground_at(px,py); house(p.x,p.y,turn,*looks[i%4])
def bike(e,c):
    m=toon('bike'+c,c,gloss=.4); k=toon('tyre','#4a4258')
    for x in(-.34,.34): tube('t',[(x+cos(a)*.22,0,.22+sin(a)*.22) for a in[2*pi*i/16 for i in range(17)]],.03,k,e,seg=8,n=20,cap=False); ball('hub',.04,(x,0,.22),m,e,seg=8)
    tube('f',[(-.34,0,.22),(-.12,0,.55),(.22,0,.55),(.02,0,.22),(-.34,0,.22)],.026,m,e,seg=8,n=24); tube('f2',[(.34,0,.22),(.2,0,.66),(.28,0,.72)],.026,m,e,seg=8,n=8); tube('f3',[(.02,0,.22),(-.16,0,.64)],.022,m,e,seg=8,n=1); ball('seat',(.1,.05,.035),(-.18,0,.66),k,e,seg=10)
    lathe('bsk',[(0,.09,.09),(.15,.14,.12)],toon('bikebasket','#c49c70'),(.38,0,.5),parent=e,seg=12)

def world():
    G=lambda x,y:ground_at(x,y)
    ground((-24,24,-5,44),(520,480))
    # a street paved with red bricks, with a pale kerb
    kerb=toon('road-edge','#fbe8c8',rim=0,ao=0)
    band(ROAD,'road-edge',.53,.031,kerb); band(ROAD,'road',.43,.037,bricks_flat('road','#e8a282','#d98a6c','#f4cfae'))
    # ---- the bakery at the left, with Nenek behind her counter and Oyen on it ----
    into('Shop'); built(bakery_front,150,184,9,.86)
    into('Stall'); built(nenek_counter,128,220,9,.5)
    movements(rigged(nenek,'Proxy',1.,'Proxy')); coll('Proxy').hide_render=True
    into('Folk'); q=G(122,220); n=rigged(nenek,'Nenek',.98*.72); put(n,q.x-.06,q.y+.36,10); pose(n,'Counter',9,1)
    # ---- the minimarket at the end of the street ----
    into('Shop'); built(minimarket_front,704,240,-9,.8)
    into('Folk'); person('Guru',*BAKERY['Guru'],330,166,12); person('Pos',*BAKERY['Pos'],524,160,-12)
    into('Props'); built(lambda:bike(empty('bk',(0,0,0)),'#e8619c'),292,160,8,.95)
    # ---- the street: houses with gardens behind white fences ----
    into('Village')
    for i,(px,py,t) in enumerate(((284,128,6),(428,118,-2),(572,124,-6),(844,128,-14),(20,96,14),(190,52,6),(350,48,2),(506,52,-4),(660,46,-8),(800,62,-12))): garden_house(px,py,t,i)
    for px,py,h,l in((16,170,3.0,-.3),(358,104,3.2,-.4),(500,96,3.4,.4),(826,200,3.0,.35),(100,28,3.4,.4),(618,100,3.1,.3),(270,20,3.3,-.4),(746,18,3.3,-.4)): p=G(px,py); palm(p.x,p.y,h,l)
    for px,py,h in((238,128,1.2),(624,134,1.1)): p=G(px,py); banana_tree(p.x,p.y,h,1)
    R=random.Random(4)
    for i in range(110):
        px,py=R.uniform(-30,874),R.uniform(-125,26)
        p=G(px,py); r=R.uniform(.9,1.45); leaves('tree',(p.x,p.y,r*1.2),r,('#3f8a45','#7ab94e'),n=430,size=.22)
    for px,py,r in((226,152,.4),(382,140,.36),(468,142,.4),(628,152,.34),(808,196,.45),(40,210,.4),(22,300,.5),(830,296,.55),(56,388,.55),(792,388,.6)): p=G(px,py); leaves('bush',(p.x,p.y,r*.6),r,n=int(520*r/.4),size=.075)
    into('Fence')
    for a,b in(((240,166),(300,168)),((388,158),(478,156)),((566,158),(624,160))): fence(tuple(G(*a)),tuple(G(*b)))
    # ---- beside the street: a lamp, a bench of pots and flowers everywhere ----
    into('Props'); p=G(250,166); lamp(p.x,p.y)
    for px,py,c in((58,244,'#ff7fa6'),(212,206,'#ffd84a'),(656,208,'#ffd84a'),(796,252,'#ff7fa6'),(404,162,'#ff7fa6'),(438,162,'#ffd84a'),(132,365,'#ff7fa6'),(540,372,'#ffd84a')): p=G(px,py); pot(p.x,p.y,.9,c)
    for b in BIRDS: b.build()
    into('Flowers')
    for px,py,sx,sy,n_,c in((60,336,.4,.3,50,['#ff9fc0','#ffffff','#ffd84a']),(236,384,.6,.22,50,['#7db8f2','#ffffff','#ffd84a']),(400,372,.6,.22,54,['#ff9fc0','#ffd84a']),(622,356,.5,.3,54,['#ff9fc0','#ffffff']),(746,297,.45,.27,44,['#ffd84a','#ff7fa6']),(792,348,.4,.3,36,['#ffffff','#7db8f2']),
        (424,208,.4,.2,30,['#ffd84a','#ffffff']),(286,222,.25,.18,22,['#ffffff','#7db8f2']),(560,354,.3,.2,24,['#ffd84a','#ffffff'])): p=G(px,py); flowers(p.x,p.y,sx,sy,n_,c,h=.16)
    for a,b in(((258,160),(290,162)),((390,152),(470,150)),((576,152),(618,153))):
        for i in range(5): p=G(a[0]+(b[0]-a[0])*i/4,a[1]); flowers(p.x,p.y,.12,.06,9,['#ff7fa6','#f0445e','#ffffff'],h=.3)
    def near(x,y): px,py,_=pixel((x,y,0)); return py>420 or py<100 or off_road(x,y)<.6 or -.1<stone_at(x,y)
    grass(near,(-10,10,-4,20),6500)
    skyline()

sunlight(); world(); clear_ground(); far_light(('Goods','Cat','Props','Fence'))
s.camera=cam; road=road_points(ROAD)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'bakery.blend')
shot(OUT+'bakery.png',W,TALL,SCALE)
if GAME and SCALE==4: map_files(OUT+'bakery.png','bakery'); open(GAME+'bakery-road.json','w').write(json.dumps(road)+'\n')
if SCALE==4:
    freeze()
    life_files('bakery',[bird_mover(BIRDS[0],'hen1'),bird_mover(BIRDS[1],'chick'),bird_mover(BIRDS[2],'hen2'),folk('Nenek',(200,1500)),folk('Guru',(500,2000)),folk('Pos',(100,1300)),oyen_mover(),palm_mover(16,170),palm_mover(826,200)],(GAME or OUT)+'life/')

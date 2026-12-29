# The map of World 6 in the village look: the road from the bus station through Bandung, Yogyakarta, Bali and
# Jakarta. It ends behind trees with only the red roof of the first warung in view: no name, window, light or
# sign, so the map is the same before and after the ending.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/branchmap.py -- /tmp/cabang ../../../apps/web/src/map
# Writes branch.blend and the large picture to the first folder. With a second one, it also writes the
# files of the game there: the map, what moves on it (life.py) and its road. It needs ffmpeg. SCALE=1 makes a draft.
import os,sys,json,subprocess,math,random
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'; GAME=os.path.abspath(ARGS[1])+'/' if len(ARGS)>1 else None; os.makedirs(OUT,exist_ok=True)
SCALE=int(os.environ.get('SCALE',4))
import bpy, numpy as np; bpy.ops.wm.read_homefile(use_empty=True)
for f in('scene3','marketpeople3','market3','bakerypeople3','minimarketpeople3','minimarket3','hypermarketpeople3','branchpeople3','branch3'): exec(open(HERE+f+".py").read())
s=bpy.context.scene; D=bpy.data.objects
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for n in s.world.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
exec(open(HERE+"mapkit.py").read()); exec(open(HERE+"life.py").read())
# the grass, the bus and its station, and the towers: those of the World 5 map, which ends where this one starts
src=open(HERE+'hypermarketmap.py').read(); exec(src[src.index('def lawn_ground'):src.index('def world')])

# ---- the road ----
SPOTS=[(214,314),(344,226),(474,316),(600,226)]                      # the stages of World 6, as BranchMapScreen has them
WAY=[(118,246),(130,296)]+[(x,y+18) for x,y in SPOTS]+[(650,226),(682,217),(718,214)]
ROAD=smooth_road(WAY)
PALMS=((410,388,-.25),(522,372,.3))
# life.py keeps the hens off the road
def off_road(x,y): return min(math.hypot(x-p.x,(y-p.y)) for p in ROAD)
ROAD_HALF=.51

# The things of the four cities are the flat shapes of the shop windows (branch3.py), stood up on the map:
# X across, Z up, and the small steps in depth of one shape before another
def far_at(X,Z,y): return (X,y*.3,Z)
def card(name,px,py,scale,draw,turn=0):
    "what draw(view) makes around (0,0), standing at a point of the drawing"
    v=View('map-'+name,'day',dict(day={**YOGYA['day'],**BALI['day'],**JAKARTA['day']})); draw(v)
    p=ground_at(px,py); v.e.location=(p.x,p.y,0); v.e.scale=(scale,)*3; v.e.rotation_euler=(0,0,radians(turn)); return v.e
def flat_ground(name,pts,z,colour):
    obj(name,([tuple(ground_at(*p).xy)+(z,) for p in pts],[],[tuple(range(len(pts)))]),toon('bm-'+name,colour,rim=0,ao=0),smooth=False)
def oval(cx,cy,rx,ry,n=48): return [(cx+rx*cos(-2*pi*i/n)*(1+.05*sin(i*1.9)),cy+ry*sin(-2*pi*i/n)*(1+.05*sin(i*1.9))) for i in range(n)]

def tea_row(a,b,c):
    "a row of tea bushes along a bend, from a through b to c, in pixels of the drawing"
    for i in range(29):
        t=i/28; q=[(1-t)**2*a[k]+2*t*(1-t)*b[k]+t*t*c[k] for k in(0,1)]; p=ground_at(*q)
        ball('tea',(.13,.11,.09),(p.x,p.y,.045),toon('bm-tea'+str(i%2),('#458f4a','#63ad50')[i%2],rim=0,ao=.2),seg=10)
def volcano(px,py,w,h):
    "the mountain of Yogyakarta, with its white top and a little smoke"
    p=ground_at(px,py); k=p.y
    def cone(c,pts,d): quads(lit('bm-v'+c,c),[[(p.x+x,p.y-d,z) for x,z in pts]])
    cone('#7fa9b8',[(-w,0),(-w*.13,h),(w*.13,h),(w,0)],0)
    cone('#678fa6',[(0,h),(w*.13,h),(w,0),(w*.3,0)],.02)
    cone('#ffffff',[(-w*.13,h),(w*.13,h),(w*.34,h*.76),(w*.19,h*.8),(w*.08,h*.69),(-w*.05,h*.8),(-w*.16,h*.68),(-w*.24,h*.79),(-w*.34,h*.76)],.04)
    for dx,dz,r in((0,.16,.14),(.14,.34,.18),(.36,.46,.15)): ball('smoke',(r,.05,r),(p.x+dx,p.y,h+dz),flat('bm-smoke','#f4f4f6'),seg=12)
def boat(v):
    v.card('red',[(-.42,.14),(.46,.14),(.33,0),(-.32,0)],0); v.rect('white',-.28,.2,.14,.28,.01); v.rect('white',-.18,.06,.28,.38,.02)
    v.many('sea0',[[(x,.18),(x+.07,.18),(x+.07,.24),(x,.24)] for x in(-.23,-.11,.01)],-.05); v.rect('yellow',-.08,.01,.38,.46,.01)
def surfboard(v):
    v.card('star',[(.09*cos(2*pi*i/20),.36+.36*sin(2*pi*i/20)) for i in range(20)],0); v.line('white',[(0,.06),(0,.66)],.018,-.05); v.disc('yellow',0,.45,.04,-.08)
def bentar(v):
    "the split gate of Bali: two halves that step in towards the way between them"
    for q in(-1,1):
        for i,(w,z0,z1) in enumerate(((.36,0,.2),(.3,.2,.45),(.23,.45,.66),(.16,.66,.84),(.09,.84,1.0))):
            a,b=sorted((q*.11,q*(.11+w))); v.rect('#c9794a' if i%2==0 else '#b4653c',a,b,z0,z1,0); c,d=sorted((q*.11,q*(.14+w))); v.rect('#e6a06a',c,d,z1-.035,z1,-.05)
def bandung_home(v): bandung_house(v.e,TEA['day'],(0,0,.12))
def viaduct(v):
    "the bridge of the train, from the right edge"
    for x in(-1.6,-.4,.8,2.0): v.card('deck',[(x-.07,0),(x+.07,0),(x+.07,.36),(x+.15,.44),(x-.15,.44),(x-.07,.36)],.05)
    v.rect('deck',-2.2,3.6,.43,.52,0); v.rect('deckd',-2.2,3.6,.41,.45,-.02); train(v,-1.9,.5,.52,-.1)
def warung_roof():
    "the red roof of the first warung, and nothing under it: the trees in front hide where the walls would be"
    e=empty('roof',(0,0,0)); red=toon('wr-red','#d2503a',gloss=.2); dark=toon('wr-dark','#a8382c')
    front_=[(-.95,-.55,.55),(.95,-.55,.55),(.62,0,1.28),(-.62,0,1.28)]
    back=[(.95,.55,.55),(-.95,.55,.55),(-.62,0,1.28),(.62,0,1.28)]
    quads(red,[front_,back],e); quads(dark,[[back[0],front_[1],front_[2]],[front_[0],back[1],front_[3]]],e)
    tube('ridge',[(-.66,0,1.28),(.66,0,1.28)],.06,dark,e,seg=8,n=1)
    for k in(1,2,3):
        t=k/4; x=.95-.33*t; tube('tile',[(-x,-.55*(1-t)-.012,.55+.73*t),(x,-.55*(1-t)-.012,.55+.73*t)],.018,dark,e,seg=5,n=1)

def world():
    G=lambda x,y:ground_at(x,y)
    lawn_ground()
    band(ROAD,'road-edge',.62,.024,toon('road-edge','#fffaf0',rim=0,ao=0)); band(ROAD,'road',.51,.032,toon('road','#e9c78b',rim=0,ao=0))
    into('Ground')
    flat_ground('tea-soil',oval(70,372,170,52),.004,'#8fbf5c')
    flat_ground('yogya-earth',oval(352,222,112,62),.005,'#e9d9a4')
    flat_ground('beach',oval(474,362,140,56),.007,'#f8dc9a')
    flat_ground('foam',oval(474,378,120,42),.010,'#ffffff'); flat_ground('sea',oval(474,381,113,39),.013,'#4fbcd2')
    flat_ground('plaza',oval(660,200,128,44),.006,'#dcdde0')
    # ---- the bus station, where the road starts ----
    into('Props'); built(terminal,176,180,4,.62); built(bus,116,222,0,.72)
    # ---- Bandung: rows of tea, firs and a house with a red roof ----
    into('Green')
    for a,b,c in(((-20,348),(60,318),(150,372)),((-20,368),(60,340),(140,392)),((-20,390),(56,364),(116,404)),((34,262),(76,270),(92,306)),((24,282),(62,292),(76,326))): tea_row(a,b,c)
    for px,py,h in((52,246,.95),(80,330,.8),(62,336,.6),(170,372,.85),(190,380,.65),(268,262,.8),(30,300,.75)):
        p=G(px,py); fir(None,(p.x,p.y,0),h*1.25,TEA['day']['fir'],10)
    card('house',270,370,1.6,bandung_home)
    # ---- Yogyakarta: the volcano, joglo houses, globe lamps and an andong ----
    into('Village'); volcano(362,128,3.3,2.2)
    card('joglo',266,214,1.45,lambda v:joglo(v,0,0,0)); card('joglo2',428,196,1.2,lambda v:joglo(v,0,0,0))
    for px,py in((292,250),(400,218)): card('lamp',px,py,1.15,lambda v:globe_lamp(v,0,0,.55,0))
    card('andong',366,350,1.15,lambda v:andong(v,.04,.02,0))
    # ---- Bali: the sea with a boat, the split gate, palms and a surfboard ----
    card('boat',470,386,1.1,boat); card('bentar',558,380,1.0,bentar); card('board',598,384,.8,surfboard,-10)
    into('Green')
    for px,py,l in PALMS:     # small and low: taller ones would move behind the child who waits left of a stage
        p=G(px,py); before=set(D); palm(p.x,p.y,2.7,l); e=next(o for o in set(D)-before if o.parent is None and o.name.startswith('palm')); e.scale=(.28,)*3
    # ---- Jakarta: towers, Monas and the train ----
    into('Village')
    for i,(px,py,w,n) in enumerate(((566,122,1.1,2),(596,110,.9,4),(626,124,1.0,3),(676,104,.9,4),(704,116,1.1,2),(730,96,.9,3))): tower(px,py,w,n,i)
    card('monas',524,150,1.55,lambda v:monas(v,0,0))
    card('train',742,356,1.15,viaduct)
    # ---- the end of the road: trees, and over them the red roof ----
    into('Props'); built(warung_roof,728,206,-8,.95)
    into('Green')
    for px,py,r in((692,222,.26),(716,232,.38),(748,232,.36),(776,218,.44),(800,234,.34),(736,246,.26),(782,188,.36),(684,198,.22)): crown(px,py,r)
    # ---- the customers of the four cities, one each ----
    movements(rigged(nenek,'Proxy',1.,'Proxy')); coll('Proxy').hide_render=True
    into('Folk'); person('Syal',*BRANCH['Syal'],102,348,14); person('Dalang',*BRANCH['Dalang'],470,214,-10); person('Selancar',*BRANCH['Selancar'],630,384,-16); person('Konten',*BRANCH['Konten'],668,292,-14)
    # ---- the green all round ----
    into('Green')
    R=random.Random(4)
    for i in range(70):
        px,py=R.uniform(-30,874),R.uniform(-120,74)
        p=G(px,py); r=R.uniform(.9,1.4)
        if 250<px<480 and py>0: continue      # the foot of the volcano
        if 500<px<790 and py>10: continue     # the towers of Jakarta
        leaves('tree',(p.x,p.y,r*1.0),r,('#3f8a45','#7ab94e'),n=430,size=.22)
    for px,py,r in((26,150,.45),(56,124,.4),(236,128,.4),(36,214,.34),(806,160,.5),(830,262,.4),(690,362,.3)): crown(px,py,r)
    for px,py,r in((24,252,.4),(236,388,.34),(322,390,.3),(610,330,.26),(820,306,.4),(806,392,.45),(258,150,.3)): p=G(px,py); leaves('bush',(p.x,p.y,r*.6),r,n=int(520*r/.4),size=.075)
    into('Flowers')
    for px,py,sx,sy,n_,c in((216,386,.3,.12,24,['#ff9fc0','#ffffff','#ffd84a']),(330,306,.25,.14,20,['#ffffff','#ffd84a']),(640,386,.4,.1,28,['#ff9fc0','#ffffff']),(800,268,.25,.2,22,['#ffd84a','#ff7fa6']),(158,276,.14,.08,12,['#ffffff','#ffd84a'])): p=G(px,py); flowers(p.x,p.y,sx,sy,n_,c,h=.16,z=.05)
    skyline()

sunlight(); world(); far_light(('Cat','Props'))
s.camera=cam; road=road_points(ROAD)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'branch.blend')
shot(OUT+'branch.png',W,TALL,SCALE)
if GAME and SCALE==4: map_files(OUT+'branch.png','branch'); open(GAME+'branch-road.json','w').write(json.dumps(road)+'\n')
if SCALE==4 and GAME:
    freeze()
    hen=Bird('hen',[(736,296,24),(766,288,-30)],.8)
    clear_ground()
    boat_=D['map-boat']; x0=boat_.location.z
    def bob(k): boat_.location.z=x0+.035*k; boat_.rotation_euler.y=radians(3*k); bpy.context.view_layer.update()
    life_files('branch',[bird_mover(hen,'hen'),
        *(folk(n,r) for n,r in(('Syal',(200,1500)),('Dalang',(600,2200)),('Selancar',(300,1800)),('Konten',(500,2000)))),
        *(palm_mover(px,py) for px,py,_ in PALMS),wind_mover('boat',lambda:[o for o in boat_.children],bob,(400,1200),420)],GAME+'life/')

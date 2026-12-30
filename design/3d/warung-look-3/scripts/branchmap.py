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
PALMS=((802,316,.2),(832,344,.3))
# life.py keeps the hens off the road
def off_road(x,y): return min(math.hypot(x-p.x,(y-p.y)) for p in ROAD)
ROAD_HALF=.51
HEN=Bird('hen',[(206,228,-40),(226,217)],.8)

# A small phone and a tablet cut the drawing to x 75 to 769, so what matters is inside that.
# Four districts on one land, each on its own ground, with one or two large things that stand on it as models
# with their own shadow: tea hills, a joglo and the volcano, a beach with the split gate, a square with Monas.
def flat_ground(name,pts,z,colour):
    obj(name,([tuple(ground_at(*p).xy)+(z,) for p in pts],[],[tuple(range(len(pts)))]),colour if not isinstance(colour,str) else toon('bm-'+name,colour,rim=0,ao=0),smooth=False)
def oval(cx,cy,rx,ry,n=72):
    k=lambda i:1+.05*sin(6*pi*i/n+1)
    return [(cx+rx*cos(-2*pi*i/n)*k(i),cy+ry*sin(-2*pi*i/n)*k(i)) for i in range(n)]
def shore(pts): return [p.xy.to_tuple() for p in spline([(x,y,0) for x,y in pts],40)]
def hip(e,name,mat,z0,w0,d0,z1,w1,d1):
    "a block whose top has another size than its foot: a roof, a cup or a pillar"
    A=[(-w0,-d0,z0),(w0,-d0,z0),(w0,d0,z0),(-w0,d0,z0)]; B=[(-w1,-d1,z1),(w1,-d1,z1),(w1,d1,z1),(-w1,d1,z1)]
    return obj(name,(A+B,[],[(3,2,1,0),(4,5,6,7),*((i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4))]),mat,smooth=False,parent=e)

def tea_hill(px,py,rx,ry,h):
    "a round hill with rows of tea bushes around it"
    p=ground_at(px,py); into('Ground'); ball('hill',(rx,ry,h),(p.x,p.y,-.02),toon('bm-soil','#8fbf5c',rim=0,ao=.2),seg=48); into('Tea')
    for k,v in enumerate((.1,.3,.5,.7,.86,.97)):
        r=sqrt(1-v*v); n=max(8,round(2*pi*sqrt((rx*rx+ry*ry)/2)*r/.17))
        for i in range(n):
            a=2*pi*(i+k*.5)/n
            if sin(a)<.35: ball('tea',(.115,.105,.085),(p.x+cos(a)*rx*r,p.y+sin(a)*ry*r,h*v),toon('bm-tea'+str(k%2),('#458f4a','#63ad50')[k%2],rim=0,ao=.2),seg=8)
def bandung_home():
    "a white house with a steep red roof"
    e=empty('home',(0,0,0)); wall=toon('bh-wall','#fff1d6',shade=srgb('#c7a59a')); red=toon('bh-red','#de5640',gloss=.2); glass=toon('glass','#8fd3e0',rim=0)
    box('w',(1.15,.8,.62),(0,0,.31),wall,.02,parent=e); hip(e,'roof',red,.58,.74,.56,1.08,.42,.02)
    box('d',(.22,.05,.4),(-.02,-.4,.2),wood('wood-door','#8f5a38','#ab7147',2),.01,parent=e)
    for x in(-.36,.34): box('g',(.24,.05,.24),(x,-.4,.36),glass,.02,parent=e)
def volcano(px,py,r,h):
    "the mountain of Yogyakarta: green at its foot, so that it grows out of the land, and grey-blue above. The game draws its smoke, at `smoke` of branch-map.ts"
    p=ground_at(px,py)
    def f(n):
        z=n.add('ShaderNodeSeparateXYZ',ins={0:n.add('ShaderNodeNewGeometry').outputs['Position']}).outputs[2]
        c=n.mix(n.smooth(z,h*.05,h*.42),srgb('#8fc665'),srgb('#7fa9b8')); return n.mix(n.smooth(z,h*.66,h*.9),c,srgb('#b4cfd8'))
    prof=[(h*t,r*(.13+.87*(1-t)**1.55),r*(.13+.87*(1-t)**1.55)) for t in(i/14 for i in range(15))]+[(h*.93,r*.07,r*.07)]
    lathe('volcano',prof,toon('bm-volcano',f,rim=0,ao=0),(p.x,p.y,-.03),seg=96,fold=lambda a,t:1+.08*sin(a*9+sin(a*4)*1.3)*min(1,(1-t)*3)*(t<1))
    for k,c,z in((.108,'#8d8aa3',0),(.084,'#5f5a78',.008)): ball('crater',(r*k,r*k,.012),(p.x,p.y,h-.012+z),flat('bm-crater'+c,c),seg=32)
    print('SMOKE from',[round(v,1) for v in pixel((p.x,p.y,h))[:2]])
def joglo_house():
    "the wide low roof under a high steep one, on posts around a small room"
    e=empty('joglo',(0,0,0)); red=toon('jg-red','#b8653c',gloss=.15); dark=toon('jg-dark','#8f4a2c'); wall=toon('jg-wall','#fbe7c4',shade=srgb('#c7a59a')); post=wood('wood-post','#7a4a2c','#96603a',2)
    box('floor',(2.15,1.35,.12),(0,0,.06),toon('jg-floor','#e4d6c4'),.02,parent=e); box('step',(.6,.3,.07),(0,-.78,.035),toon('jg-floor','#e4d6c4'),.02,parent=e)
    box('w',(1.35,.7,.6),(0,.1,.42),wall,.01,parent=e); box('d',(.34,.05,.46),(0,-.26,.35),post,.01,parent=e)
    for x in(-.45,.45): box('d',(.22,.05,.26),(x,-.26,.44),post,.01,parent=e)
    for x in(-.94,-.4,.4,.94):
        for y in(-.56,.56): tube('post',[(x,y,.1),(x,y,.76)],.045,post,e,seg=8,n=1)
    hip(e,'roof',red,.72,1.24,.84,1.0,.6,.4); hip(e,'eave',dark,.68,1.26,.86,.73,1.25,.85); hip(e,'roof',red,.98,.6,.4,1.5,.3,.05)
    tube('ridge',[(-.34,0,1.5),(.34,0,1.5)],.05,dark,e,seg=8,n=1)
def gate_half(q):
    "one half of the split gate of Bali: it steps up towards the way between the two"
    e=empty('bentar',(0,0,0)); clay=toon('bt-clay','#d08150',shade=srgb('#a87a9c')); stone=toon('bt-stone','#e8dcc8')
    z=0
    for w,h,d in((.6,.24,.5),(.5,.26,.42),(.39,.24,.35),(.28,.21,.28),(.17,.18,.2)):
        box('b',(w,d,h),(q*(.2+w/2),0,z+h/2),clay,.012,parent=e); box('c',(w+.05,d+.07,.05),(q*(.2+(w+.05)/2),0,z+h),stone,.012,parent=e); z+=h
    hip(e,'tip',clay,z,.06,.06,z+.16,.005,.005).location.x=q*.27
def bentar(): gate_half(-1); gate_half(1)
def jukung():
    "a boat of Bali with a float on each side and a striped sail"
    e=empty('jukung',(0,0,0)); white=toon('jk-white','#fffaf0'); blue=toon('jk-blue','#2f7fc4',gloss=.3); pole=wood('wood-up','#b9713a','#d28b4c',2)
    tube('hull',[(-.72,0,.3),(-.45,0,.13),(0,0,.09),(.45,0,.13),(.72,0,.3)],[.02,.12,.15,.12,.02],blue,e,seg=12,n=16); tube('rim',[(-.6,0,.235),(0,0,.2),(.6,0,.235)],.05,white,e,seg=8,n=12)
    for y in(-.36,.36): tube('float',[(-.5,y,.07),(.5,y,.07)],.03,white,e,seg=8,n=2)
    for x in(-.24,.24): tube('arm',[(x,-.36,.09),(x,0,.27),(x,.36,.09)],.018,pole,e,seg=6,n=8)
    tube('mast',[(0,0,.15),(0,0,1.0)],.022,pole,e,seg=6,n=1)
    for i,c in enumerate(('#e0453a','#ffd23c','#e0453a')):
        a,b=i/3,(i+1)/3; quads(toon('jk-sail'+c,c),[[(.04+.5*a,-.02,.32),(.04+.5*b,-.02,.32),(.04,-.02,1.0-.0*b)] if i==0 else [(.04+.5*a,-.02,.32),(.04+.5*b,-.02,.32),(.04,-.02,1.0)]],e)
def monas_tower():
    "Monas: a wide cup on its foot, a white pillar that gets thinner, and the golden flame"
    e=empty('monas',(0,0,0)); white=toon('mn-white','#fbfaf6',shade=srgb('#a9a6cc')); pale=toon('mn-pale','#dfe0ea'); gold=toon('mn-gold','#ffc531',shade=srgb('#d08a3c'),gloss=.8)
    box('step',(1.5,1.5,.08),(0,0,.04),pale,.02,parent=e); box('step',(1.15,1.15,.08),(0,0,.12),white,.02,parent=e)
    hip(e,'foot',white,.16,.2,.2,.36,.24,.24); hip(e,'cup',white,.34,.24,.24,.52,.52,.52); box('lip',(1.08,1.08,.06),(0,0,.54),white,.01,parent=e)
    hip(e,'pillar',white,.56,.15,.15,2.0,.06,.06); hip(e,'plate',white,1.94,.07,.07,2.04,.17,.17); box('lip',(.36,.36,.04),(0,0,2.06),pale,.008,parent=e)
    lathe('flame',[(0,.07,.07),(.07,.125,.125),(.15,.115,.115),(.25,.06,.06),(.34,.005,.005)],gold,(0,0,2.08),seg=16,parent=e)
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
    flat_ground('yogya-earth',oval(436,212,88,32),.005,'#e9d9a4')
    flat_ground('plaza-edge',[(506,116),(690,116),(736,306),(594,306)],.006,'#fffaf0'); flat_ground('plaza',[(511,119),(686,119),(730,302),(599,302)],.009,bricks_flat('plaza','#dcdde6','#e6e4ea','#c9c9d8',1.6))
    for name,z,c,line in(('beach',.011,'#f8dc9a',((418,400),(436,356),(520,338),(600,318),(700,308),(790,286),(880,276))),('foam',.014,'#ffffff',((540,402),(572,375),(650,362),(740,352),(810,352),(880,346))),('sea',.017,'#4fbcd2',((549,402),(580,379),(652,366),(740,356),(810,356),(880,350)))):
        flat_ground(name,[*shore(line)[::-1],(line[0][0],420),(880,420)],z,c)
    # ---- the bus station, where the road starts ----
    into('Props'); built(terminal,176,180,4,.62); built(bus,116,222,0,.72)
    # ---- Bandung: hills of tea, a few firs and a house ----
    tea_hill(24,388,1.15,.8,.95); tea_hill(172,418,1.35,.75,.72)
    into('Green')
    for px,py,h in((14,300,1.0),(38,286,.8),(-4,282,.85)):
        p=G(px,py); fir(None,(p.x,p.y,0),h*1.25,TEA['day']['fir'],10)
    into('Props'); built(bandung_home,296,384,8,.7)
    # ---- Yogyakarta: the volcano behind, and a joglo ----
    into('Village'); volcano(414,102,2.7,1.36); into('Props'); built(joglo_house,416,186,-8,.8)
    # ---- Bali: the split gate, a jukung on the sea, an umbrella and two palms ----
    built(bentar,734,330,-8,.68); built(jukung,662,380,6,.8).name='jukung-place'
    into('Green')
    for px,py,l in PALMS:
        p=G(px,py); before=set(D); palm(p.x,p.y,2.7,l); e=next(o for o in set(D)-before if o.parent is None and o.name.startswith('palm')); e.scale=(.36,)*3
    # ---- Jakarta: Monas on its square, towers behind ----
    into('Village')
    for i,(px,py,w,n) in enumerate(((622,92,1.0,2),(664,96,1.0,3),(702,104,1.1,2),(738,92,.9,3))): tower(px,py,w,n,i)
    into('Props'); built(monas_tower,568,147,12,.76)
    # ---- the end of the road: trees, and over them the red roof ----
    into('Props'); built(warung_roof,728,206,-8,.95)
    into('Green')
    for px,py,r in((692,222,.26),(716,232,.38),(748,232,.36),(776,218,.44),(800,234,.34),(736,246,.26),(782,188,.36),(684,198,.22)): crown(px,py,r)
    # ---- the customers of the four cities, one each ----
    movements(rigged(nenek,'Proxy',1.,'Proxy')); coll('Proxy').hide_render=True
    into('Folk'); person('Syal',*BRANCH['Syal'],368,384,-14); person('Dalang',*BRANCH['Dalang'],492,238,-10); person('Selancar',*BRANCH['Selancar'],618,350,-14); person('Konten',*BRANCH['Konten'],672,291,-14)
    # ---- the green all round ----
    into('Green')
    R=random.Random(4)
    for i in range(70):
        px,py=R.uniform(-30,874),R.uniform(-120,74)
        p=G(px,py); r=R.uniform(.9,1.4)
        if 270<px<520 and py>-20: continue     # the volcano
        if 500<px<790 and py>40: continue     # the towers of Jakarta
        leaves('tree',(p.x,p.y,r*1.0),r,('#3f8a45','#7ab94e'),n=430,size=.22)
    for px,py,r in((26,150,.45),(56,124,.4),(254,136,.4),(806,160,.5),(830,262,.4),(286,124,.34),(312,136,.28),(478,118,.32),(498,127,.25)): crown(px,py,r)
    for px,py,r in((24,232,.34),(276,160,.24)): p=G(px,py); leaves('bush',(p.x,p.y,r*.6),r,n=int(520*r/.4),size=.075)
    into('Flowers')
    for px,py,sx,sy,n_,c in((410,384,.12,.06,10,['#ffffff','#ffd84a']),(790,270,.3,.12,22,['#ffd84a','#ff7fa6'])): p=G(px,py); flowers(p.x,p.y,sx,sy,n_,c,h=.16,z=.05)
    for b in BIRDS: b.build()
    skyline()

sunlight(); world(); clear_ground(); far_light(('Cat','Props'))
s.camera=cam; road=road_points(ROAD)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'branch.blend')
shot(OUT+'branch.png',W,TALL,SCALE)
if GAME and SCALE==4: map_files(OUT+'branch.png','branch'); open(GAME+'branch-road.json','w').write(json.dumps(road)+'\n')
if SCALE==4 and GAME:
    freeze()
    boat_=D['jukung-place']; x0=boat_.location.z
    def bob(k): boat_.location.z=x0+.035*k; boat_.rotation_euler.y=radians(2.6*k); bpy.context.view_layer.update()
    life_files('branch',[bird_mover(HEN,'hen'),
        *(folk(n,r) for n,r in(('Syal',(200,1500)),('Dalang',(600,2200)),('Selancar',(300,1800)),('Konten',(500,2000)))),
        *(palm_mover(px,py) for px,py,_ in PALMS),water_mover('boat',lambda:list(boat_.children_recursive),bob,(300,900))],GAME+'life/')

# The five pictures of the ending: the bus home, the warung with a photo of every shop, every customer, the new
# aprons and the repaired calculator. And their shut eyes.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/storyending.py -- /tmp/pulang ../../../apps/web/src/story
# Writes the large pictures to the first folder. With the second one, it also writes the files of the game
# there, and ending-1.webp to ending-5.webp of the design part EndingScreen: 1.5 pixels per unit, the lowest
# 500 of the 800 units, which is all that a phone shows. It needs ffmpeg. SCALE=1 makes a draft, without the
# files. ONLY_SCENE=3 renders one, also without them. It runs story.py up to its pictures, so the warung, the
# people and the calculator are those of the opening.
import os,sys,json
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ONE=os.environ.get('ONLY_SCENE'); OUT=os.path.abspath(sys.argv[sys.argv.index('--')+1])+'/'

# ---- the photos of the shops of World 6. branchbadge.py makes one of them, up to who cheers in it. They come
# first, because each takes a scene of its own, and story.py then starts its own ----
CITIES=('bandung','yogya','bali','jakarta')
def city_photo(city):
    code=open(HERE+'branchbadge.py').read()
    for mark in('# ---- who cheers',"branch('jakarta')"): assert code.count(mark)==1,'branchbadge.py must have %r once'%mark
    g={'__file__':HERE+'branchbadge.py'}; exec(code.split('# ---- who cheers')[0].replace("branch('jakarta')",'branch(%r)'%city),g)
    if city=='jakarta':     # the sign of 6-4 without its cloths: the ending comes after it
        e=next(o for o in g['D'] if o.type=='EMPTY' and o.name.startswith('sign-hang'))
        for o in[e,*e.children_recursive]: o.hide_render=False
    g['camera']('Photo',(-1.3,-10,2.6),(-1.3,3,1.1),16)
    g['render'](OUT+'photo-%s.png'%city,'Photo',416,344)     # 4 for each of the 104 x 86 units of a photo
if ONE in(None,'2'):
    for city in CITIES: city_photo(city)

MARK='PICTURES={'
code=open(HERE+'story.py').read(); assert code.count(MARK)==1,'story.py must have %r once'%MARK
exec(code.split(MARK)[0])
T=HERE+'tex/'     # storykit.py takes the name, which the textures need
for f in('marketpeople3','bakerypeople3','minimarketpeople3','hypermarketpeople3','branchpeople3'): exec(open(HERE+f+'.py').read())
FONT=bpy.data.fonts.load(HERE+'../../../fonts/grandstander-latin-wght-normal.woff2')
APP=HERE+'../../../../apps/web/src/'
DESIGN=HERE+'../../../parts/EndingScreen/'

# ---- words and photos ----
def text_mesh(body_,size):
    c=bpy.data.curves.new('t','FONT'); c.body=body_; c.font=FONT; c.size=size; c.align_x='CENTER'; c.align_y='CENTER'; c.space_line=.95
    o=D.new('t',c); s.collection.objects.link(o); bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); D.remove(o); return me
def words(body_,size,colour,at_,parent=None):
    "bold text that faces -y: copies on a ring, as mapkit.py"
    me=text_mesh(body_,size); me.materials.append(flat('word'+colour,colour)); out=[]
    for i in range(12):
        o=D.new('word',me); coll('Ending').objects.link(o); o.location=Vector(at_)+Vector((size*.028*cos(2*pi*i/12),-i*1e-5,size*.028*sin(2*pi*i/12))); o.rotation_euler=(pi/2,0,0); out.append(o)
    return out
def photo_mat(path,u0,v0,u1,v1):
    "a part of a picture, as it is: no light on it"
    m=bpy.data.materials.new('photo'); m.use_nodes=True; t=m.node_tree; t.nodes.clear()
    i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(path); e=t.nodes.new('ShaderNodeEmission'); o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(i.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],o.inputs[0]); return m,(u0,v0,u1,v1)
def plane(w,h,at_,mat,uv=(0,0,1,1)):
    x,y,z=at_; o=obj('pic',([(x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2)],[],[(0,1,2,3)]),mat,smooth=False)
    l=o.data.uv_layers.new(name='uv'); u0,v0,u1,v1=uv
    for i,q in enumerate(((u0,v0),(u1,v0),(u1,v1),(u0,v1))): l.data[i].uv=q
    return o

# ---- the camera: where a point of the 844 x 390 screen is in the scene, at a depth y ----
def at(px,py,y):
    a=cam.rotation_euler.x; F=W/2/math.tan(cam.data.angle/2); rx,ry=(px-W/2)/F,(H/2-py)/F; vy=y-cam.location.y
    vz=vy*(ry*sin(a)-cos(a))/(sin(a)+ry*cos(a)); f=vy*sin(a)-vz*cos(a); return Vector((cam.location.x+rx*f,y,cam.location.z+vz))
def unit(y): return (at(W/2+100,H/2,y)-at(W/2,H/2,y)).x/100      # meters in one unit of the screen, at that depth

# ---- the new apron, only for the ending: red, with cream words. The old one keeps its colors. It is one cloth, cut
# to the child who wears it: a bib with a low neck, sides that open to the waist, soft folds and a scalloped hem ----
CUT={}      # the cut of each child: (z, rx, ry) from the hem to the neck
def cloth(cut,u,z,off=0.):
    "a point of the apron: u from -1, one side, to 1. The folds are deepest at the hem"
    k=next((i for i in range(len(cut)-2) if z<=cut[i+1][0]),len(cut)-2); a,b=cut[k],cut[k+1]; r=a.lerp(b,(z-a[0])/(b[0]-a[0]))
    th=u*(.80+.44*ease((.67-z)/.17)); fall=max(0,(.44-z)/(.44-cut[0][0])); fold=1+.045*fall**1.4*cos(th*8.5)
    return Vector((sin(th)*(r[1]*fold+.018+off),-cos(th)*(r[2]*fold+.018+off),z))
neck_line=lambda u:.700-.026*cos(u*pi/2)
def hem_line(cut,u): return cut[0][0]+.020*(1-abs(sin(3.5*pi*(u+1)))**.6)+.050*max(0,(abs(u)-.72)/.28)**2
def new_apron(P,low,waist,chest):
    red=toon('apron-new','#d8392d',shade=srgb('#8c5f8f')); cream=toon('apron','#fff6e2',shade=srgb('#bda9cb')); gold=toon('gold','#f5c542')
    cut=CUT[P.name.split('.')[0]]=spline([low,waist,chest,(.71,.140,.110)],40); U,R=112,36; us=[2*i/U-1 for i in range(U+1)]
    vs=[cloth(cut,u,neck_line(u)+(hem_line(cut,u)-neck_line(u))*j/R) for j in range(R+1) for u in us]
    o=obj('apron',(vs,[],[(j*(U+1)+i,(j+1)*(U+1)+i,(j+1)*(U+1)+i+1,j*(U+1)+i+1) for j in range(R) for i in range(U)]),red,parent=P); t=o.modifiers.new('t','SOLIDIFY'); t.thickness=.008
    side=lambda u:[cloth(cut,u,neck_line(u)+(hem_line(cut,u)-neck_line(u))*j/16,.003) for j in range(17)]
    for line in([cloth(cut,u,neck_line(u),.003) for u in us],[cloth(cut,u,hem_line(cut,u),.003) for u in us],side(-1),side(1)): tube('band',line,.0085,cream,P,seg=8,n=len(line)-1)
    tube('band',[cloth(cut,u*.985,hem_line(cut,u)+.036,.002) for u in us],.005,gold,P,seg=8,n=U)
    lathe('band',[(.462,waist[1],waist[2]),(.488,waist[1]-.002,waist[2]-.002)],cream,parent=P,arc=(1.2,2*pi-1.2),off=.016,seg=30)
    for q in(-1,1):
        ball('band',.0088,cloth(cut,q,neck_line(q),.003),cream,P,seg=12); a=cloth(cut,q*.80,.672,.004); tube('strap',[a,cloth(cut,q*.77,.715,.006),(q*.082,-.085,.775),(q*.066,-.01,.818),(q*.05,.06,.77)],.0165,cream,P,flatten=.42,seg=10,n=16); ball('btn',(.013,.007,.013),a+Vector((q*.004,-.010,.004)),gold,P,seg=12)
def apron_words(name):
    "the words lie on the cloth and follow the chest, as the person is posed now. No ink line around them, and no shadow"
    o=D[name]; b=o.pose.bones['chest']; M=o.matrix_world@b.matrix@b.bone.matrix_local.inverted(); cut=CUT[name.split('_')[0]]; me=text_mesh('Jagoan\nLaris\nManis!',.083)
    bm=bmesh.new()
    for i in range(12): q=me.copy(); q.transform(Matrix.Translation((.0024*cos(2*pi*i/12),.0024*sin(2*pi*i/12),0))); bm.from_mesh(q); bpy.data.meshes.remove(q)     # bold, as words()
    for _ in range(3): bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.012],cuts=1); bmesh.ops.triangulate(bm,faces=bm.faces)     # small faces, which bend with the cloth
    for v in bm.verts:
        x,z=v.co.x*.92,.500+v.co.y; r=cloth(cut,0,z); wide=cloth(cut,1,z).x/sin(.80+.44*ease((.67-z)/.17)); u=math.asin(x/wide)/(.80+.44*ease((.67-z)/.17)); q=cloth(cut,u,z,.007); v.co=M@Vector((q.x,q.y,lift(q.z)))
    bm.to_mesh(me); bm.free(); me.materials.append(flat('apron-word','#fff8e4')); w=D.new('word',me); w.visible_shadow=False; coll('Ending').objects.link(w)
for n,make,apron in(('Bimo_New',bimo,new_apron),('Tala_New',tala,new_apron),('Bimo_Bus',bimo,worn),('Tala_Bus',tala,worn)): still_person(make,n)
apron=worn
SLEEVES.update(Ayu=('ayu-blouse.person','ayu-blouse-d.person','skin-ayu-b',.58,(.052,.057,.055,.050)),Bagus=('bagus-shirt.person','bagus-shirt-d.person','skin-bagus-b',.60,(.056,.062,.060,.055)))

# ---- arms that reach a point ----
def reach(T,q,wrist,elbow,fingers,back,arm=None):
    "bends an arm until its wrist is at a point of the body at rest. elbow: the way it points. fingers, back: of the hand. arm: the back of the arm, if not that of the hand"
    b=D['Tala'].data.bones; S='.L' if q>0 else '.R'; a=b['upper_arm'+S].head_local; m,n=b['upper_arm'+S].length,b['forearm'+S].length; d=Vector(wrist)-a; l=min(d.length,(m+n)*.999); d.normalize()
    k=(m*m-n*n+l*l)/(2*l); e=Vector(elbow); e=(e-d*e.dot(d)).normalized(); mid=d*k+e*math.sqrt(max(0,m*m-k*k)); arms(T,q,mid,d*l-mid,arm or tuple(back),arm or tuple(back),tuple(fingers),tuple(back))
# a hand up and a hand on the hip, both hands at the sides of the apron, and an open hand that shows it
T={'head':RY(5)@RX(-3)}; reach(T,-1,V(-.375,-.10,.88),(-.5,.1,-1),(-.12,-.15,1),(-.2,1,.2)); reach(T,1,V(.185,-.03,.475),(1,.25,.1),(-.75,-.45,-.45),(.5,-.8,.2)); moves('StoryProud',T)
T={'spine':RX(3),'head':RY(-6)@RX(-3)}; rest(1,T); reach(T,-1,V(-.322,-.13,.885),(-1,.1,-.7),(-.16,-.12,1),(-.2,1,.2)); moves('StoryWindow',T)     # a wave that stays inside a window of the bus
T={'head':RY(-5)@RX(-2)}
for q in(-1,1): reach(T,q,V(q*.265,-.07,.455),(q,.45,.1),(q*-.25,-.25,-1),(q,-.3,.1))
moves('StoryApron',T)
T={'spine':RX(3),'head':RY(-5)@RX(-1)}; rest(1,T); reach(T,-1,V(-.33,-.18,.60),(-.4,.3,-1),(-.85,-.35,.25),(0,.5,-1),(-.5,.2,.8)); moves('StoryShow',T); T=HERE+'tex/'     # the name is a folder again

# ---- Mbak Ayu and Mas Bagus in everyday clothes. Only the ending has them so: the faces, the hair and the kain
# of the wedding make them known ----
def ayu(loc,turn):
    P=empty('Ayu',loc,turn,1.02); sk=skin('skin-ayu','#edb98f','ayu'); s2=skin('skin-ayu-b','#edb98f'); hair=DARK(); gold=GOLD(); cr=toon('cream','#fff1cf')
    top_=toon('ayu-blouse','#e0a526',shade=srgb('#b8788c')); topd=toon('ayu-blouse-d','#b57c22',shade=srgb('#b8788c')); pink=toon('flower-pink','#ee5c9c',shade=srgb('#a878b8'))
    bat=tex('batik-mempelai','batik.png',(1,1),shade=srgb('#9a84b4'))
    for s in(-1,1): ball('shoe',(.048,.08,.036),(s*.066,-.07,.034),toon('leather','#96602c'),P)
    lathe('kain',[(.065,.148,.124),(.09,.150,.126),(.22,.146,.122),(.34,.150,.124),(.44,.146,.116),(.48,.134,.104)],bat,parent=P,seg=44,uv=(4,4))
    B=[(.42,.168,.142),(.46,.150,.124),(.54,.130,.102),(.62,.138,.106),(.70,.138,.102),(.76,.104,.08),(.80,.055,.05)]
    lathe('blouse',B,top_,parent=P,seg=44); lathe('hemb',[(.418,.173,.147),(.445,.166,.138)],topd,parent=P,seg=44)
    tube('placket',[front(B,0,z,.008) for z in(.74,.64,.54,.44)],.011,topd,P,seg=6,n=10,flatten=.35,up=(0,-1,0))
    for z in(.68,.60,.52): ball('btn',.012,front(B,0,z,.018),cr,P,seg=8)
    for s in(-1,1): tube('collar',[(s*.008,-.082,.808),front(B,s*.05,.755,.016),front(B,s*.09,.752,.012)],[.012,.03,.008],cr,P,seg=7,n=8,flatten=.35,up=(0,-1,0))
    for s in(-1,1): arm(P,(s*.13,0,0),None,None,s2,top_,.6,r=(.056,.05,.044),cuff=topd)
    neck(P,s2); H=headroot(P); head(H,sk); scalp(H,hair,out=1.05,front=.57,side=-.3,back=-.58)
    for s in(-1,1):
        lock('wing',[on_head(s*2,.9,1.06),on_head(s*30,.72,1.11),on_head(s*55,.5,1.11),on_head(s*74,.12,1.09),on_head(s*86,-.3,1.06)],.048,hair,H)
        ball('ering',(.026,.022,.026),(s*.246,-.012,-.095),gold,H,seg=10)
    bun(H,'bun',(0,.055,.29),(.135,.115,.105),hair)
    f=Vector((.13,-.05,.30))     # one flower of the wedding in her bun
    for i in range(5): a=2*pi*i/5; ball('pin',(.028,.014,.028),f+Vector((sin(a)*.033,0,cos(a)*.033)),toon('jasmine','#fffdf4',shade=srgb('#b8c3a8')),H,seg=8)
    ball('pin',.02,f+Vector((0,-.014,0)),pink,H,seg=8)
    return P
def bagus(loc,turn):
    P=empty('Bagus',loc,turn,1.07); sk=skin('skin-bagus','#c4854f','pengantin'); s2=skin('skin-bagus-b','#c4854f'); hair=DARK(); gold=GOLD(); w=WHITE()
    sh=toon('bagus-shirt','#2aa39b',shade=srgb('#7c86b8')); shd=toon('bagus-shirt-d','#1c7f79',shade=srgb('#7c86b8')); jeans=toon('jeans','#35507a')
    for s in(-1,1): leg(P,s,s2,shoe=toon('leather-d','#70431f'),trouser=jeans,x=.078)
    lathe('hips',[(.25,.09,.045),(.4,.14,.11),(.45,.14,.11)],jeans,parent=P,cap=True,seg=32)
    B=[(.43,.164,.138),(.47,.152,.126),(.56,.146,.116),(.66,.160,.118),(.71,.156,.112),(.765,.116,.088),(.805,.060,.055)]
    lathe('shirt',B,sh,parent=P,seg=44); lathe('belt',[(.428,.169,.143),(.455,.163,.136)],toon('leather','#96602c'),parent=P,seg=44)
    tube('placket',[front(B,0,z,.008) for z in(.72,.62,.53,.46)],.012,shd,P,seg=6,n=10,flatten=.35,up=(0,-1,0))
    for z in(.66,.58,.50): ball('btn',.012,front(B,0,z,.018),w,P,seg=8)
    for s in(-1,1): tube('collar',[(s*.008,-.082,.815),front(B,s*.055,.755,.018),front(B,s*.10,.77,.012)],[.012,.032,.008],w,P,seg=7,n=8,flatten=.35,up=(0,-1,0))
    star(P,'flower',w,front(B,.072,.655,.014),.028,.012); ball('flower-mid',.01,front(B,.072,.655,.024),gold,P,seg=8)
    for s in(-1,1): arm(P,(s*.14,0,0),None,None,s2,sh,.62,r=(.07,.062,.054),cuff=shd)
    neck(P,s2); H=headroot(P); head(H,sk); scalp(H,hair,out=1.03,front=.5,side=-.12,back=-.48); side_hair(H,hair,-.3,.3,.032,2)
    for a in(-30,-5,22,48): lock('swept',[on_head(a*.5,.62,1.05),on_head(a,.82,1.12),on_head(a*1.7,.90,1.11),on_head(150 if a>0 else -150,.74,1.07)],.06,hair,H)
    return P
CAST={**MARKET,**{k:v for k,v in BAKERY.items() if k not in('Mempelai','Pengantin')},**MINIMARKET,**HYPERMARKET,**BRANCH,'Ayu':(ayu,1.02),'Bagus':(bagus,1.07)}
for n,(f,sc) in CAST.items(): still_person(f,n,sc)
EVERYONE=[*FOLK,'Bimo_New','Tala_New','Bimo_Bus','Tala_Bus',*CAST]
SIZE={n:D[n].scale.z for n in EVERYONE}
for o in coll('Baskets').objects: o.hide_render=True
s.frame_set(1)

def put_all(people):
    for n in EVERYONE: body(n).hide_render=n not in people
    for n,(x,y,t,a,m) in people.items(): put(D[n],x,y,t); pose(D[n],a,m)
    s.frame_set(1); bpy.context.view_layer.update()
def head_at(n,px,py,y):
    "x, y and z that bring the middle of the head of `n` to a point of the screen"
    p=at(px,py,y); return p.x,y,p.z-lift(HZ)*SIZE[n]
# happy, these already have their eyes shut in a smile
SMILES=('Nenek','Bapak','Kakek')
def heads(people):
    "people: name -> (px, py, y, turn, movement, mood). Only for legs that nobody sees: this lifts or lowers a whole body"
    stand({n:(*head_at(n,px,py,y),*v) for n,(px,py,y,*v) in people.items()})
def stand(people):
    "people: name -> (x, y, z of the feet, turn, movement, mood)"
    global BLINKS; BLINKS=[n for n,v in people.items() if not(v[-1]==1 and n in SMILES)]
    put_all({n:(x,y,*v) for n,(x,y,_,*v) in people.items()})
    for n,v in people.items(): D[n].location.z=v[2]
    bpy.context.view_layer.update()
def across(px,y,z): a,b=pixel((0,y,z))[0],pixel((1,y,z))[0]; return (px-a)/(b-a)     # x of a point of the screen, at that depth and height
def fresh():
    "takes away what the scene before added, and shows the warung again"
    for o in list(coll('Ending').objects): D.remove(o)
    stage({},sign=False,cat=False)
    for c in('Stall','Goods','Grass','Flowers','Props'): coll(c).hide_render=False

# ---- 1. the bus home, along the road before the houses of the village ----
def bus():
    fresh(); coll('Stall').hide_render=True; coll('Goods').hide_render=True; look((0,-8,2.1),5.2,30)
    for c in('Grass','Flowers','Props'): coll(c).hide_render=True
    into('Ending')
    red=toon('x-bus','#d8392d',gloss=.3); cream=toon('cream','#fff1cf'); ink=toon('x-tyre','#2b2d40'); silver=toon('x-hub','#cfd8dc',gloss=.6); inside=toon('x-inside','#7fc4cf',rim=0,ao=0)
    y=1.16; k=unit(y)
    def slab(px0,px1,py0,py1,mat,y_=y,d=.06,r=.02):
        a,b=at(px0,py0,y_),at(px1,py1,y_); o=box('bus',(b.x-a.x,d,a.z-b.z),((a.x+b.x)/2,y_,(a.z+b.z)/2),mat,r); outline(o,.005); return o
    slab(64,780,242,360,red,r=.05); slab(64,780,230,244,cream,y-.02)
    slab(64,780,84,112,cream,d=.12,r=.08)
    for a,b in((64,92),(222,240),(370,388),(518,536),(666,690),(762,780)): slab(a,b,108,234,cream)
    slab(70,776,102,240,inside,y+.75,.04)
    for px in(170,674):
        c=at(px,350,y-.08)
        for r,m,d in((38,ink,.14),(16,silver,.17)): tube('wheel',[c+Vector((0,d/2,0)),c-Vector((0,d/2,0))],r*k,m,seg=28,n=1)
    for px0,px1,c,py in((250,350,'#3f7fd4',58),(356,440,'#ffd23f',64),(300,380,'#96602c',34)): slab(px0,px1,py,py+28,toon('x-bag'+c,c),-.1,.3,.05)
    ball('lamp',.05,at(772,292,y-.05),toon('x-lampb','#ffe59a'),seg=12)
    obj('road',([(-20,-1.5,.035),(20,-1.5,.035),(20,2.6,.035),(-20,2.6,.035)],[],[(0,1,2,3)]),toon('x-road','#8d8a9c',rim=0),smooth=False)
    for i in range(-10,11): box('dash',(.34,.09,.01),(i*.72,.55,.045),WHITE(),.004)
    a,b=at(76,388,1.45).x,at(768,388,1.45).x; obj('shade',([(a,1.42,.04),(b,1.42,.04),(b,2.59,.04),(a,2.59,.04)],[],[(0,1,2,3)]),toon('x-road-shade','#655f80',rim=0),smooth=False)
    riders=dict(Bimo_Bus=(305,178,1.5,8,'StoryWindow',1),Tala_Bus=(453,178,1.5,-8,'Counter',1),Nenek=(601,170,1.5,-10,'Idle',1)); heads(riders)
    for q_ in[*coll('Ending').objects,*(body(n) for n in riders)]: q_.visible_shadow=False     # or the shadow of their shoes is on the road
    before=set(D); o=oyen((0,0,0),0,1.15); c=coll('Cat'); c.hide_render=False
    for q in c.objects: q.hide_render=q in before
    p=at(157,186,1.5); o.location=(p.x,1.5,p.z-.42); into('Ending')
    new=[q for q in set(D)-before]
    for q in new: q.visible_shadow=False
    return o,new

# ---- 2. the warung, with a photo of every shop they built ----
def shop_photo(cx,cy,y,kind,name):
    "a framed photo at a point of the screen, 122 x 92 units, with the name of the shop under it"
    k=unit(y); c=at(cx,cy,y); W_,H_=104*k,86*k; into('Ending')
    f=box('frame',(W_+9*k,.02,H_+24*k),c+Vector((0,.012,-7.5*k)),toon('x-frame','#fffaf0',rim=0,ao=0),.006); outline(f,.004)
    words(name,13*k,'#5b3320',c+Vector((0,-.01,-H_/2-10*k)))
    if kind in CITIES: m,uv=photo_mat(OUT+'photo-%s.png'%kind,0,0,1,1)
    else: m,uv=photo_mat(APP+'badge/%s.webp'%kind,.2,60/800,.8,450/800*.92)
    plane(W_,H_,c+Vector((0,-.002,0)),m,uv)
def photos():
    fresh(); look((-.25,-8,2.1),5.2,26)
    y=-.55
    for i,(kind,name) in enumerate((('pasar','Pasar'),('bakery','Toko Roti'),('minimarket','Minimarket'),('hypermarket','Hypermarket'),('bandung','Bandung'),('yogya','Yogyakarta'),('bali','Bali'),('jakarta','Jakarta'))):
        shop_photo(64+116*(i%4),180+116*(i//4),y,kind,name)
    heads(dict(Nenek=(744,200,.45,-16,'StoryHand0',1)))

# ---- 3. every customer comes. Everyone stands: the short ones on the ground, the others on three steps behind them, with
# the tall hats and hair at the back. A row shares its free space equally between its people, so no head touches the next one.
# The two rows at the back start farther right: Mbak Ayu's bubble on a small phone ends before them. In front at the left,
# Mbak Ayu and Mas Bagus hold their wedding photo ----
ROWS=((('Selancar','Kribo','Piyama','Satpam','Guru','Kupon'),356,830,-.62,1.67),
      (('Dalang','Kuat','Kakek','Pos','Koki','Lari'),352,832,-1.04,1.06),
      (('Bapak','Tante','Pantai','Gamer','Ojek','Koper','Konten'),222,834,-1.48,.53),
      (('Ibu','Kid','Adik','Syal','Kembar','Kembar_2','Cilik','Dino'),214,834,-1.94,0.))      # names, px of the left and the right end, y, z of the feet
def everyone():
    fresh(); coll('Goods').hide_render=True; coll('Lamp').hide_render=True; look((0,-10.1,3.05),8.9,48.5); into('Ending')
    assert sum(len(r[0]) for r in ROWS)+2==len(CAST)+3,'a customer is missing'
    people={}; wood_=toon('x-step','#b9713a'); edge=toon('x-step-edge','#e0a05c'); back=-.36
    for row,left,right,y,z in ROWS:
        for j,n in enumerate(row): people[n]=(0,y,z,6-12*j/(len(row)-1),'StoryHand0' if n=='Lari' else 'Idle',1)
    stand(people); seen=bpy.context.evaluated_depsgraph_get()
    def ends(n): o=body(n).evaluated_get(seen); xs=[(o.matrix_world@v.co).x for v in o.data.vertices]; return min(xs),max(xs)
    for row,left,right,y,z in ROWS:
        a,b=(across(px,y,z+1.1) for px in(left,right)); wide=[ends(n) for n in row]; gap=(b-a-sum(r-l for l,r in wide))/(len(row)-1); print('gap',row[0],round(gap,3)); assert gap>.08,(row,gap); x=a
        for n,(l,r) in zip(row,wide): people[n]=(x-l,*people[n][1:]); x+=r-l+gap
        if z:
            f=y-.21; box('step',(b-a+.1,back-f,z),((a+b)/2,(f+back)/2,z/2),wood_,.012); box('step',(b-a+.14,.05,.05),((a+b)/2,f,z-.024),edge,.012)
    # Mbak Ayu and Mas Bagus stand close together. Before them is their wedding photo, a piece of the picture of scene 3:
    # each holds a side of it with the outer hand, and has the other arm behind the back
    y=-2.05; mid=across(122,y,lift(HZ)); people.update(Ayu=(mid-.245,y,0,7,'Idle',1),Bagus=(mid+.265,y+.03,0,-7,'Idle',1)); stand(people)
    w,h=.50,.435; c=Vector((mid+.045,y-.235,.565))
    f=box('frame',(w+.06,.024,h+.06),c+Vector((0,.014,0)),toon('gold','#f5c542'),.010); outline(f,.004)
    m,uv=photo_mat(APP+'story/scene-wedding-1.webp',.015,.04,.375,.415); plane(w,h,c+Vector((0,-.002,0)),m,uv)
    for n,q in(('Ayu',-1),('Bagus',1)):     # q: the side of the outer hand
        side=D[n].matrix_world.inverted()@(c+Vector((q*(w/2+.070),-.020,-.045))); T={'head':RY(-5*q)}
        reach(T,q,side,(q*1.,.4,-.6),(q*-.95,-.10,.25),(q*.15,-1,.1)); reach(T,-q,V(-q*.10,.17,.50),(-q*.3,.8,-1),(q*.6,.1,-1),(0,1,.2)); moves('Hold'+n,T); people[n]=(*people[n][:4],'Hold'+n,1)
    stand(people)

# ---- 4. the new aprons ----
def gift():
    fresh(); look((0,-8,2.1),7.9,29)
    stand({n:(across(px,y,lift(HZ)*SIZE[n]),y,0,*v) for n,(px,y,*v) in dict(Bimo_New=(112,-.95,10,'StoryProud',1),Tala_New=(264,-.95,-4,'StoryApron',1),Nenek=(414,-.85,-14,'StoryShow',1)).items()})
    for n in('Bimo_New','Tala_New'): apron_words(n)

# ---- 5. the calculator that broke in the opening, repaired: the same one, with a new face on its glass ----
def repaired():
    fresh(); look((0,-8,2.1),7.3,25); into('Ending')
    # not heads(): their hands lie on the counter, so nobody can stand lower
    stand({n:(across(px,.45,lift(HZ)*SIZE[n]),.45,.01,turn,'Counter',1) for n,px,turn in(('Bimo_New',130,14),('Nenek',432,0),('Tala_New',716,-16))})
    p=at(292,286,-.12); CALC.location=(p.x,-.12,CT); CALC.rotation_euler[2]=radians(8); CALC.scale=(1.15,)*3
    for o in CALC.children: o.hide_render=o.name.startswith(('dot','sad'))
    bpy.context.view_layer.update()
    for o in words('12',.062,'#2f7d4a',(0,0,0)): o.location=CALC.matrix_world@Vector((o.location.x,-.042,.35-.085+o.location.z)); o.rotation_euler=CALC.matrix_world.to_euler(); o.rotation_euler[0]+=pi/2

SCALE=float(os.environ.get('SCALE',4)); SPOTS={}
for k,make in enumerate((bus,photos,everyone,gift,repaired),1):
    if ONE not in(None,str(k)): continue
    got=make()
    shot(OUT+'ending-%d.png'%k,W,ALL,SCALE)
    if SCALE==4: SPOTS[str(k)]=blink(OUT+'ending-%d'%k,BLINKS,SCALE,W,H,TALL-H,BELOW)
    if got:     # the second Oyen of the bus
        for o in got[1]: D.remove(o)
        body('Nenek').visible_shadow=True
    if k==5: CALC.scale=(1,)*3
if GAME and SCALE==4 and not ONE:
    shut(GAME+'scene-ending-shut.webp')
    for k in SPOTS:
        two_sizes(OUT+'ending-%s.png'%k,GAME+'scene-ending-'+k,47 if k=='3' else 60)     # every customer: more to draw, and the same limit of size
        webp(OUT+'ending-%s.png'%k,DESIGN+'ending-%s.webp'%k,62,'crop=iw:%d:0:%d'%(500*4,300*4),'scale=%d:%d:flags=lanczos'%(W*1.5,500*1.5))
    open(GAME+'scene-ending-eyes.json','w').write(json.dumps(SPOTS)+'\n')

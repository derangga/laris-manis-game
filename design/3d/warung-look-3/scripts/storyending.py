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

# ---- the new apron, only for the ending: red, with cream words. The old one keeps its colors ----
BIB=[(.285,.285,.255),(.46,.185,.160),(.58,.180,.152),(.70,.160,.132)]
def new_apron(P,low,waist,chest):
    red=toon('apron-new','#d8392d',shade=srgb('#8c5f8f')); cream=toon('apron','#fff6e2',shade=srgb('#bda9cb')); gold=toon('gold','#f5c542')
    lathe('apron',BIB,red,parent=P,arc=(-1.05,1.05),off=.012,seg=20)
    lathe('band',[(.285,.287,.257),(.32,.275,.246)],gold,parent=P,arc=(-1.05,1.05),off=.016,seg=20)
    lathe('band',[(.68,.163,.135),(.70,.160,.132)],cream,parent=P,arc=(-1.05,1.05),off=.018,seg=20)
    for q in(-1,1): tube('strap',[(q*.09,-.13,.69),(q*.08,-.10,.76),(q*.06,-.02,.815),(q*.05,.06,.77)],.014,cream,P,flatten=.5,seg=8,n=10)
def apron_words(name):
    "the words lie on the bib and follow the chest, as the person is posed now. No ink line around them"
    o=D[name]; b=o.pose.bones['chest']; M=o.matrix_world@b.matrix@b.bone.matrix_local.inverted(); me=text_mesh('Jagoan\nLaris\nManis!',.083)
    def on_bib(x,z,off):
        k=next((i for i in range(len(BIB)-2) if z<=BIB[i+1][0]),len(BIB)-2); a,c=BIB[k],BIB[k+1]; t=(z-a[0])/(c[0]-a[0]); rx,ry=a[1]+(c[1]-a[1])*t,a[2]+(c[2]-a[2])*t
        return Vector((x,-ry*math.sqrt(max(0,1-(x/rx)**2))-off,lift(z)))
    for dx,dz in((0,0),(.0022,0),(-.0022,0),(0,.0022),(0,-.0022)):
        m=me.copy(); m.materials.append(flat('apron-word','#fff8e4'))
        for v in m.vertices: v.co=M@on_bib(v.co.x*.92+dx,.505+v.co.y+dz,.030)
        coll('Ending').objects.link(D.new('word',m))
worn=apron; apron=new_apron
for n,make in(('Bimo_New',bimo),('Tala_New',tala)): BASKET.clear(); rigged(make,n,1.,'People')
apron=worn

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
for n,(f,sc) in CAST.items(): BASKET.clear(); rigged(f,n,sc)
EVERYONE=[*FOLK,'Bimo_New','Tala_New',*CAST]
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
    "people: name -> (px, py, y, turn, movement, mood)"
    global BLINKS; BLINKS=[n for n,v in people.items() if not(v[-1]==1 and n in SMILES)]
    spots={n:head_at(n,px,py,y) for n,(px,py,y,*_) in people.items()}
    put_all({n:(*spots[n][:2],*v[3:]) for n,v in people.items()})
    for n,p in spots.items(): D[n].location.z=p[2]
    bpy.context.view_layer.update()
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
    heads(dict(Bimo=(305,178,1.5,8,'StoryHand0',1),Tala=(453,178,1.5,-8,'Counter',1),Nenek=(601,170,1.5,-10,'Idle',1)))
    for q_ in coll('Ending').objects: q_.visible_shadow=False
    before=set(D); o=oyen((0,0,0),0,1.15); c=coll('Cat'); c.hide_render=False
    for q in c.objects: q.hide_render=q in before
    p=at(157,186,1.5); o.location=(p.x,1.5,p.z-.42); into('Ending')
    return o,[q for q in set(D)-before]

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

# ---- 3. every customer comes. Four rows on steps, the tall hats at the back. That row is closer together and starts
# farther right: Mbak Ayu's bubble on a small phone ends before the surfer at its end. In front at the left,
# Mbak Ayu and Mas Bagus with their wedding photo ----
ROWS=((('Selancar','Kakek','Koki','Kembar','Kembar_2','Pantai','Dalang','Konten'),112,-.45,390,55),
      (('Pos','Satpam','Kribo','Ojek','Gamer','Piyama','Kupon','Guru'),202,-.80,344,61),
      (('Lari','Bapak','Koper','Tante','Syal','Cilik','Kuat','Dino'),280,-1.15,340,61),
      (('Ibu','Kid','Adik'),346,-1.50,308,61))
def everyone():
    fresh(); coll('Goods').hide_render=True; coll('Lamp').hide_render=True; look((0,-8,2.3),6.5,45); into('Ending')
    assert sum(len(r[0]) for r in ROWS)+2==len(CAST)+3,'a customer is missing'
    people={}
    for row,py,y,x0,step in ROWS:
        for j,n in enumerate(row):
            px=x0+j*step
            people[n]=(px,py,y,-6 if px>600 else 6 if px<420 else 0,'Idle',1)
    people.update(Ayu=(72,212,-2.0,12,'Idle',1),Bagus=(226,212,-2.0,-12,'Idle',1))
    heads(people)
    wood_=toon('x-step','#b9713a')
    for row,py,y,*_ in ROWS[:3]:
        z=min(D[n].location.z for n in row)
        if z>.02: box('step',(at(820,py,y).x-at(290,py,y).x,.34,z),((at(290,py,y).x+at(820,py,y).x)/2,y+.02,z/2),wood_,.02)
    # the wedding photo, held between them: a piece of the picture of scene 3
    y=-2.3; k=unit(y); c=at(149,322,y)
    f=box('frame',(118*k,.02,104*k),c+Vector((0,.012,0)),toon('gold','#f5c542'),.008); outline(f,.004)
    m,uv=photo_mat(APP+'story/scene-wedding-1.webp',.015,.04,.375,.415); plane(106*k,92*k,c+Vector((0,-.002,0)),m,uv)
    # their hands at its sides
    for q,n,tone in((-1,'skin-ayu-b','#edb98f'),(1,'skin-bagus-b','#c4854f')): ball('hand',(10*k,8*k,12*k),c+Vector((q*58*k,-.02,-12*k)),skin(n,tone),seg=14)

# ---- 4. the new aprons ----
def gift():
    fresh(); look((0,-8,2.1),5.2,27)
    heads(dict(Bimo_New=(92,205,-.95,10,'StoryCheer',1),Tala_New=(256,205,-.95,-4,'StoryCheer',1),Nenek=(412,196,-.8,-14,'StoryHand0',1)))
    for n in('Bimo_New','Tala_New'): apron_words(n)

# ---- 5. the calculator that broke in the opening, repaired: the same one, with a new face on its glass ----
def repaired():
    fresh(); look((0,-8,2.1),7.3,25); into('Ending')
    heads(dict(Bimo_New=(130,188,.45,14,'Counter',1),Nenek=(432,180,.45,0,'Counter',1),Tala_New=(716,188,.45,-16,'Counter',1)))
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
    if k==5: CALC.scale=(1,)*3
if GAME and SCALE==4 and not ONE:
    shut(GAME+'scene-ending-shut.webp')
    for k in SPOTS:
        two_sizes(OUT+'ending-%s.png'%k,GAME+'scene-ending-'+k,54 if k=='3' else 60)     # every customer: more to draw, and the same limit of size
        webp(OUT+'ending-%s.png'%k,DESIGN+'ending-%s.webp'%k,62,'crop=iw:%d:0:%d'%(500*4,300*4),'scale=%d:%d:flags=lanczos'%(W*1.5,500*1.5))
    open(GAME+'scene-ending-eyes.json','w').write(json.dumps(SPOTS)+'\n')

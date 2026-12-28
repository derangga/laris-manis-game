# Draft pictures of the five scenes of the ending, for the design mockup EndingScreen only. The game does not
# use them: its ending comes with #116 and its final art with #108.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/storyending.py -- /tmp/pulang ../../parts/EndingScreen
# Writes the large pictures to the first folder and, with a second one, ending-1.webp to ending-5.webp there:
# 1.5 pixels per unit, the lowest 500 of the 800 units, which is all that a phone shows. It needs ffmpeg.
# ONLY_SCENE=3 renders one. It runs story.py up to its pictures, so the warung, the people and the calculator
# are those of the opening.
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
MARK='PICTURES={'
code=open(HERE+'story.py').read(); assert code.count(MARK)==1,'story.py must have %r once'%MARK
exec(code.split(MARK)[0])
T=HERE+'tex/'     # storykit.py takes the name, which the textures need
for f in('marketpeople3','bakerypeople3','minimarketpeople3','hypermarketpeople3'): exec(open(HERE+f+'.py').read())
FONT=bpy.data.fonts.load(HERE+'../../../fonts/grandstander-latin-wght-normal.woff2')
APP=HERE+'../../../../apps/web/src/'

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

# ---- Mbak Ayu and Mas Bagus in everyday clothes, and the five of the branches, who have no model yet.
# Drafts: each one a shape of their own, from the drawings in bundle.js ----
def simple(name,skinhex,face,shirt,low,hair_,back=-.55,front_=.5,legs='#4a4560',skirt=None,more=None):
    def make(loc,turn):
        P=empty(name,loc,turn); sk=skin('skin-x-'+name,skinhex,face); s2=skin('skin-x-'+name+'-b',skinhex); cl=toon('x-'+name,shirt); hr=toon('x-hair-'+hair_,hair_,shade=srgb('#8f7fb4'))
        for q in(-1,1): leg(P,q,s2,shoe=toon('x-shoe','#3a3f52'),trouser=None if skirt else toon('x-legs-'+legs,legs))
        if skirt: lathe('wrap',[(.12,.19,.16),(.3,.17,.14),(.47,.132,.104)],toon('x-skirt-'+skirt,skirt),parent=P,seg=30)
        torso(P,cl,low)
        for q in(-1,1): arm(P,(q*.135,0,0),None,None,s2,cl,.8,r=(.065,.058,.052))
        neck(P,s2); H=headroot(P); head(H,sk); scalp(H,hr,out=1.05,front=front_,side=-.2,back=back)
        if more: more(P,H,hr,cl)
        return P
    return make
BODY_=[(.38,.158,.13),(.46,.15,.122),(.58,.142,.112),(.70,.14,.104),(.76,.106,.082),(.80,.055,.052)]
def ayu_more(P,H,hr,cl):
    for q in(-1,1): lock('long',[on_head(q*65,.6,1.1),on_head(q*84,0,1.18),on_head(q*92,-.55,1.2),on_head(q*105,-.95,1.15)],.085,hr,H)
    ball('clip',(.04,.025,.04),on_head(42,.62,1.14),toon('x-clip','#ee5c9c'),H,seg=10)
    for x,z in((-.07,.52),(.07,.52),(-.04,.64),(.05,.42),(-.08,.40),(.09,.66)): ball('dot',.014,(x,-.135,z),toon('cream','#fff1cf'),P,seg=8)
    lathe('collar',[(.755,.11,.086),(.80,.07,.062)],toon('cream','#fff1cf'),parent=P,seg=24)
def bagus_more(P,H,hr,cl):
    lathe('stripe',[(.56,.147,.118),(.61,.146,.116)],WHITE(),parent=P,seg=30); lathe('collar',[(.775,.09,.072),(.81,.062,.055)],WHITE(),parent=P,seg=24)
    for a,z in((-30,.82),(0,.9),(30,.82)): ball('tuft',.075,on_head(a,z,1.04),hr,H,seg=12)
def syal_more(P,H,hr,cl):
    sh=toon('x-shawl','#e8619c'); cr=toon('cream','#fff1cf')
    lathe('wrapshawl',[(.66,.19,.15),(.73,.175,.14),(.80,.11,.095),(.82,.06,.055)],sh,parent=P,seg=30)
    box('end',(.12,.04,.28),(.07,-.15,.55),sh,.02,parent=P)
    for z in(.47,.55,.63): box('check',(.125,.01,.025),(.07,-.173,z),cr,.003,parent=P)
    bun(H,'bun',(.1,.04,.27),(.11,.1,.1),hr)
def dalang_more(P,H,hr,cl):
    bl=toon('x-blangkon','#6b3f2c',shade=srgb('#9a84b4')); gold=toon('gold','#f5c542')
    lathe('blangkon',[(.08,.255,.245),(.16,.235,.228),(.23,.17,.165),(.26,0,0)],bl,parent=H,seg=30); lathe('brim',[(.08,.262,.252),(.11,.258,.248)],gold,parent=H,seg=30); ball('knot',.07,(0,.2,.14),bl,H,seg=12)
    for x in(-.08,0,.08): tube('lurik',[front(BODY_,x,z,.01) for z in(.40,.5,.6,.7)],.008,gold,P,seg=5,n=6)
    # the puppet on its rod, at the left
    w=toon('x-puppet','#d9822b'); tube('rod',[(-.33,-.14,.35),(-.34,-.14,.78)],.012,toon('x-rod','#6b3f2c'),P,seg=6,n=2)
    plate(P,'wayang',w,[(-.34+x,-.15,.74+z) for x,z in((0,0),(.09,.05),(.07,.17),(.13,.26),(.04,.25),(.02,.34),(-.05,.27),(-.11,.20),(-.06,.14),(-.09,.04))])
def selancar_more(P,H,hr,cl):
    b=toon('x-board','#ffd23f'); w=WHITE()
    ball('board',(.13,.035,.62),(-.37,.02,.66),b,P,rot=(0,radians(-6),0),seg=24); box('boardline',(.03,.012,.9),(-.37,-.025,.66),w,.004,rot=(0,radians(-6),0),parent=P)
    for a in(-55,-25,5,35,65): lock('wet',[on_head(a,.8,1.05),on_head(a+8,.96,1.2),on_head(a+22,.9,1.34)],.07,hr,H)
    lathe('belt',[(.45,.156,.126),(.49,.153,.123)],toon('x-teal','#1fa39a'),parent=P,seg=30)
def konten_more(P,H,hr,cl):
    for q in(-1,1): lock('bob',[on_head(q*55,.62,1.12),on_head(q*82,.05,1.2),on_head(q*88,-.55,1.22),on_head(q*70,-.8,1.12)],.09,hr,H)
    ball('flower',.04,on_head(40,.66,1.16),toon('gold','#f5c542'),H,seg=10)
    tube('stick',[(-.22,-.14,.45),(-.36,-.14,.98)],.012,toon('x-stick','#50587a'),P,seg=6,n=2)
    box('phone',(.115,.03,.2),(-.37,-.14,1.07),toon('x-phone','#33303f',gloss=.4),.014,parent=P); box('screen',(.09,.012,.16),(-.37,-.158,1.07),toon('x-screen','#bfe6f5'),.004,parent=P)
def cilik_more(P,H,hr,cl):
    w=WHITE(); red=red_(); br=toon('x-case','#96602c')
    plate(P,'shirt',w,[tuple(front(BODY_,x,z,.008)) for x,z in((0,.55),(.05,.72),(.04,.78),(-.04,.78),(-.05,.72))])
    for q in(-1,1): ball('bow',(.045,.02,.026),front(BODY_,q*.04,.755,.022),red,P,seg=8)
    box('case',(.24,.09,.18),(-.27,-.08,.36),br,.02,parent=P); tube('handle',[(-.32,-.08,.45),(-.27,-.08,.50),(-.22,-.08,.45)],.012,br,P,seg=6,n=4)
    lock('part',[on_head(-35,.8,1.08),on_head(10,.92,1.14),on_head(50,.74,1.1)],.08,hr,H)
EXTRA=dict(
    Ayu=(simple('Ayu','#edb98f','mempelai','#e0a526',BODY_,'#4b2c37',-.62,.55,skirt='#8a5a58',more=ayu_more),1.02),
    Bagus=(simple('Bagus','#c4854f','pengantin','#2aa39b',BODY_,'#3a2826',-.45,.55,legs='#35507a',more=bagus_more),1.07),
    Syal=(simple('Syal','#f6c49b','guru','#3f7fd4',BODY_,'#6b3f2c',-.6,.55,skirt='#50587a',more=syal_more),1.0),
    Dalang=(simple('Dalang','#c98a5c','bapak','#8a5a3c',BODY_,'#8b8590',-.45,.55,more=dalang_more),1.04),
    Selancar=(simple('Selancar','#b9784c','lari','#33405e',BODY_,'#7a4a22',-.4,.6,legs='#33405e',more=selancar_more),1.06),
    Konten=(simple('Konten','#f0b98c','tala','#7fd3b4',BODY_,'#9a6fd8',-.65,.55,legs='#50587a',more=konten_more),1.0),
    Cilik=(simple('Cilik','#eab48a','kid','#33405e',BODY_,'#3a2826',-.45,.55,legs='#33405e',more=cilik_more),.86))
CAST={**MARKET,**{k:v for k,v in BAKERY.items() if k not in('Mempelai','Pengantin')},**MINIMARKET,**HYPERMARKET,**EXTRA}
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
def heads(people):
    "people: name -> (px, py, y, turn, movement, mood)"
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
    if kind.startswith('#'):
        plane(W_,H_,c+Vector((0,-.002,0)),flat('x-sky','#a9dff0'))
        def part(x0,x1,z0,z1,colour,d): plane((x1-x0)*k,(z1-z0)*k,c+Vector(((x0+x1)/2*k,-.002-d,(z0+z1)/2*k)),flat('x-p'+colour,colour))
        part(-56,56,-44,-32,'#d9b97e',.0015)
        if name=='Bandung':
            for i in range(7): part(-55+i*4,-7-i*4,-32+i*9,-23+i*9,'#5f9e6e',.001)
        if name=='Yogyakarta': part(-52,-46,-32,30,'#ffffff',.001); part(-55,-43,30,38,'#e0a526',.001)
        if name=='Bali':
            for q in(-1,1):
                for i in range(5): part(*sorted((q*42,q*(56-i*3))),-32+i*13,-19+i*13,'#a4553c',.001)
        if name=='Jakarta': part(45,51,-32,32,'#ffffff',.001); part(41,55,-32,-20,'#ffffff',.001); part(44,52,32,42,'#f5c542',.001); part(-40,40,-34,18,'#fff1d8',.002); part(-46,46,18,32,kind,.003)
        for i in range(7): part(-44+i*12.6,-44+(i+1)*12.6,4,18,kind if i%2==0 else '#fff6e2',.004)
        part(-10,10,-34,-6,'#7a5c4a',.004); part(-34,-16,-22,-4,'#7fc4cf',.004); part(16,34,-22,-4,'#7fc4cf',.004)
    else:
        m,uv=photo_mat(APP+'badge/%s.webp'%kind,.2,60/800,.8,450/800*.92); plane(W_,H_,c+Vector((0,-.002,0)),m,uv)
def photos():
    fresh(); look((-.25,-8,2.1),5.2,26)
    y=-.55
    for i,(kind,name) in enumerate((('pasar','Pasar'),('bakery','Toko Roti'),('minimarket','Minimarket'),('hypermarket','Hypermarket'),('#d8392d','Bandung'),('#2aa39b','Yogyakarta'),('#ee8a2f','Bali'),('#7d4fb3','Jakarta'))):
        shop_photo(64+116*(i%4),172+116*(i//4),y,kind,name)
    heads(dict(Nenek=(744,200,.45,-16,'StoryHand0',1)))

# ---- 3. every customer comes. Four rows on steps, the tall hats at the back. In front at the left, Mbak Ayu and
# Mas Bagus with their wedding photo ----
ROWS=((('Lari','Kakek','Koki','Kembar','Kembar_2','Pantai','Dalang','Konten'),102,-.45,340),
      (('Pos','Satpam','Kribo','Ojek','Gamer','Piyama','Kupon','Guru'),192,-.80,370),
      (('Selancar','Bapak','Koper','Tante','Syal','Cilik','Kuat','Dino'),270,-1.15,340),
      (('Ibu','Kid','Adik'),346,-1.50,308))
def everyone():
    fresh(); coll('Goods').hide_render=True; coll('Lamp').hide_render=True; look((0,-8,2.3),6.5,45); into('Ending')
    assert sum(len(r[0]) for r in ROWS)+2==len(CAST)+3,'a customer is missing'
    people={}
    for row,py,y,x0 in ROWS:
        for j,n in enumerate(row):
            px=x0+j*61
            people[n]=(px,py,y,-6 if px>600 else 6 if px<420 else 0,'Idle',1)
    people.update(Ayu=(72,212,-2.0,12,'Idle',1),Bagus=(226,212,-2.0,-12,'Idle',1))
    heads(people)
    wood_=toon('x-step','#b9713a')
    for row,py,y,_ in ROWS[:3]:
        z=min(D[n].location.z for n in row)
        if z>.02: box('step',(at(820,py,y).x-at(290,py,y).x,.34,z),((at(290,py,y).x+at(820,py,y).x)/2,y+.02,z/2),wood_,.02)
    # the wedding photo, held between them: a piece of the picture of scene 3
    y=-2.3; k=unit(y); c=at(149,322,y)
    f=box('frame',(118*k,.02,104*k),c+Vector((0,.012,0)),toon('gold','#f5c542'),.008); outline(f,.004)
    m,uv=photo_mat(APP+'story/scene-wedding-1.webp',.015,.04,.375,.415); plane(106*k,92*k,c+Vector((0,-.002,0)),m,uv)
    # their hands at its sides
    for q,n in((-1,'skin-x-Ayu-b'),(1,'skin-x-Bagus-b')): ball('hand',(10*k,8*k,12*k),c+Vector((q*58*k,-.02,-12*k)),skin(n,'#edb98f' if q<0 else '#c4854f'),seg=14)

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

DEST=GAME; SCALE=float(os.environ.get('SCALE',1.5)); extra_=[]
for k,make in enumerate((bus,photos,everyone,gift,repaired),1):
    if os.environ.get('ONLY_SCENE') not in(None,str(k)): continue
    got=make()
    shot(OUT+'ending-%d.png'%k,W,ALL,SCALE)
    if got:     # the second Oyen of the bus
        for o in got[1]: D.remove(o)
    if k==5: CALC.scale=(1,)*3
    if DEST: webp(OUT+'ending-%d.png'%k,DEST+'ending-%d.webp'%k,62,'crop=iw:%d:0:%d'%(round(500*SCALE),round(300*SCALE)))

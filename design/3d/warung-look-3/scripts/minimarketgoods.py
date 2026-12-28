# The pictures of the page for World 4, with the village shader and light on a see-through ground, and the textures
# with words and numbers (scripts/tex/mini-*.png), which the place needs too: run this before minimarketexport.py.
#   $B -b --factory-startup -P scripts/minimarketgoods.py -- ../../../apps/web/src/world/basket/pictures
# It fails if a picture is over 14 KB, or all of them over 120 KB.
import bpy,os,sys
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
OUT=os.path.abspath(sys.argv[sys.argv.index('--')+1])+'/'; os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_homefile(use_empty=True)
exec(open(HERE+'kit3.py').read())
s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
for n in w.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'; s.render.film_transparent=True
sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
FONT=bpy.data.fonts.load(HERE+'../../../fonts/grandstander-latin-wght-normal.woff2')
cam=bpy.data.objects.new('Flat',bpy.data.cameras.new('Flat')); s.collection.objects.link(cam); cam.data.type='ORTHO'; s.camera=cam
def shoot(path,w,h,scale,at,tilt=0.,fmt='WEBP'):
    "an ortho picture that looks along +y, `tilt` degrees down. `scale` is the width or height in units, the larger"
    a=radians(tilt); cam.location=Vector(at)+Vector((0,-cos(a),sin(a)))*5; cam.rotation_euler=(radians(90)-a,0,0); cam.data.ortho_scale=scale
    r=s.render; r.resolution_x=w; r.resolution_y=h; r.filepath=path; r.image_settings.file_format=fmt; r.image_settings.color_mode='RGBA'; r.image_settings.quality=82; s.eevee.taa_render_samples=16; bpy.ops.render.render(write_still=True)
# ---- the textures: flat colors and words, in pixels from the top left ----
def poly(col,pts,y,hexc):
    o=obj('f',([(x,y,-z) for x,z in pts],[],[tuple(range(len(pts)))]),flat('f'+hexc,hexc),smooth=False); return o
def rrect(x0,y0,x1,y1,r,n=6):
    o=[]
    for cx,cy,a in((x1-r,y0+r,-90),(x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180)):
        o+=[(cx+cos(radians(a+90*i/n))*r,cy+sin(radians(a+90*i/n))*r) for i in range(n+1)]
    return o
def words(text,x,y,size,hexc,d,bold=.022):
    c=bpy.data.curves.new('t','FONT'); c.body=text; c.font=FONT; c.size=size; c.align_x='CENTER'; c.align_y='CENTER'; c.space_line=.9
    c.materials.append(flat('f'+hexc,hexc)); o=bpy.data.objects.new('t',c); coll(CUR[0]).objects.link(o); o.location=(x,d,-y); o.rotation_euler=(radians(90),0,0)
    # bold with copies on a ring: the curve's own `offset` throws spikes where the font's outlines overlap
    for i in range(24):
        k=o.copy(); coll(CUR[0]).objects.link(k); k.parent=o; k.location=(size*bold*cos(2*pi*i/24),size*bold*sin(2*pi*i/24),0); k.rotation_euler=(0,0,0)
    return o
def texture(name,w,h,draw):
    into('tex'); draw(w,h); shoot(HERE+'tex/'+name+'.png',w,h,max(w,h),(w/2,0,-h/2),fmt='PNG'); wipe('tex')
def money(value,color,dark):
    def draw(w,h):
        poly('b',[(0,0),(w,0),(w,h),(0,h)],0,color); poly('i',rrect(16,16,w-16,h-16,18),-.01,'#fff8e8'); poly('c',rrect(26,26,w-26,h-26,12),-.02,color)
        poly('o',[(w/2+cos(2*pi*i/40)*150,h/2+sin(2*pi*i/40)*108) for i in range(40)],-.03,'#fff8e8'); words(value,w/2,h/2,160,dark,-.04)
    return draw
def word(text,color,back,room):
    "as large as fits in `room` of the width. A label on a bottle turns away at its sides, so it has less"
    def draw(w,h):
        poly('b',[(0,0),(w,0),(w,h),(0,h)],0,back); o=words(text,w/2,h/2,h*.95,color,-.01,.045); bpy.context.view_layer.update(); o.scale=(min(1,w*room/o.dimensions.x),)*3
    return draw
def libur(w,h):
    poly('b',[(0,0),(w,0),(w,h),(0,h)],0,'#fff6e2'); poly('r',rrect(18,18,w-18,h-18,30),-.01,'#7d4fb3'); poly('i',rrect(32,32,w-32,h-32,20),-.02,'#fff6e2')
    words('Besok\nlibur!',w/2,h/2,126,'#5a2f8a',-.03,.03)
texture('mini-uang50',512,288,money('50','#5f9fe0','#1d4f8f')); texture('mini-uang100',512,288,money('100','#ee8a86','#a8243f'))
texture('mini-libur',512,320,libur)
WORDS=dict(susu=('Susu','#2d63b8','#ffffff'),biskuit=('Biskuit','#ffffff','#b8551a'),tisu=('Tisu','#12363a','#82cde6'),sampo=('Sampo','#7a3fa8','#ffffff'),deterjen=('Cuci','#12363a','#ffd45a'),minyak=('Minyak','#b3231d','#fff8e4'),beras=('Beras','#ffffff','#d3322b'))
for k,(t,c,b) in WORDS.items(): texture('mini-w-'+k,256,128,word(t,c,b,dict(sampo=.7,minyak=.66).get(k,.88)))
# ---- the goods: 1 unit is 100 of the 78 x 80 box of the 2D drawings ----
def mat(name,c,**k): k.setdefault('ao',.35); return toon(name,c,**k)
def worded(kind):
    def f(n):
        t=img(n,'mini-w-'+kind+'.png',n.add('ShaderNodeTexCoord').outputs['UV'],'EXTEND'); return t.outputs[0]
    return toon('w-'+kind,f,shade=srgb('#c9c0e0'),rim=0,ao=0)
def label(kind,x0,x1,z0,z1,y):
    o=obj('lab',([(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],[],[(0,1,2,3)]),worded(kind),smooth=False)
    l=o.data.uv_layers.new(name='uv')
    for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]): l.data[i].uv=q
    return o
def round_label(kind,r,z0,z1,arc=1.15):
    o=lathe('lab',[(z0,r,r),(z1,r,r)],worded(kind),seg=24,arc=(-arc,arc))
    l=o.data.uv_layers.new(name='uv')
    for p in o.data.polygons:
        for k in p.loop_indices: j,i=o.data.loops[k].vertex_index%25,o.data.loops[k].vertex_index//25; l.data[k].uv=(j/24,i)
def block(name,x0,x1,y0,y1,z0,z1,m,r=.02,par=None): return box(name,(x1-x0,y1-y0,z1-z0),((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),m,r,parent=par)
def apel():
    red=mat('apple','#e8403a',gloss=.8,shade=srgb('#a06aa8'))
    ball('a',(.32,.28,.30),(0,0,.29),red,seg=40,shape=lambda c:(c[0]*(1+.06*c[2]),c[1],c[2]-(.34*max(0,1-math.hypot(c[0],c[1])*2.2) if c[2]>0 else -.14*max(0,1-math.hypot(c[0],c[1])*2.6))))
    tube('st',[(0,0,.46),(.005,0,.60),(.06,0,.70)],[.03,.024,.028],mat('stem','#7a4a2c'),seg=8,n=6)
    lock_('leaf',[(.02,-.02,.58),(.11,-.04,.69),(.21,-.04,.70),(.30,-.02,.64)],.085,mat('leaf','#55a83c',gloss=.3))
def lock_(name,pts,w,m): return tube(name,pts,[w*.2,w,w*.8,.004],m,seg=10,n=10,flatten=.2,up=(0,1,0))
def susu():
    white=mat('milk','#f7f6fb',shade=srgb('#b7b2d8')); blue=mat('milk-blue','#2f6fd0',gloss=.3); x,y,h=.235,.15,.52
    block('b',-x,x,-y,y,0,h,white,.012)
    for sign in(-1,1): obj('r',([(-x,sign*y,h),(x,sign*y,h),(x,0,.70),(-x,0,.70)],[],[(0,1,2,3)]),mat('milk-top','#fff1d8',shade=srgb('#c9b0c0')),smooth=False)
    for e in(-x,x): obj('g',([(e,-y,h),(e,y,h),(e,0,.70)],[],[(0,1,2)]),white,smooth=False)
    block('rg',-x,x,-.025,.025,.69,.765,blue,.01)
    vs=[(-x,-y-.014,0),(x,-y-.014,0)]+[(x-2*x*i/16,-y-.014,.18+.035*sin(i/16*3*pi)) for i in range(17)]
    obj('wave',(vs,[],[tuple(range(len(vs)))]),blue,smooth=False)
    label('susu',-x+.015,x-.015,.25,.48,-y-.016)
    for cx,cz,r in((-.09,.085,.042),(.06,.06,.028)): ball('dot',(r,.01,r),(cx,-y-.02,cz),white,seg=14)
def biskuit():
    orange=mat('biscuit-pack','#f08c2e',gloss=.45); dark=mat('biscuit-pack-d','#c8641a'); x,y=.31,.11
    block('b',-x,x,-y,y,0,.56,orange,.07)
    for sign in(-1,1):
        pts=[(sign*(x-.01),.02,.04),(sign*.385,.02,.0),(sign*.355,.02,.14),(sign*.385,.02,.28),(sign*.355,.02,.42),(sign*.385,.02,.56),(sign*(x-.01),.02,.52)]
        obj('crimp',(pts,[],[tuple(range(len(pts)))]),dark,smooth=False)
    crust=mat('crust','#e9b561',gloss=.2); choco=mat('choco','#5a321f')
    lathe('cookie',[(0,.19,.19),(.035,.185,.185),(.055,.155,.155),(.062,0,0)],crust,(0,-y,.205),seg=32,rot=(radians(90),0,0),cap=False)
    for cx,cz in((-.08,.04),(.055,.075),(-.02,-.04),(.09,-.035),(-.055,-.11),(.04,-.10)): ball('chip',(.03,.02,.028),(cx,-y-.06,.205+cz),choco,seg=10)
    label('biskuit',-.29,.29,.385,.555,-y-.004)
def tisu():
    side=mat('tissue-box','#77c9e4',gloss=.25); top=mat('tissue-top','#c3ecf2'); x,y,h=.34,.17,.34
    block('b',-x,x,-y,y,0,h,side,.035); block('t',-x+.03,x-.03,-y+.025,y-.025,h-.012,h+.006,top,.004)
    ball('slot',(.19,.085,.012),(0,0,h+.006),mat('tissue-slot','#3f7f9c'),seg=24)
    paper=mat('tissue','#ffffff',shade=srgb('#b4c4ea'),ao=.1)
    pts=[(-.14,h),(-.17,.50),(-.09,.47),(-.05,.70),(.03,.57),(.11,.74),(.13,.55),(.19,.52),(.14,h)]
    o=obj('tis',([(a,(-.02 if i%2 else .02),b) for i,(a,b) in enumerate(pts)]+[(0,-.05,h+.05)],[],[(i,i+1,9) for i in range(8)]+[(8,0,9)]),paper,smooth=False)
    label('tisu',-.2,.2,.07,.27,-y-.004)
def sampo():
    lilac=mat('shampoo','#c9a2ec',gloss=.8,shade=srgb('#8f7ac0')); pink=mat('pump','#e8508c',gloss=.5)
    lathe('b',[(0,.20,.14),(.03,.235,.16),(.20,.215,.15),(.36,.245,.165),(.45,.21,.14),(.50,.09,.08),(.53,.085,.075)],lilac,seg=32,cap=True)
    round_label('sampo',.249,.17,.37,1.05)
    for o in coll(CUR[0]).objects:
        if o.name.startswith('lab'): o.scale=(1,.69,1)
    lathe('c',[(.52,.10,.10),(.59,.10,.10),(.60,.08,.08)],pink,seg=24,cap=True)
    tube('n',[(0,0,.59),(0,0,.69)],.03,mat('pump-neck','#f6b8d0'),seg=12,n=1)
    block('h',-.055,.075,-.06,.06,.675,.755,pink,.025); tube('sp',[(-.04,0,.725),(-.17,0,.725),(-.205,0,.685)],[.032,.026,.022],pink,seg=10,n=8)
def deterjen():
    green=mat('soap-jug','#2fa862',gloss=.6,shade=srgb('#5f6aa0')); dk=mat('soap-jug-d','#17804a',gloss=.4)
    block('b',-.32,.30,-.15,.15,0,.52,green,.09); block('sh',-.32,-.02,-.13,.13,.44,.60,green,.075)
    lathe('neck',[(.58,.075,.075),(.63,.07,.07)],green,(-.17,0,0),seg=20,cap=True); lathe('cap',[(.62,.11,.11),(.73,.10,.10),(.745,.075,.075)],mat('soap-cap','#ffd45a',gloss=.6),(-.17,0,0),seg=20,cap=True)
    tube('handle',[(.02,0,.50),(.05,0,.66),(.17,0,.69),(.27,0,.63),(.27,0,.46)],.05,dk,seg=12,n=16)
    ball('o',(.2,.02,.19),(-.01,-.15,.255),mat('soap-sun','#ffd45a',ao=0),seg=32); label('deterjen',-.19,.17,.165,.345,-.175)
    for bx,bz,r in((-.23,.43,.042),(-.15,.475,.026),(.21,.10,.03)): ball('bub',(r,.012,r),(bx,-.158,bz),mat('bubble','#e8fbff',rim=.6),seg=14)
def minyak():
    oil=mat('oil','#ffc21f',gloss=.9,rim=.45,shade=srgb('#c48a80')); red=mat('oil-cap','#d8322b',gloss=.5)
    lathe('b',[(0,.15,.13),(.03,.175,.15),(.38,.175,.15),(.48,.13,.11),(.58,.058,.055),(.67,.058,.055)],oil,seg=32,cap=True)
    lathe('ring',[(.645,.075,.072),(.665,.075,.072)],oil,seg=20,cap=True); lathe('c',[(.665,.082,.08),(.765,.082,.08),(.775,.06,.058)],red,seg=20,cap=True)
    for z in(.12,.375): lathe('band',[(z,.178,.153),(z+.022,.178,.153)],red,seg=32)
    round_label('minyak',.182,.14,.37,1.25)
    for o in coll(CUR[0]).objects:
        if o.name.startswith('lab'): o.scale=(1,.86,1)
    ball('shine',(.014,.01,.07),(-.11,-.118,.46),mat('shine','#fff6cc',ao=0),seg=10,rot=(0,radians(20),0))
def beras():
    sack=mat('sack','#f4e3bd',shade=srgb('#b9a0b8'))
    lathe('b',[(0,.25,.14),(.04,.31,.18),(.22,.33,.19),(.42,.29,.165),(.52,.23,.12),(.57,.13,.07),(.60,.135,.072),(.70,.21,.09),(.71,.0,.0)],sack,seg=32,fold=lambda t,k:1+(.07*sin(9*t) if k>.6 else .012*sin(5*t+k*20)),cap=False)
    tube('tie',[(cos(2*pi*i/20)*.142,sin(2*pi*i/20)*.079,.582) for i in range(21)],.024,mat('tie','#c8322b'),seg=8,n=20)
    lathe('band',[(.14,.326,.19),(.20,.336,.196),(.38,.306,.176)],mat('rice-band','#d3322b'),seg=32)
    round_label('beras',.342,.16,.37,.72)
    for o in coll(CUR[0]).objects:
        if o.name.startswith('lab'): o.scale=(1,.585,1)
def lines(w=.011):
    for o in list(coll('g').objects):
        if o.type=='MESH' and not o.name.startswith(('lab','wave','dot','chip','r','g','crimp','tis','shine','bub','f')): outline(o,w)
def picture(name,w,h,scale,at,tilt=0.): shoot(OUT+name+'.webp',w,h,scale,at,tilt); wipe('g')
for f in(apel,susu,biskuit,tisu,sampo,deterjen,minyak,beras):
    into('g'); f()
    # turned a little, so that a box shows its side
    turn={'susu':-20,'biskuit':-9,'tisu':-17,'deterjen':-10,'beras':-6}.get(f.__name__,0)
    pivot=bpy.data.objects.new('pivot',None); coll('g').objects.link(pivot)
    for o in list(coll('g').objects):
        if o!=pivot and not o.parent: o.parent=pivot
    pivot.rotation_euler=(0,0,radians(-turn)); lines(); picture(f.__name__,320,328,.85,(0,0,.36),12)
# ---- the scanner: the numbers are units of scannerBody, 54 x 92, from the top left ----
def slab(x0,y0,x1,y1,r,depth,m,front,name='s'):
    "a rounded plate, seen from the front, its face at y=front"
    pts=rrect(x0,y0,x1,y1,r); n=len(pts); vs=[((x-27)/100,front,(92-y)/100) for x,y in pts]+[((x-27)/100,front+depth,(92-y)/100) for x,y in pts]
    fs=[tuple(range(n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]; o=obj(name,(vs,[],fs),m,smooth=False); return bevel(o,.012,3)
def scanner(state):
    grey=mat('scan-grey','#cfd8dc',gloss=.45); dk=mat('scan-grey-d','#9fb0b8'); ink=mat('scan-ink','#12363a',gloss=.4)
    ball('shadow',(.27,.06,.02),(0,0,.02),mat('scan-foot','#52606c'),seg=32)
    slab(20,30,36,62,2,.08,dk,-.02); slab(4,54,50,89,8,.14,grey,-.08); slab(9,60,36,81,4,.04,ink,-.11)
    face=lambda name,c:toon(name,c,shade=(1,1,1,1),rim=0,ao=0)
    on=state=='right'; slab(12,63,33,78,2,.02,face('lamp'+state,'#2f9e5b' if on else '#d3322b'),-.125)
    slab(14,69.6,31,71.6,.9,.01,face('lamp-line','#e9fff2'),-.132)
    slab(0,0,54,36,9,.10,ink,-.06); slab(5,5,49,31,4,.02,face('screen'+state,dict(idle='#bfede6',right='#cdefd8',none='#ffe9a6')[state]),-.075)
for state in('idle','right','none'): into('g'); scanner(state); picture('scanner-'+state,270,460,.92,(0,0,.46))
# ---- the belt, 470 x 52 of conveyorBelt: cut it off at the left ----
def plate(x0,y0,x1,y1,r,hexc,front,m=None):
    pts=rrect(x0,y0,x1,y1,r); vs=[(x/100,front,(52-y)/100) for x,y in pts]; return obj('s',(vs,[],[tuple(range(len(pts)))]),m or flat('f'+hexc,hexc),smooth=False)
def belt():
    W=470
    plate(-20,2,W-1,42,10,'#35444f',0)
    for x in range(12,W,26): obj('seam',([(a/100,-.005,(52-b)/100) for a,b in((x,4),(x+2.6,4),(x-5.4,40),(x-8,40))],[],[(0,1,2,3)]),flat('seam','#4b5d6c'),smooth=False)
    plate(-20,2.5,W-10,5,1.2,'#647888',-.01)
    box('rail',((W+20)/100,.08,.10),((W-20)/200,-.02,.07),mat('scan-grey','#cfd8dc',gloss=.45),.035)
    for x in range(30,W,62): ball('bolt',(.018,.012,.018),(x/100,-.065,.07),mat('scan-grey-d','#9fb0b8'),seg=10)
into('g'); belt(); picture('belt',2350,260,4.7,(2.35,0,.26))
# ---- the wrap of a bundle: a plain rounded film, for border-image with a slice of 32 ----
def wrap(W=192,H=128,r=28):
    yy,xx=np.mgrid[0:H,0:W]+.5; qx=np.abs(xx-W/2)-(W/2-1-r); qy=np.abs(yy-H/2)-(H/2-1-r); d=np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
    inside=np.clip(.5-d,0,1); edge=np.clip(2.5-np.abs(d+3),0,1)
    a=inside*.26+edge*.5; top=np.clip((26-yy)/18,0,1)*inside*.2; p=np.ones((H,W,4),'f4'); p[...,0]=.96; p[...,1]=.99; p[...,3]=np.clip(a+top,0,1)
    i=bpy.data.images.new('wrap',W,H,alpha=True); i.pixels.foreach_set(p[::-1].ravel()); i.file_format='WEBP'; i.filepath_raw=OUT+'wrap.webp'; i.save(quality=90)
wrap()
sizes={f:os.path.getsize(OUT+f) for f in sorted(os.listdir(OUT)) if f.endswith('.webp')}
for f,n in sizes.items(): print('PICTURE',f,n)
print('TOTAL',sum(sizes.values()))
assert max(sizes.values())<=24*1024 and sum(sizes.values())<=200*1024,'too large'

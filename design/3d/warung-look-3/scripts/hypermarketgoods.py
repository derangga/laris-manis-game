# The pictures of the page for the eight goods of World 5, with the village shader and light on a see-through
# ground. From this folder's parent:
#   $B -b --factory-startup -P scripts/hypermarketgoods.py -- ../../../apps/web/src/world/deal/pictures
# It fails if a picture is over 14 KB, or all eight over 80 KB, or a maker has too many triangles.
# The room of World 5 takes its fan and rice cooker from here: exec() this file after kit3.py, and call kipas3()
# and penanak3(). Then nothing is rendered.
import bpy,bmesh,os,sys
from math import sin,cos,pi,radians,hypot
from mathutils import Vector
def _hy(name,hexc,**k): k.setdefault('ao',.35); return toon('hy-'+name,hexc,**k)
def kipas3(loc,turn=0,par=None):
    "the electric fan, 0.62 m high, its foot at loc, facing -y. Returns [its empty, *its meshes]"
    e=empty('kipas',loc,turn); e.parent=par
    teal=_hy('fan','#1fb3ad',gloss=.5); deep=_hy('fan-deep','#0f7c7a',gloss=.3); blade=_hy('fan-blade','#7fb2cc',gloss=.6); back=_hy('fan-back','#eefafa')
    hz,R=.40,.205
    o=[lathe('foot',[(0,.17,.13),(.03,.17,.13),(.065,.12,.095),(.08,.045,.045)],deep,seg=20,parent=e,cap=True)]
    o+=[ball('knob',.022,(x,-.108,.045),_hy(n,c,gloss=.5),parent=e,seg=8) for x,n,c in((-.06,'red','#d3322b'),(.06,'yellow','#ffd84a'))]
    o.append(tube('neck',[(0,.035,.07),(0,.035,hz-.1)],.034,_hy('fan-neck','#9fb0b8'),parent=e,seg=8,n=1))
    o.append(lathe('motor',[(hz-.09,.05,.04,.075),(hz,.085,.06,.075),(hz+.09,.05,.04,.075)],deep,seg=12,parent=e,cap=True))
    disc=lambda name,r,y,m,seg=24: obj(name,([(r*cos(2*pi*i/seg),y,hz+r*sin(2*pi*i/seg)) for i in range(seg)],[],[tuple(range(seg))]),m,parent=e,smooth=False)
    o.append(disc('back',R,.02,back))
    for k in range(3):      # three blades, wide at the end
        a=radians(90+120*k); p=[(.02,-.5),(.09,-.62),(.165,-.38),(.172,.0),(.14,.3),(.07,.42),(.02,.5)]
        o.append(obj('blade',([(r*cos(a+t),-.015,hz+r*sin(a+t)) for r,t in p],[],[tuple(range(len(p)))]),blade,parent=e,smooth=False))
    ring=lambda r,w,y,m,n: tube('ring',[(r*cos(2*pi*i/n),y,hz+r*sin(2*pi*i/n)) for i in range(n+1)],w,m,parent=e,seg=6,n=n,cap=False)
    o.append(ring(R,.022,-.02,teal,28))
    o.append(ring(R*.6,.005,-.045,deep,18))
    for k in range(8):
        a=2*pi*(k+.5)/8
        o.append(box('spoke',(R,.008,.009),(cos(a)*R/2,-.046,hz+sin(a)*R/2),deep,0,rot=(0,-a,0),parent=e)); o[-1].modifiers.clear()
    o.append(ball('hub',(.05,.03,.05),(0,-.048,hz),teal,parent=e,seg=12))
    return [e]+o
def penanak3(loc,turn=0,par=None):
    "the rice cooker, 0.42 m wide and 0.43 m high, its bottom at loc, facing -y. Returns [its empty, *its meshes]"
    e=empty('penanak',loc,turn); e.parent=par
    white=_hy('cooker','#f7f6fb',shade=srgb('#b7b2d8'),gloss=.3); lid=_hy('cooker-lid','#cfd8dc',gloss=.6); grey=_hy('cooker-grey','#9fb0b8')
    ink=_hy('cooker-ink','#12363a',gloss=.4); orange=_hy('cooker-band','#f28c28')
    o=[lathe('body',[(0,.15,.13),(.012,.17,.15),(.05,.188,.166),(.235,.19,.168)],white,seg=24,parent=e,cap=True),
       lathe('band',[(.228,.197,.175),(.258,.197,.175)],orange,seg=24,parent=e),
       lathe('lid',[(.255,.19,.168),(.305,.176,.155),(.345,.135,.12),(.37,.07,.062),(.375,0,0)],lid,seg=24,parent=e),
       tube('handle',[(-.085,0,.35),(-.068,0,.41),(0,0,.428),(.068,0,.41),(.085,0,.35)],.022,ink,parent=e,seg=6,n=10)]
    for s in(-1,1): o.append(box('ear',(.04,.07,.085),(s*.19,0,.17),grey,0,parent=e)); o[-1].modifiers.clear()
    o.append(box('panel',(.17,.04,.13),(0,-.163,.12),ink,.018,parent=e)); o[-1].modifiers['b'].segments=2
    quad=lambda name,x,z,w,h,y,m: obj(name,([(x-w,y,z-h),(x+w,y,z-h),(x+w,y,z+h),(x-w,y,z+h)],[],[(0,1,2,3)]),m,parent=e,smooth=False)
    o.append(quad('screen',0,.147,.058,.022,-.1845,_hy('cooker-screen','#cdefd8',ao=0)))
    o+=[ball('button',(.019,.012,.019),(x,-.183,.087),_hy(n,c,gloss=.5),parent=e,seg=8) for x,n,c in((-.035,'red','#d3322b'),(.035,'yellow','#ffd84a'))]
    return [e]+o
def triangles(objects):
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); n=0
    for o in objects:
        if o.type=='MESH': m=o.evaluated_get(dg).to_mesh(); m.calc_loop_triangles(); n+=len(m.loop_triangles)
    return n

# ---- the pictures: only when Blender runs this file itself ----
if '-P' in sys.argv and os.path.basename(sys.argv[sys.argv.index('-P')+1])=='hypermarketgoods.py':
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
    # the same picture as minimarketgoods.py: 320 x 328, 0.85 units high, seen 12 degrees from above
    a=radians(12); cam.location=Vector((0,0,.36))+Vector((0,-cos(a),sin(a)))*5; cam.rotation_euler=(radians(90)-a,0,0); cam.data.ortho_scale=.85
    r=s.render; r.resolution_x,r.resolution_y=320,328; r.image_settings.file_format='WEBP'; r.image_settings.color_mode='RGBA'; r.image_settings.quality=82; s.eevee.taa_render_samples=16
    def mat(name,c,**k): return _hy(name,c,**k)
    def path(d,n=8):
        "the points of a path of design/bundle.js (M L H V C Z), in units: the 78 x 80 box stands on z=0"
        t=d.replace('Z',' ')
        for c in 'MLHVC': t=t.replace(c,' '+c+' ')
        t=t.split(); out=[]; i=0; cmd=''; x=y=0.
        while i<len(t):
            if t[i] in 'MLHVC': cmd=t[i]; i+=1
            if cmd=='H': x=float(t[i]); i+=1; out.append((x,y))
            elif cmd=='V': y=float(t[i]); i+=1; out.append((x,y))
            elif cmd in 'ML': x,y=float(t[i]),float(t[i+1]); i+=2; out.append((x,y))
            else:
                p=[(x,y)]+[(float(t[i+k]),float(t[i+k+1])) for k in(0,2,4)]; i+=6
                for k in range(1,n+1):
                    u=k/n; b=((1-u)**3,3*u*(1-u)**2,3*u*u*(1-u),u**3); out.append(tuple(sum(b[j]*p[j][q] for j in range(4)) for q in(0,1)))
                x,y=p[3]
        if hypot(out[0][0]-out[-1][0],out[0][1]-out[-1][1])<.01: out.pop()
        return [((a-39)/100,(77-b)/100) for a,b in out]
    def slab(d,m,y,depth,round_=.02,name='s'):
        "the shape of a path, `depth` thick around y, with soft edges"
        bm=bmesh.new(); p=path(d) if isinstance(d,str) else d
        front=bm.faces.new([bm.verts.new((x,y-depth/2,z)) for x,z in p]); ext=bmesh.ops.extrude_face_region(bm,geom=[front])
        bmesh.ops.translate(bm,vec=(0,depth,0),verts=[v for v in ext['geom'] if isinstance(v,bmesh.types.BMVert)])
        o=obj(name,bm,m,smooth=False)
        if round_: bevel(o,round_,3)
        return o
    def paint(d,hexc,y):
        "a flat mark on a front: no line around it, no shade on it"
        p=path(d) if isinstance(d,str) else d
        return obj('flat',([(x,y,z) for x,z in p],[],[tuple(range(len(p)))]),mat('p'+hexc,hexc,rim=0,ao=0),smooth=False)
    def stroke(d,r,m,y,name='t',n=24):
        p=path(d,12); return tube(name,[(x,y,z) for x,z in p],r,m,seg=12,n=n)
    def kauskaki():
        sock=mat('sock','#86b7f0'); dark='#2a62b8'
        for dx,dz,y in((.02,0,.06),(.22,-.03,-.06)):
            moved=lambda d:[(x+dx,z+dz) for x,z in path(d)]
            slab(moved('M10 6H38V40C38 46 42 50 48 54C56 60 52 74 40 74C26 74 10 62 10 46Z'),sock,y,.09,.028)
            f=y-.047
            paint(moved('M11.500 8H36.500V18H11.500Z'),dark,f)
            paint(moved('M11.500 24H36.500V31H11.500Z'),'#ffffff',f)
            paint(moved('M11 45C17 46 21 52 22 59C23 64 25 68 28 71C19 68 12 58 11 45Z'),dark,f)
            paint(moved('M50 57C53 62 52 68 48 70C43 68 41 64 41 60C43 56 46 55 50 57Z'),dark,f)
        # the paper band of a pair: it makes the two socks one thing to count
        slab('M11 37H61V46H11Z',mat('sock-band','#f28c28'),-.118,.03,.012)
    def buku():
        slab('M14 11H65V77H14Z',mat('pages','#ffffff'),.045,.09,.012)
        for k in range(3): paint('M18 %sH63V%sH18Z'%(74.6-k*1.9,75.3-k*1.9),'#9fb0b8',-.004)
        slab('M10 6H61V72H10Z',mat('book','#2f9e5b',gloss=.25),-.025,.075,.02)
        slab('M10 6H21V72H10Z',mat('spine','#1d5c3a',gloss=.25),-.033,.076,.016)
        for Y in(16,32,48,62): ball('flat-ring',(.028,.012,.014),(-.29,-.075,(77-Y)/100),mat('ring','#dbe3e6',gloss=.8),seg=12)
        paint('M26 16H56V39H26Z','#fff4dc',-.0635)
        c=bpy.data.curves.new('t','FONT'); c.body='Buku'; c.font=FONT; c.size=.128; c.align_x='CENTER'; c.align_y='CENTER'
        c.materials.append(flat('fbuku','#12363a'))
        for i in range(12):     # bold with copies on a ring, as minimarketgoods.py does
            o=bpy.data.objects.new('flat-word',c); coll(CUR[0]).objects.link(o); o.location=(.02+.004*cos(2*pi*i/12),-.066,.495+.004*sin(2*pi*i/12)); o.rotation_euler=(radians(90),0,0)
        for Y,x1 in((50,56),(60,48)): paint('M28 %sH%sV%sH28Z'%(Y-2,x1,Y+2),'#b2e0bb',-.0635)
    def kaus():
        red=mat('shirt','#e2492f'); y=-.052
        slab('M26 10C30 18 48 18 52 10L74 20L68 40L58 37V76H20V37L10 40L4 20Z',red,0,.10,.025)
        paint('M60 39V74H51C55 60 56 48 54 36Z','#b8301e',y)
        for d in('M20 37L23 22','M58 37L55 22'): stroke(d,.006,mat('seam','#a02818'),y,'flat-seam')
        stroke('M27 11C31 22 47 22 51 11',.033,mat('collar','#fff4dc'),-.05)
        star=[(cos(radians(90+36*i))*(.155 if i%2==0 else .072),.325+sin(radians(90+36*i))*(.155 if i%2==0 else .072)) for i in range(10)]
        slab(star,mat('star','#ffd84a',shade=srgb('#e0b8a0')),-.062,.03,.006)
    def bola():
        # a truncated icosahedron, its faces bent onto the ball: twelve black pentagons with a seam round each face
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1)
        third=lambda a,b:(a.co*2+b.co)/3
        pent=[]
        for v in bm.verts:
            p=[third(v,e.other_vert(v)) for e in v.link_edges]; c=sum(p,Vector())/5; u=(p[0]-c).normalized(); t=v.co.normalized().cross(u)
            pent.append(sorted(p,key=lambda q:__import__('math').atan2((q-c).dot(t),(q-c).dot(u))))
        hexa=[]
        for f in bm.faces:
            p=[]
            for l in f.loops: a,b=l.vert,l.link_loop_next.vert; p+=[third(a,b),third(b,a)]
            hexa.append(p)
        bm.free()
        # turn one pentagon to the front, a corner up
        n=(sum(pent[0],Vector())/5).normalized(); q=n.rotation_difference(Vector((0,-1,.12)).normalized())
        top=q@pent[0][0]; q=Vector((0,-1,.12)).normalized().rotation_difference(Vector((0,-1,.12)).normalized())@q
        from mathutils import Quaternion
        f=q@n; d=(q@pent[0][0])-f*(q@pent[0][0]).dot(f); up=Vector((0,0,1))-f*f.z
        q=Quaternion(f,d.normalized().rotation_difference(up.normalized()).angle*(1 if d.cross(up).dot(f)>0 else -1))@q
        R=.335; C=Vector((0,0,R))
        def face(poly,m,N=6):
            c=sum(poly,Vector())/len(poly); vs=[];fs=[]
            for i,a in enumerate(poly):
                b=poly[(i+1)%len(poly)]; base=len(vs); idx={}
                for u in range(N+1):
                    for w_ in range(N+1-u):
                        idx[u,w_]=len(vs); vs.append(tuple(C+(q@(c+(a-c)*(u/N)+(b-c)*(w_/N))).normalized()*R))
                for u in range(N):
                    for w_ in range(N-u):
                        fs.append((idx[u,w_],idx[u+1,w_],idx[u,w_+1]))
                        if u+w_<N-1: fs.append((idx[u+1,w_],idx[u+1,w_+1],idx[u,w_+1]))
            obj('flat-face',(vs,[],fs),m)
        white=mat('ball','#ffffff',shade=srgb('#a9b4d8'),gloss=.4,ao=0); black=mat('ball-black','#173c42',shade=srgb('#7a6c90'),ao=0)
        for p in pent: face(p,black)
        for p in hexa:
            face(p,white)
            for i in range(6): tube('flat-seam',[tuple(C+(q@p[i].lerp(p[(i+1)%6],k/4)).normalized()*R) for k in range(5)],.0065,black,seg=6,n=4,cap=False)
        ball('hull',R*.995,tuple(C),white,seg=40)
    def payung():
        pink=mat('umb','#e9559a',gloss=.3); cream=mat('umb-cream','#fff4dc'); wood=mat('umb-handle','#a8744c',gloss=.4)
        R,zr,hh=.37,.37,.34
        for k in range(6):
            a0=radians(-30+60*k); vs=[];fs=[]; N,M=10,10
            for i in range(N+1):
                ph=pi/2*i/N
                for j in range(M+1):
                    u=j/M; th=a0+radians(60)*u
                    rr=R*sin(ph)*(1-.05*sin(pi*u)*(i/N)**4); z=zr+hh*cos(ph)+.07*sin(pi*u)*(i/N)**6
                    vs.append((sin(th)*rr,-cos(th)*rr,z))
            for i in range(N):
                for j in range(M): p=i*(M+1)+j; fs.append((p,p+M+1,p+M+2,p+1))
            obj('g',(vs,[],fs),cream if k%2==0 else pink)
        for k in range(6):
            th=radians(-30+60*k); tube('flat-rib',[(sin(th)*R*sin(pi/2*i/8)*1.004,-cos(th)*R*sin(pi/2*i/8)*1.004,zr+hh*cos(pi/2*i/8)+.002) for i in range(9)],.006,mat('umb-rib','#a82e6a'),seg=6,n=8)
        tube('h',[(0,0,.62),(0,0,.12),(.005,0,.045),(.06,0,.01),(.12,0,.04),(.13,0,.12)],.028,wood,seg=12,n=30)
        lathe('tip',[(zr+hh-.01,.026,.026),(zr+hh+.055,.02,.02),(zr+hh+.07,0,0)],wood,seg=12)
    def tas():
        blue=mat('bag','#2a62b8',gloss=.25); light=mat('bag-pocket','#5f92e0',gloss=.25); side=mat('bag-side','#214f96'); yellow=mat('bag-zip','#ffd84a',gloss=.4)
        stroke('M27 14C27 0 51 0 51 14',.032,mat('bag-strap','#1d4685'),0)
        for d in('M2 40C4 36 9 34 16 35V66C9 66 3 63 2 58Z','M76 40C74 36 69 34 62 35V66C69 66 75 63 76 58Z'): slab(d,side,.02,.12,.03)
        slab('M11 30C11 16 24 10 39 10C54 10 67 16 67 30V70C67 74 64 77 60 77H18C14 77 11 74 11 70Z',blue,0,.20,.06)
        slab('M18 45H60V68C60 71 57 74 54 74H24C21 74 18 71 18 68Z',light,-.11,.06,.022)
        stroke('M20 49H58',.012,yellow,-.142,'flat-zip',8)
        slab('M35 46H43V59H35Z',yellow,-.15,.02,.008)
        stroke('M19 33C28 25 50 25 59 33',.011,light,-.102,'flat-flap')
    def big(maker,k):
        def f():
            made=maker((0,0,0)); made[0].scale=(k,)*3
        return f
    TURN=dict(kauskaki=0,buku=15,kaus=0,bola=0,payung=0,tas=-10,kipas=-14,penanak=-12)
    # the line is a little thicker on the three that a child counts when they overlap
    LINE=dict(kauskaki=.017,buku=.017,kaus=.017,bola=.014,payung=.014,tas=.015,kipas=.011,penanak=.013)
    for name,f,limit in(('kauskaki',kauskaki,0),('buku',buku,0),('kaus',kaus,0),('bola',bola,0),('payung',payung,0),('tas',tas,0),('kipas',big(kipas3,1.2),1500),('penanak',big(penanak3,1.7),900)):
        into('g'); f()
        meshes=[o for o in coll('g').objects if o.type=='MESH']
        if limit:
            for o in meshes: o.data.calc_loop_triangles()
            n=triangles(meshes); print('TRIANGLES',name,n); assert n<=limit,'too many triangles'
        pivot=bpy.data.objects.new('pivot',None); coll('g').objects.link(pivot)
        for o in list(coll('g').objects):
            if o!=pivot and not o.parent: o.parent=pivot
        pivot.rotation_euler=(0,0,radians(TURN[name]))
        for o in meshes:
            if not o.name.startswith(('flat','blade','spoke','screen','button','back','ring','knob')) or o.name=='ring': outline(o,LINE[name]/(o.parent.scale.x if o.parent else 1))
        r.filepath=OUT+name+'.webp'; bpy.ops.render.render(write_still=True); wipe('g')
    sizes={n:os.path.getsize(OUT+n+'.webp') for n in TURN}
    for n,b in sizes.items(): print('PICTURE',n,b)
    print('TOTAL',sum(sizes.values()))
    assert max(sizes.values())<=24*1024 and sum(sizes.values())<=140*1024,'too large'

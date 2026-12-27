# Writes the game's model from ../../warung-look-3-light.blend. It changes nothing in the .blend.
#   $B -b --factory-startup ../warung-look-3-light.blend -P scripts/export3.py -- ../../../apps/web/src/world/village.glb
# packages/renderer/src/look3/model.ts reads it, and says there how the numbers are stored.
import bpy,sys,os,json,math,struct,gzip,random
import numpy as np
from math import sin,cos,pi
from mathutils import Vector,Quaternion,Matrix
from mathutils.bvhtree import BVHTree
OUT=os.path.abspath(sys.argv[sys.argv.index('--')+1]); C=bpy.data.objects; s=bpy.context.scene; s.frame_set(1)
L=512; TINT=np.array([.254,.166,.319])        # '#8a7199', what a corner is multiplied with
TMP=bpy.app.tempdir
OWN=globals().get('OWN')        # from ownkit.py: what a model has of its own, when it borrows the rest. People only, or a place only
def hexc(h): return tuple(int(h[i:i+2],16) for i in(1,3,5))
def lin(c): c=np.asarray(c,float)/255; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def enc(c): c=np.clip(np.asarray(c,float),0,1); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)*255
def y_up(v): return (v[0],v[2],-v[1])
def smooth(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# ---- the pictures: every one repeats, and what is see-through shows the color of the triangle ----
def pixels(name):
    i=bpy.data.images[name]; w,h=i.size; a=np.empty(w*h*4,'f4'); i.pixels.foreach_get(a); return a.reshape(h,w,4)      # row 0 is the bottom
def resize(a,w,h):
    "the mean of the pixels under each new one"
    def along(a,n):
        m=a.shape[0]; c=np.concatenate([np.zeros((1,)+a.shape[1:]),np.cumsum(a,0)]); e=np.linspace(0,m,n+1); lo=np.floor(e).astype(int).clip(0,m-1); f=(e-lo).reshape((-1,)+(1,)*(a.ndim-1)); at=c[lo]+a[lo]*f; return (at[1:]-at[:-1])*(n/m)
    p=a.astype(float).copy(); p[...,:3]*=p[...,3:]; p=along(p,h); p=along(p.swapaxes(0,1),w).swapaxes(0,1); p[...,:3]/=np.maximum(p[...,3:],1e-6); return p
def noise2(w,h,cx,cy,seed,octaves=3):
    "soft noise from 0 to 1 that repeats"
    R=np.random.RandomState(seed); o=np.zeros((h,w)); t=0
    for k in range(octaves):
        nx,ny=cx*2**k,cy*2**k; g=R.rand(ny,nx); x=np.arange(w)/w*nx; y=np.arange(h)/h*ny; x0=x.astype(int); y0=y.astype(int); fx=smooth(x-x0,0,1); fy=smooth(y-y0,0,1)[:,None]
        a=g[y0%ny][:,x0%nx]; b=g[y0%ny][:,(x0+1)%nx]; c=g[(y0+1)%ny][:,x0%nx]; d=g[(y0+1)%ny][:,(x0+1)%nx]; o+=((a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy)/2**k; t+=1/2**k
    return o/t
def clear(w=L,h=L): return np.zeros((h,w,4))
def paint(w,h,rgb,alpha): p=np.empty((h,w,4)); p[...,:3]=np.array(rgb)/255; p[...,3]=alpha; return p
ATLAS={'sign':(0,0,512,128),'mi':(0,128,192,192),'kopi':(192,128,128,128),'permen':(320,128,128,128),'sabun':(192,256,256,128),'kecap':(0,384,256,64),'teh':(256,384,256,64)}   # x, y from the bottom, size
# the sewn borders, one above the other in the picture 'cloth': y from the bottom, height. Each is tex/<name>.png, twice across
SEWN={'sew-apron':(0,128),'sew-ibu':(128,176),'sew-skirt':(304,112),'sew-nenek':(416,96)}
def sewn():
    p=clear()
    for n,(y,h) in SEWN.items(): p[y:y+h]=np.tile(resize(pixels(n+'.png'),L//2,h),(1,2,1))
    return p
HAIR={'hair-dark':(0,'#a9707f'),'hair-grey':(1,'#c9c6cf'),'hair-white':(2,'#ffffff')}
def atlas():
    p=clear()
    for n,(x,y,w,h) in ATLAS.items():
        a=pixels(n+'.png'); a=np.roll(a,-a.shape[1]//4,1) if n=='kecap' else a; p[y:y+h,x:x+w]=resize(a,w,h)
    # hair: the band of light by how far a strand faces up
    for n,(k,hi) in HAIR.items():
        nz=(np.arange(64)+.5)/64*2-1; v=nz[:,None]+.30*(.25+.5*noise2(160,64,6,1,k+3,2)); b=smooth(v,.57,.61)*(1-smooth(v,.75,.79)); p[448:512,k*160:k*160+160]=paint(160,64,hexc(hi),b*.62)
    return p
def bricks(c1,c2,mortar,seed):
    R=random.Random(seed); w=L; h=L; bw=L//4; bh=L//8; p=np.empty((h,w,4)); p[...,3]=1; p[...,:3]=np.array(hexc(mortar))/255; m=8
    for r in range(8):
        for b in range(4):
            t=R.random(); c=(np.array(hexc(c1))*(1-t)+np.array(hexc(c2))*t)/255; x=np.arange(b*bw+(bw//2 if r%2 else 0)+m//2,(b+1)*bw+(bw//2 if r%2 else 0)-m//2)%w; p[r*bh+m//2:(r+1)*bh-m//2][:,x,:3]=c
    k=smooth(noise2(w,h,5,5,seed,3),.45,.75)[...,None]*.35; p[...,:3]=p[...,:3]*(1-k)+np.array(hexc('#f0c79a'))/255*k; return p
def hue(p,h,sat,val):
    import colorsys
    q=p.copy(); f=q[...,:3].reshape(-1,3); u,inv=np.unique((f*255).round().astype(int),axis=0,return_inverse=True); o=[]
    for c in u: a,b,v=colorsys.rgb_to_hsv(*(c/255)); o.append(colorsys.hsv_to_rgb((a+h+.5)%1,min(1,b*sat),v*val))
    q[...,:3]=np.array(o)[inv.reshape(-1)].reshape(q[...,:3].shape); return q
def ground_far(): return resize(pixels('ground-far'),L,L)
LAYERS={}
def layer(n,p): LAYERS[n]=(len(LAYERS),p)
def village_layers():
    layer('atlas',atlas()); layer('kawung',resize(pixels('kawung.png'),L,L)); bt=resize(pixels('batik.png'),L,L); layer('batik',bt); layer('cloth',sewn()); layer('batik-blue',hue(bt,.08,.9,1))
    ch=np.zeros((L,L)); ch[:L//2,L//2:]=.36; ch[L//2:,:L//2]=.36; layer('woven',paint(L,L,hexc('#8a5010'),ch))
    layer('wood',paint(L,L,hexc('#ffe3a8'),.30*np.round(smooth(noise2(L,L,2,30,1,2),.3,.7)*10)/10)); layer('brick',bricks('#d98a5e','#c06f4c','#efd3ae',2)); layer('stonebrick',bricks('#cfc3c4','#b9adb8','#e9ddd0',4))
    tr=np.zeros((L,L)); yy=(np.arange(L)/L*4)%1; tr[:]=(smooth(yy,.7,.95))[:,None]; layer('trunk',paint(L,L,hexc('#9c6f4a'),tr)); layer('ground-far',ground_far()); layer('oyen',resize(pixels('oyen.png'),L,L))
    for n in('ibu','kid','bapak','nenek','tala'): layer('face-'+n,resize(pixels('face-'+n+'.png'),L,L))
(OWN['layers'] if OWN else village_layers)()
LABELS=OWN['labels'] if OWN else {n:('atlas',b) for n,b in ATLAS.items()}
CLEAR=(475/512,340/512)         # a see-through place in the atlas, for triangles without a picture
# ---- the looks: the numbers of each kind of material for the one shader ----
LOOKS=OWN['looks'] if OWN else []; MATS={}
def material(m):
    if m.name in MATS: return MATS[m.name]
    g=next((n for n in m.node_tree.nodes if n.type=='GROUP'),None); I={k.name:k for k in g.inputs}; v=lambda k:I[k].default_value
    look=[round(float(x),4) for x in(*((enc(v('Shade')[:3])/255)**2),v('Lit from'),v('Lit to'),v('Rim'),v('Gloss'))]
    if look not in LOOKS: LOOKS.append(look)
    col=None if I['Color'].is_linked else tuple(int(round(x)) for x in enc(v('Color')[:3])); r=MATS[m.name]=(LOOKS.index(look),col,v('Corners')); return r
R0=random.Random(1); CELL={}
def dye(m,o,me,vi,face,loop,uv,nrm):
    "color, picture and place in the picture of one corner"
    n=m.name.split('.')[0]; co=me.vertices[vi].co; col=material(m)[1]; at=lambda name,u,v:(LAYERS[name][0],u,v)
    if col and not n.startswith('l-'): return col,at('atlas',*CLEAR)
    if n.startswith('l-'):
        to,(x,y,w,h)=LABELS[n[2:]]; u,v=uv; u-=.25 if n=='l-kecap' else 0; return (255,255,255),at(to,(x+1.5+min(1,max(0,u))*(w-3))/L,(y+1.5+min(1,max(0,v))*(h-3))/L)
    if n.startswith('skin-'):
        k=n[5:]; base=dict(ibu='#d9a07a',tala='#d9a07a',kid='#d99a68',bapak='#c98a5c',nenek='#e0a679').get(k,'#d9a07a'); g=bpy.data.materials.get(n+'-b'); base=material(g)[1] if g else hexc(base)
        out=all(not(.02<me.uv_layers[0].data[l].uv[0]<.98 and .02<me.uv_layers[0].data[l].uv[1]<.98) for l in face.loop_indices); u,v=(.03,.03) if out else (min(.98,max(.02,uv[0])),min(.98,max(.02,uv[1]))); return base,at('face-'+k,u*.5,v*.5)
    if n.startswith('hair-'):
        k=HAIR[n][0]; f=(co.x*3.1+co.y*2.3+co.z)*1.5%2; f=2-f if f>1 else f; return dict(zip(HAIR,map(hexc,('#4b2c37','#8b8794','#e4e0e6'))))[n],at('atlas',(k*160+4+f*152)/L,(449.5+(nrm.z*.5+.5)*61)/L)
    if n=='fur': return hexc('#f7953a'),at('oyen',uv[0],uv[1])
    if n.startswith('batik'): return (255,255,255),at('batik-blue' if n=='batik-blue' else 'batik',*uv)
    if n in SEWN: y,h=SEWN[n]; return hexc(m['base']),at('cloth',uv[0]/2,(y+1.5+min(1,max(0,uv[1]))*(h-3))/L)
    if OWN and n in OWN['cloths']: return (255,255,255),at(*OWN['cloths'][n](*uv))
    if n=='kawung': return (255,255,255),at('kawung',*uv)
    if n=='woven': return hexc('#d9a35c'),at('woven',uv[0]*3,uv[1]*3)
    if n=='woven2': return hexc('#ecc68a'),at('woven',co.x*17,co.y*17)
    fn=face.normal; ax=max(range(3),key=lambda i:abs(fn[i]))
    if n.startswith('wood-'):
        a={'wood-top':('#f2b95c',0),'wood-dark':('#b9713a',0),'wood-up':('#b9713a',2),'wood-shelf':('#d8954f',0),'wood-door':('#8f5a38',2)}[n]; k=a[1]; rest=[i for i in range(3) if i!=k]; q=rest[0] if ax==rest[1] else rest[1]
        if ax==k: return hexc(a[0]),at('wood',co[rest[0]]*.9,co[rest[1]]*.9)
        h=(hash(o.name)%97)/97; return hexc(a[0]),at('wood',co[k]*.87+h,co[q]*1.0+co[ax]*.37+h)
    if n in('brick','stonebrick'): w=o.matrix_world@co; return (255,255,255),at(n,(w.x+w.y)/1.1273,w.z/1.0909)
    if n=='palm-trunk': return hexc('#c99a68'),at('trunk',.5,co.z*1.5)
    if n.startswith('tiles'):
        c1,c2=('#dc6b40','#c55633') if 'dc6b40' in n else ('#c96a4a','#b4553c'); M=[v.co for v in me.vertices]; key=(o.name,round(face.center.x*5-.5),round(face.center.y/.26)); t=CELL.setdefault(key,R0.random()); return tuple(int(round(a*(1-t)+b*t)) for a,b in zip(hexc(c1),hexc(c2))),at('atlas',*CLEAR)
    if n.startswith('leaves') or n=='grass':
        c1,c2=('#5f9c39','#b9dc62') if n=='grass' else n[6:13] and (n[6:13],n[13:20]); t=me.attributes['tone'].data[vi].value; return tuple(int(x) for x in enc(lin(hexc(c1))*(1-t)+lin(hexc(c2))*t)),at('atlas',*CLEAR)
    if n=='ground-near': return (255,255,255),(-1,*uv)
    if n=='ground-far': return (255,255,255),at('ground-far',*uv)
    raise SystemExit('no paint for '+m.name)
THIN=('leaves','grass','fl#','fl-mid','stem','frond','bleaf','flag')      # seen from both sides
# ---- shapes ----
dg=bpy.context.evaluated_depsgraph_get(); SUN=(C['Sun'].matrix_world.to_3x3()@Vector((0,0,1))).normalized()
def root(o):
    while o.parent: o=o.parent
    return o
MOVING=set(OWN['people']) if OWN else {'Ibu','Kid','Bapak','Tala','Nenek','Villager_1','Villager_2','Villager_3','Ibu_Basket'}
def baked(o,space=None):
    "the mesh with its modifiers, in the world or in `space`"
    e=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(e,preserve_all_data_layers=True,depsgraph=dg); M=(space.inverted() if space else Matrix())@o.matrix_world; return me,M
still=[o for o in C if o.type=='MESH' and root(o).name not in MOVING and o.name not in('sky','money','money2')]
goods=OWN['goods'] if OWN else {'SoySauce':'kecap','Noodles':'pack','Soap':'soap','Egg':'egg','Bag':'bag','Note':'note','Tray':'tray'}; GOOD={}
for k,v in goods.items(): GOOD[k]=next(o for o in bpy.data.collections['Goods'].objects if o.type=='EMPTY' and o.name.startswith(v))
s.frame_set(130)       # the goods lie on the counter
dg=bpy.context.evaluated_depsgraph_get(); isgood={o for o in still if root(o) in GOOD.values()}; still=[o for o in still if o not in isgood and not root(o).name.startswith('tray')]       # one tray, and the game puts out as many as it needs
G=C.get('ground')       # a model of people has no place
assert G or not still,'a model of people holds nothing but people'
V=[];F=[]
for o in still:
    if o.name.startswith('hill'): continue
    e=o.evaluated_get(dg).data; b=len(V); V+=[o.matrix_world@v.co for v in e.vertices]; F+=[tuple(b+i for i in p.vertices) for p in e.polygons]
WORLD=BVHTree.FromPolygons(V,F)
def frame(n):
    z=n.normalized(); x=z.orthogonal().normalized(); return x,z.cross(x),z
RAYS=[]
for i in range(24): r=math.sqrt((i+.5)/24); a=i*2.399963; RAYS.append((r*cos(a),r*sin(a),math.sqrt(max(0,1-r*r))))
def corner(tree,p,n,reach=.35):
    "how open a place is, from 0 to 1"
    x,y,z=frame(n); p=p+z*.004; q=0
    for a,b,c in RAYS:
        h=tree.ray_cast(p,x*a+y*b+z*c,reach)[3]; q+=1 if h is None else (h/reach)**2*.5
    return q/len(RAYS)
def occlusion(tree,p,n): return float(1-smooth(corner(tree,p,n),.15,.95))
W,K=C['Look_Wide'],C['Look_Count']; EYES=[W.location.lerp(K.location,t) for t in(0,.25,.5,.75,1)]; VIEW=[]
for c,sp in((W,1.0),(K,1.0)): VIEW.append((c.matrix_world.inverted(),1/math.tan(c.data.angle/2)))
def framed(p,grow=1.06):
    for inv,f in VIEW:
        q=inv@p
        if q.z<-.2 and abs(f*q.x/-q.z)<grow and abs(f*q.y/-q.z)<1.05: return True       # as high as it is wide, for screens of every shape
        # the market's camera steps back and looks lower while the drawer is open
        if OWN and q.z<-.2 and abs(f*q.x/-q.z)<1.25 and -1.6<f*q.y/-q.z<1.05: return True
    return False
def seen(pts,nrm,thin):
    for e in EYES:
        if not thin and all((e-p).dot(nrm)<=0 for p in pts[:1]): continue
        for p in pts:
            if not framed(p): continue
            d=e-p; l=d.length; d/=l
            if WORLD.ray_cast(p+d*.006,d,l-.02)[0] is None: return True
    return False
def casts(p,nrm,thin):
    if not thin and nrm.dot(SUN)<=0: return False
    if WORLD.ray_cast(p+SUN*.01,SUN,30)[0] is not None: return False
    h=WORLD.ray_cast(p-SUN*.03,-SUN,30)[0]; return h is not None and framed(h,1.02)
class Mesh:
    def __init__(m): m.key={}; m.v=[]; m.i=[]; m.line=0
    def corner(m,pos,nor,col,ao,look,pic,bones):
        k=(tuple(round(x*2000) for x in pos),tuple(round(x*124) for x in nor),col,round(ao*12),look,pic[0],round(pic[1]*2048),round(pic[2]*2048),bones)
        i=m.key.get(k)
        if i is None: i=m.key[k]=len(m.v); m.v.append((pos,nor,col,ao,look,pic,bones))
        m.i.append(i)
MESH={}
def inside_out(me):
    "the points of the pieces whose faces look inward, and of the open sheets: Blender lights both sides, the game one"
    up=list(range(len(me.vertices)))
    def top(i):
        while up[i]!=i: up[i]=up[up[i]]; i=up[i]
        return i
    for e in me.edges: a,b=map(top,e.vertices); up[a]=b
    mid={}; vol={}
    for v in me.vertices: q=mid.setdefault(top(v.index),[Vector(),0]); q[0]+=v.co; q[1]+=1
    for t in me.loop_triangles:
        k=top(t.vertices[0]); c=mid[k][0]/mid[k][1]; a,b,d=(me.vertices[i].co-c for i in t.vertices); vol[k]=vol.get(k,0)+a.dot(b.cross(d))
    n={}
    for f in me.polygons:
        for k in f.edge_keys: n[k]=n.get(k,0)+1
    sheet={top(k[0]) for k,x in n.items() if x==1}
    return {i for i in range(len(up)) if vol.get(top(i),0)<-1e-9},{i for i in range(len(up)) if top(i) in sheet}
def spread(P):
    "places on a triangle to look at, more on a larger one"
    c=(P[0]+P[1]+P[2])/3; n=min(9,1+int(max((P[0]-P[1]).length,(P[1]-P[2]).length,(P[2]-P[0]).length)/.12)); o=[c]
    for i in range(n+1):
        for j in range(n+1-i): q=(P[0]*i+P[1]*j+P[2]*(n-i-j))/n; o.append(q*.94+c*.06)
    return o
def add(name,o,space=None,cull=False,skin=None,tree=None,keep=None):
    m=MESH.setdefault(name,Mesh()); me,M=baked(o,space); N=M.to_3x3().inverted().transposed(); flip=M.determinant()<0; uvl=me.uv_layers[0].data if me.uv_layers else None; me.calc_loop_triangles(); ao={}; wrong,sheet=inside_out(me); X=o.matrix_world; XN=X.to_3x3().inverted().transposed()
    bn=[g.name for g in o.vertex_groups]; line=o.get('line',0)
    if line: m.line=max(m.line,line)
    fine=127 if o.name.startswith('hill') else 31        # steps of a normal: the sun grazes the hills, where a coarse one shows
    # the corners of a large face often touch something, so the dark is measured a little inward
    spots={}
    for t in me.loop_triangles:
        c=sum((me.vertices[v].co for v in t.vertices),Vector())/3
        for l in t.loops:
            v=me.loops[l].vertex_index; d=c-me.vertices[v].co; spots.setdefault((v,tuple(round(x*8) for x in me.corner_normals[l].vector)),[]).append(me.vertices[v].co+d*.34)
    for t in me.loop_triangles:
        mat=o.material_slots[t.material_index].material if o.material_slots else me.materials[t.material_index]
        if mat.name.startswith('outline'): continue
        # the wall behind the goods has only four corners, all of them in the dark
        look,_,cor=material(mat); thin=mat.name.startswith(THIN); to=m; cor*=.45 if mat.name=='back' else 1; turned=not thin and t.vertices[0] in wrong; sign=-1 if turned else 1
        if cull:
            P=[X@me.vertices[v].co for v in t.vertices]; c=(P[0]+P[1]+P[2])/3; fn=(XN@t.normal).normalized()*sign
            ok=seen(spread(P),fn,thin)
            # of a sheet, the side that a camera sees
            if not ok and not thin and t.vertices[0] in sheet and seen(spread(P),-fn,thin): ok=True; turned=not turned; sign=-sign
            if not ok:
                if not any(casts(p,fn,thin or t.vertices[0] in sheet) for p in[c]+[p*.9+c*.1 for p in P]): continue
                to=MESH.setdefault('Casters',Mesh())
        face=me.polygons[t.polygon_index]; loops=list(t.loops); loops=loops[::-1] if flip!=turned else loops; back=False
        if thin: P0=X@me.vertices[t.vertices[0]].co; back=(XN@t.normal).dot(W.location-P0)<0
        for l in loops:
            vi=me.loops[l].vertex_index; own=me.corner_normals[l].vector*sign; n=(N@own).normalized(); n=-n if back and mat.name!='grass' and not mat.name.startswith('leaves') else n; col,pic=dye(mat,o,me,vi,face,l,uvl[l].uv if uvl else (0,0),own)
            a=0
            if cor and to is m:
                q=(vi,tuple(round(x*8) for x in me.corner_normals[l].vector))
                if q not in ao: at=spots[q][:3]; ao[q]=sum(occlusion(tree or WORLD,(M if tree else X)@w,(n if tree else (XN@own).normalized())) for w in at)/len(at)*cor
                a=ao[q]
            b=()
            if skin:
                g=sorted(((x.weight,x.group) for x in me.vertices[vi].groups if x.weight>.01),reverse=True)[:4]; tot=sum(x for x,_ in g); b=tuple((skin.index(bn[y]),round(x/tot*255)) for x,y in g)
            n=Vector([round(x*fine)/fine for x in n])
            if to is not m: n,col,look,pic=Vector((0,0,1)),(0,0,0),0,(0,0,0)        # a shadow needs only its place
            to.corner(M@me.vertices[vi].co,n,col,a,look,pic,b)
    return m
for o in still:
    r=root(o)
    if r.name=='Oyen': add('Oyen_Tail' if o.name.split('.')[0] in('tail','ts') else 'Oyen',o,r.matrix_world)
    elif o.name.startswith('ground'): pass
    else: add('Counter' if o.get('line') and o.users_collection[0].name=='Goods' else 'World',o,cull=o.users_collection[0].name!='Goods')
# the ground: two pictures, with the soft dark of the corners painted in
if G:
    g=G; near=pixels('ground-near'); h,w,_=near.shape; NB=(-6,6,-3.5,3.7); gw,gh=121,73; A=np.zeros((gh,gw))
    for j in range(gh):
        for i in range(gw): A[j,i]=.7*occlusion(WORLD,Vector((NB[0]+(NB[1]-NB[0])*i/(gw-1),NB[2]+(NB[3]-NB[2])*j/(gh-1),.004)),Vector((0,0,1)))
    x=np.linspace(0,gw-1,w); y=np.linspace(0,gh-1,h); x0=x.astype(int).clip(0,gw-2); y0=y.astype(int).clip(0,gh-2); fx=x-x0; fy=(y-y0)[:,None]
    a=((A[y0][:,x0]*(1-fx)+A[y0][:,x0+1]*fx)*(1-fy)+(A[y0+1][:,x0]*(1-fx)+A[y0+1][:,x0+1]*fx)*fy)[...,None]; c=lin(near[...,:3]*255); near=near.copy(); near[...,:3]=enc(c*(1-a)+c*TINT*a)/255
    me=g.data
    for t in range(5):
        p=me.polygons[t]; m=MESH.setdefault('Ground' if t==0 else 'World',Mesh())
        for k in(0,1,2,0,2,3):
            l=p.loop_indices[k]; vi=me.loops[l].vertex_index; mat=me.materials[p.material_index]; col,pic=dye(mat,g,me,vi,p,l,me.uv_layers[0].data[l].uv,Vector((0,0,1))); m.corner(me.vertices[vi].co,Vector((0,0,1)),col,0,material(mat)[0],(max(0,pic[0]),*pic[1:]),())
for k,e in GOOD.items():
    M=e.matrix_world; tre=[]; 
    for o in isgood:
        if root(o)==e: add(k,o,M,tree=BVHTree.FromPolygons([Vector((9,9,9)),Vector((9,9,8)),Vector((9,8,9))],[(0,1,2)]))
s.frame_set(1); dg=bpy.context.evaluated_depsgraph_get()
B=C.get('Ibu_Basket')
for o in C:
    if B and o.type=='MESH' and root(o)==B: add('Basket',o,B.matrix_world,tree=BVHTree.FromPolygons([Vector((9,9,9)),Vector((9,9,8)),Vector((9,8,9))],[(0,1,2)]))
# people, as they stand without a movement
arm=bpy.data.armatures[0] if bpy.data.armatures else None; BONES=[b.name for b in arm.bones] if arm else []; PEOPLE={}
for n in OWN['people'] if OWN else('Ibu','Kid','Bapak','Tala','Nenek'):
    a=C[n]; b=C[n+'_Body']; arms=[m for m in b.modifiers if m.type=='ARMATURE'][0]; arms.show_viewport=False; bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    e=b.evaluated_get(dg).data; tree=BVHTree.FromPolygons([v.co for v in e.vertices],[tuple(p.vertices) for p in e.polygons]); add(n,b,b.matrix_world,skin=BONES,tree=tree); PEOPLE[n]=dict(mesh=n,scale=round(a.scale[0],3))
WEAR={} if OWN else {'Villager_1':('Ibu',),'Villager_2':('Kid',),'Villager_3':('Bapak',)}
for n,(src,) in WEAR.items():
    v=C[n+'_Body']; o=C[src+'_Body']; colors=[];layers=[]
    for x,y in zip(o.material_slots,v.material_slots):
        # a sewn border lies on the color of its cloth, which changes with it
        if x.material==y.material or x.material.name.startswith(('outline','sew-')): continue
        p,q=material(x.material)[1],material(y.material)[1]
        if p and q: colors.append([*p,*q])
        else: layers.append([LAYERS['batik'][0],LAYERS[y.material.name.split('.')[0]][0]])
    PEOPLE[n]=dict(mesh=src,scale=round(C[n].scale[0],3),colors=colors,layers=layers)
# ---- bones and movements: turns around the axes of the body, so that the game needs no rest pose ----
def quat(q): return (q.x,q.z,-q.y,q.w)
bones=[dict(name=b.name,parent=BONES.index(b.parent.name) if b.parent else -1,head=[round(x,5) for x in y_up(b.head_local)]) for b in arm.bones] if arm else []
if OWN: assert not bones or bones==OWN['bones'],'not the skeleton of the village'; bones=[]
t=bpy.data.objects.new('tmp-moves',arm); s.collection.objects.link(t); t.animation_data_create(); MOVES={}; keys=[]
for n,step in() if OWN else(('Idle',6),('Walk',2),('Ask',2),('Pay',2),('Wave',2),('Counter',6),('Cheer',2)):
    act=bpy.data.actions[n]; t.animation_data.action=act; t.animation_data.action_slot=act.slots[0]; end=int(act.frame_range[1]); fr=list(range(0,end+1,step)); MOVES[n]=dict(first=len(keys),count=len(fr),step=step); prev={}
    for f in fr:
        s.frame_set(f); row=[]
        for b in arm.bones:
            pb=t.pose.bones[b.name]; r=b.matrix_local.to_quaternion(); q=(r@pb.matrix_basis.to_quaternion()@r.conjugated()).normalized()
            if b.name in prev and prev[b.name].dot(q)<0: q.negate()
            elif b.name not in prev and q.w<0: q.negate()
            prev[b.name]=q.copy(); row+=quat(q)
        h=arm.bones['hips'].matrix_local.to_quaternion()@t.pose.bones['hips'].matrix_basis.to_translation(); keys.append(row+[x*4 for x in y_up(h)])
bpy.data.objects.remove(t)
# ---- the file ----
blob=b''; views=[]
def put(b):
    global blob
    views.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(b))); blob+=b+b'\0'*(-len(b)%4); return len(views)-1
def planes(a):
    "one column after the other, as differences, the low bytes before the high ones"
    a=np.asarray(a); out=b''
    for c in range(a.shape[1]):
        d=np.diff(a[:,c].astype('i8'),prepend=0).astype('i2' if a.dtype=='i2' else 'u1'); out+=d.astype('<u2').view('u1').reshape(-1,2).T.tobytes() if a.dtype=='i2' else d.tobytes()
    return out
meshes={}; pos=[];nor=[];col=[];kind=[];uv=[];bon=[];wei=[];ind=[]; first=0; vfirst=0; order=[*[n for n in('World','Casters','Ground') if n in MESH],*goods,*OWN['people']] if OWN else ['World','Casters','Ground','Counter','Oyen','Oyen_Tail','SoySauce','Noodles','Soap','Egg','Bag','Note','Tray','Basket','Ibu','Kid','Bapak','Tala','Nenek']
for n in order:
    m=MESH[n]
    # the corners in the order of use, so that the numbers stay near each other
    new={}; idx=[new.setdefault(i,len(new)) for i in m.i]; vs=[m.v[i] for i in new]; P=np.array([y_up(v[0]) for v in vs]); lo,hi=P.min(0),P.max(0); mid=(lo+hi)/2; step=max(.001 if n in('World','Casters') else .0005,float((hi-lo).max())/65000)
    pos.append(np.round((P-mid)/step).astype('i2')); nor+=[[int(round(max(-1,min(1,x))*124))&255 for x in y_up(v[1])] for v in vs]; col+=[[*v[2],int(round(min(1,v[3])*255))] for v in vs]; kind+=[[v[4],v[5][0]] for v in vs]
    U=np.array([v[5][1:] for v in vs]); uv.append(np.round(U*2048).clip(-32767,32767).astype('i2'))
    if n in PEOPLE:
        for v in vs:
            b=list(v[6])+[(0,0)]*(4-len(v[6])); d=255-sum(x[1] for x in b); b[0]=(b[0][0],b[0][1]+d); bon.append([x[0] for x in b]); wei.append([x[1] for x in b])
    high=0
    for i in idx: ind.append(high-i); high+=i==high
    meshes[n]=dict(first=first,count=len(idx),vertex=vfirst,vertices=len(vs),step=step,middle=[round(float(x),5) for x in mid],min=[round(float(x),4) for x in lo],max=[round(float(x),4) for x in hi],line=round(m.line,5)); first+=len(idx); vfirst+=len(vs)
    print('MESH',n,len(idx)//3,'triangles',len(vs),'corners')
u8=lambda a:np.array(a,'u1')
streams=dict(position=put(planes(np.concatenate(pos))),normal=put(planes(u8(nor))),color=put(planes(u8(col))),kind=put(planes(u8(kind))),uv=put(planes(np.concatenate(uv))),bones=put(planes(u8(bon).reshape(-1,4))),weights=put(planes(u8(wei).reshape(-1,4))),index=put(np.array(ind,'<u2').view('u1').reshape(-1,2).T.tobytes()),moves=put(planes(np.round(np.array(keys).reshape(len(keys),-1 if keys else 3)*32767).clip(-32767,32767).astype('i2'))))
def webp(p,name,quality):
    h,w,_=p.shape; i=bpy.data.images.new(name,w,h,alpha=True,float_buffer=False); q=np.clip(p,0,1).astype('f4').copy(); i.pixels.foreach_set(q.ravel()); st=s.render.image_settings; st.file_format='WEBP'; st.color_mode='RGBA' if p[...,3].min()<.999 else 'RGB'; st.quality=quality; f=os.path.join(TMP,name+'.webp'); i.file_format='WEBP'; i.filepath_raw=f; i.save(quality=quality); b=open(f,'rb').read(); print('PICTURE',name,(w,h),len(b)); return b
images=[]
def picture(p,name,quality): images.append(dict(name=name,mimeType='image/webp',bufferView=put(webp(p,name,quality)))); return len(images)-1
if G: picture(near,'ground',72)
else: images.append(dict(name='ground',mimeType='image/webp'))        # a base has it
for n,(_,p) in sorted(LAYERS.items(),key=lambda x:x[1][0]):
    if p is None: images.append(dict(name=n,mimeType='image/webp')); continue        # a base has it
    picture(p,n,70 if n in('ground-far','brick','stonebrick','wood','kawung') else 60 if n.startswith('batik') else 85)
def cam(o): return dict(position=[round(x,5) for x in y_up(o.location)],rotation=[round(x,6) for x in quat(o.matrix_world.to_quaternion())],yfov=round(2*math.atan(math.tan(o.data.angle/2)*390/612),6))
# a camera looks along -z in both, but Blender's y is up in the picture: the same turn after y_up
def camq(o):
    q=Quaternion((math.cos(-pi/4),math.sin(-pi/4),0,0))@o.matrix_world.to_quaternion(); return [round(x,6) for x in(q.x,q.y,q.z,q.w)]
cams={n:{**cam(C[n]),'rotation':camq(C[n])} for n in('Look_Wide','Look_Count')}
if not OWN: oy=C['Oyen']; q=oy.matrix_world.to_quaternion()
places={} if OWN else dict(Oyen=dict(position=[round(x,4) for x in y_up(oy.matrix_world.translation)],rotation=[round(x,5) for x in quat(q)],scale=round(oy.scale[0],3)))
extras=dict(looks=LOOKS,layers=len(LAYERS),meshes=meshes,vertices=vfirst,skinned=len(bon),indices=first,streams=streams,bones=bones,moves=MOVES,people=PEOPLE,cameras=cams,places=places,sun=[round(x,5) for x in y_up(SUN)])
J=json.dumps(dict(asset=dict(version='2.0',generator='export3.py'),buffers=[dict(byteLength=len(blob))],bufferViews=views,images=images,extras=extras),separators=(',',':')).encode(); J+=b' '*(-len(J)%4)
data=struct.pack('<III',0x46546C67,2,28+len(J)+len(blob))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(blob),0x004E4942)+blob
open(OUT,'wb').write(data); pics=sum(views[i['bufferView']]['byteLength'] for i in images if 'bufferView' in i); print('FILE',len(data),'gzipped',len(gzip.compress(data,9)),'pictures',pics,'looks',len(LOOKS),'layers',len(LAYERS))
for k,i in streams.items(): v=views[i]; print('STREAM',k,v['byteLength'],len(gzip.compress(blob[v['byteOffset']:v['byteOffset']+v['byteLength']],9)))

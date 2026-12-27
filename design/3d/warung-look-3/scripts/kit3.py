import bpy, bmesh, math, random
from math import sin, cos, pi, radians
from mathutils import Vector, Matrix, noise
T=HERE+"tex/"
def srgb(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v)+(1,)
def coll(name):
    c=bpy.data.collections.get(name)
    if not c:
        c=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    return c
CUR=["Scene"]
# True while a person is built. People have a hard edge between light and shade and almost no dark in the
# corners, as in a drawn film, and the place around them is softer.
PERSON=[False]
def few(seg,r): return min(seg,max(6,4*round((7+r*95)/4))) if PERSON[0] else seg      # corners around a part of a person: a button needs fewer than a head. In fours, so that light.py can halve them
def into(name): CUR[0]=name; return coll(name)
class N:
    "short node building"
    def __init__(s,mat): s.t=mat.node_tree; s.n=s.t.nodes; s.l=s.t.links
    def add(s,typ,loc=None,**kw):
        n=s.n.new(typ)
        ins=kw.pop('ins',{})
        for k,v in kw.items(): setattr(n,k,v)
        for k,v in ins.items(): s.set(n,k,v)
        return n
    def set(s,n,k,v):
        sock=n.inputs[k]
        if isinstance(v,bpy.types.NodeSocket): s.l.new(v,sock)
        else: sock.default_value=v
    def mix(s,f,a,b,blend='MIX'):
        n=s.n.new('ShaderNodeMix'); n.data_type='RGBA'; n.blend_type=blend
        fs=[i for i in n.inputs if i.enabled]
        s_=[i for i in fs if i.type=='VALUE'][0]; ab=[i for i in fs if i.type=='RGBA']
        for sock,v in ((s_,f),(ab[0],a),(ab[1],b)):
            if isinstance(v,bpy.types.NodeSocket): s.l.new(v,sock)
            else: sock.default_value=v
        return [o for o in n.outputs if o.type=='RGBA' and o.enabled][0]
    def math(s,op,a,b=0.,c=None,clamp=False):
        n=s.n.new('ShaderNodeMath'); n.operation=op; n.use_clamp=clamp
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if isinstance(v,bpy.types.NodeSocket): s.l.new(v,n.inputs[i])
            else: n.inputs[i].default_value=v
        return n.outputs[0]
    def smooth(s,v,lo,hi):
        n=s.n.new('ShaderNodeMapRange'); n.interpolation_type='SMOOTHSTEP'
        s.l.new(v,n.inputs[0]); n.inputs[1].default_value=lo; n.inputs[2].default_value=hi
        return n.outputs[0]
SHADE=srgb('#a699cb'); 
def toon_group():
    """The one shader of the game. Every material only gives it a color, so the light, the shade, the
    highlight and the haze are tuned here for all of them."""
    g=bpy.data.node_groups.get('Toon')
    if g: return g
    g=bpy.data.node_groups.new('Toon','ShaderNodeTree')
    for nm,ty,dv in (('Color','NodeSocketColor',(1,1,1,1)),('Shade','NodeSocketColor',SHADE),('Lit from','NodeSocketFloat',.05),('Lit to','NodeSocketFloat',.36),('Rim','NodeSocketFloat',.16),('Corners','NodeSocketFloat',.5),('Gloss','NodeSocketFloat',0.)):
        q=g.interface.new_socket(nm,in_out='INPUT',socket_type=ty); q.default_value=dv
    g.interface.new_socket('Shader',in_out='OUTPUT',socket_type='NodeSocketShader')
    class M: node_tree=g
    n=N(M); I=n.add('NodeGroupInput').outputs; O=n.add('NodeGroupOutput')
    d=n.add('ShaderNodeBsdfDiffuse',ins={'Color':(1,1,1,1)}); r=n.add('ShaderNodeShaderToRGB',ins={'Shader':d.outputs[0]}); lum=n.add('ShaderNodeRGBToBW',ins={'Color':r.outputs[0]}).outputs[0]
    m=n.add('ShaderNodeMapRange'); m.interpolation_type='SMOOTHSTEP'; n.l.new(lum,m.inputs[0]); n.l.new(I['Lit from'],m.inputs[1]); n.l.new(I['Lit to'],m.inputs[2]); lit=m.outputs[0]
    a=n.add('ShaderNodeAmbientOcclusion',ins={'Distance':.35}); a.samples=8; occ=n.smooth(a.outputs['AO'],.15,.95)
    c=n.mix(1.,I['Color'],n.mix(lit,I['Shade'],(1,1,1,1)),'MULTIPLY')
    c=n.mix(n.math('MULTIPLY',n.math('SUBTRACT',1.,occ),I['Corners']),c,n.mix(1.,c,srgb('#8a7199'),'MULTIPLY'))
    f=n.add('ShaderNodeLayerWeight',ins={'Blend':.28}).outputs['Facing']; c=n.mix(n.math('MULTIPLY',n.math('MULTIPLY',n.smooth(f,.35,.95),lit),I['Rim']),c,srgb('#fff0cf'))
    # a painted highlight, always up and to the left
    nn=n.add('ShaderNodeNewGeometry').outputs['Normal']; vt=n.add('ShaderNodeVectorTransform',vector_type='NORMAL',convert_from='WORLD',convert_to='CAMERA',ins={0:nn}).outputs[0]
    dt=n.add('ShaderNodeVectorMath',operation='DOT_PRODUCT',ins={0:vt}); dt.inputs[1].default_value=Vector((-.45,.55,-.70)).normalized(); h=n.smooth(dt.outputs['Value'],.955,.975)
    c=n.mix(n.math('MULTIPLY',n.math('MULTIPLY',h,I['Gloss']),n.math('MULTIPLY_ADD',lit,.7,.3)),c,srgb('#fffdf4'))
    # haze: what is far away gets paler, so the shop stands out
    z=n.add('ShaderNodeCameraData').outputs['View Distance']; c=n.mix(n.math('MULTIPLY',n.smooth(z,13.,30.),.55),c,srgb('#dcecc9'))
    e=n.add('ShaderNodeEmission',ins={'Color':c}); n.l.new(e.outputs[0],O.inputs[0]); return g
def toon(name,base,shade=SHADE,soft=None,rim=None,ao=None,gloss=0.,both=False):
    """a material is only a color, or f(N)->color, and a few numbers for the shared shader. The same name on a
    person and in the place gives two materials: `red.person` and `red`"""
    p=PERSON[0]; soft=soft or((.15,.23) if p else(.05,.36)); rim=(.10 if p else .16) if rim is None else rim; ao=(.22 if p else .5) if ao is None else ao
    if p and not name.startswith('skin-'): name+='.person'
    m=bpy.data.materials.get(name)
    if m: return m
    m=bpy.data.materials.new(name); m.use_nodes=True; n=N(m); n.n.clear()
    col=srgb(base) if isinstance(base,str) else base(n)
    g=n.add('ShaderNodeGroup'); g.node_tree=toon_group()
    for a_,v in (('Color',col),('Shade',shade),('Lit from',soft[0]),('Lit to',soft[1]),('Rim',rim),('Corners',ao),('Gloss',gloss)): n.set(g,a_,v)
    n.add('ShaderNodeOutputMaterial',ins={'Surface':g.outputs[0]})
    m.diffuse_color=srgb(base) if isinstance(base,str) else (.8,.8,.8,1); m.use_backface_culling=False
    return m
def ink():
    m=bpy.data.materials.get('outline')
    if not m: m=flat('outline','#5b3040'); m.use_backface_culling=True; m.use_backface_culling_shadow=True
    return m
def outline(o,w=.0035):
    "a thin line around it: the mesh again, a little larger and inside out"
    if ink().name not in [m.name for m in o.data.materials if m]: o.data.materials.append(ink())
    s=o.modifiers.new('line','SOLIDIFY'); s.thickness=w; s.offset=1; s.use_flip_normals=True; s.use_rim=False; s.material_offset=99; return s
def flat(name,hexc):
    m=bpy.data.materials.get(name)
    if m: return m
    m=bpy.data.materials.new(name); m.use_nodes=True; n=N(m); n.n.clear()
    e=n.add('ShaderNodeEmission',ins={'Color':srgb(hexc)}); n.add('ShaderNodeOutputMaterial',ins={'Surface':e.outputs[0]}); return m
def img(n,file,vec,ext='REPEAT',interp='Linear'):
    i=bpy.data.images.load(T+file,check_existing=True)
    t=n.add('ShaderNodeTexImage',image=i,extension=ext,interpolation=interp); n.l.new(vec,t.inputs[0]); return t
def obj(name,bm_or_data,mat=None,loc=(0,0,0),smooth=True,sub=0,parent=None,rot=(0,0,0)):
    if isinstance(bm_or_data,bmesh.types.BMesh):
        me=bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm_or_data,faces=bm_or_data.faces) if bm_or_data.faces else None
        bm_or_data.to_mesh(me); bm_or_data.free()
    else:
        me=bpy.data.meshes.new(name); me.from_pydata(*bm_or_data); me.update()
    o=bpy.data.objects.new(name,me); coll(CUR[0]).objects.link(o)
    for m in (mat if isinstance(mat,(list,tuple)) else [mat]): 
        if m: me.materials.append(m)
    if smooth: me.shade_smooth()
    o.location=loc; o.rotation_euler=rot
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    if parent: o.parent=parent
    return o
def bevel(o,w=.01,seg=2):
    b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=radians(40)
    b.harden_normals=False; o.data.shade_smooth(); 
    w_=o.modifiers.new('w','WEIGHTED_NORMAL'); return o
def box(name,size,loc,mat,r=.01,rot=(0,0,0),parent=None):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=size,verts=bm.verts)
    return bevel(obj(name,bm,mat,loc,rot=rot,parent=parent),r)
def ball(name,size,loc,mat,parent=None,rot=(0,0,0),seg=28,shape=None):
    seg=few(seg,size if isinstance(size,(int,float)) else max(size)); bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg*2//3,radius=1)
    if shape:
        for v in bm.verts: v.co=Vector(shape(v.co))
    s=(size,)*3 if isinstance(size,(int,float)) else size
    bmesh.ops.scale(bm,vec=s,verts=bm.verts); return obj(name,bm,mat,loc,parent=parent,rot=rot)
def lathe(name,prof,mat,loc=(0,0,0),seg=40,fold=None,parent=None,arc=None,off=0,cap=False,rot=(0,0,0),uv=None):
    "prof: (z, rx, ry[, y]) from low to high. fold(theta,t)->factor. arc: (from,to) around the front, -y. uv: (times around, 1/m, from this z)"
    if not fold: seg=few(seg,max(max(p[1:3]) for p in prof))
    vs=[];fs=[]
    closed=arc is None; a0,a1=arc or (0,2*pi); n=seg if closed else seg+1
    for i,p in enumerate(prof):
        z,rx,ry=p[:3]; y0=p[3] if len(p)>3 else 0
        for j in range(n):
            th=a0+(a1-a0)*j/seg; k=fold(th,i/(len(prof)-1)) if fold else 1
            vs.append((sin(th)*(rx*k+off),-cos(th)*(ry*k+off)+y0,z))
    for i in range(len(prof)-1):
        for j in range(seg):
            a=i*n+j;b=i*n+(j+1)%n; fs.append((a,b,b+n,a+n))
    if cap and closed: fs.append(tuple(range(n-1,-1,-1))); fs.append(tuple(range((len(prof)-1)*n,len(prof)*n)))
    o=obj(name,(vs,[],fs),mat,loc,parent=parent,rot=rot)
    if uv:
        l=o.data.uv_layers.new(name='uv')
        for poly in o.data.polygons:
            idx=[o.data.loops[k].vertex_index for k in poly.loop_indices]
            js=[v%n for v in idx]; wrap=closed and max(js)-min(js)>1
            for k,v,j in zip(poly.loop_indices,idx,js):
                jj=j+n if wrap and j==0 else j
                l.data[k].uv=(jj/seg*uv[0], (vs[v][2]-(uv[2] if len(uv)>2 else 0))*uv[1])
    return o
def spline(pts,n):
    "Catmull-Rom"
    P=[Vector(p) for p in pts]; P=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; out=[]
    m=len(P)-3
    for i in range(n+1):
        t=i/n*m; k=min(int(t),m-1); t-=k; a,b,c,d=P[k:k+4]
        out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out
def tube(name,pts,rad,mat,parent=None,seg=14,n=14,flatten=1,up=None,cap=True):
    "rad: number, list of numbers (interpolated) or f(t). flatten: depth/width, with `up` as the thin way"
    c=spline(pts,n)
    def R(t):
        if callable(rad): return rad(t)
        if isinstance(rad,(int,float)): return rad
        x=t*(len(rad)-1); k=min(int(x),len(rad)-2); f=x-k; f=f*f*(3-2*f); return rad[k]*(1-f)+rad[k+1]*f
    seg=few(seg,max(R(k/8) for k in range(9))); vs=[];fs=[]; prev=None
    for i,p in enumerate(c):
        d=(c[min(i+1,n)]-c[max(i-1,0)]).normalized()
        u=Vector(up) if up else (prev if prev else (Vector((0,1,0)) if abs(d.y)<.9 else Vector((1,0,0))))
        s=d.cross(u).normalized(); u=s.cross(d).normalized(); prev=u
        r=max(R(i/n),1e-4)
        for j in range(seg):
            a=2*pi*j/seg; vs.append(p+s*cos(a)*r+u*sin(a)*r*flatten)
    for i in range(n):
        for j in range(seg):
            a=i*seg+j;b=i*seg+(j+1)%seg; fs.append((a,b,b+seg,a+seg))
    if cap: fs.append(tuple(range(seg-1,-1,-1))); fs.append(tuple(range(n*seg,(n+1)*seg)))
    o=obj(name,([tuple(v) for v in vs],[],fs),mat,parent=parent)
    # a pattern runs along it, 4 times to a metre
    l=o.data.uv_layers.new(name='uv'); d=[0]
    for i in range(n): d.append(d[-1]+(c[i+1]-c[i]).length)
    around=max(1,round(2*pi*max(R(k/8) for k in range(9))*4))
    for p in o.data.polygons:
        ix=[o.data.loops[k].vertex_index for k in p.loop_indices]; js=[v%seg for v in ix]; wrap=len(ix)==4 and max(js)-min(js)>1
        for k,v,j in zip(p.loop_indices,ix,js): l.data[k].uv=((j+seg if wrap and j==0 else j)/seg*around,d[v//seg]*4)
    return o
def empty(name,loc,turn=0,scale=1):
    o=bpy.data.objects.new(name,None); coll(CUR[0]).objects.link(o); o.location=loc; o.rotation_euler=(0,0,radians(turn)); o.scale=(scale,)*3; o.empty_display_size=.1; return o
def wipe(name):
    c=bpy.data.collections.get(name)
    if c:
        for o in list(c.objects): bpy.data.objects.remove(o,do_unlink=True)
def purge():
    bpy.ops.outliner.orphans_purge(do_local_ids=True,do_linked_ids=True,do_recursive=True)
def render(path,cam,w=1224,h=780,samples=32):
    s=bpy.context.scene; s.camera=bpy.data.objects[cam]; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100
    s.eevee.taa_render_samples=samples; s.render.filepath=path; s.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)
def camera(name,eye,at,fov=30):
    o=bpy.data.objects.get(name)
    if not o: o=bpy.data.objects.new(name,bpy.data.cameras.new(name)); bpy.context.scene.collection.objects.link(o)
    o.location=eye; o.rotation_euler=(Vector(at)-Vector(eye)).to_track_quat('-Z','Y').to_euler(); o.data.angle=radians(fov); o.data.clip_end=200; return o

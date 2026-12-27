# Makes the light copy that the game uses: ../../warung-look-3-light.blend. The approved scene is only read.
# In Blender: open warung-look-3.blend, then Scripting > Open > this file > Run Script.
# Or from this folder's parent:
#   $B -b --factory-startup ../warung-look-3.blend -P scripts/light.py
# Outlines are left out: the game draws them. Then write the model with export3.py.
import bpy,math,os,random
from math import sin,cos,pi
from mathutils import Vector
C=bpy.data.objects; FILE=bpy.data.filepath
assert os.path.basename(FILE)=='warung-look-3.blend','open warung-look-3.blend first'
PERSON=4500                     # triangles of one person
PER_PIXEL=1.25                  # triangles of a thing for each pixel of its size on the screen
NEAR=(-6,6,-3.5,3.7); FAR=(-12,12,-5.5,18)      # the two pictures of the ground: x from, x to, y from, y to
KEEP=('ground','grass','awning','flowers','sky','roof','p','cat','cat-head','tail','in-whisker','bow')     # made by hand below, or light already
def tris(me): return sum(len(p.vertices)-2 for p in me.polygons)
def full(o):
    dg=bpy.context.evaluated_depsgraph_get(); return tris(o.evaluated_get(dg).data)
def swap(o,vs,fs,uv=None,mi=None):
    "another shape for the same thing"
    old=o.data; me=bpy.data.meshes.new(old.name); me.from_pydata(vs,[],fs)
    for m in old.materials: me.materials.append(m)
    if uv:
        l=me.uv_layers.new(name='uv')
        for lp in me.loops: l.data[lp.index].uv=uv[lp.vertex_index]
    if mi: me.polygons.foreach_set('material_index',mi)
    me.shade_smooth(); o.data=me; return me
def ground_picture(name,box,w):
    "the painted ground from straight above, without light"
    x0,x1,y0,y1=box; g=C['ground']; s=bpy.data.scenes.new('tmp-ground'); s.render.engine=bpy.context.scene.render.engine; s.view_settings.view_transform='Standard'
    o=g.copy(); s.collection.objects.link(o); m=g.material_slots[0].material.copy(); t=m.node_tree
    grp=next(n for n in t.nodes if n.type=='GROUP'); src=next(i for i in grp.inputs if i.name=='Color').links[0].from_socket
    e=t.nodes.new('ShaderNodeEmission'); t.links.new(src,e.inputs[0]); t.links.new(e.outputs[0],next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
    o.material_slots[0].link='OBJECT'; o.material_slots[0].material=m
    cd=bpy.data.cameras.new('tmp-ground'); cd.type='ORTHO'; cd.ortho_scale=max(x1-x0,y1-y0); c=bpy.data.objects.new('tmp-ground',cd); c.location=((x0+x1)/2,(y0+y1)/2,20); s.collection.objects.link(c); s.camera=c
    s.render.resolution_x=w; s.render.resolution_y=round(w*(y1-y0)/(x1-x0)); s.eevee.taa_render_samples=16; path=os.path.join(bpy.app.tempdir,name+'.png'); s.render.filepath=path; s.render.image_settings.file_format='PNG'
    bpy.ops.render.render(write_still=True,scene=s.name); i=bpy.data.images.load(path); i.name=name; i.pack()
    for d,x in((bpy.data.objects,o),(bpy.data.objects,c),(bpy.data.cameras,cd),(bpy.data.scenes,s),(bpy.data.materials,m)): d.remove(x)
    return i
def ground():
    o=C['ground']; near=ground_picture('ground-near',NEAR,1536); far=ground_picture('ground-far',FAR,512); base=o.material_slots[0].material
    vs=[];fs=[];uv=[];mi=[]
    def quad(x0,x1,y0,y1,box,k):
        i=len(vs); q=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]; vs.extend((x,y,0) for x,y in q); uv.extend(((x-box[0])/(box[1]-box[0]),(y-box[2])/(box[3]-box[2])) for x,y in q); fs.append((i,i+1,i+2,i+3)); mi.append(k)
    a,b,c,d=NEAR; A,B,Y0,Y1=FAR
    quad(a,b,c,d,NEAR,0); quad(A,B,Y0,c,FAR,1); quad(A,B,d,Y1,FAR,1); quad(A,a,c,d,FAR,1); quad(b,B,c,d,FAR,1)
    mats=[]
    for i in(near,far):
        m=base.copy(); m.name=i.name; t=m.node_tree; grp=next(n for n in t.nodes if n.type=='GROUP'); x=t.nodes.new('ShaderNodeTexImage'); x.image=i; x.extension='EXTEND'; u=t.nodes.new('ShaderNodeTexCoord'); t.links.new(u.outputs['UV'],x.inputs[0]); t.links.new(x.outputs[0],next(k for k in grp.inputs if k.name=='Color')); mats.append(m)
    me=swap(o,vs,fs,uv,mi); me.materials.clear()
    for m in mats: me.materials.append(m)
    me.polygons.foreach_set('material_index',mi)
def grass(keep=6400):
    "every blade is one triangle, a little wider, and there are fewer"
    o=C['grass']; R=random.Random(5); me=o.data; tone=[d.value for d in me.attributes['tone'].data]; co=[v.co.copy() for v in me.vertices]; n=len(co)//5
    pick=sorted(R.sample(range(n),min(n,keep))); vs=[];fs=[];tn=[]
    for k in pick:
        a,b,_,_,t=co[k*5:k*5+5]; w=(b-a)*.62; i=len(vs); vs+=[a-w,b+w,t+(t-(a+b)/2)*.12]; fs.append((i,i+1,i+2)); tn+=[tone[k*5],tone[k*5],tone[k*5+4]]
    me=swap(o,vs,fs); a=me.attributes.new('tone','FLOAT','POINT'); a.data.foreach_set('value',tn); me.normals_split_custom_set_from_vertices([Vector((0,0,1))]*len(vs))
def roofs():
    "rows of round tiles, 4 points to a tile, a dark edge under each row, and no underside"
    for o in [o for o in C if o.type=='MESH' and o.name.split('.')[0]=='roof']:
        co=[v.co for v in o.data.vertices]; w=2*max(v.x for v in co); n=1+next(i for i in range(1,len(co)) if co[i].x<co[i-1].x)-1; cols=(n-1)//8; rows=len(co)//(2*n)
        l=-min(v.y for v in co)*rows/(rows+.06); X=cols*4; vs=[];fs=[];mi=[]
        for r in range(rows):
            for e in(0,1,2,3):
                for i in range(X+1): h=.028*abs(sin(pi*i/4)); vs.append((-w/2+w*i/X,-l*(r+(1.06 if e else 0))/rows,h+(.034 if e in(1,2) else 0)-(.03 if e==3 else 0)))
        for r in range(rows):
            for e in(0,2):
                a=(r*4+e)*(X+1); fs+=[(a+i,a+X+1+i,a+X+2+i,a+i+1) for i in range(X)]; mi+=[e//2]*X
        base=o.data.materials[0]; k=base.name+'-edge'; m=bpy.data.materials.get(k)
        if not m:
            m=base.copy(); m.name=k; g=next(q for q in m.node_tree.nodes if q.type=='GROUP'); c=next(q for q in g.inputs if q.name=='Color'); m.node_tree.links.remove(c.links[0]); c.default_value=(.27,.085,.05,1)
        me=swap(o,vs,fs); me.materials.append(m); me.polygons.foreach_set('material_index',mi); o.modifiers.clear()
def rings(o,px):
    "a turned shape keeps its rings and gets fewer corners around, so that a label stays straight"
    me=o.data; f=[tuple(p.vertices) for p in me.polygons]
    if len(f[0])!=4 or f[0][:2]!=(0,1): return False
    n=f[0][3]; rows=len(me.vertices)//n; side=[k for k in range(len(f)) if len(f[k])==4 and f[k][3]-f[k][0]==n]; per=len(side)//(rows-1); closed=per==n; around=n if closed else n-1
    if rows>9 or len(me.vertices)%n or rows<2: return False
    want=max(8,min(20,round(px/5))); k=max((q for q in(1,2,3,4,5,6) if around%q==0 and around//q>=want),default=1); cols=around//k+(0 if closed else 1)
    co=[me.vertices[r*n+c*k].co.copy() for r in range(rows) for c in range(cols)]; old=me.uv_layers[0].data if me.uv_layers else None; fs=[];uv=[]
    for r in range(rows-1):
        for c in range(around//k):
            a=r*cols+c; b=r*cols+(c+1)%cols; fs.append((a,b,b+cols,a+cols)); p=me.polygons[side[r*per+c*k]].loop_indices; q=me.polygons[side[r*per+c*k+k-1]].loop_indices
            if old: uv+=[old[i].uv.copy() for i in(p[0],q[1],q[2],p[3])]
    if len(f)>len(side): fs+=[tuple(range(cols-1,-1,-1)),tuple(range((rows-1)*cols,rows*cols))]; uv+=[Vector((0,0))]*(2*cols if old else 0)
    new=swap(o,co,fs)
    if old:
        l=new.uv_layers.new(name='uv')
        for i,u in enumerate(uv): l.data[i].uv=u
    return True
def packets(nx=4,ny=5):
    for o in [o for o in C if o.type=='MESH' and o.name.split('.')[0]=='p' and o.parent and o.parent.name.startswith('pack')]:
        co=[v.co for v in o.data.vertices]; w=2*max(v.x for v in co); z=max(v.z for v in co); d=max(v.y for v in co); vs=[];fs=[];uv=[]
        for sd in(-1,1):
            for j in range(ny+1):
                for i in range(nx+1):
                    u,v=i/nx,j/ny; vs.append(((u-.5)*w,sd*d*max(0,sin(pi*u))**.5*max(0,sin(pi*min(1,max(0,(v-.07)/.86))))**.5,v*z)); uv.append((u,v))
        M=(nx+1)*(ny+1)
        for sd in(0,1):
            for j in range(ny):
                for i in range(nx): a=sd*M+j*(nx+1)+i; q=(a,a+1,a+nx+2,a+nx+1); fs.append(q if sd==0 else q[::-1])
        swap(o,vs,fs,uv)
def size_on_screen(o):
    "how many pixels wide it is in the camera that shows it largest, on the phone of the film"
    best=0
    for n in('Look_Wide','Look_Count'):
        c=C[n]; inv=c.matrix_world.inverted(); f=612/math.tan(c.data.angle/2); p=[inv@(o.matrix_world@Vector(v)) for v in o.bound_box]
        if min(-q.z for q in p)<.5: continue
        x=[f*q.x/-q.z for q in p]; y=[f*q.y/-q.z for q in p]
        if max(x)<-640 or min(x)>640 or max(y)<-560 or min(y)>560: continue
        best=max(best,math.hypot(max(x)-min(x),max(y)-min(y))/1.41)
    return best
def lighter():
    for o in C:
        if o.type!='MESH': continue
        line=next((m for m in o.modifiers if m.type=='SOLIDIFY' and m.name.startswith('line')),None)
        if line: o['line']=round(line.thickness,5); o.modifiers.remove(line)
        for m in o.modifiers:
            if m.type=='BEVEL': m.segments=1
    bpy.context.view_layer.update()
    for o in [o for o in C if o.type=='MESH']:
        base=o.name.split('.')[0]; body=o.name.endswith('_Body')
        if base in KEEP or o.data.name.startswith('Armature'): continue
        n=full(o); leaf=base in('tree','bush','bed','plant') and o.data.attributes.get('tone')
        if leaf: continue
        px=size_on_screen(o); want=PERSON if body else max(60 if base=='bub' else 28,int(PER_PIXEL*px))
        if base=='hill': want=260
        if not body and not o.modifiers and n>want and rings(o,px): continue
        if n<=want or n<48: continue
        d=o.modifiers.new('less','DECIMATE'); d.ratio=want/n; d.use_collapse_triangulate=True
        if body: o.modifiers.move(len(o.modifiers)-1,0)
def leaves(share=.62,larger=1.22):
    "fewer leaves on trees and bushes, each a little larger"
    R=random.Random(9)
    for o in [o for o in C if o.type=='MESH' and o.data.attributes.get('tone') and o.name!='grass']:
        me=o.data; co=[v.co.copy() for v in me.vertices]; tone=[d.value for d in me.attributes['tone'].data]; nor=[n.vector.copy() for n in me.vertex_normals] if not me.has_custom_normals else None
        cn=[None]*len(co)
        for lp in me.loops: cn[lp.vertex_index]=me.corner_normals[lp.index].vector.copy()
        vs=[];fs=[];tn=[];nn=[]
        for k in range(len(co)//4):
            if R.random()>share: continue
            q=co[k*4:k*4+4]; m=sum(q,Vector())/4; i=len(vs); vs+=[m+(v-m)*larger for v in q]; tn+=tone[k*4:k*4+4]; nn+=cn[k*4:k*4+4]; fs.append((i,i+1,i+2,i+3))
        me=swap(o,vs,fs); a=me.attributes.new('tone','FLOAT','POINT'); a.data.foreach_set('value',tn); me.normals_split_custom_set_from_vertices(nn)
frame=bpy.context.scene.frame_current; bpy.context.scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=FILE.replace('look-3.blend','look-3-light.blend'))
ground(); grass(); roofs(); packets(); leaves(); lighter()
bpy.context.scene.frame_set(frame); bpy.context.view_layer.update()
bpy.ops.wm.save_mainfile()
total={}
for o in C:
    if o.type=='MESH': k=o.users_collection[0].name; total[k]=total.get(k,0)+full(o)
print('LIGHT',sum(total.values()),total)

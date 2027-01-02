# Who walks through what in the game. Run walks.ts first; it says how.
# Fine: Tala or Bimo with 'plank.002' and 'base' (they stand at the counter), and Ibu with 'kecap.006',
# 'pack.030' and 'soap.003' (only the film has them). At the market, Tala, Bimo or Nenek at the counter.
# Anything else is a mistake.
import bpy,sys,json,os
import numpy as np
from mathutils.bvhtree import BVHTree
D=sys.argv[sys.argv.index('--')+1]+'/'; J=json.load(open(D+'walks.json')); A=np.fromfile(D+'walks.bin','f4').reshape(-1,3)
if J['market']:
    HERE=os.path.dirname(os.path.abspath(__file__))+'/'
    bpy.ops.wm.read_homefile(use_empty=True)
    for n in('scene3.py','marketpeople3.py','market3.py'): exec(open(HERE+n).read())
    market(); wipe('Goods'); bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get(); S=[]
def box(v): return v.min(0),v.max(0)
def apart(a,b): return bool((a[0]>b[1]).any() or (b[0]>a[1]).any())
for o in bpy.context.scene.objects:
    r=o
    while r.parent: r=r.parent
    c=o.users_collection[0].name
    if o.type!='MESH' or c not in('Stall','Props','Village','Wall','Lamp','Cat','Goods','Street','Flags') or r.get('stage'): continue
    e=o.evaluated_get(dg); m=e.to_mesh(); v=[e.matrix_world@x.co for x in m.vertices]; f=[tuple(p.vertices) for p in m.polygons]; e.to_mesh_clear()
    if f and max(x.z for x in v)>.12: S.append((BVHTree.FromPolygons(v,f),box(np.array(v)),r.name if r!=o else o.name,c))
T={n:np.array(x['triangles']).reshape(-1,3).tolist() for n,x in J['sizes'].items()}; at=0; hits={}
for F in J['frames']:
    B=[]
    for n in F['bodies']: k=J['sizes'][n]['count']; v=A[at:at+k]; at+=k; B.append((n,BVHTree.FromPolygons(v.tolist(),T[n],all_triangles=True),box(v)))
    for i,(n,t,b) in enumerate(B):
        for s,sb,k,c in S:
            if not apart(b,sb) and t.overlap(s): hits.setdefault((n,c,k),[]).append(F['now'])
        for q,u,ub in B[i+1:]:
            if not apart(b,ub) and t.overlap(u): hits.setdefault((n,'PERSON',q),[]).append(F['now'])
print('CHECKED',len(J['frames']),'moments')
for k,v in sorted(hits.items()): print('HIT',k,'from',v[0]/1000,'to',v[-1]/1000,'s,',len(v),'times')

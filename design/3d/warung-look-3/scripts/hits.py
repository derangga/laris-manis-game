# Who walks through what: every person, at every 3rd frame of the film, against the things around them.
# Fine: Tala with 'plank.002' and 'base' (she stands at the counter). Anything else is a mistake.
# Run: $B -b --factory-startup <scene>.blend -P scripts/hits.py
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
s=bpy.context.scene; dg=bpy.context.evaluated_depsgraph_get()
P=['Tala','Ibu','Kid','Bapak','Nenek','Villager_1','Villager_2','Villager_3']
def tree(o):
    e=o.evaluated_get(dg); m=e.to_mesh(); v=[e.matrix_world@x.co for x in m.vertices]; f=[tuple(p.vertices) for p in m.polygons]; e.to_mesh_clear(); return (BVHTree.FromPolygons(v,f),v) if f else None
S={}
for o in s.objects:
    r=o
    while r.parent: r=r.parent
    c=o.users_collection[0].name
    if o.type=='MESH' and r.name not in P and c in('Stall','Props','Village','Wall','Lamp','Cat') : 
        t=tree(o)
        if t and max(x.z for x in t[1])>.12: S[o.name]=(t,r.name,c)
hits={}
for f in range(1,s.frame_end+1,3):
    s.frame_set(f); dg=bpy.context.evaluated_depsgraph_get(); B={n:tree(next(c for c in bpy.data.objects[n].children if c.type=='MESH' and c.name.startswith(n))) for n in P}
    for n in P:
        for k,(t,r,c) in S.items():
            if B[n][0].overlap(t[0]): hits.setdefault((n,c,r if r!=k else k),[]).append(f)
        for q in P:
            if q>n and B[n][0].overlap(B[q][0]): hits.setdefault((n,'PERSON',q),[]).append(f)
for k,v in sorted(hits.items()): print('HIT',k,v[0],v[-1],len(v))

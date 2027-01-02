# Writes bimo.glb, the boy behind the counter, from bimo() of people3.py. He borrows from village.glb alone, so the
# game can add him to a world of any chain (addPerson in packages/renderer/src/look3/model.ts). So he may use only
# plain colors, his face, and the pictures that every chain keeps. From this folder's parent, after village.glb:
#   PYTHONHASHSEED=0 $B -b --factory-startup -P scripts/bimoexport.py -- ../../../apps/web/src/world/bimo.glb
import bpy,os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','ownkit.py'): exec(open(HERE+n).read())
put(rigged(bimo,'Bimo',1.),-6,-9,0)
BASE=[MODELS+'village.glb']
OWN=people(['Bimo'],BASE)
# not the layers of people(): a later chain has another cloth in place of 'stonebrick', which he does not use
def layers():
    for n in slots(BASE): layer(n,None)
    layer('face-bimo',resize(pixels('face-bimo.png'),L,L))
OWN['layers']=layers
# close by and in every shift, so as many triangles as Tala, see tala() in stage.py
b=C['Bimo_Body']; b.modifiers['less'].ratio=6500/sum(len(p.vertices)-2 for p in b.data.polygons)
exec(open(HERE+'export3.py').read(),globals())

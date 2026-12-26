# Writes the game's minimarket (minimarket.glb): the place only. It borrows from village.glb, market-people.glb,
# bakery-people.glb and minimarket-people.glb, so export those first. ownkit.py has the rules. It saves no .blend.
# From this folder's parent, after minimarketgoods.py has drawn its textures:
#   $B -b --factory-startup -P scripts/minimarketexport.py -- ../../../apps/web/src/world/minimarket.glb
import bpy,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','market3.py','minimarket3.py','ownkit.py'): exec(open(HERE+n).read())
minimarket()
for o in coll('Goods').objects:
    if o.type=='MESH' and o.name.startswith('no'): outline(o,.0028)
PICTURES={'uang20':(0,0,128,72),'mini-uang50':(128,0,128,72),'mini-uang100':(256,0,128,72),'mini-libur':(0,128,512,320)}
OWN=place(PARTS,PICTURES,[MODELS+n+'.glb' for n in('village','market-people','bakery-people','minimarket-people')])
exec(open(HERE+'export3.py').read(),globals())

# Writes the game's hypermarket (hypermarket.glb): the place only. It borrows from village.glb, market-people.glb,
# bakery-people.glb, minimarket-people.glb and hypermarket-people.glb, so export those first. ownkit.py has the
# rules. It saves no .blend. From this folder's parent, after `$B -b --factory-startup -P scripts/hypermarket3.py`
# has drawn its textures:
#   PYTHONHASHSEED=0 $B -b --factory-startup -P scripts/hypermarketexport.py -- ../../../apps/web/src/world/hypermarket.glb
import bpy,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','market3.py','minimarket3.py','hypermarketgoods.py','hypermarket3.py','ownkit.py'): exec(open(HERE+n).read())
hypermarket()
for o in coll('Goods').objects:
    if o.type=='MESH' and o.name.startswith('no'): outline(o,.0028)
PICTURES={'mini-uang50':(0,0,128,72),'mini-uang100':(128,0,128,72),'hyper-half':(256,0,128,96),'hyper-star':(384,0,128,96),
    'hyper-buka':(0,192,256,160),'hyper-obral':(256,192,256,160)}
CHAIN=['village','market-people','bakery-people','minimarket-people','hypermarket-people']
if not os.path.exists(MODELS+CHAIN[-1]+'.glb'): print('WARNING: no hypermarket-people.glb yet. Export again when it is there.'); CHAIN.pop()
OWN=place(PARTS,PICTURES,[MODELS+n+'.glb' for n in CHAIN])
exec(open(HERE+'export3.py').read(),globals())

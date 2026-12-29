# Writes a shop of World 6 (bandung.glb, yogya.glb, bali.glb or jakarta.glb): the shared shop and one city, the place only. It borrows from village.glb,
# market-people.glb, bakery-people.glb, minimarket-people.glb, hypermarket-people.glb and branch-people.glb, so export
# those first. ownkit.py has the rules. It saves no .blend. From this folder's parent, after
# `$B -b --factory-startup -P scripts/branch3.py` has drawn its textures:
#   PYTHONHASHSEED=0 $B -b --factory-startup -P scripts/branchexport.py -- bandung ../../../apps/web/src/world/bandung.glb
import bpy,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
bpy.ops.wm.read_homefile(use_empty=True)
CITY=sys.argv[sys.argv.index('--')+1]
sys.argv=sys.argv[:sys.argv.index('--')]+['--',sys.argv[-1]]     # export3.py takes the word after -- as the file to write
for n in('scene3.py','market3.py','minimarket3.py','branchgoods.py','branch3.py','ownkit.py'): exec(open(HERE+n).read())
assert CITY in CITIES,'say '+' or '.join(CITIES)
branch(CITY)
for o in coll('Goods').objects:
    if o.type=='MESH' and o.name.startswith('no'): outline(o,.0028)
PICTURES={'mini-uang50':(0,0,128,72),'mini-uang100':(128,0,128,72),'branch-edge':(256,0,128,32)}
if CITY=='jakarta': PICTURES['jakarta-sign']=(0,80,512,170)
CHAIN=['village','market-people','bakery-people','minimarket-people','hypermarket-people','branch-people']
# without the last one the faces of the five new customers stay blank in the game
assert os.path.exists(MODELS+CHAIN[-1]+'.glb'),'no branch-people.glb: export it first, with peopleexport.py'
OWN=place(PARTS,PICTURES,[MODELS+n+'.glb' for n in CHAIN])
exec(open(HERE+'export3.py').read(),globals())

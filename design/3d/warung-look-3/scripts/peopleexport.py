# Writes the customers of the bakery (bakery-people.glb), the minimarket (minimarket-people.glb), the hypermarket
# (hypermarket-people.glb) or the branches (branch-people.glb). Each borrows
# from the files before them, so export those first; ownkit.py has the rules. From this folder's parent, in this order:
#   PYTHONHASHSEED=0 $B -b --factory-startup -P scripts/peopleexport.py -- bakery ../../../apps/web/src/world/bakery-people.glb
#   PYTHONHASHSEED=0 $B -b --factory-startup -P scripts/peopleexport.py -- minimarket ../../../apps/web/src/world/minimarket-people.glb
#   PYTHONHASHSEED=0 $B -b --factory-startup -P scripts/peopleexport.py -- hypermarket ../../../apps/web/src/world/hypermarket-people.glb
#   PYTHONHASHSEED=0 $B -b --factory-startup -P scripts/peopleexport.py -- branch ../../../apps/web/src/world/branch-people.glb
import bpy,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
bpy.ops.wm.read_homefile(use_empty=True)
WHO=sys.argv[sys.argv.index('--')+1]; WORLDS=('bakery','minimarket','hypermarket','branch'); assert WHO in WORLDS,'say bakery, minimarket, hypermarket or branch'
sys.argv=sys.argv[:sys.argv.index('--')]+['--',sys.argv[-1]]     # export3.py takes the word after -- as the file to write
for n in('scene3.py','marketpeople3.py','bakerypeople3.py','minimarketpeople3.py','hypermarketpeople3.py','branchpeople3.py','ownkit.py'): exec(open(HERE+n).read())
NEW=dict(bakery=BAKERY,minimarket=MINIMARKET,hypermarket=HYPERMARKET,branch=BRANCH)[WHO]
for i,(n,(f,size)) in enumerate(NEW.items()): put(rigged(f,n,size),-6+i,-9,0)
OWN=people(list(NEW),[MODELS+f for f in('village.glb','market-people.glb','bakery-people.glb','minimarket-people.glb','hypermarket-people.glb')[:2+WORLDS.index(WHO)]])
lighten_children()
exec(open(HERE+'export3.py').read(),globals())

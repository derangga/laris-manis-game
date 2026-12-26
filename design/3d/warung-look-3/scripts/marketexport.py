# Writes the game's market, in two files: its five customers (market-people.glb) and the place (market.glb).
# They borrow from village.glb, so export that one first. ownkit.py has the rules. It saves no .blend. From this
# folder's parent, the people first:
#   $B -b --factory-startup -P scripts/marketexport.py -- ../../../apps/web/src/world/market-people.glb people
#   $B -b --factory-startup -P scripts/marketexport.py -- ../../../apps/web/src/world/market.glb place
import bpy,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','marketpeople3.py','market3.py','ownkit.py'): exec(open(HERE+n).read())
market(); wipe('Goods'); into('Goods')
# in front of the stall, where nothing is in their light
for i,k in enumerate(GOODS): good(k,(-3.2+.5*i,-3.2,0))
uang(10,(-3.2,-3.8,.06)); uang(20,(-2.7,-3.8,.06))
for o in coll('Goods').objects:
    if o.type=='MESH' and not o.name.startswith(('nn','cl')): outline(o,.0028)
if sys.argv[sys.argv.index('--')+2]=='people':
    # built after the market, because a material name that both use keeps the look that the market gave it
    for o in list(C): C.remove(o)
    for i,(n,(f,size)) in enumerate(MARKET.items()): put(rigged(f,n,size),-6+i,-9,0)
    OWN=people(list(MARKET),[MODELS+'village.glb'])
else:
    PICTURES={'sayur':(0,0,256,80),'roti':(256,0,256,80),'buah':(0,80,256,80),'uang10':(256,80,128,72),'uang20':(384,80,128,72),'jagung':(0,160,128,128,2)}
    OWN=place({'Pisang':'pisang','Ikan':'ikan','Kelapa':'kelapa','Jagung':'jagung','Wortel':'wortel','Tomat':'tomat','Cabai':'cabai','Uang10':'uang10','Uang20':'uang20'},
        PICTURES,[MODELS+'village.glb',MODELS+'market-people.glb'],cloths=dict(jagung=lambda u,v:('own',(1+u/2*126)/512,(161+v/2*126)/512)))
exec(open(HERE+'export3.py').read(),globals())

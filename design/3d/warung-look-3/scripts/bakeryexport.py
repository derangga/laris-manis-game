# Writes the game's bakery, bakery.glb: the place only. It borrows from village.glb, market-people.glb and
# bakery-people.glb, so export those first. ownkit.py has the rules. It saves no .blend. From this folder's parent:
#   $B -b --factory-startup -P scripts/bakeryexport.py -- ../../../apps/web/src/world/bakery.glb
import bpy,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','marketpeople3.py','market3.py','bakery3.py','ownkit.py'): exec(open(HERE+n).read())
bakery(); wipe('Goods'); into('Goods')
# each stands at the origin while it is exported: a part is stored in the space of its empty
NOTES=[uang(10,(0,0,0)),uang(20,(0,0,0))]
for e in NOTES: lines_of(e)
for n in PARTS:
    e=part(n)
    if n not in('Blind','Flowers'): lines_of(e)
PICTURES={'uang10':(0,0,128,72),'uang20':(128,0,128,72),'bakery-uang50':(256,0,128,72),'toko-sign':(0,80,256,80)}
OWN=place({'Uang10':'uang10','Uang20':'uang20',**{n:p for n,(p,_) in PARTS.items()}},PICTURES,[MODELS+n+'.glb' for n in('village','market-people','bakery-people')])
exec(open(HERE+'export3.py').read(),globals())

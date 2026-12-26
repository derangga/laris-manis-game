# The five customers of the market side by side, in all four faces:
#   $B -b --factory-startup -P scripts/marketcast.py -- OUT mood [person]        mood: 0 calm, 1 happy, 2 sad, 3 blink
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'
import bpy; bpy.ops.wm.read_homefile(use_empty=True)
exec(open(HERE+"scene3.py").read()); exec(open(HERE+"marketpeople3.py").read())
s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
for n in w.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'; mood=int(ARGS[1]); one=ARGS[2] if len(ARGS)>2 else None
MOVE={0:('Idle',0),1:('Ask',16),2:('Idle',30),3:('Counter',10)}[mood]; F={}
for n,(f,sc) in MARKET.items():
    if one and n!=one: continue
    F[n]=rigged(f,n,sc)
first=next(iter(F.values())); movements(first)
for i,(n,o) in enumerate(F.items()):
    put(o,(i-(len(F)-1)/2)*.86,0,-6 if not one else 0); a=bpy.data.actions[MOVE[0]]; ad=o.animation_data_create(); ad.action=a; ad.action_slot=a.slots[0]
    b=next(c for c in o.children if c.name.startswith(n+'_Body')); b['mood']=mood; b.update_tag()
sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
floor=obj('floor',([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[],[(0,1,2,3)]),toon('floor','#ead2a4',rim=0),smooth=False)
d=5.2 if one else 9.; camera('Cast',(0,-d*.95,.72+d*.30),(0,0,.74),22 if one else 30.5)
s.frame_set(MOVE[1]); render(OUT+'cast-%s%d.png'%(one+'-' if one else '',mood),'Cast',900 if one else 1800,900 if one else 700,24)
t={n:sum(len(p.vertices)-2 for p in next(c for c in o.children).data.polygons) for n,o in F.items()}; print('TRIS',t)

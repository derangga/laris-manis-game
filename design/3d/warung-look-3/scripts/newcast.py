# Any people side by side, as the game shows them: lighter and with their outline. OUT gets a picture for calm, happy and sad:
#   $B -b --factory-startup -P scripts/newcast.py -- OUT Pos,Guru,Satpam [mood ...]        mood: 0 calm, 1 happy, 2 sad, 3 blink
# Names are those of MARKET, BAKERY, MINIMARKET, HYPERMARKET and BRANCH. A script of yours can run this one for rig_cast() and row(), with ARGS empty.
import os,sys
if 'ARGS' not in globals(): HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ARGS=sys.argv[sys.argv.index('--')+1:]
import bpy; bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','marketpeople3.py','bakerypeople3.py','minimarketpeople3.py','hypermarketpeople3.py','branchpeople3.py'): exec(open(HERE+n).read())
def rig_cast(names,light=True):
    "everyone in the list, with the movements on the skeleton"
    s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    for n in w.node_tree.nodes:
        if n.type=='BACKGROUND': n.inputs[1].default_value=0
    s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
    ALL={**MAKE,**MARKET,**BAKERY,**MINIMARKET,**HYPERMARKET,**BRANCH}; F={n:rigged(*((ALL[n][0],n,ALL[n][1]))) for n in names}
    for o in list(coll('Baskets').objects): bpy.data.objects.remove(o)
    movements(next(iter(F.values())))
    src=open(HERE+'stage.py').read(); G=dict(globals()); G['D']=bpy.data.objects; exec(src[src.index('def cheer'):src.index('tala(); cheer()')],G); G['cheer']()
    camera('Look_Wide',(0,-11.6,6),(0,1.6,1.1),35); camera('Look_Count',(-1.3,-5.94,3.47),(-1.3,-.99,1.53),36)
    sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
    into('Cast'); obj('floor',([(-30,-9,0),(30,-9,0),(30,40,0),(-30,40,0)],[],[(0,1,2,3)]),toon('floor','#ead2a4',rim=0),smooth=False)
    if light:
        src=open(HERE+'light.py').read(); G=dict(globals()); G['C']=bpy.data.objects; exec(src[src.index('PERSON=4500'):src.index('frame=bpy.context.scene.frame_current')],G); G['lighter'](); lighten_children()
        for o in bpy.data.objects:
            if o.get('line'): outline(o,o['line'])
    for o in F.values(): o.hide_render=True; body(o).hide_render=True
    return F
def body(o): return o.children[0]
def tris(o): return sum(len(p.vertices)-2 for p in body(o).evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons)
def row(F,names,path,mood=0,move='Idle',frame=0,turn=-6,gap=.86,eye=None,at=(0,0,.74),fov=None,w=1800,h=700,z=0):
    "the named people in a row, and one picture of them"
    for o in F.values(): o.hide_render=True; body(o).hide_render=True
    for i,n in enumerate(names):
        o=F[n]; o.hide_render=False; b=body(o); b.hide_render=False; put(o,(i-(len(names)-1)/2)*gap,0,turn); a=bpy.data.actions[move]; ad=o.animation_data_create(); ad.action=a; ad.action_slot=a.slots[0]; b['mood']=mood; b.update_tag()
    wide=len(names)*gap+.5; d=9.; camera('Cast',eye or(0,-d*.95,.72+d*.30),at,fov or 2*math.degrees(math.atan(wide/2/d)))
    bpy.context.scene.frame_set(frame); render(path,'Cast',w,h,24)
if ARGS:
    names=ARGS[1].split(','); F=rig_cast(names)
    for m in map(int,ARGS[2:] or (0,1,2)): move,f=(('Idle',0),('Ask',16),('Idle',30),('Counter',10))[m]; row(F,names,os.path.abspath(ARGS[0])+'/cast-%d.png'%m,m,move,f)
    print('TRIS',{n:tris(o) for n,o in F.items()})

# The badge screen of World 6 as a picture: two customers of the branches and Nenek cheer in the shop of Jakarta,
# without the sign of 6-4. And their shut eyes, so that they blink. No cat here, as in Worlds 4 and 5.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/branchbadge.py -- /tmp/cabang ../../../apps/web/src/badge
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the picture, the sheet of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft.
import os,sys,json,subprocess
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=[os.path.abspath(a)+'/' for a in sys.argv[sys.argv.index('--')+1:]]; OUT=ARGS[0]; GAME=ARGS[1] if len(ARGS)>1 else None; os.makedirs(OUT,exist_ok=True)
import bpy, numpy as np; bpy.ops.wm.read_homefile(use_empty=True)
for f in('scene3','marketpeople3','bakerypeople3','minimarketpeople3','hypermarketpeople3','branchpeople3','market3','minimarket3','branchgoods','branch3'): exec(open(HERE+f+".py").read())
s=bpy.context.scene; D=bpy.data.objects
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for n in s.world.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'

# the shop of Jakarta in daylight, without the work table of the game and what it shows only later in a shift
branch('jakarta'); coll('Table').hide_render=True
for o in list(D):
    if o.type=='EMPTY' and o.name.startswith(tuple(n for k,n in PARTS.items() if k!='View_Day')+('sign','cloth')):
        for c in[o,*o.children_recursive]: c.hide_render=True
for o in D:
    if o.type=='MESH' and o.get('line'): outline(o,o['line'])
sun=D.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)

# the sky over the roof, which the game clears to behind the shop
into('Sky'); obj('sky',([(-60,30,-10),(60,30,-10),(60,30,30),(-60,30,30)],[],[(0,1,2,3)]),flat('sky','#a9dff0'),smooth=False)

# ---- who cheers. Tala's skeleton is what storykit.py bends ----
for n,(f,sc) in dict(Tala=(tala,1.0),Nenek=(nenek,.98),Syal=BRANCH['Syal'],Konten=BRANCH['Konten']).items(): rigged(f,n,sc)
movements(D['Tala']); D['Tala_Body'].hide_render=True
for o in D['Tala'].children_recursive: o.hide_render=True
W,H,TALL,BELOW=844,390,740,60; ALL=TALL+BELOW
cam=D.new('Story_Camera',bpy.data.cameras.new('Story_Camera')); s.collection.objects.link(cam); s.camera=cam; cam.data.sensor_fit='HORIZONTAL'; cam.data.clip_end=200
exec(open(HERE+"storykit.py").read())

FOLK=dict(Syal=(-1.36,-.62,12),Konten=(1.16,.55,-8),Nenek=(1.47,-.98,-12))     # the places of World 5
look((0,-8,2.0),5.8,29)                                   # the camera of World 1's badge
for n,(x,y,t) in FOLK.items(): put(D[n],x,y,t); pose(D[n],'StoryCheer',1)
# she stands behind the counter and higher, so that she is over the card of the page and clear of Nenek
D['Konten'].location.z=.42
s.frame_set(1); bpy.context.view_layer.update()
SCALE=float(os.environ.get('SCALE',4))
shot(OUT+'badge.png',W,ALL,SCALE)
SPOTS=blink(OUT+'badge',('Syal','Konten','Nenek'),SCALE,W,H,TALL-H,BELOW)
# blink() gives an empty piece for a face nearer to the edge than half a piece
assert all(min(x,W-x)>=CELL[0]/2/SCALE for x,*_ in SPOTS),SPOTS
if GAME:
    shut(GAME+'branch-shut.webp'); two_sizes(OUT+'badge.png',GAME+'branch',60)
    open(GAME+'branch-eyes.json','w').write(json.dumps(SPOTS)+'\n')

# The badge screen of World 3 as a picture: the postman, the teacher and Nenek cheer in the bakery. And their shut eyes, so that they blink.
# No cat here: the card of the page would cover his face.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/bakerybadge.py -- /tmp/roti ../../../apps/web/src/badge
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the picture, the sheet of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft.
import os,sys,json,subprocess
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=[os.path.abspath(a)+'/' for a in sys.argv[sys.argv.index('--')+1:]]; OUT=ARGS[0]; GAME=ARGS[1] if len(ARGS)>1 else None; os.makedirs(OUT,exist_ok=True)
import bpy, numpy as np; bpy.ops.wm.read_homefile(use_empty=True)
for f in('scene3','marketpeople3','market3','bakerypeople3','bakery3'): exec(open(HERE+f+".py").read())
s=bpy.context.scene; D=bpy.data.objects
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for n in s.world.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'

# the room of the bakery, without the work table of the game, with breads and the garlands
paving(); counter(); room(); lamps(); outside()
into('Stall'); awning(-1.97,2.45,-.30,2.60,1.80,2.98,14,PINK,sag=.03)
into('Goods')
for x,k,sc in((-.95,'tawar',.44),(-.42,'bolu',.4),(.12,'donat',.52),(.6,'sus',.44)):
    e=empty('br',(x,-.08,CT),0,sc); BREADS[k](e)
    for o in e.children_recursive:
        if o.type=='MESH': outline(o,.006)
lines_of(part('Flowers'))
for n in('awning','flaps'): D[n].visible_shadow=False
# the sky of the story, seen over the wall
into('Sky'); obj('sky',([(-90,60,-20),(90,60,-20),(90,60,70),(-90,60,70)],[],[(0,1,2,3)]),flat('sky','#a9dff0'),smooth=False)
for x,z,k in((-13,13.5,1.),(3,16.5,1.2),(17,13.2,.9)):
    for a,b,r in((-1.5,0,.6),(-.6,.3,1.),(.5,.2,.9),(1.5,0,.6)): ball('cloud',(r*k*1.25,.3,r*k*.8),(x+a*k,50,z+b*k),flat('cloud','#f3fbff'),seg=20)
for x in range(-16,17,3): leaves('tree',(x+.6*(x%2),14.5,2.6+.5*(x%3)),1.9,('#3f8a45','#7ab94e'),n=520,size=.3)
sun=D.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)

# ---- who cheers. Tala's skeleton is what storykit.py bends ----
for n,(f,sc) in dict(Tala=(tala,1.0),Nenek=(nenek,.98),Pos=BAKERY['Pos'],Guru=BAKERY['Guru']).items(): BASKET.clear(); rigged(f,n,sc)
movements(D['Tala']); D['Tala_Body'].hide_render=True
W,H,TALL,BELOW=844,390,740,60; ALL=TALL+BELOW
cam=D.new('Story_Camera',bpy.data.cameras.new('Story_Camera')); s.collection.objects.link(cam); s.camera=cam; cam.data.sensor_fit='HORIZONTAL'; cam.data.clip_end=200
exec(open(HERE+"storykit.py").read())

FOLK=dict(Pos=(-1.63,-.70,12),Guru=(-1.12,-.92,10),Nenek=(1.46,-.80,-12))
look((0,-8,2.0),5.8,29)                                   # the camera of World 1's badge
for n,(x,y,t) in FOLK.items(): put(D[n],x,y,t); pose(D[n],'StoryCheer',1)
s.frame_set(1); bpy.context.view_layer.update()
SCALE=float(os.environ.get('SCALE',1440/W))
shot(OUT+'badge.png',W,ALL,SCALE)
SPOTS=blink(OUT+'badge',('Pos','Guru'),SCALE,W,H,TALL-H,BELOW)
# blink() gives an empty piece for a face nearer to the edge than half a piece
assert all(min(x,W-x)>=CELL[0]/2/SCALE for x,*_ in SPOTS),SPOTS
if GAME:
    def webp(source,to,quality,*filters): subprocess.run(['ffmpeg','-y','-loglevel','error','-i',source,*(['-vf',','.join(filters)] if filters else []),'-frames:v','1','-c:v','libwebp','-preset','drawing','-quality',str(quality),'-compression_level','6',to],check=True)
    for i,c in enumerate(SHEET): write(OUT+'shut-%02d.png'%i,c)
    webp(OUT+'shut-%02d.png',GAME+'bakery-shut.webp',70,'tile=1x%d:color=0x00000000'%len(SHEET))
    webp(OUT+'badge.png',GAME+'bakery.webp',45)
    open(GAME+'bakery-eyes.json','w').write(json.dumps(SPOTS)+'\n')

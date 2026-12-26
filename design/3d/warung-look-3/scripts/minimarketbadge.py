# The badge screen of World 4 as a picture: the guard, the little boy and Nenek cheer in the minimarket. And their shut eyes, so that they blink.
# No cat here: the card of the page would cover his face.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/minimarketbadge.py -- /tmp/mini ../../../apps/web/src/badge
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the picture, the sheet of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft.
import os,sys,json,subprocess
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=[os.path.abspath(a)+'/' for a in sys.argv[sys.argv.index('--')+1:]]; OUT=ARGS[0]; GAME=ARGS[1] if len(ARGS)>1 else None; os.makedirs(OUT,exist_ok=True)
import bpy, numpy as np; bpy.ops.wm.read_homefile(use_empty=True)
for f in('scene3','marketpeople3','market3','bakerypeople3','minimarketpeople3','minimarket3'): exec(open(HERE+f+".py").read())
s=bpy.context.scene; D=bpy.data.objects
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for n in s.world.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'

# the room of the minimarket, without the work table of the game, with the street of the day behind its doors
tile_floor(); counter(); walls(); doors(); mm_awning()
shelf_unit(-1.95,-.25,5.35,4,1.74,seed=1); shelf_unit(-.2,1.55,5.35,4,1.74,seed=2); fridge(1.65,3.15,5.3); shelf_unit(-7.6,-5.85,5.35,4,1.74,seed=4); shelf_unit(3.25,5.5,5.35,4,1.74,seed=3)
pale=['#f3cbd5','#cbe5f3','#fbe8b4','#d3ead0','#e4d8f2','#f7f3ea']
shelf_unit(-.85,1.05,3.45,2,.86,pale,seed=5); shelf_unit(1.1,2.9,3.45,2,.86,pale,seed=6)
for x in(-.6,2.7): globe(x,WALL_Y-.17,2.68)
street_view('view-day',False); flags()
# the name of the shop on the high wall, which only a tablet sees
into('Room'); block(-.85,1.55,WALL_Y-.1,WALL_Y,3.0,3.62,PURPLEM(),.05)
c=bpy.data.curves.new('nn','FONT'); c.body='Minimarket'; c.font=bpy.data.fonts.load(HERE+'../../../fonts/grandstander-latin-wght-normal.woff2'); c.size=.4; c.align_x='CENTER'; c.align_y='CENTER'; c.materials.append(flat('shop-name','#ffffff'))
o=D.new('nn',c); coll(CUR[0]).objects.link(o); o.location=(.35,WALL_Y-.13,3.31); o.rotation_euler=(pi/2,0,0)
# bold with copies on a ring, as mapkit.py
for i in range(24):
    k=o.copy(); coll(CUR[0]).objects.link(k); k.parent=o; k.location=(.011*cos(2*pi*i/24),.011*sin(2*pi*i/24),0); k.rotation_euler=(0,0,0)
# on the counter: fruit and a few packs
into('Goods')
def lined(o): outline(o,.0028); return o
for k,c in enumerate(('#e8503f','#f59a2e')):
    for i in range(4): lined(ball('fr',.085,(-.9+k*.42+(i%3-1)*.09+(.05 if i>2 else 0),-.06,CT+.075+(.1 if i>2 else 0)),calm('pk'+c,c,gloss=.6),seg=14))
for x,c,h in((-.06,'#7ac0ee',.34),(.17,'#ffd75e',.26),(.42,'#93d488',.3)):
    lined(box('bx',(.19,.14,h),(x,-.06,CT+h/2),calm('pk'+c,c),.02)); box('lb',(.14,.01,h*.34),(x,-.135,CT+h*.5),calm('pk-label','#fff7ea'),.004)
for n in('awning','flaps'): D[n].visible_shadow=False
sun=D.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)

# ---- who cheers. Tala's skeleton is what storykit.py bends ----
for n,(f,sc) in dict(Tala=(tala,1.0),Nenek=(nenek,.98),Satpam=MINIMARKET['Satpam'],Dino=MINIMARKET['Dino']).items(): BASKET.clear(); rigged(f,n,sc)
movements(D['Tala']); D['Tala_Body'].hide_render=True
W,H,TALL,BELOW=844,390,740,60; ALL=TALL+BELOW
cam=D.new('Story_Camera',bpy.data.cameras.new('Story_Camera')); s.collection.objects.link(cam); s.camera=cam; cam.data.sensor_fit='HORIZONTAL'; cam.data.clip_end=200
exec(open(HERE+"storykit.py").read())

FOLK=dict(Satpam=(-1.64,-.66,12),Dino=(-1.17,-.94,10),Nenek=(1.46,-.80,-12))
look((0,-8,2.0),5.8,29)                                   # the camera of World 1's badge
for n,(x,y,t) in FOLK.items(): put(D[n],x,y,t); pose(D[n],'StoryCheer',1)
# the small boy stands higher, so that the lid of the savings jar is under his chin, and the guard with him, so that the boy's hand is under his moustache
D['Dino'].location.z=.19; D['Satpam'].location.z=.14
s.frame_set(1); bpy.context.view_layer.update()
SCALE=float(os.environ.get('SCALE',1440/W))
shot(OUT+'badge.png',W,ALL,SCALE)
SPOTS=blink(OUT+'badge',('Satpam','Dino'),SCALE,W,H,TALL-H,BELOW)
# blink() gives an empty piece for a face nearer to the edge than half a piece
assert all(min(x,W-x)>=CELL[0]/2/SCALE for x,*_ in SPOTS),SPOTS
if GAME:
    def webp(source,to,quality,*filters): subprocess.run(['ffmpeg','-y','-loglevel','error','-i',source,*(['-vf',','.join(filters)] if filters else []),'-frames:v','1','-c:v','libwebp','-preset','drawing','-quality',str(quality),'-compression_level','6',to],check=True)
    for i,c in enumerate(SHEET): write(OUT+'shut-%02d.png'%i,c)
    webp(OUT+'shut-%02d.png',GAME+'minimarket-shut.webp',70,'tile=1x%d:color=0x00000000'%len(SHEET))
    webp(OUT+'badge.png',GAME+'minimarket.webp',45)
    open(GAME+'minimarket-eyes.json','w').write(json.dumps(SPOTS)+'\n')

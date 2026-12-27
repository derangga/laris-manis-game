# The badge screen of World 5 as a picture: Bang Kuat, Bu Kupon and Nenek cheer in the hypermarket. And their shut
# eyes, so that they blink. No cat here, as in World 4.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/hypermarketbadge.py -- /tmp/hyper ../../../apps/web/src/badge
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the picture, the sheet of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft.
import os,sys,json,subprocess
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=[os.path.abspath(a)+'/' for a in sys.argv[sys.argv.index('--')+1:]]; OUT=ARGS[0]; GAME=ARGS[1] if len(ARGS)>1 else None; os.makedirs(OUT,exist_ok=True)
import bpy, numpy as np; bpy.ops.wm.read_homefile(use_empty=True)
for f in('scene3','marketpeople3','market3','bakerypeople3','minimarketpeople3','minimarket3','hypermarketpeople3','hypermarketgoods','hypermarket3'): exec(open(HERE+f+".py").read())
s=bpy.context.scene; D=bpy.data.objects
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for n in s.world.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'

# the room of the hypermarket, without the work table of the game, with the street of the day behind its doors and
# the awning over the entrance, where it frames the badge
tile_floor(); counter(); entrance(); doors(); hall(); city_view('view-day','day'); flags()
into('Awning'); awning(-7.0,7.4,5.2,2.04,WALL_Y,2.42,36,ORANGE,HCREAM,flap=.11,sag=.02,m=3,ns=3)
for x,y,z,k in((-4.55,5.4,1.35,1),(.35,5.0,1.25,2),(2.05,4.6,1.7,3)): balloons(x,y,z,foot=0 if k<3 else 1.38,seed=k)
# the name of the shop on the front beam, which only a tablet sees
into('Room'); block(-1.2,1.6,5.88,5.98,3.0,3.66,ORANGEM(),.05)
c=bpy.data.curves.new('nn','FONT'); c.body='Hypermarket'; c.font=bpy.data.fonts.load(HERE+'../../../fonts/grandstander-latin-wght-normal.woff2'); c.size=.4; c.align_x='CENTER'; c.align_y='CENTER'; c.materials.append(flat('shop-name','#ffffff'))
o=D.new('nn',c); coll(CUR[0]).objects.link(o); o.location=(.2,5.85,3.33); o.rotation_euler=(pi/2,0,0)
# bold with copies on a ring, as mapkit.py
for i in range(24):
    k=o.copy(); coll(CUR[0]).objects.link(k); k.parent=o; k.location=(.011*cos(2*pi*i/24),.011*sin(2*pi*i/24),0); k.rotation_euler=(0,0,0)
# on the counter: what one buys here, the fan and the rice cooker among pale boxes
into('Goods')
def lined(o): outline(o,.0028); return o
for make,x,solid in((kipas3,-.62,('foot','neck','motor','ring','hub')),(penanak3,.12,('body','lid','handle','ear'))):
    for o in make((x,-.06,CT))[1:]:
        if o.name.split('.')[0] in solid: outline(o,.0032)
for x,c,h in((-.27,PALE[1],.3),(-.08,PALE[2],.22),(.42,PALE[0],.3)):
    lined(box('bx',(.19,.14,h),(x,-.06,CT+h/2),hm('pk'+c,c),.02)); box('lb',(.14,.01,h*.34),(x,-.135,CT+h*.5),hm('label','#fdf8ee'),.004)
for n in('awning','flaps'): D[n].visible_shadow=False
sun=D.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)

# ---- who cheers. Tala's skeleton is what storykit.py bends ----
for n,(f,sc) in dict(Tala=(tala,1.0),Nenek=(nenek,.98),Kuat=HYPERMARKET['Kuat'],Kupon=HYPERMARKET['Kupon']).items(): BASKET.clear(); rigged(f,n,sc)
movements(D['Tala']); D['Tala_Body'].hide_render=True
W,H,TALL,BELOW=844,390,740,60; ALL=TALL+BELOW
cam=D.new('Story_Camera',bpy.data.cameras.new('Story_Camera')); s.collection.objects.link(cam); s.camera=cam; cam.data.sensor_fit='HORIZONTAL'; cam.data.clip_end=200
exec(open(HERE+"storykit.py").read())

FOLK=dict(Kuat=(-1.36,-.62,12),Kupon=(1.16,.55,-8),Nenek=(1.47,-.98,-12))
look((0,-8,2.0),5.8,29)                                   # the camera of World 1's badge
# her own cheer: one arm up, and the other forward, where the fan of coupons in its hand is seen
T={'head':RY(5)@RX(-4)}; up(1,T); arms(T,-1,(-.97,-.22,.02),(-.12,-.75,-.66),(-.5,.2,.8),(0,.1,1)); moves('StoryCoupons',T)
for n,(x,y,t) in FOLK.items(): put(D[n],x,y,t); pose(D[n],'StoryCoupons' if n=='Kupon' else 'StoryCheer',1)
# she stands behind the counter and higher, so that her coupons are over the card of the page and clear of Nenek
D['Kupon'].location.z=.42
s.frame_set(1); bpy.context.view_layer.update()
SCALE=float(os.environ.get('SCALE',1440/W))
shot(OUT+'badge.png',W,ALL,SCALE)
SPOTS=blink(OUT+'badge',('Kuat','Kupon','Nenek'),SCALE,W,H,TALL-H,BELOW)
# blink() gives an empty piece for a face nearer to the edge than half a piece
assert all(min(x,W-x)>=CELL[0]/2/SCALE for x,*_ in SPOTS),SPOTS
if GAME:
    def webp(source,to,quality,*filters): subprocess.run(['ffmpeg','-y','-loglevel','error','-i',source,*(['-vf',','.join(filters)] if filters else []),'-frames:v','1','-c:v','libwebp','-preset','drawing','-quality',str(quality),'-compression_level','6',to],check=True)
    for i,c in enumerate(SHEET): write(OUT+'shut-%02d.png'%i,c)
    webp(OUT+'shut-%02d.png',GAME+'hypermarket-shut.webp',70,'tile=1x%d:color=0x00000000'%len(SHEET))
    webp(OUT+'badge.png',GAME+'hypermarket.webp',45)
    open(GAME+'hypermarket-eyes.json','w').write(json.dumps(SPOTS)+'\n')

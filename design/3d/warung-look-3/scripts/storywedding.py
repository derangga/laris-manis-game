# The two pictures of scene 3, "Pesanan pengantin": Mbak Ayu and Mas Bagus in the bakery in their wedding clothes,
# and Bimo and Tala with a box of bread that is two short. And their shut eyes.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/storywedding.py -- /tmp/kawin ../../../apps/web/src/story
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the pictures, the sheet of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft,
# without the shut eyes and the files of the game.
import os,sys,json
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
MARK='# ---- the warung, with the camera'
code=open(HERE+'storymarket.py').read(); assert code.count(MARK)==1,'storymarket.py must have %r once'%MARK
exec(code.split(MARK)[0])

bakery=shop('bakerybadge.py','# ---- who cheers')
exec('''
for n,(f,sc) in dict(Tala=(tala,1.0),Bimo=(bimo,1.0),Nenek=(nenek,.98),Mempelai=BAKERY['Mempelai'],Pengantin=BAKERY['Pengantin']).items(): BASKET.clear(); rigged(f,n,sc)
movements(D['Tala'])
W,H,TALL,BELOW=844,390,740,60; ALL=TALL+BELOW
cam=D.new('Story_Camera',bpy.data.cameras.new('Story_Camera')); s.collection.objects.link(cam); s.camera=cam; cam.data.sensor_fit='HORIZONTAL'; cam.data.clip_end=200
exec(open(HERE+"storykit.py").read())
def show(people):
    for n in('Tala','Bimo','Nenek','Mempelai','Pengantin'): body(n).hide_render=n not in people
    for n,(x,y,t,a,m) in people.items(): put(D[n],x,y,t); pose(D[n],a,m)
    s.frame_set(1); bpy.context.view_layer.update()

# an open box of ten, with two places empty. It leans to the camera, or its breads are not seen
into('Box'); card=toon('box-pink','#f7b9d2'); edge=toon('box-edge','#e8619c'); paper=toon('box-paper','#fff6e2',rim=0)
tray=empty('tray',(-.05,-.11,CT+.085)); tray.rotation_euler=(radians(24),0,0)
box('floor',(.9,.4,.03),(0,0,0),paper,.008,parent=tray)
for x in(-.45,.45): outline(box('side',(.035,.42,.1),(x,0,.035),card,.01,parent=tray),.0028)
for y,h in((-.2,.07),(.2,.12)): outline(box('wall',(.93,.035,h),(0,y,h/2-.015),card,.01,parent=tray),.0028)
box('ribbon',(.93,.012,.022),(0,-.22,.02),edge,.003,parent=tray)
for i in range(10):
    x,y=-.344+.172*(i%5),-.085 if i<5 else .095
    if i in(3,4): box('gap',(.15,.15,.006),(x,y,.019),toon('box-gap','#d99ab4',rim=0),.03,parent=tray); continue
    e=empty('bun',(x,y,.02),0,.17); e.parent=tray; BREADS['donat' if i%2 else 'sus'](e)
    for o in e.children_recursive:
        if o.type=='MESH': outline(o,.012)
''',bakery)

def boxed(on):
    "the box, in place of the breads and the basket of buns on the counter. The garlands stay"
    D=bakery['D']; bakery['coll']('Box').hide_render=not on
    for e in[D['cb'],*[o for o in bakery['coll']('Goods').objects if not o.parent and o.name.startswith('br')]]:
        for o in e.children_recursive: o.hide_render=on

CAMERA=((.28,-8,2.1),5.2,27)     # as the pictures of scene 2, so that nobody is behind the buttons of a wide phone
boxed(False)
# the two breads of the right half, moved from in front of Nenek
for o,x in zip([o for o in bakery['coll']('Goods').objects if not o.parent and o.name.startswith('br')][2:],(1.02,1.3)): o.location.x=x
bakery['D']['cb'].location.x=-.4     # its buns are behind Mas Bagus
render(bakery,'1',CAMERA,dict(Mempelai=(-1.12,-.66,22,'Idle',1),Pengantin=(-.48,-.6,12,'Idle',1),Nenek=(.46,.45,-20,'Counter',1)),('Mempelai','Pengantin','Nenek'),bakery['show'])
boxed(True)
# Bimo counts with a finger at his head. His calm face has an open mouth: he is surprised, not sad
render(bakery,'2',CAMERA,dict(Bimo=(-.84,.45,16,'StoryThink',0),Tala=(.6,.45,-16,'Counter',1)),('Bimo','Tala'),bakery['show'])

GAME=bakery['GAME']
if GAME and SCALE==4:
    os.makedirs(GAME,exist_ok=True); bakery['shut'](GAME+'scene-wedding-shut.webp')
    for k in SPOTS: bakery['two_sizes'](bakery['OUT']+k+'.png',GAME+'scene-wedding-'+k,60)
    open(GAME+'scene-wedding-eyes.json','w').write(json.dumps(SPOTS)+'\n')

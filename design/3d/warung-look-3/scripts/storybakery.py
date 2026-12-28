# The three pictures of scene 2, "Resep Opa Roti": Opa Roti at Nenek's stall, his lesson in the bakery, and
# everyone cheering there. And their shut eyes.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/storybakery.py -- /tmp/resep ../../../apps/web/src/story
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the pictures, the sheet of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft,
# without the shut eyes and the files of the game.
import os,sys,json
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
MARK='# ---- the warung, with the camera'
code=open(HERE+'storymarket.py').read(); assert code.count(MARK)==1,'storymarket.py must have %r once'%MARK
exec(code.split(MARK)[0])

def cast(ns,extra):
    "rigs the people of a shop, after `extra` of its own, and gives it the camera and the poses of the story"
    exec(extra+'''
for n,f,sc in(('Tala',tala,1.0),('Bimo',bimo,1.0),('Nenek',nenek,.98),('Opa',opa,1.02)): BASKET.clear(); rigged(f,n,sc)
movements(D['Tala'])
W,H,TALL,BELOW=844,390,740,60; ALL=TALL+BELOW
cam=D.new('Story_Camera',bpy.data.cameras.new('Story_Camera')); s.collection.objects.link(cam); s.camera=cam; cam.data.sensor_fit='HORIZONTAL'; cam.data.clip_end=200
exec(open(HERE+"storykit.py").read())
def show(people):
    for n in('Tala','Bimo','Nenek','Opa'): body(n).hide_render=n not in people
    for n,(x,y,t,a,m) in people.items(): put(D[n],x,y,t); pose(D[n],a,m)
    s.frame_set(1); bpy.context.view_layer.update()
''',ns)
    return ns

# ---- Nenek's stall at the market, as storymarket.py has it ----
market=cast(shop('marketbadge.py','# ---- who cheers'),'''
exec(open(HERE+"bakerypeople3.py").read())
coll('Cat').hide_render=True     # he would sit behind the buttons
# the goods of the badge, moved into the gaps, so that the aprons are seen
s.frame_set(1); bpy.context.view_layer.update()
for o in [o for o in coll('Goods').objects if not o.parent]:
    near=[o,*o.children_recursive]; xs=[(m.matrix_world@Vector(c)).x for m in near if m.type=='MESH' for c in m.bound_box]
    if xs: x=(min(xs)+max(xs))/2; o.location.x+=-.43 if x<-.65 else -.25 if x<-.05 else 0
''')
CAMERA=((.28,-8,2.1),5.2,27)     # a little to the right, so that nobody is behind the buttons of a wide phone
render(market,'1',CAMERA,dict(Opa=(-1.04,-.62,30,'Idle',2),Nenek=(.48,.45,-22,'Counter',0)),('Opa','Nenek'),market['show'])

# ---- the bakery ----
bakery=cast(shop('bakerybadge.py','# ---- who cheers'),'')
bakery['SHEET']=market['SHEET']     # one sheet for all three
# the lesson: dough, flour, a rolling pin and Tala's notes, where the breads stand afterwards
exec('''
into('Lesson'); dough=toon('dough','#f7dca6',gloss=.2); flour=toon('flour','#fffaf0',rim=0); pin=toon('pin','#c98a4c',gloss=.3)
for x,y,r in((-.56,-.14,.15),(.1,-.12,.13),(-1.0,-.1,.09)):
    ball('flour',(r*1.5,r,.006),(x,y,CT+.004),flour,seg=20); outline(ball('dough',(r,r*.72,r*.42),(x,y,CT+r*.3),dough,seg=20),.0028)
outline(tube('pin',[(-.3,-.24,CT+.04),(-.06,-.2,CT+.04)],.036,pin,seg=12,n=1),.0028)
for x in(-.345,-.015): tube('knob',[(x-.03,-.247,CT+.04),(x+.03,-.194,CT+.04)],.017,pin,seg=8,n=1)
outline(box('note',(.3,.22,.022),(.68,-.16,CT+.012),toon('note-cover','#2f74cf'),.006,rot=(0,0,radians(-10))),.0028)
box('page',(.27,.195,.006),(.68,-.16,CT+.027),toon('note-page','#fffaf2',rim=0),.002,rot=(0,0,radians(-10)))
for i in range(4): box('ink',(.19,.012,.002),(.682,-.215+.037*i,CT+.031),toon('note-ink','#6a6f8c',rim=0),0,rot=(0,0,radians(-10)))
''',bakery)
def lesson(on):
    "the dough, in place of the breads and of the basket of buns on the counter. Afterwards the breads are smaller, so that the aprons are seen"
    bakery['coll']('Lesson').hide_render=not on; bakery['coll']('Goods').hide_render=on
    for o in bakery['D']['cb'].children_recursive: o.hide_render=on
    for o in bakery['coll']('Goods').objects:
        if not on and not o.parent and o.name.startswith('br'): o.scale*=.75
lesson(True)
render(bakery,'2',CAMERA,dict(Bimo=(-1.26,.45,16,'Counter',1),Opa=(-.56,.45,8,'Counter',1),Nenek=(.12,.45,-8,'Counter',1),Tala=(.76,.45,-16,'Counter',1)),('Bimo','Opa','Nenek','Tala'),bakery['show'])
lesson(False)
render(bakery,'3',CAMERA,dict(Bimo=(-1.24,.45,16,'StoryCheer',1),Opa=(-.46,.45,6,'StoryCheer',1),Nenek=(.32,.45,-6,'StoryHand0',1),Tala=(1.04,.45,-14,'StoryCheer',1)),('Bimo','Opa','Nenek','Tala'),bakery['show'])

GAME=bakery['GAME']
if GAME and SCALE==4:
    os.makedirs(GAME,exist_ok=True); bakery['shut'](GAME+'scene-bakery-shut.webp')
    for k in SPOTS: bakery['two_sizes'](bakery['OUT']+k+'.png',GAME+'scene-bakery-'+k,60)
    open(GAME+'scene-bakery-eyes.json','w').write(json.dumps(SPOTS)+'\n')

# The two pictures of scene 4, "Alat pindai termurah": Bu Guru and Pak Pos in the busy bakery, and Nenek with
# Bimo and Tala behind her new scanner in the minimarket. And their shut eyes.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/storyminimarket.py -- /tmp/pindai ../../../apps/web/src/story
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the pictures, the sheet of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft,
# without the shut eyes and the files of the game.
import os,sys,json
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
MARK='# ---- the warung, with the camera'
code=open(HERE+'storymarket.py').read(); assert code.count(MARK)==1,'storymarket.py must have %r once'%MARK
exec(code.split(MARK)[0])

def cast(ns,people):
    "rigs `people` of a shop, and gives it the camera and the poses of the story"
    ns['PEOPLE']=eval(people,ns)
    exec('''
for n,(f,sc) in PEOPLE.items(): BASKET.clear(); rigged(f,n,sc)
movements(D['Tala'])
W,H,TALL,BELOW=844,390,740,60; ALL=TALL+BELOW
cam=D.new('Story_Camera',bpy.data.cameras.new('Story_Camera')); s.collection.objects.link(cam); s.camera=cam; cam.data.sensor_fit='HORIZONTAL'; cam.data.clip_end=200
exec(open(HERE+"storykit.py").read())
def show(people):
    for n in PEOPLE: body(n).hide_render=n not in people
    for n,(x,y,t,a,m) in people.items(): put(D[n],x,y,t); pose(D[n],a,m)
    s.frame_set(1); bpy.context.view_layer.update()
''',ns)
    return ns

CAMERA=((.28,-8,2.1),5.2,27)     # as the pictures of the wedding, so that nobody is behind the buttons of a wide phone

# storyhypermarket.py runs this file up to the line below, for cast(), shop(), render() and CAMERA.
# ---- the busy bakery. Tala's skeleton is what storykit.py bends ----
bakery=cast(shop('bakerybadge.py','# ---- who cheers'),"dict(Tala=(tala,1.0),Nenek=(nenek,.98),Guru=BAKERY['Guru'],Pos=BAKERY['Pos'],Kribo=BAKERY['Kribo'])")
# the breads of the right half, moved from in front of Nenek
for o,x in zip([o for o in bakery['coll']('Goods').objects if not o.parent and o.name.startswith('br')][2:],(1.02,1.3)): o.location.x=x
render(bakery,'1',CAMERA,dict(Guru=(-1.04,-.66,22,'Idle',1),Pos=(-.4,-.6,10,'Idle',1),Nenek=(.5,.45,-20,'Counter',1),Kribo=(1.3,1.0,-14,'Idle',1)),('Guru','Pos','Nenek'),bakery['show'])

# ---- the minimarket, with the scanner of the shift: the same code that makes the pictures of the page ----
mini=cast(shop('minimarketbadge.py','# ---- who cheers'),"dict(Tala=(tala,1.0),Bimo=(bimo,1.0),Nenek=(nenek,.98))")
goods=open(HERE+'minimarketgoods.py').read()
def piece(start,end): assert goods.count(start)==1 and goods.count(end)==1,(start,end); return goods[goods.index(start):goods.index(end)]
exec(piece('def rrect(','def words(')+piece('def mat(name,c,','def worded(')+piece('def slab(','for state in(')+'''
# the fruit and the packs of the badge make room. The flags and the street behind the doors stay
for o in coll('Goods').objects:
    if o.name.startswith(('fr','bx','lb')): o.hide_render=True
into('Scanner'); scanner('idle')
stand=empty('stand',(.25,-.1,CT),0,.56)
for o in list(coll('Scanner').objects):
    if o!=stand:
        if not o.parent: o.parent=stand
        if o.type=='MESH': outline(o,.011)
''',mini)
mini['SHEET']=bakery['SHEET']     # one sheet for both
render(mini,'2',CAMERA,dict(Bimo=(-.98,.45,18,'Counter',1),Nenek=(-.3,.45,-6,'StoryHand0',1),Tala=(.86,.45,-18,'StoryThink',0)),('Bimo','Nenek','Tala'),mini['show'])

GAME=mini['GAME']
if GAME and SCALE==4:
    os.makedirs(GAME,exist_ok=True); mini['shut'](GAME+'scene-minimarket-shut.webp')
    for ns,k in((bakery,'1'),(mini,'2')): mini['two_sizes'](ns['OUT']+k+'.png',GAME+'scene-minimarket-'+k,60)
    open(GAME+'scene-minimarket-eyes.json','w').write(json.dumps(SPOTS)+'\n')

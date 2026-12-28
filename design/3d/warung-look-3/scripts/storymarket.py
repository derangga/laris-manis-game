# The three pictures of scene 1, "Lapak di pasar": Ibu at the warung, Nenek unsure between the cousins,
# and the three at the new stall. And their shut eyes.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/storymarket.py -- /tmp/lapak ../../../apps/web/src/story
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the pictures, the sheet of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft,
# without the shut eyes and the files of the game.
import os,sys,json
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
def shop(script,mark):
    "a new Blender scene with one shop, as `script` builds it, up to `mark`"
    code=open(HERE+script).read(); assert code.count(mark)==1,'%s must have %r once'%(script,mark)
    ns=dict(__file__=HERE+script); exec(code.split(mark)[0],ns); return ns
def render(ns,k,camera,people,eyes,show):
    ns['look'](*camera); show(people); ns['shot'](ns['OUT']+k+'.png',ns['W'],ns['ALL'],SCALE)
    if SCALE==4: SPOTS[k]=ns['blink'](ns['OUT']+k,eyes,SCALE,ns['W'],ns['H'],ns['TALL']-ns['H'],ns['BELOW'])
SCALE=float(os.environ.get('SCALE',4)); SPOTS={}

# storybakery.py runs this file up to the line below, for shop() and render().
# ---- the warung, with the camera of the story's third picture, which leaves room for a bubble. It and the
# market's stand a little to the right, so that nobody is behind the buttons of a wide phone ----
warung=shop('story.py','PICTURES={'); CAMERA=((.2,-8,2.1),5.2,26)
show=lambda people:warung['stage'](people,sign=False,cat=False)
render(warung,'1',CAMERA,dict(Ibu=(-1.22,-.62,30,'Idle',1),Nenek=(.48,.45,-22,'Counter',0)),('Ibu','Nenek'),show)
render(warung,'2',CAMERA,dict(Bimo=(-1.14,.45,20,'Counter',1),Nenek=(-.3,.45,-4,'StoryThink',0),Tala=(.56,.45,-18,'Counter',1)),('Bimo','Nenek','Tala'),show)

# ---- the new stall at the market ----
market=shop('marketbadge.py','# ---- who cheers'); exec('''
for n,f,sc in(('Tala',tala,1.0),('Bimo',bimo,1.0),('Nenek',nenek,.98)): BASKET.clear(); rigged(f,n,sc)
movements(D['Tala'])
W,H,TALL,BELOW=844,390,740,60; ALL=TALL+BELOW
cam=D.new('Story_Camera',bpy.data.cameras.new('Story_Camera')); s.collection.objects.link(cam); s.camera=cam; cam.data.sensor_fit='HORIZONTAL'; cam.data.clip_end=200
exec(open(HERE+"storykit.py").read())
def show(people):
    for n,(x,y,t,a,m) in people.items(): put(D[n],x,y,t); pose(D[n],a,m)
    s.frame_set(1); bpy.context.view_layer.update()
coll('Cat').hide_render=True     # he would sit behind the buttons
# the goods of the badge, moved into the gaps, so that both aprons are seen
s.frame_set(1); bpy.context.view_layer.update()
for o in [o for o in coll('Goods').objects if not o.parent]:
    near=[o,*o.children_recursive]; xs=[(m.matrix_world@Vector(c)).x for m in near if m.type=='MESH' for c in m.bound_box]
    if xs: x=(min(xs)+max(xs))/2; o.location.x+=-.43 if x<-.65 else -.25 if x<-.05 else 0
''',market)
market['SHEET']=warung['SHEET']     # one sheet for all three
render(market,'3',((.28,-8,2.1),5.2,27),dict(Bimo=(-1.08,.45,16,'StoryCheer',1),Nenek=(-.12,.45,-4,'StoryHand0',1),Tala=(.62,.45,-14,'StoryCheer',1)),('Bimo','Nenek','Tala'),market['show'])

GAME=market['GAME']
if GAME and SCALE==4:
    os.makedirs(GAME,exist_ok=True); market['shut'](GAME+'scene-market-shut.webp')
    for k in SPOTS: market['two_sizes'](market['OUT']+k+'.png',GAME+'scene-market-'+k,60)
    open(GAME+'scene-market-eyes.json','w').write(json.dumps(SPOTS)+'\n')

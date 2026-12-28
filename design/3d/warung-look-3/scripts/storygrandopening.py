# The two pictures of scene 6, "Hari pembukaan": Nenek, Bimo, Tala and Kakek Caping at the opening of the
# hypermarket, with his corn on the front shelf, and the long queue of World 5. And their shut eyes.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/storygrandopening.py -- /tmp/buka ../../../apps/web/src/story
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the pictures, the sheet of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft,
# without the shut eyes and the files of the game.
import os,sys,json
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
MARK='# ---- the busy bakery'
code=open(HERE+'storyminimarket.py').read(); assert code.count(MARK)==1,'storyminimarket.py must have %r once'%MARK
exec(code.split(MARK)[0])

shop_=shop('hypermarketbadge.py','# ---- who cheers')
# the front shelf, two steps of corn, built before cast(): storykit.py takes the name T, which the textures need.
# The fan, the rice cooker and the boxes of the badge make room. The flags stay
exec('''
keep=[D['flags'],*D['flags'].children_recursive]
for o in coll('Goods').objects:
    if o not in keep: o.hide_render=True
# the name of the shop a little lower, or a tablet has the dots of the lines on its letters
board=[o for o in coll('Room').objects if o.type=='MESH' and abs(o.dimensions.x-2.8)<.01 and abs(o.dimensions.z-.66)<.01]
assert len(board)==1,board
for o in board+[D['nn']]: o.location.z-=.24
into('Shelf'); wood=calm('shelf-wood','#c98a4b'); edge=calm('shelf-edge','#a86a33')
for x in(-1.5,-.82): block(x,x+.03,-.3,.12,CT,CT+.3,edge)
for z,y in((CT+.05,-.27),(CT+.23,-.07)):
    block(-1.5,-.79,y,y+.19,z-.025,z,wood); block(-1.5,-.79,y-.02,y,z-.035,z+.015,edge)
    for i in range(4): good('jagung',(-1.38+.16*i,y+.09,z+.005),12*(i%3-1)).scale=(.75,.75,.75)
''',shop_)
cast(shop_,"dict(Tala=(tala,1.0),Bimo=(bimo,1.0),Nenek=(nenek,.98),Kakek=MARKET['Kakek'],**{n:HYPERMARKET[n] for n in('Kupon','Gamer','Piyama','Kuat','Kembar','Kembar_2')})")

# ---- the opening ----
# a little higher than CAMERA, so that the children stand over the buttons
render(shop_,'1',((.28,-8,2.1),5.8,27),dict(Kakek=(-.62,.45,14,'Counter',0),Nenek=(.14,.45,-8,'StoryHand0',0),Bimo=(.82,.45,-14,'StoryCheer',1),Tala=(1.42,.45,-18,'StoryCheer',1)),('Kakek','Nenek','Bimo','Tala'),shop_['show'])

# ---- the long queue, before the counter from its middle to the left edge and on behind the first ones ----
shop_['coll']('Shelf').hide_render=True
QUEUE=dict(Kupon=(.18,-.66,30,'Idle',1),Gamer=(-.3,-.62,28,'Idle',0),Piyama=(-.78,-.55,28,'Idle',1),Kuat=(-1.3,-.42,30,'Idle',1),Kembar=(-1.78,-.45,32,'Idle',1),Kembar_2=(-2.06,-.1,32,'Idle',1))
render(shop_,'2',((-.08,-8,2.1),6.2,32),dict(QUEUE,Bimo=(.9,.45,-20,'StoryThink',1),Tala=(1.5,.45,-18,'Counter',1)),('Kupon','Gamer','Piyama','Kuat','Kembar','Kembar_2','Bimo','Tala'),shop_['show'])

GAME=shop_['GAME']
if GAME and SCALE==4:
    os.makedirs(GAME,exist_ok=True); shop_['shut'](GAME+'scene-grandopening-shut.webp')
    for k in SPOTS: shop_['two_sizes'](shop_['OUT']+k+'.png',GAME+'scene-grandopening-'+k,60)
    open(GAME+'scene-grandopening-eyes.json','w').write(json.dumps(SPOTS)+'\n')

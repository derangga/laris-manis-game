# The two pictures of scene 5, "Toko yang lebih besar": Kakek Caping and Mas Koki bring their goods to the full
# minimarket, and Nenek with Bimo and Tala, whose notebook lies closed on the counter. And their shut eyes.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/storyhypermarket.py -- /tmp/besar ../../../apps/web/src/story
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the pictures, the sheet of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft,
# without the shut eyes and the files of the game.
import os,sys,json
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
MARK='# ---- the busy bakery'
code=open(HERE+'storyminimarket.py').read(); assert code.count(MARK)==1,'storyminimarket.py must have %r once'%MARK
exec(code.split(MARK)[0])

mini=shop('minimarketbadge.py','# ---- who cheers')
# what is on the counter, built before cast(): storykit.py takes the name T, which the textures need. The fruit and the packs of the badge make room
exec('''
for o in coll('Goods').objects:
    if o.name.startswith(('fr','bx','lb')): o.hide_render=True
def laid(name,make):
    "a new collection `name` with what `make` puts on the counter"
    into(name); make(); return coll(name)
def crops():
    for at,kind,spots in((-.8,'jagung',(-.13,0,.13)),(.02,'tomat',(-.09,.09))):
        tray(at,-.1,CT,r=.23)
        for i,x in enumerate(spots): good(kind,(at+x,-.1+.05*(i%2),CT+.012),12*(i-1)).scale=(.8,.8,.8)
def notebook():
    block(.62,.9,-.2,.02,CT,CT+.014,calm('nb-cover','#2a62b8'))
    block(.63,.89,-.19,.01,CT+.014,CT+.04,calm('nb-pages','#fff7ea'))
    block(.62,.9,-.2,.02,CT+.04,CT+.054,calm('nb-cover','#2a62b8'))
    block(.82,.845,-.205,.025,CT,CT+.058,calm('nb-band','#e8503f'))
CROPS=laid('Crops',crops); NOTE=laid('Note',notebook)
''',mini)
CROPS,NOTE=mini['CROPS'],mini['NOTE']
cast(mini,"dict(Tala=(tala,1.0),Bimo=(bimo,1.0),Nenek=(nenek,.98),Kakek=MARKET['Kakek'],Koki=MARKET['Koki'])")

CROPS.hide_render,NOTE.hide_render=False,True
render(mini,'1',CAMERA,dict(Kakek=(-1.02,.45,16,'Counter',1),Koki=(-.22,.45,4,'Counter',1),Nenek=(.82,.45,-20,'Counter',0)),('Kakek','Koki','Nenek'),mini['show'])
CROPS.hide_render,NOTE.hide_render=True,False
render(mini,'2',CAMERA,dict(Bimo=(-.98,.45,18,'Counter',1),Nenek=(-.2,.45,-6,'StoryHand0',1),Tala=(.82,.45,-18,'Counter',1)),('Bimo','Nenek','Tala'),mini['show'])

GAME=mini['GAME']
if GAME and SCALE==4:
    os.makedirs(GAME,exist_ok=True); mini['shut'](GAME+'scene-hypermarket-shut.webp')
    for k in SPOTS: mini['two_sizes'](mini['OUT']+k+'.png',GAME+'scene-hypermarket-'+k,60)
    open(GAME+'scene-hypermarket-eyes.json','w').write(json.dumps(SPOTS)+'\n')

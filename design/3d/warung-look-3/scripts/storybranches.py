# The two pictures of scene 7, "Ayo berangkat": Om Koper and Tante Pantai with Nenek in the hypermarket, and
# Nenek, Bimo and Tala with their bags at the bus station of the World 5 map. And their shut eyes.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/storybranches.py -- /tmp/berangkat ../../../apps/web/src/story
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the pictures, the sheet of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft,
# without the shut eyes and the files of the game.
import os,sys,json
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
MARK='# ---- the busy bakery'
code=open(HERE+'storyminimarket.py').read(); assert code.count(MARK)==1,'storyminimarket.py must have %r once'%MARK
exec(code.split(MARK)[0])
HIGH=((.28,-8,2.1),5.8,27)     # as the opening of the hypermarket, so that everyone stands over the buttons

# ---- the travelers in the hypermarket ----
shop_=shop('hypermarketbadge.py','# ---- who cheers')
exec('''
# the name of the shop a little lower, or a tablet has the dots of the lines on its letters
board=[o for o in coll('Room').objects if o.type=='MESH' and abs(o.dimensions.x-2.8)<.01 and abs(o.dimensions.z-.66)<.01]
assert len(board)==1,board
for o in board+[D['nn']]: o.location.z-=.24
# the pale boxes of the badge make room, and the rice cooker moves to the gap beside Tante Pantai
for o in coll('Goods').objects:
    if o.name.startswith(('bx','lb')): o.hide_render=True
D['penanak'].location.x+=.42
''',shop_)
cast(shop_,"dict(Tala=(tala,1.0),Nenek=(nenek,.98),Koper=MINIMARKET['Koper'],Pantai=MINIMARKET['Pantai'])")
render(shop_,'1',HIGH,dict(Koper=(-1.2,.45,16,'Counter',1),Pantai=(-.1,.45,4,'StoryHand0',1),Nenek=(1.02,.45,-18,'StoryCheer',1)),('Koper','Pantai','Nenek'),shop_['show'])

# ---- the bus station, with the terminal and the bus of the World 5 map. Their bags wait on a bench ----
station=shop('hypermarketmap.py','sunlight(); world()')
exec('''
sunlight(); lawn_ground(); skyline()
into('Props')
t=terminal(); t.location=(-.75,2.6,0); t.scale=(1.15,)*3
b=bus(); b.location=(1.9,1.7,0); b.scale=(1.05,)*3
box('walk',(14,2.6,.02),(0,1.2,.012),toon('hmm-walk','#e9e0d2',rim=0,ao=0),.004)
for x,y,r in((-3.6,6.5,.8),(2.9,8.5,.9),(5.2,6.,.8)): leaves('tree',(x,y,r),r,('#3f8a45','#7ab94e'),n=430,size=.22)
wood_=toon('bench','#c98a4b'); iron=toon('bench-leg','#8d86a8')
box('seat',(3.2,.34,.07),(.05,-.02,CT-.035),wood_,.02)
for x in(-1.4,1.5): box('foot',(.09,.26,CT-.07),(x,-.02,(CT-.07)/2),iron,.02)
dark=toon('bag-grip','#4a4258')
def bag(x,w,h,c,c2):
    y=-.04; box('bag',(w,.22,h),(x,y,CT+h/2),toon('bag'+c,c,gloss=.3),.07); box('pocket',(w*.62,.03,h*.44),(x,y-.115,CT+h*.32),toon('bag'+c2,c2),.012)
    tube('grip',[(x-w*.2,y,CT+h-.01),(x-w*.14,y,CT+h+.07),(x+w*.14,y,CT+h+.07),(x+w*.2,y,CT+h-.01)],.017,dark,seg=8,n=20)
bag(-.47,.34,.24,'#ffc53d','#e29a1f'); bag(.55,.36,.26,'#3f8fd6','#2a62b8'); bag(1.42,.3,.3,'#e0685c','#b9433a')
for o in coll('Props').objects:
    if o.type=='MESH' and o.name.startswith(('bag','pocket','seat','foot')): outline(o,.0035)
far_light(('Props',))
''',station)
cast(station,"dict(Tala=(tala,1.0),Bimo=(bimo,1.0),Nenek=(nenek,.98))")
station['SHEET']=shop_['SHEET']     # one sheet for both
render(station,'2',HIGH,dict(Tala=(-.95,.45,16,'StoryCheer',1),Nenek=(.05,.45,-4,'StoryHand0',1),Bimo=(1.0,.45,-16,'Counter',1)),('Tala','Nenek','Bimo'),station['show'])

GAME=shop_['GAME']
if GAME and SCALE==4:
    os.makedirs(GAME,exist_ok=True); station['shut'](GAME+'scene-branches-shut.webp')
    for ns,k in((shop_,'1'),(station,'2')): station['two_sizes'](ns['OUT']+k+'.png',GAME+'scene-branches-'+k,60)
    open(GAME+'scene-branches-eyes.json','w').write(json.dumps(SPOTS)+'\n')

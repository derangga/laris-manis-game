# The four pictures of scene 8: Teh Syal, Pak Dalang and Bli Selancar with Nenek in the branches of Bandung,
# Yogyakarta and Bali, and Nenek with Bimo and Tala in the branch of Jakarta. The goods of the city lie on the
# counter. And their shut eyes, a sheet for each city, so that a city loads only its own.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/storycities.py -- /tmp/kota ../../../apps/web/src/story
# Writes the large pictures to the first folder. With a second one, it also writes the files of the game
# there: the pictures, the sheets of shut eyes and their places. It needs ffmpeg. SCALE=1 makes a draft,
# without the shut eyes and the files of the game. CITY=bali makes one city.
import os,sys,json
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
MARK='# ---- the busy bakery'
code=open(HERE+'storyminimarket.py').read(); assert code.count(MARK)==1,'storyminimarket.py must have %r once'%MARK
exec(code.split(MARK)[0])
HIGH=((.28,-8,2.1),5.8,27)     # as the pictures of "Ayo berangkat", so that everyone stands over the buttons

def city_shop(city):
    "the shop of the badge of World 6, in this city: without the sign of 6-4 and without its cloths"
    code=open(HERE+'branchbadge.py').read().split('# ---- who cheers'); assert len(code)==2 and code[0].count("branch('jakarta')")==1
    ns=dict(__file__=HERE+'branchbadge.py'); exec(code[0].replace("branch('jakarta')",'branch(%r)'%city),ns); return ns

# what is on the counter: maker of branchgoods.py or branch3.py, x, y, turn, size
def lay(ns,things):
    ns['THINGS']=things
    exec('''
into('Counter_Goods')
for maker,x,y,turn,k in THINGS:
    made=maker((x,y,CT),turn)[0]; made.scale=(k,)*3
    for o in made.children_recursive:
        if o.type=='MESH' and not o.name.startswith('flat'): outline(o,.004/k)
''',ns)

def city(name,people,goods,places):
    if os.environ.get('CITY',name)!=name: return
    ns=city_shop(name); lay(ns,[(ns[maker],*at) for maker,*at in goods])
    cast(ns,"dict(Tala=(tala,1.0),Nenek=(nenek,.98),%s)"%people)     # storykit.py bends Tala's skeleton
    render(ns,name,HIGH,places,tuple(places),ns['show'])
    if ns['GAME'] and SCALE==4:
        game=ns['GAME']; os.makedirs(game,exist_ok=True); ns['shut'](game+'scene-%s-shut.webp'%name)
        ns['two_sizes'](ns['OUT']+name+'.png',game+'scene-%s-1'%name,60)
        open(game+'scene-%s-eyes.json'%name,'w').write(json.dumps({'1':SPOTS[name]})+'\n')

city('bandung',"Syal=BRANCH['Syal']",
    [('syal3',-.2,-.08,8,.46),('syal3',.2,-.12,-10,.46)],
    dict(Syal=(-.9,.45,14,'StoryHand0',1),Nenek=(.95,.45,-16,'Counter',0)))
city('yogya',"Dalang=BRANCH['Dalang']",
    [('bakpia_plate',-.3,-.1,6,.95),('batik3',.22,-.06,-10,.5)],
    dict(Dalang=(-.92,.45,14,'StoryHand0',1),Nenek=(.95,.45,-16,'Counter',0)))
city('bali',"Selancar=BRANCH['Selancar']",
    [('gelang3',-.3,-.1,8,.4),('gelang3',0,-.14,0,.4),('gelang3',.3,-.1,-8,.4)],
    dict(Selancar=(-.92,.45,14,'StoryHand0',1),Nenek=(.95,.45,-16,'Counter',0)))
city('jakarta',"Bimo=(bimo,1.0)",
    [('syal3',-.72,-.1,8,.4),('bakpia_plate',0,-.13,0,.8),('batik3',.34,-.08,-4,.42),('gelang3',.64,-.12,-8,.36)],
    dict(Nenek=(-1.14,.45,12,'StoryHand0',0),Tala=(-.36,.45,6,'StoryCheer',1),Bimo=(1.02,.45,-14,'Counter',1)))

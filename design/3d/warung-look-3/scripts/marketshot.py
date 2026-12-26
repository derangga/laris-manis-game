# Pictures of the market, seen by the cameras of the game: work, pay, queue, queue2, queue3, wide, goods-near, goods-phone
#   $B -b --factory-startup -P scripts/marketshot.py -- OUT name
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'; NAME=ARGS[1]
import bpy; bpy.ops.wm.read_homefile(use_empty=True)
exec(open(HERE+"scene3.py").read()); exec(open(HERE+"marketpeople3.py").read()); exec(open(HERE+"market3.py").read())
s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
for n in w.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
def close():
    "the close camera of World 1, moved left, up and back: the same turn and angle"
    a=Vector((-.72,-4.85,2.8)); b=Vector((-.72,.1,.86)); m=Vector((-.58,-1.09,.67)); camera('Close',a+m,b+m,36)
WHO={**MARKET,**MAKE}; F={}
def person(n,x,y,turn,move,frame,mood=0):
    f,sc=WHO[n]; o=F[n]=rigged(f,n,sc); put(o,x,y,turn)
    if not bpy.data.actions.get('Idle'): movements(o)
    a=bpy.data.actions[move]; ad=o.animation_data_create(); t=ad.nla_tracks.new(); st=t.strips.new(move,int(100-frame),a); st.action_slot=a.slots[0]; st.repeat=3 if a.use_cyclic else 1; st.extrapolation='HOLD'
    b=next(c for c in o.children if c.name.startswith(n+'_Body')); b['mood']=mood; b.update_tag(); return o
def lines():
    for c in('Goods','Cat'):
        for o in coll(c).objects:
            if o.type=='MESH' and not o.name.startswith(('tr','rim','in','nn','cl')): outline(o,.0028)
s.frame_set(100)
if NAME.startswith('goods'):
    # all seven in a row on the counter, as large as in the game; then the notes
    market_stall(); paving(); into('Goods')
    for i,k in enumerate(GOODS): x=-1.26+i*.42; tray(x,-.1,CT,r=.185); good(k,(x,-.1,CT+.012))
    uang(10,(-.95,-.62,.75)); uang(20,(-.65,-.62,.75)); lines(); close()
    c=bpy.data.objects['Close']; c.location.x=0
    if NAME=='goods-phone': c.data.angle=2*math.atan(math.tan(radians(18))*600/408); c.location.x=0; render(OUT+NAME+'.png','Close',1200,720,24)
    if NAME=='goods-near': c.data.angle=radians(27.5); c.rotation_euler=(Vector((0,-.1,.72))-c.location).to_track_quat('-Z','Y').to_euler(); render(OUT+NAME+'.png','Close',1800,620,24)
else:
    market(); BASKET.clear()
    who,g1,g2=dict(work=('Koki','pisang','tomat'),pay=('Ojek','ikan','cabai'),queue=('Tante','kelapa','wortel'),queue2=('Koki','jagung','tomat'),queue3=('Kakek','pisang','ikan'),wide=('Adik','jagung','pisang'))[NAME]
    good(g1,(-.95,-.1,CT+.012)); good(g2,(-.35,-.1,CT+.012)); oyen((1.12,-.03,CT),-14,.92); lines()
    person('Tala',.42,.52,-6,'Counter',10,1)
    person(who,-1.92,-.36,26,'Pay' if NAME=='pay' else 'Ask',20 if NAME=='pay' else 16,1)
    rest=[n for n in('Tante','Kakek','Adik','Ojek','Koki') if n!=who]
    for (x,y,t),n in list(zip(((-3.12,.18,38),(-2.8,1.3,26),(-2.4,2.4,14),(-3.8,2.9,30)),dict(queue2=['Ojek','Adik','Kakek','Tante'],queue3=['Koki','Adik','Bapak','Kid']).get(NAME,rest)))[:4 if 'queue' in NAME else 1]: person(n,x,y,t,'Idle',20)
    if 'queue' not in NAME: person('Bapak',-3.3,4.7,80,'Walk',5); person('Ibu',.9,5.35,-75,'Walk',12)
    if NAME=='pay': uang(20,(-1.46,-.93,.98))
    if NAME=='wide': camera('Wide',(-.45,-11.6,6.0),(-.45,1.6,1.12),35); person('Nenek',.95,1.0,-18,'Idle',5,1)
    else: close()
    cam='Wide' if NAME=='wide' else 'Close'
    render(OUT+NAME+'.png',cam,1224,780 if NAME=='wide' else 1080,24)

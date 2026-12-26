# Pictures of the bakery through the cameras of the game, with people in it, twice as large as the scene of a phone:
# room-wide-, room-rest- and room-mid-<size>.png, wedding.png and closed.png (by day, without the evening light).
#   $B -b --factory-startup -P scripts/bakeryshot.py -- OUT [name ...]
import os,sys,math
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'; ONLY=ARGS[1:]
import bpy; bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','marketpeople3.py','bakerypeople3.py','market3.py','bakery3.py'): exec(open(HERE+n).read())
from mathutils import Quaternion
s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
for n in w.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
s.frame_set(100)
bakery()
into('Sky'); obj('sky',([(-40,30,-6),(40,30,-6),(40,30,20),(-40,30,20)],[],[(0,1,2,3)]),flat('sky','#a9dff0'),smooth=False)
# the cameras of the game: the market's two, and the drawer view, wider and lower than the close one
m=Vector((-.58,-1.09,.67)); wide=camera('Look_Wide',(-.45,-11.6,6.0),(-.45,1.6,1.12),35); near=camera('Look_Count',Vector((-.72,-4.85,2.8))+m,Vector((-.72,.1,.86))+m,36)
rest=camera('Rest',near.location,Vector((-.72,.1,.86))+m,math.degrees(2*math.atan(math.tan(radians(18))/.85))); rest.rotation_euler=(near.rotation_euler.to_quaternion()@Quaternion((1,0,0),-.056)).to_euler()
mid=camera('Mid',near.location,Vector((-.72,.1,.86))+m,36); mid.location=wide.location.lerp(near.location,.5); mid.rotation_euler=wide.rotation_euler.to_quaternion().slerp(rest.rotation_euler.to_quaternion(),.5).to_euler(); mid.data.angle=(wide.data.angle+rest.data.angle)/2
for c in(wide,near,rest,mid): c.data.sensor_fit='HORIZONTAL'
WHO={**MARKET,**MAKE,**BAKERY}; BASKET.clear()
def person(n,x,y,turn,move,frame,mood=0):
    f,sc=WHO[n]; o=rigged(f,n,sc); put(o,x,y,turn)
    if not bpy.data.actions.get('Idle'): movements(o)
    a=bpy.data.actions[move]; ad=o.animation_data_create(); t=ad.nla_tracks.new(); st=t.strips.new(move,int(100-frame),a); st.action_slot=a.slots[0]; st.repeat=3 if a.use_cyclic else 1; st.extrapolation='HOLD'
    b=next(c for c in o.children if c.name.startswith(n+'_Body')); b['mood']=mood; b.update_tag(); return o
person('Tala',.62,.52,-10,'Counter',10,1); nenek=person('Nenek',0,1.02,-12,'Idle',5,1); oyen((1.12,-.03,CT),-14,.92)
person('Pos',-1.92,-.36,26,'Ask',16,1)
for n,(x,y,t) in zip(('Guru','Kribo','Mempelai','Pengantin'),((-3.12,.18,38),(-2.8,1.3,26),(-2.4,2.4,14),(-3.8,2.9,30))): person(n,x,y,t,'Idle',20)
for c in('Cat',):
    for o in coll(c).objects:
        if o.type=='MESH': outline(o,.0028)
# where the game puts the cake and the closed boxes
CAKE=(-.62,-.1,CT); BOXES=((-1.07,.13,CT),(-1.07,.13,CT+.2))
def family(e): return [e,*e.children_recursive]
CAKES=[part(n,CAKE) for n in('Cake_Stand','Cake_1','Cake_2','Cake_3','Cake_Top')]; KOTAK=[part('Kotak',p) for p in BOXES]; FLOWERS=part('Flowers'); BLIND=part('Blind'); NOTE=uang(20,(-1.25,-.15,CT+.006)); NOTE.rotation_euler=(radians(-90),0,0)
for e in CAKES+KOTAK: lines_of(e)
def show(groups,on):
    for e in groups:
        for o in family(e): o.hide_render=not on
SIZES=dict(phone=(816,720),large=(1224,780),tablet=(816,960))
def shot(name,cam,size,cake=False,boxes=True,flowers=False,closed=False):
    if ONLY and name not in ONLY: return
    show(CAKES,cake); show(KOTAK,boxes); show([FLOWERS],flowers); show([BLIND],closed)
    render(OUT+name+'.png',cam,*SIZES[size],16)
for k in SIZES: shot('room-rest-'+k,'Rest',k); shot('room-wide-'+k,'Look_Wide',k,boxes=False)
shot('room-mid-phone','Mid','phone'); shot('wedding-mid','Mid','phone',cake=True,flowers=True)
for k in('phone','large'): shot('wedding-'+k,'Rest',k,cake=True,flowers=True)
shot('wedding-wide','Look_Wide','large',cake=True,flowers=True)
nenek.location=(-.01,.8,0); shot('wedding-helping','Rest','phone',cake=True,flowers=True)
show([NOTE],False)
for n in bpy.data.objects:
    if n.name in('Pos','Guru','Kribo','Mempelai','Pengantin'): show([n],False)
shot('closed-rest','Rest','large',boxes=False,closed=True); shot('closed-wide','Look_Wide','large',boxes=False,closed=True)
# how high the table's edge and the things over it are, on a scene of 360
from bpy_extras.object_utils import world_to_camera_view as view
s.render.resolution_x,s.render.resolution_y=408,360; bpy.context.view_layer.update()
for label_,p in(('table far edge',(-1,TABLE_Y,table_height())),('counter front top',(-1,-.335,CT)),('open hand',(-1.45,-.45,.76)),('note held out',(-1.41,-.47,.77)),('note on counter',(-1.25,-.15,CT)),('foot of cake',(CAKE[0],CAKE[1]-.21,CT))):
    print('Y',label_,round((1-view(s,rest,Vector(p)).y)*360,1))
print('TABLE',TABLE_Y,round(table_height(),3))

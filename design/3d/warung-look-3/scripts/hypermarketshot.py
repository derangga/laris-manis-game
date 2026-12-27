# Pictures of the hypermarket as the game's cameras see it, at the sizes of the scene on a small phone (640 x 360,
# 408 x 360 beside the number panel) and a wide one (844 x 390, 612 x 390), 2x. A red line in no picture: the page
# covers the lower 147 points with the belt and its goods.
#   $B -b --factory-startup -P scripts/hypermarketshot.py -- OUT name...
# names: day count night closed rush big (default: all)
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'; NAMES=ARGS[1:] or ['day','count','night','closed','rush','big']
import bpy; bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','marketpeople3.py','bakerypeople3.py','market3.py','minimarket3.py','hypermarketgoods.py','hypermarket3.py'): exec(open(HERE+n).read())
exec(open(HERE+'rig.py').read())
s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
for n in w.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
m_=Vector((-.58,-1.09,.67)); A=Vector((-.72,-4.85,2.8))+m_; B=Vector((-.72,.1,.86))+m_
camera('Wide',(-.45,-11.6,6.0),(-.45,1.6,1.12),35); camera('Drawer',A,B,36)
d=bpy.data.objects['Drawer']; d.rotation_euler=(d.rotation_euler.to_matrix()@Matrix.Rotation(-.056,3,'X')).to_euler(); d.data.angle=2*math.atan(math.tan(radians(18))/.85)
for c in('Wide','Drawer'): bpy.data.objects[c].data.sensor_fit='HORIZONTAL'
# ---- the evening of the shader: renderer.ts, `dusk`, with the Site of the report ----
LAMP=LAMP_AT; SHOP=SHOP_AT
def evening_light(group):
    n=N(type('M',(),{'node_tree':group})); e=next(x for x in group.nodes if x.type=='EMISSION'); src=e.inputs[0].links[0].from_socket
    p=n.add('ShaderNodeNewGeometry').outputs['Position']
    def glow(at,sx,k):
        d=n.add('ShaderNodeVectorMath',operation='SUBTRACT',ins={0:p}); d.inputs[1].default_value=at
        q=n.add('ShaderNodeVectorMath',operation='MULTIPLY',ins={0:d.outputs[0]}); q.inputs[1].default_value=(sx,1,1)
        r=n.add('ShaderNodeVectorMath',operation='DOT_PRODUCT',ins={0:q.outputs[0],1:q.outputs[0]}).outputs['Value']
        return n.math('POWER',2.718282,n.math('MULTIPLY',r,-k))
    g=n.math('ADD',glow(LAMP,1,.5),glow(SHOP,.75,.9))
    warm=n.add('ShaderNodeVectorMath',operation='SCALE',ins={0:(1.,.62,.28)}); n.l.new(g,warm.inputs[3])
    f=n.add('ShaderNodeVectorMath',operation='ADD',ins={0:warm.outputs[0]}); f.inputs[1].default_value=(.36,.25,.5)
    dusk=n.add('ShaderNodeValue'); dusk.name='dusk'; dusk.outputs[0].default_value=0
    c=n.mix(dusk.outputs[0],(1,1,1,1),f.outputs[0]); n.l.new(n.mix(1.,src,c,'MULTIPLY'),e.inputs[0])
evening_light(toon_group())
def dusk(v): toon_group().nodes['dusk'].outputs[0].default_value=v
# ---- the scene ----
room(); parts()
def parts_of(name): return [o for o in coll('Goods').objects if o.type=='EMPTY' and o.name.startswith(PARTS[name])][0]
def show(*names):
    for name in PARTS:
        e=parts_of(name); off=name not in names
        for o in [e,*e.children_recursive]: o.hide_render=off
WHO={**MAKE,**MARKET,**BAKERY}; F={}
def person(n,x,y,turn,move,frame,mood=0):
    f,sc=WHO[n]; o=F[n]=rigged(f,n,sc); put(o,x,y,turn)
    if not bpy.data.actions.get('Idle'): movements(o)
    a=bpy.data.actions[move]; ad=o.animation_data_create(); t=ad.nla_tracks.new(); st=t.strips.new(move,int(100-frame),a); st.action_slot=a.slots[0]; st.repeat=3 if a.use_cyclic else 1; st.extrapolation='HOLD'
    b=next(c for c in o.children if c.name.startswith(n+'_Body')); b['mood']=mood; b.update_tag(); return o
def hide(n,off):
    for o in [F[n],*F[n].children_recursive]: o.hide_render=off
def people(names):
    for n in F: hide(n,n not in names)
s.frame_set(100)
person('Tala',.62,.52,-10,'Counter',10,1); person('Nenek',0,1.02,-12,'Idle',5,1); oyen((1.12,-.03,CT),-14,.92)
into('Bag'); box('bag',(.26,.16,.28),(.95,-.12,CT+.14),red_(),.02); tube('bh',[(.88,-.12,CT+.27),(.9,-.12,CT+.37),(1.0,-.12,CT+.37),(1.02,-.12,CT+.27)],.012,red_(),seg=6,n=10)
person('Guru',-1.92,-.36,26,'Ask',16,1); person('Ojek',-3.12,.18,38,'Idle',20); person('Koki',-2.8,1.3,26,'Idle',40)
person('Tante',-2.4,2.4,20,'Idle',10,1); person('Kakek',-3.8,2.9,34,'Idle',30)
for o in coll('Cat').objects:
    if o.type=='MESH': outline(o,.0028)
SIZES=dict(small=(408,360),wide=(612,390)); LOWER=.36
def shots(name,cam,sizes=SIZES):
    for k,(w,h) in sizes.items():
        # on a wide phone the game hangs the sign lower, as `holiday.lower` of the minimarket does
        for n in('Buka','Obral'): parts_of(n).location.z=-LOWER if k=='wide' else 0
        render(OUT+name+'-'+k+'.png',cam,w*2,h*2,12)
def at(n,loc):
    parts_of(n).location=loc
ALL=['Tala','Nenek','Guru','Ojek','Koki']
for name in NAMES:
    dusk(0); people(ALL); show('View_Day','Buka')
    if name=='day': shots('day','Wide'); render(OUT+'day-tablet.png','Wide',816,960,12)
    elif name=='count': shots('count','Drawer'); show('View_Day'); people(['Tala','Nenek','Guru']); shots('count-nosign','Drawer',dict(small=(408,360)))
    elif name=='night': show('View_Night','Bulbs','Obral'); people(ALL[:4]+['Koki']); shots('night','Drawer'); shots('night-walkin','Wide')
    elif name=='closed':
        dusk(1); show('View_Evening','Shutter'); people(['Tala','Nenek']); shots('closed-wide','Wide'); shots('closed','Drawer')
        show('View_Evening'); shots('evening','Drawer',dict(small=(408,360)))
    elif name=='rush': show('View_Day'); people(ALL+['Tante','Kakek']); shots('rush','Drawer')
    elif name=='big':
        show('View_Day','Kipas'); people(['Tala','Nenek','Guru']); at('Kipas',(-.62,-.1,CT)); shots('big-fan','Drawer')
        show('View_Day','Penanak'); at('Penanak',(-.62,-.1,CT)); shots('big-cooker','Drawer',dict(small=(408,360)))

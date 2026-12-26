# Pictures of the minimarket as the game's cameras see it: room-wide-*, room-rest-* (the drawer view), choose-day,
# choose-evening and closed, at the sizes of the scene on three screens, 2x.
#   $B -b --factory-startup -P scripts/minimarketshot.py -- OUT name...
# names: wide rest choose-day choose-evening closed (default: all)
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'; NAMES=ARGS[1:] or ['wide','rest','choose-day','choose-evening','closed']
import bpy; bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','marketpeople3.py','bakerypeople3.py','minimarketpeople3.py','market3.py','minimarket3.py'): exec(open(HERE+n).read())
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
LAMP=LAMP_AT; SHOP=(-.9,.2,1.25)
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
WHO={**MAKE,**MINIMARKET}; F={}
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
into('Bag'); box('bag',(.26,.16,.28),(.62,-.1,CT+.14),red_(),.02); tube('bh',[(.55,-.1,CT+.27),(.57,-.1,CT+.37),(.67,-.1,CT+.37),(.69,-.1,CT+.27)],.012,red_(),seg=6,n=10)
person('Satpam',-1.92,-.36,26,'Ask',16,1); person('Dino',-3.12,.18,38,'Idle',20); person('Lari',-2.8,1.3,26,'Idle',40)
person('Koper',-1.92,-.36,26,'Ask',16,1); person('Pantai',-.95,-.7,8,'Idle',20,1)
for o in coll('Cat').objects:
    if o.type=='MESH': outline(o,.0028)
def shot(name,cam,w,h):
    render(OUT+name+'.png',cam,w*2,h*2,16)
SIZES=dict(small=(408,360),wide=(612,390),tablet=(408,480))
for name in NAMES:
    dusk(0); show('View_Day'); people(['Tala','Nenek','Satpam','Dino','Lari'])
    if name in('wide','rest'):
        for k,(w,h) in SIZES.items(): shot('room-%s-%s'%(name,k),'Wide' if name=='wide' else 'Drawer',w,h)
    elif name.startswith('choose'):
        people(['Tala','Nenek','Koper','Pantai'])
        if name=='choose-evening': dusk(.5); show('View_Evening','Flags','Libur')
        for k,(w,h) in SIZES.items(): shot(name+'-'+k,'Drawer',w,h)
        shot(name+'-walkin','Wide',408,360)
    elif name=='closed':
        dusk(.5); show('View_Evening','Shutter'); people(['Tala','Nenek'])
        shot('closed-wide','Wide',612,390); shot('closed-rest','Drawer',408,360)

# Pictures of a shop of World 6 as the game's cameras see it, at the sizes of the scene on a small phone (640 x 360,
# 408 x 360 beside the number panel), a wide one (844 x 390, 612 x 390) and a tablet (1024 x 768, 408 x 480), 2x.
# The page covers the lower 147 points with the belt and its goods. The room is as light as its export makes it.
#   $B -b --factory-startup -P scripts/branchshot.py -- CITY OUT [name...]
# names: day (the shift at the counter), walk (as one walks in), closed (behind the result of a failed shift),
# cheer (behind that of a passed one), evening (the shift with the blind down), and for jakarta sign0 to sign3
# (the shift with that many cloths gone) (default: all)
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; CITY=ARGS[0]; OUT=os.path.abspath(ARGS[1])+'/'; NAMES=ARGS[2:] or ['day','walk','closed','cheer','evening']+(['sign0','sign1','sign2','sign3'] if CITY=='jakarta' else [])
import bpy; bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','marketpeople3.py','bakerypeople3.py','minimarketpeople3.py','hypermarketpeople3.py','branchpeople3.py','market3.py','minimarket3.py','branchgoods.py','branch3.py','ownkit.py','rig.py'): exec(open(HERE+n).read())
s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
for n in w.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
branch(CITY); finish()      # as the export: the baked ground and fewer triangles
for o in bpy.data.objects:
    if o.type=='MESH' and o.get('line'): outline(o,o['line'])
for c in('Look_Wide','Look_Count'): bpy.data.objects[c].data.sensor_fit='HORIZONTAL'
d=bpy.data.objects['Look_Count'].copy(); d.data=d.data.copy(); d.name='Drawer'; s.collection.objects.link(d)
d.rotation_euler=(d.rotation_euler.to_matrix()@Matrix.Rotation(-.056,3,'X')).to_euler(); d.data.angle=2*math.atan(math.tan(radians(18))/.85)
# the camera behind a result: backdrop.ts, CROP
b=bpy.data.objects['Look_Wide'].copy(); b.data=b.data.copy(); b.name='Back'; s.collection.objects.link(b)
ZOOM,RIGHT_,UP=1.42,-.22,-.173; b.data.angle=2*math.atan(math.tan(radians(17.5))/ZOOM); b.data.shift_x=RIGHT_*ZOOM/2
# ---- the evening of the shader: hypermarketshot.py has it ----
LAMP=LAMP_AT; SHOP=(-.9,.2,1.25)
src=open(HERE+'hypermarketshot.py').read(); exec(src[src.index('def evening_light'):src.index('# ---- the scene ----')])
def show(*names):
    for name in PARTS:
        e=next(o for o in coll('Goods').objects if o.type=='EMPTY' and o.name.startswith(PARTS[name]))
        for o in [e,*e.children_recursive]: o.hide_render=name not in names
WHO={**MAKE,**MARKET,**BRANCH}; F={}
def person(n,x,y,turn,move,frame,mood=0):
    f,sc=WHO[n]; o=F[n]=rigged(f,n,sc); put(o,x,y,turn)
    if not bpy.data.actions.get('Idle'): movements(o)
    a=bpy.data.actions[move]; ad=o.animation_data_create(); t=ad.nla_tracks.new(); st=t.strips.new(move,int(100-frame),a); st.action_slot=a.slots[0]; st.repeat=3 if a.use_cyclic else 1; st.extrapolation='HOLD'
    body=next(c for c in o.children if c.name.startswith(n+'_Body')); body['mood']=mood; body.update_tag(); return o
def gone():
    for o in list(F.values()):
        for k in [*o.children_recursive,o]: bpy.data.objects.remove(k,do_unlink=True)
    F.clear(); wipe('Cat'); wipe('Bag')
def cat_and_bag(bag=True):
    oyen((1.12,-.03,CT),-14,.92)
    for o in coll('Cat').objects:
        if o.type=='MESH': outline(o,.0028)
    if bag: into('Bag'); box('bag',(.26,.16,.28),(.62,-.1,CT+.14),red_(),.02); tube('bh',[(.55,-.1,CT+.27),(.57,-.1,CT+.37),(.67,-.1,CT+.37),(.69,-.1,CT+.27)],.012,red_(),seg=6,n=10)
def shift(who,waiting):
    "the one who pays, the two who wait, the child and Nenek, where market-place.ts has them"
    gone(); person('Tala',.62,.52,-10,'Counter',10,1); person('Nenek',0,1.02,-12,'Idle',5,1); cat_and_bag()
    person(who,-1.92,-.36,26,'Ask',16,1)
    for n,(x,y,t) in zip(waiting,((-3.12,.18,38),(-2.8,1.3,26))): person(n,x,y,t,'Idle',20)
def result(cheer):
    gone(); person('Tala',-.03,.52,-6,'Wave' if cheer else 'Idle',16 if cheer else 5,1 if cheer else 0); person('Nenek',.68,.61,-6,'Wave' if cheer else 'Idle',4,1 if cheer else 0); cat_and_bag(False)
SIZES=dict(small=(408,360),wide=(612,390),tablet=(408,480))
def shots(name,cam,sizes=SIZES):
    for k,(w,h) in sizes.items():
        if cam=='Back': b.data.shift_y=UP*ZOOM*h/(2*w)
        render(OUT+name+'-'+k+'.png',cam,w*2,h*2,12)
# what renderer.ts clears to, where the model has nothing
into('Sky'); SKIES=[obj('sky%d'%i,([(-60,30,-10),(60,30,-10),(60,30,30),(-60,30,30)],[],[(0,1,2,3)]),flat('sky%d'%i,'#%02x%02x%02x'%c),smooth=False) for i,c in enumerate(((169,223,240),(237,140,107)))]
s.frame_set(100)
for name in NAMES:
    closed=name in('closed','evening'); dusk(1 if closed else 0); SKIES[0].hide_render=closed; SKIES[1].hide_render=not closed
    # the sign of 6-4: up with its cloths in the shift, on the counter after a passed one, away after a failed one
    cloths=['Cloth_Laris','Cloth_Manis','Cloth_Jakarta'][int(name[-1]) if name.startswith('sign') else 0:]
    hung=[] if name=='closed' else ['Sign_Counter'] if name=='cheer' else ['Sign',*cloths]
    show(*(['View_Evening','Blind'] if closed else ['View_Day']),*hung)
    if name in('day','evening') or name.startswith('sign'): shift('Syal',('Dalang','Selancar')); shots(name,'Drawer')
    if name=='day': shift('Cilik',('Konten','Syal')); shots('day2','Drawer',dict(small=(408,360)))
    elif name=='walk': shift('Konten',('Cilik','Dalang')); shots('walk','Look_Wide')
    elif name in('closed','cheer'): result(name=='cheer'); shots(name,'Back')

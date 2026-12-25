# The map of World 1 in the village look: the road from the warung to the gate of the market.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/map.py -- /tmp/map ../../../apps/web/src/map
# Writes map.blend and the large pictures to the first folder. With a second one, it also writes the
# files of the game there: the map, both children standing and walking, and the road. It needs ffmpeg.
import os,sys,json,subprocess
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'; GAME=os.path.abspath(ARGS[1])+'/' if len(ARGS)>1 else None; os.makedirs(OUT,exist_ok=True)
import bpy; bpy.ops.wm.read_homefile(use_empty=True)
exec(open(HERE+"scene3.py").read())
s=bpy.context.scene
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for n in s.world.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'

# ---- the camera, and where a point of the 844 x 390 drawing lies on the ground ----
W,H,TALL=844,390,740            # a tablet shows more above the drawing, up to TALL
EYE=Vector((0,-17,7.6)); DOWN=radians(20); F=W/2/math.tan(radians(17.5))
def ground_at(px,py):
    r,u=(px-W/2)/F,(H/2-py)/F; d=Vector((r,cos(DOWN)+u*sin(DOWN),-sin(DOWN)+u*cos(DOWN))); return EYE+d*(-EYE.z/d.z)
def pixel(p):
    v=Vector(p)-EYE; f=v.y*cos(DOWN)-v.z*sin(DOWN); u=v.y*sin(DOWN)+v.z*cos(DOWN); return W/2+F*v.x/f,H/2-F*u/f,F/f
cam=bpy.data.objects.new('Map_Camera',bpy.data.cameras.new('Map_Camera')); s.collection.objects.link(cam); cam.location=EYE; cam.rotation_euler=(pi/2-DOWN,0,0)
cam.data.sensor_fit='HORIZONTAL'; cam.data.angle=radians(35); cam.data.shift_y=(TALL-H)/2/W; cam.data.clip_end=300

# ---- the road ----
SPOTS=[(200,306),(326,214),(466,304),(586,206)]                      # SPOTS of apps/web/src/map/spots.ts
WAY=[(112,230),(128,280)]+[(x,y+18) for x,y in SPOTS]+[(668,222),(738,178),(752,150)]
ROAD=spline([tuple(ground_at(*p)) for p in WAY],160)
def off_road(x,y): return min(math.hypot(x-p.x,(y-p.y)) for p in ROAD)
def stone_at(x,y): return -1
def dirt_at(x,y):
    a=.52-off_road(x,y)+.10*nz(x,y,1.3,9)
    q=ground_at(126,226); return max(a,.9*(1.1-math.hypot((x-q.x)/1.5,(y-q.y)/.8)+.2*nz(x,y,1.5,2)))

def placed(names,x,y,turn,scale):
    "moves whole collections as one thing"
    e=empty('place',(0,0,0)); 
    for c in names:
        for o in coll(c).objects:
            if o.parent is None and o is not e: o.parent=e
    e.location=(x,y,0); e.rotation_euler=(0,0,radians(turn)); e.scale=(scale,)*3; return e
def umbrella(x,y,c1,c2,h=2.0,r=1.0):
    tube('pole',[(x,y,0),(x,y,h+.1)],.035,wood('wood-up','#b9713a','#d28b4c',2),n=1)
    vs=[(x,y,h+.42)];fs=[];mi=[];k=8;m=4
    for j in range(1,m+1):
        for i in range(k*4): a=2*pi*i/(k*4); q=j/m; rr=r*q*(1-.05*abs(sin(a*k/2))*q); vs.append((x+cos(a)*rr,y+sin(a)*rr,h+.42-.50*q**1.7))
    n=k*4
    for i in range(n): fs.append((0,1+i,1+(i+1)%n)); mi.append((i//4)%2)
    for j in range(m-1):
        for i in range(n): a=1+j*n+i; b=1+j*n+(i+1)%n; fs.append((a,a+n,b+n,b)); mi.append((i//4)%2)
    o=obj('umbrella',(vs,[],fs),[toon('um'+c1,c1),toon('um'+c2,c2)]); o.data.polygons.foreach_set('material_index',mi); s_=o.modifiers.new('t','SOLIDIFY'); s_.thickness=.02
def crate(x,y,turn,kind):
    e=empty('crate',(x,y,0),turn); w=wood('wood-top','#f2b95c','#ffd383',0); d=wood('wood-dark','#b9713a','#d28b4c',0)
    for z in(.08,.2,.32):
        for q in(-1,1): box('cr',(.8,.035,.09),(0,q*.27,z),w,.008,parent=e); box('cr',(.035,.54,.09),(q*.4,0,z),w,.008,parent=e)
    for a in(-1,1):
        for b in(-1,1): box('cp',(.06,.06,.38),(a*.37,b*.24,.19),d,.008,parent=e)
    R=random.Random(kind+str(x)); c=dict(tomato='#ea4a36',mango='#f7b23a',lime='#7fbf3f')[kind]
    for i in range(26): ball('fr',.085,(R.uniform(-.33,.33),R.uniform(-.2,.2),.33+R.uniform(0,.09)),toon('fr'+kind,c,gloss=.5),e,seg=12)
def gate(x,y,turn):
    into('Gate'); up=wood('wood-up','#b9713a','#d28b4c',2); dk=wood('wood-dark','#b9713a','#d28b4c',0); e=empty('gate',(x,y,0),turn); teal=toon('teal','#1fa39a')
    for q in(-1,1): box('gp',(.2,.2,2.3),(q*1.15,0,1.15),up,.03,parent=e); box('gs',(.38,.38,.22),(q*1.15,0,.11),toon('cap','#e9dac6'),.04,parent=e); ball('gb',.15,(q*1.15,0,2.42),toon('gold','#f5c542'),e,seg=18)
    box('gt',(3.0,.17,.2),(0,0,2.06),dk,.03,parent=e); box('gt',(2.6,.13,.13),(0,0,1.62),dk,.03,parent=e)
    cs=['#e0453a','#fff3da','#ffc53d','#2f9f97','#fff3da','#ef7fae','#7db8f2']
    for i in range(7): t=-0.96+i*.32; obj('flag',([(t-.13,-.1,1.96),(t+.13,-.1,1.96),(t,-.13,1.66)],[],[(0,1,2)]),toon('flag'+cs[i],cs[i],ao=0),parent=e,smooth=False)
def fence(a,b,h=.62):
    a,b=Vector(a),Vector(b); L=(b-a).length; n=max(2,round(L/.27)); t=math.atan2(b.y-a.y,b.x-a.x); w=toon('fence','#fff6e4',shade=srgb('#a99ac4'))
    for z in(.2,.44): m=(a+b)/2; box('rail',(L+.1,.045,.07),(m.x,m.y+.03,z),w,.01,rot=(0,0,t))
    for i in range(n+1):
        p=a.lerp(b,i/n); k=.075; o=obj('pale',([(-k,-.02,0),(k,-.02,0),(k,-.02,h-.09),(0,-.02,h),(-k,-.02,h-.09),(-k,.02,0),(k,.02,0),(k,.02,h-.09),(0,.02,h),(-k,.02,h-.09)],[],[(0,1,2,3,4),(9,8,7,6,5),(0,5,6,1),(1,6,7,2),(2,7,8,3),(3,8,9,4),(4,9,5,0)]),w,(p.x,p.y,0),rot=(0,0,t),smooth=False)
GREENS=(('#62ae45','#a9d95c'),('#55a34a','#93cd58'),('#78b944','#c3e268'))
def bush(name,p,r,n,size,z=None,k=0): leaves(name,(p.x,p.y,z or r*.62),r,GREENS[k],n=n,size=size)
def rice(x0,x1,y0,y1):
    "a field of young rice, in rows, with a low bank around it"
    into('Rice'); bank=toon('bank','#a9c25a'); water=toon('water','#a5d8d2',rim=0); box('water',(x1-x0,y1-y0,.06),((x0+x1)/2,(y0+y1)/2,.05),water,.01)
    for a,b,c,d in((x0,y0,x1,y0),(x0,y1,x1,y1),(x0,y0,x0,y1),(x1,y0,x1,y1),((x0+x1)/2,y0,(x0+x1)/2,y1)): L=math.hypot(c-a,d-b); box('bank',(L+.2,.2,.14),((a+c)/2,(b+d)/2,.08),bank,.08,rot=(0,0,math.atan2(d-b,c-a)))
    vs=[];fs=[];tone=[]; y=y0+.25
    while y<y1-.2:
        x=x0+.2
        while x<x1-.2:
            for _ in range(6): a=RND.uniform(0,6.3); l=RND.uniform(.3,.48); i=len(vs); bx,by=x+RND.gauss(0,.05),y+RND.gauss(0,.04); vs+=[(bx-.022,by,.05),(bx+.022,by,.05),(bx+cos(a)*.13,by+sin(a)*.13,l)]; fs.append((i,i+1,i+2)); tone+=[.1,.1,1]
            x+=.17
        y+=.30
    def f(n): return n.mix(n.add('ShaderNodeAttribute',attribute_name='tone').outputs['Fac'],srgb('#6aab3c'),srgb('#cfe768'))
    o=obj('rice',(vs,[],fs),toon('rice',f,rim=0,ao=0)); a=o.data.attributes.new('tone','FLOAT','POINT'); a.data.foreach_set('value',tone); up_normals(o)

def world():
    G=lambda x,y:ground_at(x,y)
    ground((-24,24,-5,44),(520,480))
    stall(); goods_on_counter(); oyen((1.12,-.03,CT),-14,.92); q=G(130,192); placed(('Stall','Goods','Cat'),q.x,q.y,10,.70)
    BASKET.clear(); n=rigged(nenek,'Nenek',.98*.70); movements(n); put(n,q.x+.1,q.y+.40,10); pose(n,'Counter',9,1)
    into('Village')
    HOUSES=((322,106,12,(3.4,2.3)),(570,100,-10,(3.0,2.2,'#d9efe6','#ea8f3c',('#c96a4a','#b4553c'))),(446,46,4,(3.0,2.2,'#ffd9c4','#4a7fc4')),(150,40,14,(3.2,2.2,'#d9efe6','#4a7fc4')),(690,30,-12,(3.2,2.2)),(300,-40,6,(3.0,2.2,'#ffd9c4','#2aa39b')),(560,-50,-6,(3.2,2.2)))
    for px,py,t,a in HOUSES: p=G(px,py); house(p.x,p.y,t,*a)
    for px,py,h,l in((232,112,3.4,-.5),(492,100,3.5,.4),(838,150,3.0,.35),(16,160,3.2,-.35),(400,20,3.4,.4),(650,8,3.2,-.4),(60,30,3.4,.4)): p=G(px,py); palm(p.x,p.y,h,l)
    for px,py,h in((398,112,1.3),(652,122,1.2)): p=G(px,py); banana_tree(p.x,p.y,h,1)
    for px,py,r in((264,130,.42),(382,128,.40),(520,124,.42),(628,128,.42),(404,250,.34),(560,334,.38),(720,344,.44),(822,300,.5),(24,318,.5),(66,256,.34),(800,376,.55),(118,378,.42),(380,380,.42)): p=G(px,py); bush('bush',p,r,int(520*r/.4),.075)
    R=random.Random(4)
    for i in range(58):
        px,py=R.uniform(-30,874),R.choice((R.uniform(60,74),R.uniform(-55,50),R.uniform(-55,50)))
        if any(abs(px-a)<78 and -30<py-b<26 for a,b,*_ in HOUSES): continue
        p=G(px,py); r=R.uniform(.8,1.35); tube('tt',[(p.x,p.y,0),(p.x,p.y,r)],.13,wood('wood-up','#b9713a','#d28b4c',2),n=1,seg=8); bush('tree',p,r,430,.2,r*1.45,i%3)
    a,b=G(388,212),G(506,156); rice(a.x,b.x,a.y,b.y)
    p=G(742,168); gate(p.x,p.y,-10)
    into('Market')
    for px,py,c,d in((676,126,'#ef7fae','#fff3da'),(738,112,'#7db8f2','#fff3da'),(800,124,'#ffc53d','#fff3da')): p=G(px,py); umbrella(p.x,p.y,c,d); 
    for px,py,k in((676,136,'tomato'),(738,124,'lime'),(800,136,'mango')): p=G(px,py); crate(p.x,p.y,-8,k)
    into('Props'); a,b=G(664,300),G(770,284); fence(tuple(a),tuple(b)); lamp_at=G(226,190); lamp(lamp_at.x,lamp_at.y)
    p=G(196,232); pot(p.x,p.y,.8,'#ff7fa6'); p=G(30,232); pot(p.x,p.y,.8,'#ffd84a'); hx=G(300,322); hen(hx.x,hx.y,-50,.9); hx=G(322,330); hen(hx.x,hx.y,40,.5,'#ffd95a'); hx=G(312,338); hen(hx.x,hx.y,80,.5,'#ffd95a')
    into('Flowers')
    for px,py,sx,sy,n_,c in((40,300,.35,.3,34,['#ff9fc0','#ffffff','#ffd84a']),(322,296,.22,.25,30,['#ffffff','#ffd84a','#7db8f2']),(604,326,.5,.25,40,['#ff9fc0','#ffffff']),(716,316,.5,.2,34,['#ffd84a','#ff7fa6']),(640,176,.4,.3,26,['#ffd84a','#ffffff']),(250,372,.6,.2,36,['#7db8f2','#ffffff','#ffd84a']),(520,376,.7,.2,40,['#ff9fc0','#ffd84a'])): p=G(px,py); flowers(p.x,p.y,sx,sy,n_,c,h=.16)
    def near(x,y): px,py,_=pixel((x,y,0)); a,b=G(388,212),G(506,156); return py>400 or py<100 or (a.x-.2<x<b.x+.2 and a.y-.2<y<b.y+.2) or off_road(x,y)<.45 or math.hypot(x-q.x,y-q.y)<1.5
    grass(near,(-10,10,-4,20),5600)
    into('Sky'); obj('sky',([(-160,150,-20),(160,150,-20),(160,150,80),(-160,150,80)],[],[(0,1,2,3)]),flat('sky','#8fd4ea'),smooth=False)
    for x,y,z,a,b,c_ in((-34,62,-3,30,7,'#9fd08a'),(8,72,-3,30,7.6,'#8cc787'),(42,60,-3,26,6.6,'#9fd08a'),(-14,100,-3,60,8.4,'#a9d6b0'),(50,110,-3,50,8.4,'#9accb0')): ball('hill',(a,8,b),(x,y,z),toon('hill'+c_,c_,rim=0,ao=0),seg=48)
    for x,z,k in((-30,11.2,1.),(-4,12.6,1.3),(26,11.4,.9)):
        for a,b,r_ in((-2.6,0,1.1),(-1,.5,1.7),(.9,.3,1.5),(2.5,0,1.)): ball('cloud',(r_*k*1.25,.4,r_*k*.8),(x+a*k,130,z+b*k),flat('cloud','#f3fbff'),seg=20)
def pose(o,name,frame=1,mood=0):
    ad=o.animation_data_create(); a=bpy.data.actions[name]; ad.action=a; ad.action_slot=a.slots[0]; s.frame_set(int(frame),subframe=frame%1)
    next(c for c in o.children if c.type=='MESH')['mood']=mood
def shot(path,w,h,scale=2,clear=False,samples=48):
    s.render.film_transparent=clear; s.render.resolution_x=w*scale; s.render.resolution_y=h*scale; s.render.resolution_percentage=100; s.eevee.taa_render_samples=samples
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if clear else 'RGB'; s.render.filepath=path; bpy.ops.render.render(write_still=True)

sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
world()
for c in('Goods','Cat','Props','Gate','Market'):
    for o in coll(c).objects:
        if o.type=='MESH' and not o.name.startswith(('tr','rim','in')): outline(o,.006)
# leaves and grass that shade each other look dirty from this far, so only the round core of a crown gives a shadow
for o in bpy.data.objects:
    if o.type=='MESH' and o.data.attributes.get('tone'): o.visible_shadow=False
for m in bpy.data.materials:
    if m.name.startswith('leaves'): next(i for n in m.node_tree.nodes if n.type=='GROUP' for i in n.inputs if i.name=='Corners').default_value=.08
# the haze starts behind the road here, because this camera stands farther away
t=bpy.data.node_groups['Toon']; z=next(n for n in t.nodes if n.type=='CAMERA'); m=z.outputs['View Distance'].links[0].to_node; m.inputs[1].default_value=27; m.inputs[2].default_value=95
for i in bpy.data.images:
    if i.source=='FILE' and not i.packed_file: i.pack()
s.camera=cam; road=[[round(x,1),round(y,1),round(k*1.0/(F/20),3)] for x,y,k in map(pixel,ROAD[::4])]
bpy.ops.wm.save_as_mainfile(filepath=OUT+'map.blend')
shot(OUT+'map.png',W,TALL)

# ---- the children: 10 pictures to a row, up the road, along it and down it, and one of them standing ----
CELL=(76,112); TURNS=(124,90,50)
for c in s.collection.children: c.hide_render=c.name!='Kids'
look=bpy.data.objects.new('Kid_Camera',bpy.data.cameras.new('Kid_Camera')); s.collection.objects.link(look); look.rotation_euler=cam.rotation_euler
look.data.sensor_fit='HORIZONTAL'; look.data.angle=2*math.atan(CELL[0]/2/F); look.location=Vector((0,-20*cos(DOWN),20*sin(DOWN)+.70)); s.camera=look
def webp(source,to,quality,*filters): subprocess.run(['ffmpeg','-y','-loglevel','error','-i',source,'-vf',','.join(filters),'-frames:v','1','-c:v','libwebp','-preset','drawing','-quality',str(quality),'-compression_level','6',to],check=True)
for make,name in((bimo,'bimo'),(tala,'tala')):
    BASKET.clear(); k=rigged(make,name,1.,'Kids'); coll('Kids').hide_render=False; os.makedirs(OUT+name,exist_ok=True)
    for q in range(30): put(k,0,0,TURNS[q//10]); pose(k,'Walk',q%10*2,1); shot(OUT+name+'/%02d.png'%q,*CELL,3,True,16)
    put(k,0,0,14); pose(k,'Idle',1,1); shot(OUT+name+'.png',*CELL,4,True,16)
    bpy.data.objects.remove(k.children[0],do_unlink=True); bpy.data.objects.remove(k,do_unlink=True)
    if GAME: webp(OUT+name+'.png',GAME+name+'.webp',75,'scale=228:-1:flags=lanczos'); webp(OUT+name+'/%02d.png',GAME+name+'-walk.webp',60,'scale=152:-1:flags=lanczos','tile=10x3')
if GAME: webp(OUT+'map.png',GAME+'warung.webp',45,'scale=1440:-2:flags=lanczos'); open(GAME+'road.json','w').write(json.dumps(road)+'\n')

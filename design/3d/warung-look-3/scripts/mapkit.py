# What the maps of the worlds share: one camera, so their circles lie at the same heights, and how a
# picture and its road are written. Needs scene3.py and HERE, OUT, s.
W,H,TALL=844,390,740            # a tablet shows more above the drawing, up to TALL
EYE=Vector((0,-17,7.6)); DOWN=radians(20); F=W/2/math.tan(radians(17.5))
def ground_at(px,py):
    r,u=(px-W/2)/F,(H/2-py)/F; d=Vector((r,cos(DOWN)+u*sin(DOWN),-sin(DOWN)+u*cos(DOWN))); return EYE+d*(-EYE.z/d.z)
def pixel(p):
    v=Vector(p)-EYE; f=v.y*cos(DOWN)-v.z*sin(DOWN); u=v.y*sin(DOWN)+v.z*cos(DOWN); return W/2+F*v.x/f,H/2-F*u/f,F/f
cam=bpy.data.objects.new('Map_Camera',bpy.data.cameras.new('Map_Camera')); s.collection.objects.link(cam); cam.location=EYE; cam.rotation_euler=(pi/2-DOWN,0,0)
cam.data.sensor_fit='HORIZONTAL'; cam.data.angle=radians(35); cam.data.shift_y=(TALL-H)/2/W; cam.data.clip_end=300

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
def skyline():
    "the sky, the hills and the clouds behind a map"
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
def sunlight():
    sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
def far_light(lined):
    "once everything stands: thin lines around the things of `lined`, and light made for this distance"
    for c in lined:
        for o in coll(c).objects:
            if o.type=='MESH' and not o.name.startswith(('tr','rim','in','nn','cl')): outline(o,.006)
    # leaves and grass that shade each other look dirty from this far, so only the round core of a crown gives a shadow
    for o in bpy.data.objects:
        if o.type=='MESH' and o.data.attributes.get('tone'): o.visible_shadow=False
    for m in bpy.data.materials:
        if m.name.startswith('leaves'): next(i for n in m.node_tree.nodes if n.type=='GROUP' for i in n.inputs if i.name=='Corners').default_value=.08
    # the haze starts behind the road here, because this camera stands farther away
    t=bpy.data.node_groups['Toon']; z=next(n for n in t.nodes if n.type=='CAMERA'); m=z.outputs['View Distance'].links[0].to_node; m.inputs[1].default_value=27; m.inputs[2].default_value=95
    for i in bpy.data.images:
        if i.source=='FILE' and not i.packed_file: i.pack()
def road_points(road):
    "for the game: x, y and the size of a child there, at every fourth point of the road on the ground"
    return [[round(x,1),round(y,1),round(k*1.0/(F/20),3)] for x,y,k in map(pixel,road[::4])]
# the children: the camera of one picture of them, and how a picture goes into the game
CELL=(76,112); TURNS=(124,90,50)
def kid_camera():
    for c in s.collection.children: c.hide_render=c.name!='Kids'
    look=bpy.data.objects.new('Kid_Camera',bpy.data.cameras.new('Kid_Camera')); s.collection.objects.link(look); look.rotation_euler=cam.rotation_euler
    look.data.sensor_fit='HORIZONTAL'; look.data.angle=2*math.atan(CELL[0]/2/F); look.location=Vector((0,-20*cos(DOWN),20*sin(DOWN)+.70)); s.camera=look
def webp(source,to,quality,*filters): subprocess.run(['ffmpeg','-y','-loglevel','error','-i',source,'-vf',','.join(filters),'-frames:v','1','-c:v','libwebp','-preset','drawing','-quality',str(quality),'-compression_level','6',to],check=True)
def map_files(source,name):
    "the two sizes of a map, SIZES of apps/web/src/map/VillageMap.tsx: a phone takes the first, a tablet or a computer the second"
    for end,wide in(('',2532),('-large',3376)): webp(source,GAME+name+end+'.webp',45,'scale=%d:-2:flags=lanczos'%wide)

# ---- what the maps of Worlds 3 and 4 share. Only definitions, so Worlds 1 and 2 come out as before. They need market3.py ----
def smooth_road(way,rounds=14):
    "the road through `way`, in pixels of the drawing, with round turns"
    r=spline([tuple(ground_at(*p)) for p in way],160)
    for _ in range(rounds): r=[r[0],*[(a+b*2+c)/4 for a,b,c in zip(r,r[1:],r[2:])],r[-1]]
    return r
def band(road,name,half,z,mat):
    "round stamps along the road, which cannot fold over itself in a turn"
    into('Road'); n=32; vs=[];fs=[]
    for p,q in zip(road,road[1:]):
        for c in(p,(p+q)/2):
            k=len(vs); h=z-len(fs)*1e-6
            vs+=[(c.x+cos(2*pi*i/n)*half,c.y+sin(2*pi*i/n)*half,h) for i in range(n)]; fs.append(tuple(range(k,k+n)))
    obj(name,(vs,[],fs),mat,smooth=False)
def bricks_flat(name,c1,c2,mortar,scale=3.2):
    "paving of a street, seen from above"
    def f(n):
        p=n.add('ShaderNodeNewGeometry').outputs['Position']; b=n.add('ShaderNodeTexBrick',offset=.5,ins={'Vector':p,'Color1':srgb(c1),'Color2':srgb(c2),'Mortar':srgb(mortar),'Scale':scale,'Mortar Size':.03,'Brick Width':.62,'Row Height':.34,'Mortar Smooth':.2})
        return b.outputs[0]
    return toon('map-'+name,f,rim=0,ao=0)
def placed(objects,x,y,turn,scale):
    "moves several things as one"
    e=empty('place',(0,0,0))
    for o in objects:
        if o.parent is None and o is not e: o.parent=e
    e.location=(x,y,0); e.rotation_euler=(0,0,radians(turn)); e.scale=(scale,)*3; return e
def built(make,px,py,turn,scale):
    "what `make` builds around the origin, standing at a point of the drawing"
    before=set(bpy.data.objects); make(); p=ground_at(px,py)
    return placed([o for o in bpy.data.objects if o not in before],p.x,p.y,turn,scale)
def person(n,make,sc,px,py,turn,mood=1,move='Idle',frame=20):
    f=ground_at(px,py); o=rigged(make,n,sc*.78); put(o,f.x,f.y,turn); pose(o,move,frame,mood); return o
SHOP_FONT=[]
def words(par,text,loc,size,colour,room=None):
    "the name of a shop, facing -y, at most `room` wide"
    if not SHOP_FONT: SHOP_FONT.append(bpy.data.fonts.load(HERE+'../../../fonts/grandstander-latin-wght-normal.woff2'))
    c=bpy.data.curves.new('nn','FONT'); c.body=text; c.font=SHOP_FONT[0]; c.size=size; c.align_x='CENTER'; c.align_y='CENTER'
    c.materials.append(flat('sh'+colour,colour)); o=bpy.data.objects.new('nn',c); coll(CUR[0]).objects.link(o); o.location=loc; o.rotation_euler=(pi/2,0,0); o.parent=par
    if room: bpy.context.view_layer.update(); o.scale=(min(1,room/o.dimensions.x),)*3
    # bold with copies on a ring: the curve's own `offset` throws spikes where the font's outlines overlap
    for i in range(24):
        k=o.copy(); coll(CUR[0]).objects.link(k); k.parent=o; k.location=(size*.028*cos(2*pi*i/24),size*.028*sin(2*pi*i/24),0); k.rotation_euler=(0,0,0); k.scale=(1,1,1)
    return o
MM_PURPLE='#7d4fb3'; MM_CREAM='#fff7ea'
def minimarket_front(w=2.6,doors=True):
    "the minimarket from outside: white, a purple flat roof and awning, glass doors and packs in the window. Its front is at y=0. Needs minimarket3.py"
    e=empty('mmf',(0,0,0)); wall=toon('mmf-wall','#f3f1f7',shade=srgb('#b3abd2')); purple=toon('mmf-purple',MM_PURPLE,shade=srgb('#8f82b8'),gloss=.2); lilac=toon('mmf-lilac','#b79be0'); glass=toon('mmf-glass','#bfe6f5',rim=0,ao=.1); frame=toon('mmf-frame','#8d86a8')
    H=2.15; box('w',(w,.9,H),(0,.45,H/2),wall,.02,parent=e); box('c',(w+.16,1.04,.16),(0,.45,H+.06),purple,.03,parent=e); box('l',(w+.04,.94,.07),(0,.45,H-.08),lilac,.01,parent=e); box('f',(w+.04,.06,.14),(0,-.01,.07),purple,.01,parent=e)
    box('sb',(w*.86,.07,.46),(0,-.05,1.78),purple,.05,parent=e); words(e,'Minimarket',(0,-.1,1.775),.34,'#ffffff',w*.78)
    awning(-w/2-.06,w/2+.06,-.5,1.2,0.,1.5,11,MM_PURPLE,MM_CREAM,par=e,flap=.08,sag=.015,m=3,ns=3)
    # the window with its shelves, and the door at the right
    x0,x1=-w/2+.14,.12
    box('wf',(x1-x0+.1,.06,1.0),((x0+x1)/2,-.01,.66),frame,.02,parent=e); box('wi',(x1-x0,.02,.9),((x0+x1)/2,-.045,.66),toon('mmf-in','#e6e1f4',ao=.1),.005,parent=e)
    R=random.Random(3)
    for z in(.22,.6):
        box('sh',(x1-x0,.14,.035),((x0+x1)/2,-.11,z),wall,.005,parent=e); packs(R,x0+.02,x1-.02,-.17,z+.018,.34,'y',['#f4a9bd','#7ac0ee','#ffd75e','#93d488','#c39ce8','#ffab6e'],e)
    a,b=.3,w/2-.14; m=(a+b)/2
    box('df',(b-a+.12,.07,1.24),(m,-.01,.68),frame,.02,parent=e); box('dg',(b-a,.02,1.14),(m,-.05,.66),glass,.005,parent=e); box('dm',(.05,.03,1.14),(m,-.065,.66),frame,.005,parent=e)
    for q in(-1,1): box('dh',(.035,.04,.34),(m+q*.09,-.09,.66),toon('gold','#f5c542'),.01,parent=e); tube('gl',[(m+q*.3-.08,-.07,.6),(m+q*.3+.08,-.07,1.0)],.018,flat('glint','#f4fdff'),e,seg=6,n=1)
    box('mat',(b-a+.2,.4,.03),(m,-.25,.015),purple,.01,parent=e)
    for o in e.children:
        if o.type=='MESH' and not o.name.startswith('nn'): outline(o,.008)
    return e
HM_ORANGE='#f0801f'; HM_CREAM='#fff1d8'
def hypermarket_front(w=3.1,H=2.95):
    "the hypermarket from outside, open: an orange roof and awning, lit windows, glass doors and balloons. Its front is at y=0. Needs market3.py and minimarket3.py"
    e=empty('hmf',(0,0,0)); wall=toon('hmf-wall','#fff3df',shade=srgb('#c7a59a')); orange=toon('hmf-orange',HM_ORANGE,gloss=.2); gold=toon('hmf-gold','#ffc53d'); calm_=toon('hmf-calm','#ffe4bd'); frame=toon('hmf-frame','#b4bfc6',gloss=.4); lit_=toon('hmf-lit','#ffe59a',rim=0,ao=0); glass=toon('hmf-glass','#cfeefa',rim=0,ao=.1)
    box('w',(w,1.2,H),(0,.6,H/2),wall,.02,parent=e); box('c',(w+.2,1.36,.2),(0,.6,H+.08),orange,.04,parent=e); box('l',(w+.04,1.24,.09),(0,.6,H-.11),gold,.01,parent=e)
    # the calm wall above, where a sign of the page hangs
    ph=H-2.13; box('p',(w*.8,.04,ph),(0,-.01,1.89+ph/2),calm_,.015,parent=e)
    box('sb',(w*.82,.08,.48),(0,-.07,1.62),orange,.05,parent=e); words(e,'Hypermarket',(0,-.125,1.615),.36,'#ffffff',w*.74)
    awning(-w/2-.08,w/2+.08,-.46,1.14,0.,1.37,15,HM_ORANGE,HM_CREAM,par=e,flap=.08,sag=.015,m=3,ns=3)
    R=random.Random(3)
    for q in(-1,1):
        x=q*w*.325; box('wf',(w*.3,.05,.92),(x,-.01,.57),orange,.015,parent=e); box('wi',(w*.27,.02,.82),(x,-.04,.57),lit_,.005,parent=e)
        for z in(.2,.55):
            box('sh',(w*.27,.13,.035),(x,-.1,z),wall,.005,parent=e); packs(R,x-w*.135+.01,x+w*.135,-.16,z+.018,.3,'y',['#f7988c','#8fbdf0','#98d9ab','#c3a4ee','#f9a04a'],e)
    box('df',(w*.3,.07,1.1),(0,-.01,.57),frame,.02,parent=e); box('dg',(w*.27,.02,1.02),(0,-.05,.56),glass,.005,parent=e); box('dm',(.05,.03,1.02),(0,-.065,.56),frame,.005,parent=e)
    for q in(-1,1): box('dh',(.035,.04,.32),(q*.09,-.09,.56),orange,.01,parent=e); tube('gl',[(q*w*.08-.08,-.07,.5),(q*w*.08+.08,-.07,.9)],.018,flat('glint','#f4fdff'),e,seg=6,n=1)
    box('mat',(w*.34,.4,.03),(0,-.25,.015),orange,.01,parent=e)
    # balloons at both ends
    cols=['#f7685c','#5aa6e0','#ffd23c','#ee5c9c','#6fbf6a','#9a6fd8']
    for q in(-1,1):
        x=q*(w/2+.02)
        for i,(dx,dz) in enumerate(((-.17,0),(.17,.05),(0,.3))):
            p=(x+dx,-.5-(.05 if i>1 else 0),1.95+dz); c=cols[(i+(3 if q>0 else 0))%6]
            ball('bl',(.16,.15,.2),p,toon('hmf-balloon'+c,c,gloss=.7),e,seg=14)
            tube('nns',[(x,-.5,1.25),(p[0],p[1],p[2]-.19)],.008,toon('hmf-string','#8a6a6a'),e,seg=4,n=1,cap=False)
    for o in e.children:
        if o.type=='MESH' and not o.name.startswith('nn'): outline(o,.008)
    return e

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

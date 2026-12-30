# What the story's pictures and the market's share: the walk whose feet never slip, the cheer, the camera
# helpers and the shut eyes. Needs scene3.py, a rigged Tala and these: s, D, W, H, TALL, BELOW, and cam for the camera helpers.
# It takes the names T, up and rest.
body=lambda n:next(c for c in D[n].children if c.type=='MESH')
def moves(name,T,loc=(0,0,0)): action(D['Tala'],name,[(1,T,loc)])
# A foot that stands never slips: the legs are bent to where the feet are. Lengths are in meters, and the
# way goes where the body looks
STEPS=40; PACE=60; STOPS=44; STRIDE=.72; STAND=.56; REACH=STAND*STRIDE/2; SPEED=STRIDE*PACE/STEPS; HANDS={'Bimo_Plain':-1,'Tala_Plain':1}
# how far a hand is to one side and then to the other: each picture of a wave of 36, and one more near the middle for its start and end
WAVE=[sin(2*pi*i/36) for i in(0,.5,1,2,3,4,5,6,7,8,9)]; WAVE=[*WAVE,*[-w for w in WAVE[1:]]]
ease=lambda x:(lambda x:x*x*(3-2*x))(min(1,max(0,x)))
def foot_at(u):
    "where a foot is that landed u of a round ago: how far before the body, how high, and how far its toes point down"
    if u<STAND: k=ease((u-.40)/(STAND-.40)); return REACH-STRIDE*u,.045*k,30*k-14*(1-ease(u/.08))
    return swing((u-STAND)/(1-STAND),-REACH,STRIDE,STRIDE*(u-STAND))
def swing(w,start,far,gone): return start+far*ease(w)-gone,.045*(1-ease(w))+.045*sin(pi*w),30-44*ease(w)
def standing(q): o=D['Tala'].data.bones; S='.L' if q>0 else '.R'; return (o['thigh'+S].head_local-o['shin'+S].head_local).length,(o['shin'+S].head_local-o['foot'+S].head_local).length
def child(feet,sway,sink,look=1.,wave=None,k=0.,w=0.):
    "feet: of the left and the right one, what foot_at gives. sway: from 1, the left foot before the body, to -1"
    T={'hips':RZ(0),'spine':RX(4*look),'chest':RZ(-12*sway-6*look),'head':RX(-2)@RZ(-34*look)}
    for q,(far,high,down) in zip((1,-1),feet):
        S='L' if q>0 else 'R'; a,b=standing(q); h=a+b-sink-high; d=min((a+b)*.9995,math.hypot(far,h)); kn=math.acos(max(-1,min(1,(d*d-a*a-b*b)/(2*a*b)))); th=math.atan2(far,h)+math.asin(min(1,b*sin(kn)/d))
        T['thigh.'+S]=RX(-math.degrees(th)); T['shin.'+S]=RX(math.degrees(kn)); T['foot.'+S]=RX(math.degrees(th-kn)+down)
        u,g=hang(q,-32*sway*q+3*(1-look),.30,.35+.4*look)
        if q!=wave or not k: arms(T,q,u,g); continue
        side,up_=Vector((q,-.35,.1)),Vector((q*(.34+.26*w),-.2,1)); g=Vector(g).lerp(side,ease(k*1.6)).lerp(up_,ease(k*1.6-.6)); b_=Vector((q,.15,.1)).lerp(Vector((q*.2,1,.25)),k)
        arms(T,q,Vector(u).lerp(Vector((q*.86,-.28,.10)),k),g,b_,b_)
    return T,(0,0,-sink)
SINK=.034; BOB=.013
for i in range(STEPS): u=i/STEPS; moves('StoryWalk%d'%i,*child((foot_at(u),foot_at((u+.5)%1)),cos(2*pi*u),SINK+BOB*cos(4*pi*u)))
# the left foot has just landed and stays. The body comes to rest over it, and the right foot beside it
REST_=2*REACH/SPEED; STOP=[]     # how far the body is, and how much of the turn is done
for i in range(STOPS):
    now=i/PACE; x=REACH if now>REST_ else SPEED*now-SPEED*now*now/2/REST_; u=.5+now*PACE/STEPS; turned=ease((now-.10)/.48); STOP.append((x,turned)); start=REACH-STRIDE/2
    if u<STAND: far,high,down=foot_at(u); right=(start-x,high,down)
    else: w=min(1,(u-STAND)/(1-STAND)); right=swing(w,start,STRIDE/2,x); right=(right[0],right[1],right[2]+14*ease((w-.8)/.2))
    left=(REACH-x,0,-14*(1-ease(now/.06))); done=ease(now/.45)
    for n,q in HANDS.items(): moves('%s_Stop%d'%(n,i),*child((left,right),1-done,(SINK+BOB)*(1-done),1-turned,q,ease((now-.20)/.50)))
for n,q in HANDS.items():
    for i,w in enumerate(WAVE): moves('%s_Wave%d'%(n,i),*child(((0,0,0),(0,0,0)),0,0,0,q,1,w))
def up(q,T,high=.18,wide=.30): b=Vector((q*.2,1,.25)); arms(T,q,Vector((q*.86,-.22,high)),Vector((q*wide,-.18,1)),b,b)
def rest(q,T): arms(T,q,(q*.55,-.55,-.62),(q*-.12,-1,-.06),(q*.5,.2,.8),(0,.1,1))
T={'head':RY(6)@RX(-4)}; up(1,T); up(-1,T); moves('StoryCheer',T)
for i,w in enumerate(WAVE): T={'spine':RX(3),'head':RY(-6)@RX(-3)}; up(-1,T,wide=.30+.24*w); rest(1,T); moves('StoryHand%d'%i,T)
# hands at her cheeks
T={'spine':RX(4),'head':RY(5)@RX(3)}
for q in(-1,1): arms(T,q,(q*.62,-.62,-.50),(q*-.22,-.30,1),(q*.6,.5,.4),(q*.9,.3,.2))
moves('StoryOhNo',T)
# one finger at her head: she counts in it
T={'spine':RX(3),'head':RY(-7)}; rest(1,T); arms(T,-1,(-.80,-.45,-.28),(.30,-.10,1),(-.3,.9,.3),(-.5,.8,.2)); moves('StoryThink',T)
T={'head':RX(-2)}
for q in(-1,1): b=Vector((q*.3,1,.2)); arms(T,q,(q*.98,-.30,-.02),(q*.80,-.45,.55),b,b)
moves('StoryGive',T)


# ---- the camera helpers ----
def look(eye,down,fov): cam.location=eye; cam.rotation_euler=(pi/2-radians(down),0,0); cam.data.angle=radians(fov); cam.data.shift_y=(TALL-H-BELOW)/2/W
def pixel(p,w=W,h=H):
    "from the top left of the 844 x 390"
    a=cam.rotation_euler.x; v=Vector(p)-cam.location; f=v.y*sin(a)-v.z*cos(a); u=v.y*cos(a)+v.z*sin(a); F=w/2/math.tan(cam.data.angle/2); return w/2+F*v.x/f,h/2-F*u/f
def pose(o,name,mood,frame=1): ad=o.animation_data_create(); [ad.nla_tracks.remove(t) for t in list(ad.nla_tracks)]; a=bpy.data.actions[name]; ad.action=a; ad.action_slot=a.slots[0]; body(o.name)['mood']=mood; body(o.name).update_tag()
def shot(path,w,h,scale,clear=False,samples=48):
    fit_arms()
    s.render.film_transparent=clear; s.render.resolution_x=int(w*scale); s.render.resolution_y=int(h*scale); s.render.resolution_percentage=100; s.eevee.taa_render_samples=samples
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.filepath=path; bpy.ops.render.render(write_still=True)

# ---- the files of the game. A still picture has two sizes, as the maps: for a phone and a normal monitor, and
# for a tablet or a computer with more pixels ----
def webp(source,to,quality,*filters): subprocess.run(['ffmpeg','-y','-loglevel','error','-i',source,*(['-vf',','.join(filters)] if filters else []),'-frames:v','1','-c:v','libwebp','-preset','drawing','-quality',str(quality),'-compression_level','6',to],check=True)
SMALLER='scale=iw*3/4:ih*3/4:flags=lanczos'
def two_sizes(source,to,quality): webp(source,to+'.webp',quality,SMALLER); webp(source,to+'-large.webp',quality)
def shut(to): [write(OUT+'shut-%02d.png'%i,c) for i,c in enumerate(SHEET)]; webp(OUT+'shut-%02d.png',to,70,SMALLER,'tile=1x%d:color=0x00000000'%len(SHEET))

# ---- shut eyes: a small piece of the same picture, laid over each face for a moment ----
CELL=(480,256); SHEET=[]     # in pixels of the render, which has 4 for each of the 844. The game's sheet has 3, as ui/VillagePicture.tsx says
def write(path,a): q=bpy.data.images.new('cell',a.shape[1],a.shape[0],alpha=True); q.colorspace_settings.name='Non-Color'; q.pixels=a[::-1].ravel(); q.filepath_raw=path; q.file_format='PNG'; q.save(); bpy.data.images.remove(q)
def pixels(path):
    i=bpy.data.images.load(path); i.colorspace_settings.name='Non-Color'; a=np.array(i.pixels[:],dtype=np.float32).reshape(i.size[1],i.size[0],4)[::-1]; bpy.data.images.remove(i); return a
def blink(path,names,scale,w,h,above=0,below=0,clear=False):
    "adds the shut eyes of each of `names` to the sheet. Gives their middle, from the bottom left, and their place in the sheet"
    moods={n:body(n)['mood'] for n in names}
    for n in names: body(n)['mood']=3; body(n).update_tag()
    s.frame_set(1); shot(path+'-shut.png',w,above+h+below,scale,clear)
    for n,m in moods.items(): body(n)['mood']=m; body(n).update_tag()
    A,B=pixels(path+'.png'),pixels(path+'-shut.png'); spots=[]
    for n in names:
        o=D[n]; b=o.pose.bones['head']; M=o.matrix_world@b.matrix@b.bone.matrix_local.inverted()
        P=[pixel(M@V(x,-.21,HZ+z),w,h) for x in(-.17,.17) for z in(-.083,.11)]; m=pixel(M@V(0,-.225,HZ-.01),w,h)
        x,y=m[0],m[1]+above; cx,cy=CELL; X0,Y0=min(max(0,int(x*scale-cx/2)),A.shape[1]-cx),int(y*scale-cy/2)
        lo=[int((min(p[i] for p in P)+(above if i else 0))*scale) for i in(0,1)]; hi=[int((max(p[i] for p in P)+(above if i else 0))*scale) for i in(0,1)]
        a,c=A[Y0:Y0+cy,X0:X0+cx],B[Y0:Y0+cy,X0:X0+cx]; k=(np.abs(a-c).max(2)>.02); k[:max(0,lo[1]-Y0)]=0; k[max(0,hi[1]-Y0):]=0; k[:,:max(0,lo[0]-X0)]=0; k[:,max(0,hi[0]-X0):]=0
        for _ in range(6): k[1:]|=k[:-1]; k[:-1]|=k[1:]; k[:,1:]|=k[:,:-1]; k[:,:-1]|=k[:,1:]
        # the clear part keeps the color of the face, or a dark line goes around the eyes when the sheet is made smaller
        cell=c.copy(); cell[~k,3]=0; SHEET.append(cell); spots.append([round((X0+cx/2)/scale,1),round(above+h+below-(Y0+cy/2)/scale,1),len(SHEET)-1])
    return spots


# The still pictures of the village: the four of the story, the choice of a child, the badge of World 1,
# and Nenek on her cards.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/story.py -- /tmp/story ../../../apps/web/src
# Writes story.blend and the large pictures to the first folder. With the second one, it also writes the
# files of the game there: the pictures, and the shut eyes of everyone in them with their places. It needs ffmpeg. ONLY=2,4 makes only those pictures, and none for the game. ONLY=1 with
# the second folder makes the files of the game that move.
import os,sys,json,subprocess
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=[os.path.abspath(a)+'/' for a in sys.argv[sys.argv.index('--')+1:]]; OUT=ARGS[0]; GAME=ARGS[1] if len(ARGS)>1 else None; os.makedirs(OUT,exist_ok=True)
ONLY=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None; assert not(ONLY and GAME) or ONLY==['1'],'ONLY makes no files for the game, but for 1'
import bpy, numpy as np; bpy.ops.wm.read_homefile(use_empty=True)
exec(open(HERE+"scene3.py").read())
s=bpy.context.scene; D=bpy.data.objects
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
for n in s.world.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
build(); line_all()
into('Sky'); D.remove(D['sky']); obj('sky',([(-90,60,-20),(90,60,-20),(90,60,70),(-90,60,70)],[],[(0,1,2,3)]),flat('sky','#a9dff0'),smooth=False)
for x,z,k in((-13,13.5,1.),(3,16.5,1.2),(17,13.2,.9)):
    for a,b,r in((-1.5,0,.6),(-.6,.3,1.),(.5,.2,.9),(1.5,0,.6)): ball('cloud',(r*k*1.25,.3,r*k*.8),(x+a*k,50,z+b*k),flat('cloud','#f3fbff'),seg=20)
# no shadow of the awning, which would fall on their hair
for n in('awning','flaps'): D[n].visible_shadow=False
sun=D.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)

# ---- the people. Nenek only gives the aprons in the last picture, so both cousins also come without ----
for o in[*D['Tala'].children_recursive,D['Tala']]: D.remove(o)     # the Tala of the game, whose sleeves are for hanging arms
still_person(tala,'Tala'); still_person(bimo,'Bimo'); worn=apron; apron=lambda *a:None; still_person(tala,'Tala_Plain'); still_person(bimo,'Bimo_Plain'); apron=worn
FOLK=('Tala','Bimo','Tala_Plain','Bimo_Plain','Ibu','Kid','Bapak','Nenek','Villager_1','Villager_2','Villager_3')

# ---- what only the story has ----
def calculator(x,y,turn):
    into('Story'); e=empty('calculator',(x,y,CT),turn); e.rotation_euler[0]=radians(-16); w,h,d=.27,.35,.05; dark=toon('calc','#3f4258',shade=srgb('#8a84b0')); c=lambda n,h_:toon(n,h_)
    box('case',(w,d,h),(0,0,h/2),dark,.022,parent=e); box('frame',(w*.84,.012,.10),(0,-d/2-.002,h-.085),c('calc-frame','#2b2d40'),.008,parent=e); box('glass',(w*.74,.012,.078),(0,-d/2-.008,h-.085),c('calc-glass','#cfe3d8'),.006,parent=e)
    k=flat('calc-ink','#4b5560'); f=-d/2-.017; z=h-.085
    for q in(-1,1): ball('dot',(.0085,.003,.0085),(q*.026,f,z+.016),k,e,seg=12)
    tube('sad',[(-.032,f,z-.024),(0,f,z-.004),(.032,f,z-.024)],.0048,k,e,seg=8,n=12)
    for i in range(3):
        for j in range(3): box('key',(.062,.022,.042),((i-1)*.077,-d/2-.006,.052+j*.057),c('calc-red','#e0453a') if (i,j)==(2,0) else c('calc-yellow','#ffc53d') if i==2 else c('calc-white','#fff7e8'),.009,parent=e)
    prop=box('prop',(.10,.02,.26),(0,.075,.13),dark,.006,parent=e); prop.rotation_euler[0]=radians(38)
    for o in e.children: outline(o,.0028)
    return e
def sweat(x,y,z):
    into('Story'); e=empty('sweat',(x,y,z),0,1.25); o=lathe('drop',[(0,0,0),(.006,.018,.018),(.025,.033,.033),(.045,.034,.034),(.07,.022,.022),(.105,.004,.004),(.108,0,0)],toon('sweat','#7fc8f2',gloss=1.,rim=.5),parent=e,seg=20); outline(o,.0028); return e
def hanging(name):
    "an apron of the warung that hangs from a hand at its origin"
    into('Story'); e=empty(name,(0,0,0)); cream=toon('apron','#fdf0d2'); red=toon('red','#d8392d'); w,top,h=.125,-.17,.40; vs=[];fs=[]
    for j in range(13):
        t=j/12
        for i in range(17): u=i/8-1; vs.append((u*(w+.045*t),.022*u*u-.012*sin(u*7+1)*t,top-h*t-.012*(1-u*u)*(j==12)))
    for j in range(12):
        for i in range(16): a=j*17+i; fs.append((a,a+17,a+18,a+1))
    o=obj('cloth',(vs,[],fs),cream,parent=e); q=o.modifiers.new('t','SOLIDIFY'); q.thickness=.012
    at=lambda u,z,y=-.016:(u*(w+.045*(top-z)/h),.022*u*u+y,z)
    n=5
    for i in range(n):
        u0,u1=-1+2*i/n,-1+2*(i+1)/n; m=(u0+u1)/2; c=red if i%2==0 else toon('white','#fdf8ee'); vs=[at(u0,top+.004),at(u1,top+.004)]+[(at(m+cos(pi*k/8)*(u1-u0)/2,top-.045)[0],at(m,top,-.016)[1],top-.045-sin(pi*k/8)*.028) for k in range(9)]
        obj('scallop',(vs,[],[tuple(range(len(vs)))[::-1]]),c,parent=e,smooth=False).modifiers.new('t','SOLIDIFY').thickness=.006
    box('pocket',(.15,.012,.13),(0,-.014,top-.24),toon('pocket','#f6e0b4'),.01,parent=e); box('hem',(.165,.018,.018),(0,-.018,top-.172),red,.006,parent=e)
    tube('strap',[(-.10,0,top),(-.075,-.004,-.07),(0,-.006,.0),(.075,-.004,-.07),(.10,0,top)],.0125,red,e,seg=8,n=24)
    for o in e.children: outline(o,.0028)
    return e
CALC=calculator(0,-.12,0); DROP=sweat(0,0,0); GIFTS=[hanging('gift'),hanging('gift')]
KEEP={o.name for o in D}

# ---- the camera. A wide phone shows 844 x 390 of a picture. Other screens show more above it, up to TALL,
# and a small phone, where the buttons are larger, shows BELOW under it too ----
W,H,TALL,BELOW=844,390,740,60; ALL=TALL+BELOW
cam=D.new('Story_Camera',bpy.data.cameras.new('Story_Camera')); s.collection.objects.link(cam); s.camera=cam; cam.data.sensor_fit='HORIZONTAL'; cam.data.clip_end=200
exec(open(HERE+"storykit.py").read())
IN_FRONT=[o for o in coll('Goods').objects if o.type=='MESH' and next((q for q in parents(o) if q.parent is None),o).name.split('.')[0]!='jar']+[o for o in coll('Stall').objects if o.name.startswith('string') or (o.parent and o.parent.name.startswith('pack') and o.parent.location.y<.1)]
def stage(people,calc=None,drop=None,gifts=False,full=False,cat=True,sign=True):
    "people: name -> (x, y, turn, movement, mood)"
    for n in FOLK: body(n).hide_render=n not in people
    for o in [CALC,DROP,*GIFTS]:
        for c in o.children: c.hide_render=True
    for o in coll('People').objects:
        if o.name.startswith(('bk','bh','fr','leaf')) : o.hide_render='Ibu' not in people or people['Ibu'][3]!='Idle'
    for o in IN_FRONT: o.hide_render=not full
    for o in coll('Cat').objects: o.hide_render=not cat
    for o in D['sign'].children: o.hide_render=not sign          # not behind the dots, or behind the title of the choice
    for n,(x,y,t,a,m) in people.items(): put(D[n],x,y,t); pose(D[n],a,m)
    s.frame_set(1); bpy.context.view_layer.update()
    def show(o,p): o.location=p; [setattr(c,'hide_render',False) for c in o.children]
    if calc: show(CALC,(*calc[:2],CT)); CALC.rotation_euler[2]=radians(calc[2])
    if drop: show(DROP,drop)
    if gifts:
        o=D['Nenek']
        for g,b in zip(GIFTS,('hand.R','hand.L')): show(g,o.matrix_world@o.pose.bones[b].tail+Vector((0,-.045,.0)))
# storymarket.py runs this file up to the dictionary of pictures below, and finds it by its name.
PICTURES={
 '1':(((-1.15,-11,2.6),9.6,33.5),dict(full=True,people=dict(Tala_Plain=(-2.72,-2.45,50,'Tala_Plain_Wave0',1),Bimo_Plain=(-1.62,-2.6,40,'Bimo_Plain_Wave0',1),Nenek=(.25,.55,-14,'StoryHand0',1))),('Tala_Plain','Bimo_Plain')),
 '2':(((-1.2,-8,2.1),5.2,28.5),dict(cat=False,people=dict(Nenek=(.2,.45,-10,'StoryOhNo',2),Ibu=(-1.66,-.62,34,'Idle',2),Kid=(-2.25,-.72,30,'Idle',2),Bapak=(-2.84,-.35,34,'Idle',0),Villager_1=(-2.12,.45,24,'Idle',2),Villager_2=(-2.62,.75,24,'Idle',0),Villager_3=(-3.2,.6,30,'Idle',0)),calc=(-.55,-.10,8),drop=(.50,.22,1.18)),('Nenek','Ibu','Kid','Bapak')),
 '3':(((-.25,-8,2.1),5.2,26),dict(sign=False,people=dict(Nenek=(.38,.45,-10,'StoryThink',0),Tala_Plain=(-.62,.45,14,'Counter',1),Bimo_Plain=(-1.32,.45,18,'Counter',1)),calc=(-.16,-.12,6)),('Nenek','Tala_Plain','Bimo_Plain')),
 '4':(((0,-8,1.95),6.2,30),dict(sign=False,people=dict(Nenek=(0,-.95,0,'StoryGive',1),Tala_Plain=(1.12,-.85,-14,'StoryCheer',1),Bimo_Plain=(-1.12,-.85,14,'StoryCheer',1)),gifts=True),('Tala_Plain','Bimo_Plain')),
 '5':(((0,-8,2.1),5.5,30),dict(full=True,sign=False,people={}),()),
 'badge':(((0,-8,2.0),5.8,29),dict(sign=False,people=dict(Ibu=(-1.50,-.72,12,'StoryCheer',1),Kid=(-.97,-.90,10,'StoryCheer',1),Nenek=(1.46,-.80,-12,'StoryCheer',1))),('Ibu','Kid')),
}
bpy.ops.wm.save_as_mainfile(filepath=OUT+'story.blend')
DRAFT=float(os.environ.get('SCALE',4)); SPOTS={}
for k,(c,st,eyes) in PICTURES.items():
    if ONLY and k not in ONLY: continue
    look(*c); stage(**st); shot(OUT+k+'.png',W,ALL,DRAFT)
    if not ONLY and eyes: SPOTS[k]=blink(OUT+k,eyes,DRAFT,W,H,TALL-H,BELOW)

# ---- the first picture moves: a strip of pictures of each child with their shadow, and of Nenek's hand.
# A child is drawn halfway on their way in, and slides along it in the game ----
KID=(-66,-20,264,272); FINE=2; BODY=(4,14,134,248); SHADE_=(2,262,112); COLUMNS=15     # left, under, width and height around the feet. In that, the left, the bottom, the width and the height of the child, and the left, the width and the height of the shadow. A strip is at most 4096 pixels wide and high, which every phone can hold
if not ONLY or '1' in ONLY:
    c,st,_=PICTURES['1']; look(*c); F=W/2/math.tan(cam.data.angle/2); FOLKS=st['people']; COMING={}
    full=pixels(OUT+'1.png'); stage(**{**st,'people':{'Nenek':FOLKS['Nenek']}}); shot(OUT+'1-empty.png',W,ALL,DRAFT); empty_=pixels(OUT+'1-empty.png')
    def grid(cells,columns): z=np.zeros_like(cells[0]); cells=cells+[z]*(-len(cells)%columns); return np.concatenate([np.concatenate(cells[i:i+columns],1) for i in range(0,len(cells),columns)],0)
    # her hand
    hands=[empty_]
    for i in range(1,len(WAVE)): stage(**{**st,'people':{'Nenek':(*FOLKS['Nenek'][:3],'StoryHand%d'%i,1)}}); shot(OUT+'1-hand%d.png'%i,W,ALL,DRAFT); hands.append(pixels(OUT+'1-hand%d.png'%i))
    gx,gy=pixel((*FOLKS['Nenek'][:2],1.1)); X0,Y0,X1,Y1=[int(v*DRAFT) for v in(gx-75,gy+TALL-H-75,gx+75,gy+TALL-H+75)]
    cut=[h[Y0:Y1,X0:X1] for h in hands]; far=np.max([np.abs(h-cut[0]).max(2) for h in cut],0)>.03
    for _ in range(3): far[1:]|=far[:-1]; far[:-1]|=far[1:]; far[:,1:]|=far[:,:-1]; far[:,:-1]|=far[:,1:]
    ys,xs=np.where(far); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; strip=[]
    for h in cut: q=h[y0:y1,x0:x1].copy(); q[~far[y0:y1,x0:x1]]=0; strip.append(q)
    write(OUT+'nenek-wave.png',grid(strip,3)); place=lambda l,b_,w_,h_:[round(float(v),2) for v in(l,b_,w_,h_)]
    COMING['nenek']=place((X0+x0)/DRAFT,ALL-(Y0+y1)/DRAFT,(x1-x0)/DRAFT,(y1-y0)/DRAFT)
    stage({}); [setattr(q,'hide_render',q.name!='People') for q in s.collection.children]
    into('Catcher'); plane=obj('white',([(-30,-9,0),(30,-9,0),(30,30,0),(-30,30,0)],[],[(0,1,2,3)]),toon('white-ground','#ffffff',rim=0,ao=0),smooth=False); plane.hide_render=True
    def dark(path,*size): plane.hide_render=False; coll('Catcher').hide_render=False; shot(path,*size,FINE,False,12); plane.hide_render=True; return pixels(path)[:,:,:3].mean(2)
    def window(x,y):
        "the same camera, that sees only the cell of a child who stands there"
        look(*c); fx,fy=pixel((x,y,0)); l,b_,w_,h_=KID; cam.data.angle=2*math.atan(w_/2/F); cam.data.shift_x=(fx+l+w_/2-W/2)/w_; cam.data.shift_y=(H/2-fy+b_+h_/2)/w_; return fx+l,H-fy+b_+BELOW
    LIT={}
    SOFT=0.
    def soft_under(x,y):
        "the soft dark around the feet, as darkUnder() in the game has it: how much of it is in each pixel of a cell"
        look(*c); o,across,away=[pixel(p) for p in((x,y,0),(x+.40,y,0),(x,y+.40,0))]; l,b_,w_,h_=KID; iy,ix=np.mgrid[0:int(h_*FINE),0:int(w_*FINE)]
        far=((ix/FINE+l)/(across[0]-o[0]))**2+((iy/FINE-h_-b_)/(o[1]-away[1]))**2; t=np.clip((1-far)/.75,0,1); return t*t*(3-2*t)
    def cell(name,x,y,turn,move):
        soft=soft_under(x,y)*SOFT
        for n in FOLK: body(n).hide_render=n!=name
        put(D[name],x,y,turn); pose(D[name],move,1); s.frame_set(1); bpy.context.view_layer.update(); window(x,y)
        shot(OUT+'kid.png',*KID[2:],FINE,True,16); K=pixels(OUT+'kid.png'); G=dark(OUT+'ground.png',*KID[2:]); at=round(x,4),y,FINE; body(name).hide_render=True
        if at not in LIT: LIT[at]=dark(OUT+'lit.png',*KID[2:])
        L=LIT[at]; a=K[:,:,3]
        g=np.where(a<.05,G,L); S=np.clip((L-g)/(L.max()-DEEP),0,1); return K,(1-(1-S)*(1-soft))*(a<.05)
    DEEP=0.
    # the darkest shadow on white, and then its color: what turns the ground into the ground in the shadow
    K,S=cell('Bimo_Plain',*FOLKS['Bimo_Plain'][:3],'Bimo_Plain_Wave0'); DEEP=1-float(np.percentile(S[S>.05],80)) ; K,S=cell('Bimo_Plain',*FOLKS['Bimo_Plain'][:3],'Bimo_Plain_Wave0')
    l,b_=window(*FOLKS['Bimo_Plain'][:2]); n=S.shape; iy,ix=np.mgrid[0:n[0],0:n[1]]; px=((l+ix/FINE)*DRAFT).astype(int); py=((ALL-b_-KID[3]+iy/FINE)*DRAFT).astype(int); m=(S>.95)&(py<full.shape[0])
    before,after=empty_[py[m],px[m],:3],full[py[m],px[m],:3]; ALPHA=float((1-after.mean(0)/before.mean(0)).max()); INK=np.clip([(after[:,i]-before[:,i]*(1-ALPHA)).mean()/ALPHA for i in range(3)],0,1)
    def still(K,S): k=K[:,:,3]; a=k+S*ALPHA*(1-k); o=np.zeros_like(K); o[:,:,:3]=(K[:,:,:3]*k[...,None]+INK*(S*ALPHA*(1-k))[...,None])/np.maximum(a,1e-4)[...,None]; o[:,:,3]=a; return o
    def parts(K,S):
        "the child, and the shadow in half the size. Few steps of clear, which keeps the file small"
        kl,kb,kw,kh=[round(v*FINE) for v in BODY]; kid=K[-kb-kh:-kb,kl:kl+kw].copy(); assert max(K[-kb-kh:-kb,kl+kw:,3].max(),K[:-kb-kh,:,3].max(),K[-kb:,:,3].max(),K[:,:kl,3].max())<.13,'a child does not fit in BODY'; kid[:,:,3]=np.round(kid[:,:,3]*4)/4; kid[kid[:,:,3]==0]=0
        l,w_,h_=[round(v*FINE) for v in SHADE_]; k=K[-h_:,l:l+w_,3]; q=S[-h_:,l:l+w_]
        # under the child too, or a line of light goes around the feet
        for _ in range(3): m=k>.05; near=np.max([np.roll(q,d,a_) for d in(-1,1) for a_ in(0,1)],0); q=np.where(m,np.maximum(q,near),q)
        q=(q[::2,::2]+q[1::2,::2]+q[::2,1::2]+q[1::2,1::2])/4; out=np.zeros((*q.shape,4),np.float32); out[:,:,:3]=INK; out[:,:,3]=np.round(q*ALPHA*24)/24; out[out[:,:,3]==0]=0; return kid,out
    COMING['wave']=[round(w,3) for w in WAVE]; COMING['shadows']={}; SOFT=.8
    for n in HANDS:
        x,y,turn=FOLKS[n][:3]; k=n[:4].lower(); frames=[(x-REACH,y,90,'StoryWalk%d'%i) for i in range(STEPS)]+[(x-REACH+far,y,90+(turn-90)*q,'%s_Stop%d'%(n,i)) for i,(far,q) in enumerate(STOP)]+[(x,y,turn,'%s_Wave%d'%(n,i)) for i in range(len(WAVE))]
        both=[parts(*cell(n,*f)) for f in frames]; write(OUT+n+'.png',grid([q[0] for q in both],COLUMNS)); write(OUT+n+'-shadow.png',grid([q[1] for q in both],COLUMNS))
        l,b_=window(x,y); COMING[k]=place(l+BODY[0],b_+BODY[1],*BODY[2:]); COMING['shadows'][k]=place(l+SHADE_[0],b_,*SHADE_[1:])
        look(*c); unit=pixel((x+1,y,0))[0]-pixel((x,y,0))[0]; COMING.setdefault('stops',{})[k]=[round((far-REACH)*unit,2) for far,_ in STOP]; COMING.setdefault('step',{})[k]=round(SPEED/PACE*unit,4); COMING.setdefault('stills',{})[k]=place(l,b_,*KID[2:])
        FINE,fine=DRAFT,FINE; write(OUT+n+'-still.png',still(*cell(n,x,y,turn,n+'_Wave0'))); FINE=fine
    print('SHADOW',ALPHA,INK,'DEEP',DEEP,'REST',REST_)
    cam.data.shift_x=0; plane.hide_render=True; [setattr(q,'hide_render',False) for q in s.collection.children]

# ---- the two cards: a child from the waist up, waiting and chosen, and the village behind them ----
CARD=(210,200); BIG=6
if not ONLY or 'cards' in ONLY:
    stage({},full=True); look((-4.35,-4.6,1.5),0,34); cam.data.shift_y=0; shot(OUT+'card.png',*CARD,BIG)
    for c in s.collection.children: c.hide_render=c.name!='People'
    sun.rotation_euler=(radians(50),radians(-22),0)
    def portrait(k,n,turn,move,mood,z,fov,size,scale):
        stage({n:(0,0,turn,move,mood)}); look((0,-6,z),0,fov); cam.data.shift_y=0; shot(OUT+k+'.png',*size,scale,True); SPOTS[k]=blink(OUT+k,(n,),scale,*size,clear=True)
    for n,turn in(('Bimo',10),('Tala',-10)):
        for name,move,mood in(('waiting','Idle',0),('chosen','StoryCheer',1)): portrait(n.lower()+'-'+name,n,turn,move,mood,1.10,10.2,CARD,BIG)
    portrait('nenek','Nenek',12,'Idle',0,1.0,6.3,(100,130),8)

if GAME:
    for a,b in(('Bimo_Plain','bimo'),('Tala_Plain','tala'),('Bimo_Plain-shadow','bimo-shadow'),('Tala_Plain-shadow','tala-shadow'),('nenek-wave','nenek')): webp(OUT+a+'.png',GAME+'opening/%s-coming.webp'%b,45)
    for a,b in(('Bimo_Plain','bimo'),('Tala_Plain','tala')): webp(OUT+a+'-still.png',GAME+'opening/%s-there.webp'%b,70,SMALLER)
    open(GAME+'opening/coming.json','w').write(json.dumps(COMING)+'\n')
if GAME and not ONLY:
    shut(GAME+'ui/shut.webp')
    for k in('1-empty','2','3','4'): two_sizes(OUT+k+'.png',GAME+'opening/story-%s'%k[0],60)
    two_sizes(OUT+'5.png',GAME+'title/choose',60); webp(OUT+'card.png',GAME+'title/card.webp',50,'gblur=sigma=7',SMALLER); two_sizes(OUT+'badge.png',GAME+'badge/warung',60); webp(OUT+'nenek.png',GAME+'ui/nenek.webp',70,SMALLER)
    for k in('bimo-waiting','bimo-chosen','tala-waiting','tala-chosen'): webp(OUT+k+'.png',GAME+'title/'+k+'.webp',70,SMALLER)
    open(GAME+'ui/eyes.json','w').write(json.dumps(SPOTS)+'\n')

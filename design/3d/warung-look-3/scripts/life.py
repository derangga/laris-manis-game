# The things that move on a map: the chickens, the people, Oyen and the wind. One thing at a time is posed
# in the whole scene and rendered, and what changed is cut out into a sheet of cells. So its shadow and what
# stands before it are right by themselves. The game reads the sheet and its NAME.json as
# apps/web/src/map/life/life.ts says. Needs scene3.py and mapkit.py, and HERE, OUT, s. numpy as np.
import gzip,time,hashlib
from mathutils import Quaternion

# ---- the chicken ----
def chicken(x,y,turn,s=1,c='#fff3e0',chick=False,pitch=0,head=None,yaw=0,nod=0,roll=0,wing=0,shake=0,wag=0,jump=0,feet=None):
    """hen() of scene3.py with joints. `pitch` tips the body forward at the hips, `head` is (forward, height) of the
    head, `feet` two of (x, y, z) from the bird. All lengths are those of a hen of size 1. Gives its objects"""
    before=set(bpy.data.objects); was=CUR[0]; into('Birds')
    P=empty('bird',(x,y,0),turn,s); m=toon('hen'+c,c); y_=toon('beak','#ffb12e')
    def joint(at,rot=(0,0,0),par=P):
        e=empty('joint',at); e.parent=par; e.rotation_euler=[radians(a) for a in rot]; return e
    zh=.14; B=joint((0,0,zh+jump),(pitch,0,0)); tip=Matrix.Translation((0,0,zh+jump))@Matrix.Rotation(radians(pitch),4,'X')@Matrix.Translation((0,0,-zh))
    home=(.105,.30) if chick else (.14,.345); f,z=head or home
    # seen from behind, a head that leans forward leans away from the camera and reads as a long neck
    away=ss(-cos(radians(turn)),0,.8)*ss(z,.15,.3)*(.7 if chick else 1); f-=.04*away; z-=.06*away
    ball('b',(.108,.12,.105) if chick else (.10,.14,.10),(0,0,.17-zh),m,B)
    at=Vector((0,-f,z+jump)); H=joint(at,(nod,roll,yaw)); R=H.rotation_euler.to_matrix()
    a=tip@Vector((0,-.06 if chick else -.08,.2)); e=at+R@Vector((0,.005,-.005)); mid=a.lerp(e,.55)+Vector((0,-.012 if chick else -.02,.013))
    tube('n',[a,mid,e],[.075,.06,.05] if chick else [.07,.05,.045],m,P)
    k=1.4 if chick else 1
    ball('h',.052*k,(0,0,0),m,H,seg=14); tube('bk',[(0,-.045*k,-.005),(0,-.045*k-.04,-.015)],[.018,.002],y_,H,seg=8,n=3)
    if chick: lock('t',[(0,0,.06),(0,.015,.09),(0,.035,.095)],.014,m,H)
    else:
        for i in range(3): ball('cm',(.012,.024,.026),(0,-.015+i*.03,.053-.005*i),red_(),H,seg=10)
        ball('wt',(.012,.014,.024),(0,-.045,-.035),red_(),H,seg=10)
    for q in(-1,1):
        ball('e',.009*k,(q*.043*k,-.025*k,.01),toon('eye','#2a1a16'),H,seg=8)
        W_=joint((q*.085,0,.225-zh),(0,-q*wing,0),B); ball('w',(.03,.07,.05) if chick else (.03,.09,.065),(q*.008+q*.01*(wing>0),.01,-.045-.015*(wing>0)),m,W_)
        fx,fy,fz=feet[0 if q<0 else 1] if feet else (q*.04,0,0)
        tube('l',[tip@Vector((q*.04,0,.1)),(fx,fy,fz+.004)],.009,y_,P,seg=6,n=1); ball('ft',(.016,.026,.014) if fz>.015 else (.03,.04,.008),(fx,fy-.02,fz+.008),y_,P,seg=10)
    T_=joint((0,.10,.2-zh),(wag,0,shake),B)
    for i in range(2 if chick else 4):
        d=(i-.5)*.6 if chick else i-1.5
        lock('t',[(0,0,0),(d*.03,.05,.05),(d*.05,.08,.09 if chick else .16-.02*abs(d))],.035,m,T_)
    objects=[o for o in bpy.data.objects if o not in before]
    for o in objects:
        if o.type=='MESH': outline(o,.006)
    CUR[0]=was; return objects

# ---- a mover: what the game reads, and how to pose the thing for each of its cells ----
class Mover:
    def __init__(m,kind,label,start,pose,meshes,ground=None):
        "pose(key) puts the thing in a pose, None the one of the still map. meshes(): what it is made of now"
        m.kind,m.label,m.start,m.pose,m.meshes,m.ground=kind,label,start,pose,meshes,ground; m.states={}; m.clips={}; m.only={}     # key: the box of the large picture that its cell may change
    def state(m,name,rest,next_,cell=None,tap=None,at=(0,0)): m.states[name]=dict(cell=cell,rest=list(rest),next=next_,tap=tap,at=list(at))
    def clip(m,name,to,frames,blend=False):
        "frames: (key, ms) or (key, ms, x, y), moved so far from where the clip starts. blend: each picture fades into the next one"
        m.clips[name]=dict(to=to,frames=frames,blend=blend)
    def keys(m): return dict.fromkeys(k for k in [*(q['cell'] for q in m.states.values()),*(f for c in m.clips.values() for f,*_ in c['frames'])] if k is not None)
    def shifts(m):
        "every (key, x, y) that can be on the map"
        out={(None,0,0)}
        for n,q in m.states.items():
            x,y=q['at']; out.add((q['cell'],x,y))
            for c in [c for c,_ in q['next']]+([q['tap']] if q['tap'] else []):
                for k,_,*d in m.clips[c]['frames']: dx,dy=d or(0,0); out.add((k,x+dx,y+dy))
        return sorted(out,key=str)

# ---- chickens and chicks ----
# Every pose is rendered at the first place, with a see-through shadow, so the game can show it anywhere near
BIRDS=[]     # to hide all the others while one is posed
FRAME=33     # ms: two pictures of a 60 Hz screen
class Bird:
    def __init__(b,kind,places,s,c='#fff3e0'):
        "places: pixels of the drawing. The first one is where it stands in the still map, and has the turn it stands with"
        b.kind,b.places,b.s,b.c,b.chick=kind,[p[:2] for p in places],s,c,kind=='chick'; b.turn=places[0][2]; b.objects=[]; BIRDS.append(b)
    def at(b,i): return ground_at(*b.places[i])
    def build(b,turn=0,**kw):
        "turn: from the way it stands"
        for o in b.objects: bpy.data.objects.remove(o,do_unlink=True)
        p=b.at(0); b.objects=chicken(p.x,p.y,b.turn+turn,b.s,b.c,b.chick,**kw)
    def hide(b,yes):
        for o in b.objects: o.hide_render=yes
def clear_ground():
    "no grass and no flower where a bird stands or walks: they would be before it in one place and not in the next"
    for o in bpy.data.objects:
        n={'grass':5,'flowers':29}.get(o.name.split('.')[0])     # the points of one blade and of one flower
        if not n or o.type!='MESH': continue
        V=o.data.vertices; assert len(V)%n==0,o.name
        for i in range(0,len(V),n):
            q=o.matrix_world@V[i].co
            for b in BIRDS:
                p0,p1=(b.at(i_).xy for i_ in(0,-1)); w=p1-p0; t=max(0,min(1,(q.xy-p0).dot(w)/w.length_squared))
                if (q.xy-p0-w*t).length<.36*b.s:
                    for v in V[i:i+n]: v.co.z-=9
                    break

def shortest(a,b): return (b-a+180)%360-180
def bird_mover(b,label):
    chick=b.chick; P={}; look=('left','right') if chick else ('left','right','tilt','down')
    f0,z0=home=(.105,.30) if chick else (.14,.345); stand=dict(pitch=0,nod=0,yaw=0,roll=0,wag=0,head=home)
    looks=dict(left=dict(yaw=68,head=(f0-.005,z0+.01)),right=dict(yaw=-68,head=(f0-.005,z0+.01)),tilt=dict(yaw=30,roll=34,head=(f0,z0+.015)),down=dict(pitch=10,nod=38,head=(f0+.03,z0-.11)))
    def toward(pose,k):
        "k of the way from standing to a pose"
        return {n:tuple(u+(w-u)*k for u,w in zip(stand[n],v)) if n=='head' else stand[n]+(v-stand[n])*k for n,v in pose.items()}
    P['plain']={}
    for n in look:
        for q,k in((1,.3),(2,.78),(3,1)): P['%s %d'%(n,q)]=toward(looks[n],k)
    touch=dict(pitch=44,nod=68,head=(f0+(.055 if chick else .08),.085 if chick else .078),wag=18)
    for q,k in enumerate((.2,.48,.74,.9,1),1): P['peck %d'%q]=toward(touch,k)
    if not chick:
        for n,a in(('l1',16),('l2',28),('r1',-16),('r2',-28)): P['shake '+n]=dict(shake=a,wag=-6)
    # the jump is the same up and down, and so are the wings: 6 is the top
    P['squat 1']=dict(jump=-.015,head=(f0,z0-.015)); P['squat 2']=dict(jump=-.03,head=(f0,z0-.03),feet=[(-.05,0,0),(.05,0,0)])
    for q in range(7): h=.135*(1-((6-q)/6.6)**2); P['air %d'%q]=dict(jump=h,wing=65+45*cos(2*pi*(q-6)/6),pitch=-6,head=(f0,z0+.01),feet=[(-.04,0,h*.68),(.04,0,h*.68)])
    # the walk between the two places: two steps that repeat, each from one foot in the air to the other
    p0,p1=b.at(0),b.at(1); way=p1-p0; D=way.length/b.s; n=max(2,round(D/.13)); L=D/n; m=5 if chick else 6; walks={}
    for i,sign in((0,1),(1,-1)):
        go=shortest(b.turn,math.degrees(math.atan2(way.x*sign,-way.y*sign))); parts=max(2,math.ceil(abs(go)/36)); turns=[]
        for q in range(1,parts): P['turn%d %d'%(i,q)]=dict(turn=go*q/parts); turns.append('turn%d %d'%(i,q))
        for q in range(2*m):
            k,w=divmod(q/m,1); F=[None,None]
            for side,rel,swing in((int(k),w if w<.5 else 1-w,.5+w if w<.5 else 0),(1-int(k),-w if w<.5 else w-1,w-.5 if w>.5 else 0)): F[side]=((-.04,.04)[side],-rel*L,.035*sin(pi*swing))
            # the head stays where it is in the world while the body goes, then jumps forward
            bob=.042*(1-2*w/.65 if w<.65 else 2*(w-.65)/.35-1); P['go%d %02d'%(i,q)]=dict(turn=go,feet=F,head=(f0+bob,z0-.005),jump=.003*(1+cos(2*pi*w)))
        walks[i]=turns
    def shift(i,t):
        "how far on the picture it is from place i, after t of the way to the other one"
        a,c=(p0,p1) if i==0 else (p1,p0); u,v=pixel(a),pixel(a+(c-a)*t); return round((v[0]-u[0])*S4),round((v[1]-u[1])*S4)
    M=Mover('chick' if chick else 'hen',label,'a',lambda k:b.build(**(P[k] if k else {})),lambda:b.objects,ground=b)
    for i,a in enumerate('ab'):
        plain=None if i==0 else 'plain'; at=(0,0) if i==0 else shift(0,1); S=lambda k:a if k=='plain' else a+'_'+k; f=lambda *keys:[[k,FRAME] for k in keys]
        turned_=lambda k:() if k=='plain' else tuple('%s %d'%(k,q) for q in(1,2))
        up=['air %d'%q for q in range(7)]
        for k in('plain',*look):
            M.clip('hop_'+S(k),S(k),f(*turned_(k)[::-1],'squat 1','squat 2','squat 2',*up,*up[-2::-1],'squat 2','squat 1',*(turned_(k) or ('plain',))))
            # the head snaps from one direction to another and then holds still
            for k2 in('plain',*look):
                if k!=k2: M.clip(S(k)+'>'+S(k2),S(k2),f(*turned_(k)[::-1],*(('plain',) if 'plain' not in(k,k2) else ()),*turned_(k2)))
        for taps in(1,2,3):
            M.clip('peck%d_%s'%(taps,a),a,f(*('peck %d'%q for q in(1,2,3,4,5,5)),*(['peck 4','peck 3','peck 4','peck 5','peck 5']*(taps-1)),*('peck %d'%q for q in(4,3,2,1))))
        if not chick: M.clip('shake_'+a,a,f(*['shake '+q for q in('l1','l2','l1','r1','r2','r1')]*2))
        there=shift(i,1); other='ba'[i]
        M.clip('walk_'+a,other,[*([k,40] for k in walks[i]),*(['go%d %02d'%(i,q%(2*m)),FRAME,*shift(i,q/(n*m))] for q in range(n*m)),*([k,40,*there] for k in walks[i][::-1])])
        M.state(a,(300,1800),[['peck1_'+a,3],['peck2_'+a,3],['peck3_'+a,3],*([a+'>'+S(k),2 if k in('left','right') else 1] for k in look),['walk_'+a,3],*([] if chick else [['shake_'+a,1]])],cell=plain,tap='hop_'+a,at=at)
        for k in look:
            M.state(S(k),(400,2000),[[S(k)+'>'+a,4],*([S(k)+'>'+S(k2),1] for k2 in look if k2!=k)],cell=k+' 3',tap='hop_'+S(k),at=at)
    return M

# ---- people: they breathe, blink and now and then wave ----
def freeze():
    "keeps every pose as the still map has it, so that a later frame moves nobody"
    for o in bpy.data.objects:
        if o.type=='ARMATURE' and o.animation_data and o.animation_data.action:
            was=[pb.matrix_basis.copy() for pb in o.pose.bones]; o.animation_data.action=None
            for pb,M in zip(o.pose.bones,was): pb.matrix_basis=M
    bpy.context.view_layer.update()

ARM=('upper_arm.R','forearm.R','hand.R')     # the arm at the left of the picture; the other one stays as it is
HOLDS=('Konten','Kupon')     # who has something in that hand, and waves with the other one
def mirrored(M):
    "a pose of one arm for the other one, as in the game (figures.ts)"
    a,q,_=M.decompose(); return Matrix.Translation((-a.x,a.y,a.z))@Quaternion((q.w,q.x,-q.y,-q.z)).to_matrix().to_4x4()
def person_parts(o,label):
    "the poses of one person: their cells, and clips that use them"
    body=next(c for c in o.children if c.type=='MESH'); base={pb.name:pb.matrix_basis.copy() for pb in o.pose.bones}; mood=body['mood']; waving={}
    # 1 to 8: the arm goes up. 9 to 20: one wave, which repeats. It goes down as it came up
    for q in range(1,21):
        pose(o,'Wave',q,mood); waving[q]={n:o.pose.bones[n].matrix_basis.copy() for n in ARM}; o.animation_data.action=None
        if o.name.split('.')[0] in HOLDS: waving[q]={n[:-1]+'L':mirrored(M) for n,M in waving[q].items()}
    def put_(key):
        for pb in o.pose.bones: pb.matrix_basis=base[pb.name]
        m=mood
        if key:
            what,q=key.rsplit(' ',1)[1].split('_'); q=int(q)
            if what=='breathe':
                k=q/3; c=o.pose.bones['chest']; c.location=base['chest'].to_translation()+Vector((0,.011*k,0)); h=o.pose.bones['head']; h.matrix_basis=base['head']@Matrix.Rotation(radians(-1.6*k),4,'X')
            elif what=='wave':
                for n,M in waving[q].items(): o.pose.bones[n].matrix_basis=M
            else: m=3
        body['mood']=m; body.update_tag(); bpy.context.view_layer.update()
    k=lambda what,q=0:'%s %s_%d'%(label,what,q)
    clips=dict(breathe=[[None,447],[k('breathe',1),247],[k('breathe',2),447],[k('breathe',3),340],[k('breathe',3),447],[k('breathe',2),247],[k('breathe',1),447]],
        wave=[[k('wave',q),34] for q in [*range(1,21),*range(9,21),*range(9,21),*range(7,0,-1)]])
    # who smiles with shut eyes in the still map has nothing to blink
    shut=mood==1 and any(label.startswith(n) for n in('nenek','kakek'))
    if not shut: clips['blink']=[[k('blink'),130],[None,60]]
    # a blink has another mouth too, so only the eyes are cut
    b=o.pose.bones['head']; M=o.matrix_world@b.matrix@b.bone.matrix_local.inverted()
    at=[pixel(M@V(x,-.21,HZ+z)) for x in(-.17,.17) for z in(-.083,.11)]; xs=[p[0]*S4 for p in at]; ys=[(p[1]+TALL-H)*S4 for p in at]
    return put_,body,clips,{k('blink'):(int(min(xs)),int(min(ys)),int(max(xs)),int(max(ys)))}
def folk(name,rest): return person_mover(name.lower(),[bpy.data.objects[name]],rest)
def person_mover(label,people,rest):
    "people: the figures, more than one when they stand too close to move apart"
    parts=[person_parts(o,'%s%d'%(label,i)) for i,o in enumerate(people)]
    def put_(key):
        for i,(p,*_) in enumerate(parts): p(key if key and key.startswith('%s%d '%(label,i)) else None)
    m=Mover('person',label,'rest',put_,lambda:[b for _,b,*_ in parts]); next_=[]
    for i,(_,_,clips,eyes) in enumerate(parts):
        m.only.update(eyes)
        for name,frames in clips.items():
            if i and name=='wave': continue     # the arm of the one at the right would cross the face beside it
            m.clip('%s%d'%(name,i),'rest',frames,blend=name=='breathe'); next_.append(['%s%d'%(name,i),dict(breathe=42,blink=51,wave=7)[name]])
    m.state('rest',rest,next_); return m

# ---- Oyen: his tail swishes, an ear flicks, he blinks, and he looks up at a tap ----
def turned(points,pivot,axis,angle,weight):
    "the points of a mesh bent around `pivot`: each one turns by `angle` times its weight"
    return [pivot+Matrix.Rotation(radians(angle*weight(i,p)),3,axis)@(p-pivot) for i,p in enumerate(points)]
def shape(o,points): o.data.vertices.foreach_set('co',[c for p in points for c in p]); o.data.update()
def shape_of(o): return [v.co.copy() for v in o.data.vertices]
def oyen_mover(rest=(500,2600)):
    part=lambda n:next(o for o in coll('Cat').objects if o.name.split('.')[0]==n)
    tail,head,OH=part('tail'),part('cat-head'),part('OH'); Q,E=shape_of(tail),shape_of(head); seg=len(Q)//27; rx=OH.rotation_euler.x
    fur=head.data.materials[0]; shut=fur.copy(); next(n for n in shut.node_tree.nodes if n.type=='TEX_IMAGE').image=bpy.data.images.load(T+'oyen-blink.png')
    #          tail   ear  shut  head up
    P={'swish%d'%i:(a,0,0,0) for i,a in enumerate((5,2.5,-2.5,-5,-7,-9))}
    P.update({'ear1':(0,13,0,0),'ear2':(0,24,0,0),'blink':(0,0,1,0),'up1':(0,0,0,4),'up2':(0,0,0,10),'up3':(0,0,0,15),'up4':(0,0,0,18),**{'flick%d'%i:(a,0,0,18) for i,a in enumerate((-5,-9,4,8))}})
    def put_(key):
        swish,ear,blink,up=P[key.split()[1]] if key else(0,0,0,0)
        shape(tail,turned(Q,Vector((.02,.13,.045)),'Z',swish*1.4,lambda i,p:ss(i//seg/26,.05,1)))
        shape(head,turned(E,Vector((.085,.008,.09)),'Y',ear,lambda i,p:ss(p.z,.085,.15) if p.x>.04 else 0))
        head.data.materials[0]=shut if blink else fur; OH.rotation_euler.x=rx-radians(up); bpy.context.view_layer.update()
    m=Mover('oyen','oyen','rest',put_,lambda:[tail,*(o for o in OH.children if o.type=='MESH')]); k=lambda n:'oyen '+n
    m.clip('swish','rest',[[None,90],[k('swish1'),90],[k('swish0'),90],[k('swish1'),70],[None,70],*([k('swish%d'%i),70] for i in(2,3,4)),[k('swish5'),130],*([k('swish%d'%i),70] for i in(4,3,2))],blend=True)
    m.clip('ear','rest',[[k('ear%d'%i) if i else None,33] for i in(1,2,2,1,0,0,1,2,2,1)]); m.clip('blink','rest',[[k('blink'),150]])
    m.clip('look','rest',[[k(n),33] for n in('up1','up2','up3','up4','up4','up4','flick0','flick1','flick1','flick0','up4','flick2','flick3','flick3','flick2','up4','flick0','flick1','flick0','up4','up4','up3','up2','up1')])
    m.state('rest',rest,[['swish',5],['ear',3],['blink',4]],tap='look'); return m

# ---- the wind: a gust is a small sway out and back, and then a rest ----
def wind_mover(label,meshes,sway,rest,ms):
    "sway(k) puts the thing where a gust of strength k, -1 to 1, has it"
    m=Mover('wind',label,'rest',lambda key:sway(int(key.rsplit(' ',1)[1])/2 if key else 0.),meshes)
    m.clip('gust','rest',[[None if q==0 else '%s %d'%(label,q),round(ms*t)] for q,t in((0,1.8),(1,1.5),(2,.6),(2,1.6),(1,1.8))],blend=True)
    m.state('rest',rest,[['gust',1]]); return m
def swell(steps,waves,ms):
    "a few waves that grow and die away, as (step, ms): each frame goes to the step next to it, so that fading between two shows one thing and not two"
    n=4000; at=[round(steps*1.18*sin(pi*i/n)**2*sin(2*pi*waves*i/n)) for i in range(n+1)]; out=[]; since=0
    for i in range(1,n+1):
        if at[i]!=at[i-1]: assert abs(at[i]-at[i-1])==1; out.append((at[i-1],round((i-since)*ms/n))); since=i
    return [*out,(at[n],round((n-since)*ms/n))]
def water_mover(label,meshes,sway,rest,steps=6):
    "what floats: sway(k) as in wind_mover. It moves further than a leaf, so it has more pictures"
    m=Mover('wind',label,'rest',lambda key:sway(int(key.rsplit(' ',1)[1])/steps if key else 0.),meshes)
    m.clip('swell','rest',[[None if q==0 else '%s %d'%(label,q),t] for q,t in swell(steps,2.5,7600)],blend=True)
    m.state('rest',rest,[['swell',1]]); return m
def flags_mover(label,flags,rest=(1500,6500),reach=.075):
    "bunting and the flags of a gate: the tip of each one, its third corner, moves"
    was=[shape_of(o) for o in flags]
    def sway(k):
        for i,(o,P) in enumerate(zip(flags,was)):
            a=reach*k*(.7+.3*sin(i*1.9)); shape(o,[P[0],P[1],P[2]+Vector((a,a*.5,abs(a)*.35))])
    return wind_mover(label,lambda:flags,sway,rest,300)
def palm_mover(px,py,rest=(2000,7000)):
    "the crown of the palm that stands at this point of the drawing"
    p=ground_at(px,py); e=min((o for o in bpy.data.objects if o.name.split('.')[0]=='palm'),key=lambda o:(o.location-p).length)
    crown=[o for o in e.children if o.name.split('.')[0]=='frond']; nuts=[o for o in e.children if o.name.split('.')[0]=='coco']
    top=Vector((0,0,0))
    for o in nuts: top+=o.location/len(nuts)
    top.z+=.11; was=[shape_of(o) for o in crown]
    def sway(k):
        for i,(o,P) in enumerate(zip(crown,was)):
            shape(o,turned(P,top,'Y',k*(1.9+.6*sin(i*2.3)),lambda j,q:min(1,(q-top).length/1.3)))
    return wind_mover('palm%d'%px,lambda:crown,sway,rest,330)
def balloon_movers():
    "the two bunches at the front of the hypermarket. Their strings stay fixed at the bottom"
    front=next(o for o in bpy.data.objects if o.name.split('.')[0]=='hmf')
    balls=[o for o in front.children if o.name.split('.')[0]=='bl']; strings=[o for o in front.children if o.name.split('.')[0]=='nns']; out=[]
    for q,label in((-1,'balloons left'),(1,'balloons right')):
        B=[o for o in balls if o.location.x*q>0]; where=[o.location.copy() for o in B]
        S=[next(t for t in strings if (sum(shape_of(t)[len(t.data.vertices)//2:],Vector())/(len(t.data.vertices)//2)-w-Vector((0,0,-.19))).length<.02) for w in where]
        was=[shape_of(t) for t in S]
        def sway(k,B=B,where=where,S=S,was=was):
            for i,(o,w,t,P) in enumerate(zip(B,where,S,was)):
                d=Vector((.045*k*(.8+.3*sin(i*2.1)),0,.012*sin(i*2.6)*k)); o.location=w+d
                shape(t,P[:len(P)//2]+[v+d for v in P[len(P)//2:]])
            bpy.context.view_layer.update()
        out.append(wind_mover(label,lambda B=B,S=S:B+S,sway,(1500,5000),420))
    return out

# ---- rendering and cutting ----
S4=4; BIG=(844*S4,740*S4)     # the large picture
def load(path):
    i=bpy.data.images.load(path); i.colorspace_settings.name='Non-Color'; a=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(a)
    a=a.reshape(i.size[1],i.size[0],4)[::-1].copy(); bpy.data.images.remove(i); return a
def crop(box):
    "the part (x0, y0, x1, y1) of the large picture, rendered"
    x0,y0,x1,y1=box; r=s.render
    r.use_border=True; r.use_crop_to_border=True; r.border_min_x=(x0+.01)/BIG[0]; r.border_max_x=(x1+.01)/BIG[0]; r.border_min_y=(BIG[1]-y1+.01)/BIG[1]; r.border_max_y=(BIG[1]-y0+.01)/BIG[1]
    shot(OUT+'crop.png',W,TALL,S4); r.use_border=False
    a=load(OUT+'crop.png'); assert a.shape[:2]==(y1-y0,x1-x0),(a.shape,box); return a
def box_of(meshes,shadow=True):
    "where these and their shadows are in the large picture"
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); sun=next(o for o in bpy.data.objects if o.type=='LIGHT')
    d=sun.matrix_world.to_3x3()@Vector((0,0,-1)); xs=[];ys=[]
    for o in(o for o in meshes if o.type=='MESH'):
        e=o.evaluated_get(dg)
        for c in e.bound_box:
            p=e.matrix_world@Vector(c)
            for q in(p,p-d*(max(0,p.z)/d.z) if shadow and o.visible_shadow else p):
                px,py,_=pixel(q); xs.append(px*S4); ys.append((py+TALL-H)*S4)
    return min(xs),min(ys),max(xs),max(ys)
def snap(box,by):
    return (max(0,int(box[0]-by)//4*4),max(0,int(box[1]-by)//4*4),min(BIG[0],-int(-(box[2]+by))//4*4),min(BIG[1],-int(-(box[3]+by))//4*4))
def grown(k,n):
    for _ in range(n):
        g=k.copy(); g[1:]|=k[:-1]; g[:-1]|=k[1:]; h=g.copy(); h[:,1:]|=g[:,:-1]; h[:,:-1]|=g[:,1:]; k=h
    return k
def cut(a,ref,origin):
    "what of `a` differs from `ref`, with a soft edge: (x, y, pixels) on multiples of 4, or None"
    k=np.abs(a[...,:3]-ref[...,:3]).max(2)>7/255
    # the rim of a crop sees less around it, but not where the map itself ends
    edge=24; x,y=origin; h,w=k.shape
    if y>0: k[:edge]=False
    if y+h<BIG[1]: k[-edge:]=False
    if x>0: k[:,:edge]=False
    if x+w<BIG[0]: k[:,-edge:]=False
    # a pixel alone is noise
    n=sum(np.roll(np.roll(k,i,0),j,1).astype(np.int8) for i in(-1,0,1) for j in(-1,0,1)); k&=n>=3
    if not k.any(): return None
    alpha=(grown(k,2).astype(np.float32)+grown(k,3)+grown(k,4))/3
    ys,xs=np.nonzero(alpha); x0,y0,x1,y1=xs.min()//4*4,ys.min()//4*4,-(-(xs.max()+1)//4)*4,-(-(ys.max()+1)//4)*4
    c=a[y0:y1,x0:x1].copy(); c[...,3]=alpha[y0:y1,x0:x1]; c[c[...,3]==0]=0
    return int(origin[0]+x0),int(origin[1]+y0),c

def shade_of(a,ref):
    "the colour, and how thick it lies over the ground, that together give the shadow of a bird"
    r=a[...,:3]/np.maximum(ref[...,:3],.02); k=(r.max(2)<.93)&(r.min(2)>.35)&(ref[...,:3].min(2)>.08); m=np.median(r[k],0)
    for _ in range(6): k_=k&(np.abs(r-m).max(2)<.08); m=np.median(r[k_],0)
    assert k_.sum()>150,'no shadow found'
    # in steps of a fifth, as the cells keep it, and thick enough for the darkest of the three colours
    thick=max(.4,math.ceil((1-m.min())*5-.15)/5); print('LIFE shadow',m.round(2),'thick',thick,flush=True)
    return np.clip(((a[k_]-(1-thick)*ref[k_])/thick).mean(0)[:3],0,1),thick
def cut_bird(a,ref,origin,shade):
    "as cut(), but the shadow is `shade`, see-through, so that the cell fits on any ground"
    if cut(a,ref,origin) is None: return None
    shade,thick=shade; A,R=a[...,:3],ref[...,:3]; k=np.abs(A-R).max(2)>7/255; edge=24; k[:edge]=k[-edge:]=False; k[:,:edge]=k[:,-edge:]=False
    count=lambda m:sum(np.roll(np.roll(m,i,0),j,1).astype(np.float32) for i in(-1,0,1) for j in(-1,0,1))
    k&=count(k)>=3; d=shade-R; t=np.clip(((A-R)*d).sum(2)/np.maximum((d*d).sum(2),1e-4),0,thick)
    body=k&(np.abs(R+d*t[...,None]-A).max(2)>.055); body&=count(body)>=4
    s=(grown(body,1).astype(np.float32)*2+grown(body,2))/3; t=count(np.where(grown(k,3),t,0))/9; t[t<.06]=0
    alpha=np.round((s+(1-s)*t)*5)/5; full=np.maximum(s+(1-s)*t,1e-4); c=np.dstack([(s[...,None]*A+((1-s)*t)[...,None]*shade)/full[...,None],alpha]).astype(np.float32); c[alpha==0]=0
    ys,xs=np.nonzero(alpha); x0,y0,x1,y1=xs.min()//4*4,ys.min()//4*4,-(-(xs.max()+1)//4)*4,-(-(ys.max()+1)//4)*4
    return int(origin[0]+x0),int(origin[1]+y0),c[y0:y1,x0:x1]

def lanczos(n,m):
    "the weights that make m pixels of n"
    x=(np.arange(m)+.5)*n/m-.5; d=(x[:,None]-np.arange(n))*m/n; w=np.sinc(d)*np.sinc(d/3)*(np.abs(d)<3); return (w/w.sum(1,keepdims=True)).astype(np.float32)
def smaller(c,levels=3):
    "a cell at 0.75, with its see-through pixels left out of the colours"
    h,w=c.shape[:2]; p=c.copy(); p[...,:3]*=p[...,3:]
    p=np.einsum('ij,jkc->ikc',lanczos(h,h*3//4),p); p=np.einsum('lk,ikc->ilc',lanczos(w,w*3//4),p)
    a=np.clip(p[...,3:],0,1); rgb=np.clip(p[...,:3]/np.maximum(a,1e-3),0,1); a=np.round(a*levels)/levels; return np.concatenate([rgb*(a>0),a],2)
def pack(sizes,gap=4):
    "places for cells of these sizes (w, h) in rows, the tallest first"
    area=sum((w+gap)*(h+gap) for w,h in sizes); width=max(max(w for w,h in sizes),min(4096,int(math.sqrt(area)*1.15)//4*4))
    at=[None]*len(sizes); x=y=row=0
    for i in sorted(range(len(sizes)),key=lambda i:(-sizes[i][1],-sizes[i][0])):
        w,h=sizes[i]
        if x+w>width: x=0; y+=row+gap; row=0
        at[i]=(x,y); x+=w+gap; row=max(row,h)
    return at,width,y+row
def write_png(path,a):
    q=bpy.data.images.new('cell',a.shape[1],a.shape[0],alpha=True); q.colorspace_settings.name='Non-Color'; q.pixels.foreach_set(a[::-1].ravel().astype(np.float32)); q.filepath_raw=path; q.file_format='PNG'; q.save(); bpy.data.images.remove(q)

def apart(movers):
    "stops when two birds, or a bird and a stage, could touch: the cells of one would paint over the other"
    boxes={}
    for m in movers:
        if not m.ground: continue
        B={}
        for key in [None,*m.keys()]: m.pose(key); B[key]=box_of(m.meshes(),False)
        m.pose(None); boxes[m.label]=[(k,(B[k][0]+x,B[k][1]+y,B[k][2]+x,B[k][3]+y)) for k,x,y in m.shifts()]
        # in pixels of the drawing, to choose places
        print('LIFE',m.label,'stands in',[round(v/S4-(TALL-H if i%2 else 0)) for i,v in enumerate(B[None])],flush=True)
    def touch(a,b): return a[0]<b[2] and b[0]<a[2] and a[1]<b[3] and b[1]<a[3]
    bad=set()
    for i,(n,A) in enumerate(boxes.items()):
        for k,a in A:
            # the circle of a stage, its stars and the tap hand, also on a small screen. The shadow may be there
            for sx,sy in SPOTS:
                if touch(a,((sx-46)*S4,(sy-66+TALL-H)*S4,(sx+88)*S4,(sy+48+TALL-H)*S4)): bad.add('%s "%s" is under the stage at %d,%d'%(n,k,sx,sy))
            for n2,B in list(boxes.items())[i+1:]:
                for k2,b in B:
                    if touch(a,b): bad.add('%s "%s.." and %s "%s.." touch'%(n,(k or 'still')[0],n2,(k2 or 'still')[0]))
    # and no bird stands or walks on the road, nor does its shadow
    for m in movers:
        if not m.ground: continue
        px,py=m.ground.places[0]
        for key,x,y in m.shifts():
            p=ground_at(px+x/S4,py+y/S4)
            if off_road(p.x,p.y)<ROAD_HALF+.14*m.ground.s: bad.add('%s "%s" is on the road'%(m.label,key))
    if bad: raise SystemExit('LIFE:\n'+'\n'.join(sorted(bad)[:30]))

def check(life,size):
    "the file is what the game can play"
    for m in life['movers']:
        assert m['start'] in m['states'] and 'cell' not in m['states'][m['start']]
        seen={m['start']}; todo=[m['start']]
        while todo:
            q=m['states'][todo.pop()]
            for c in [c for c,_ in q['next']]+([q['tap']] if 'tap' in q else []):
                to=m['clips'][c]['to']
                if to not in seen: seen.add(to); todo.append(to)
        assert seen==set(m['states']),(m['kind'],set(m['states'])-seen)
        for q in m['states'].values(): assert q['next'] and all(c in m['clips'] for c,_ in q['next'])
        # and from every state there is a way back to the start
        back={m['start']}
        while True:
            more={n for n,q in m['states'].items() if any(m['clips'][c]['to'] in back for c,_ in q['next'])}-back
            if not more: break
            back|=more
        assert back==set(m['states'])
        for c in m['clips'].values(): assert c['to'] in m['states'] and all(-1<=f<len(life['cells']) for f,*_ in c['frames'])
    for x,y,w,h,mx,my in life['cells']:
        assert not any(v%4 for v in(x,y,w,h,mx,my)) and x+w<=size[0] and y+h<=size[1] and mx+w<=BIG[0] and my+h<=BIG[1]

def life_files(name,movers,to,quality=45):
    "writes NAME-life-large.webp, NAME-life.webp and NAME.json into `to`. quality: of the webp, lower for a map over 500 KB"
    t=time.time(); os.makedirs(to,exist_ok=True); apart(movers)
    only=os.environ.get('ONLY_LIFE')
    if only: movers=[m for m in movers if m.label.startswith(tuple(only.split(',')))]
    cells=[]; seen={}; pictures=[]; data=[]; share={}; masks={}; touching=[]; fine=set()
    def add(c):
        if c is None: return -1
        x,y,a=c; a=np.round(a*255).astype(np.uint8); d=hashlib.sha1(a.tobytes()+bytes(str(a.shape),'ascii')).hexdigest()
        if (d,x,y) not in seen:
            if d not in seen: seen[d]=len(pictures); pictures.append(a)
            seen[d,x,y]=len(cells); cells.append((seen[d],x,y))
        return seen[d,x,y]
    for m in movers:
        boxes=[]
        for key in [None,*m.keys()]: m.pose(key); boxes.append(box_of(m.meshes()))
        m.pose(None)
        # one box for a thing that stays; a bird that walks gets one for each pose
        whole=(min(b[0] for b in boxes),min(b[1] for b in boxes),max(b[2] for b in boxes),max(b[3] for b in boxes))
        for b in BIRDS: b.hide(bool(m.ground))
        whole=snap(whole,48); ref_all=crop(whole)
        first=len(pictures); ids={}; under=shade=None
        if m.ground:
            home=snap(boxes[0],48); m.ground.hide(False); still=crop(home); m.ground.hide(True)
            # a bird that the still map does not have would vanish whenever it stands still
            full=next((p for p in(OUT+name+'.png',OUT+'map.png') if os.path.exists(p)),None)
            if full:
                was=load(full)[home[1]:home[3],home[0]:home[2],:3]
                if (np.abs(was-still[...,:3]).max(2)>.12).sum()>400: raise SystemExit('LIFE: %s is not in the still map as it stands: build() it before shot()'%m.label)
            under=add(cut(ground_part(ref_all,whole,home),still,home[:2]))
        for key,b in zip(m.keys(),boxes[1:]):
            m.pose(key)
            if m.ground: m.ground.hide(False); box=snap(b,48)
            else: box=whole
            a=crop(box); ref=ground_part(ref_all,whole,box)
            if key in m.only:
                x0,y0,x1,y1=m.only[key]; inside=(slice(y0-box[1],y1-box[1]),slice(x0-box[0],x1-box[0])); b_=ref.copy(); b_[inside]=a[inside]; a=b_
            if m.ground and shade is None: shade=shade_of(a,ref)
            ids[key]=add(cut_bird(a,ref,box[:2],shade) if m.ground else cut(a,ref,box[:2]))
        m.pose(None)
        for b in BIRDS: b.hide(False)
        if m.ground:
            mask=np.zeros(BIG[::-1],bool)
            for i,dx,dy in [(under,0,0),*((ids[k],x,y) for k,x,y in m.shifts() if k)]:
                if i>=0: d,x,y=cells[i]; x+=dx; y+=dy; h,w=pictures[d].shape[:2]; mask[y:y+h,x:x+w]|=pictures[d][...,3]>100
            for other,M in masks.items():
                if (mask&M).any(): ys,xs=np.nonzero(mask&M); touching.append('%s and %s at %d,%d (%d pixels)'%(m.label,other,xs.mean()/S4,ys.mean()/S4-(TALL-H),len(xs)))
            masks[m.label]=mask
        f=lambda k:-1 if k is None else ids[k]
        states={n:{**({} if f(q['cell'])<0 else {'cell':f(q['cell'])}),'rest':q['rest'],'next':q['next'],**({'tap':q['tap']} if q['tap'] else {}),**({'at':q['at']} if any(q['at']) else {})} for n,q in m.states.items()}
        data.append(dict(kind=m.kind,start=m.start,**({} if under is None else {'under':under}),states=states,clips={n:{'to':c['to'],**({'blend':True} if c['blend'] else {}),'frames':[[f(k),*rest] for k,*rest in c['frames']]} for n,c in m.clips.items()}))
        share[m.label]=(first,len(pictures)); fine.update(range(first,len(pictures)) if m.ground else ()); print('LIFE',m.label,len(m.keys()),'poses, %.0f s'%(time.time()-t),flush=True)
    # the last word on whether two birds could paint over each other: their cells themselves
    if touching: raise SystemExit('LIFE:\n'+'\n'.join(touching))
    sizes=[(p.shape[1],p.shape[0]) for p in pictures]; at,width,height=pack(sizes)
    assert width<=4096 and height<=4096,(width,height)
    large=np.zeros((height,width,4),np.float32); small=np.zeros((height*3//4,width*3//4,4),np.float32)
    for i,(p,(x,y),(w,h)) in enumerate(zip(pictures,at,sizes)):
        c=p.astype(np.float32)/255; large[y:y+h,x:x+w]=c; small[y*3//4:(y+h)*3//4,x*3//4:(x+w)*3//4]=smaller(c,5 if i in fine else 3)
    for end,sheet in(('-life-large',large),('-life',small)):
        write_png(OUT+name+end+'.png',sheet); webp(OUT+name+end+'.png',to+name+end+'.webp',quality,'null')
    life=dict(width=width,height=height,cells=[[*at[i],*sizes[i],x,y] for i,x,y in cells],movers=data)
    check(life,(width,height))
    text=json.dumps(life,separators=(',',':')); open(to+name+'.json','w').write(text+'\n')
    a,b,z=os.path.getsize(to+name+'-life.webp'),os.path.getsize(to+name+'-life-large.webp'),len(gzip.compress(text.encode(),9))
    area={k:sum(sizes[i][0]*sizes[i][1] for i in range(*r)) for k,r in share.items()}
    for k,r in share.items(): print('LIFE share %-16s %3d cells %4.1f %% of the sheet, about %d bytes of the small one'%(k,r[1]-r[0],100*area[k]/sum(area.values()),a*area[k]/sum(area.values())))
    print('LIFE',name,'sheet',width,'x',height,'small',a,'large',b,'json gz',z,'phone total',a+z,'seconds %.0f'%(time.time()-t))

def ground_part(a,whole,box):
    "the part `box` of the picture `a` of the box `whole`"
    return a[box[1]-whole[1]:box[3]-whole[1],box[0]-whole[0]:box[2]-whole[0]]

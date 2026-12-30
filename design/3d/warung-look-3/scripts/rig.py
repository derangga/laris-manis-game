exec(open(HERE+"people3.py").read())
LONG=.06
def lift(z): return z if z<.1 else (z+LONG*(z-.1)/.32 if z<.42 else z+LONG)     # longer legs, for everyone
def V(x,y,z): return Vector((x,y,lift(z)))
def bones():
    b=[('root',V(0,0,0),V(0,0,.1),None),('hips',V(0,0,.42),V(0,0,.52),'root'),('spine',V(0,0,.52),V(0,0,.64),'hips'),('chest',V(0,0,.64),V(0,0,.80),'spine'),('neck',V(0,0,.80),V(0,0,.87),'chest'),('head',V(0,0,.87),V(0,0,1.25),'neck')]
    for s,S in((1,'L'),(-1,'R')):
        a,e,w=REST(s); d=(w-e).normalized(); up=lambda v:Vector((v.x,v.y,v.z+LONG))
        b+=[('upper_arm.'+S,up(a),up(e),'chest'),('forearm.'+S,up(e),up(w),'upper_arm.'+S),('hand.'+S,up(w),up(w+d*.1),'forearm.'+S),
            ('thigh.'+S,V(s*.075,0,.42),V(s*.075,0,.225),'hips'),('shin.'+S,V(s*.075,0,.225),V(s*.075,0,.06),'thigh.'+S),('foot.'+S,V(s*.075,0,.06),V(s*.075,-.09,.03),'shin.'+S)]
    return b
def skeleton():
    "one skeleton for everyone"
    a=bpy.data.armatures.get('Skeleton')
    if a: return a
    a=bpy.data.armatures.new('Skeleton'); o=bpy.data.objects.new('tmp-skeleton',a); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for n,h,t,p in bones():
        b=a.edit_bones.new(n); b.head=h; b.tail=t; b.roll=0
        if p: b.parent=a.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.data.objects.remove(o,do_unlink=True); a.display_type='STICK'; return a
def ss(x,a,b):
    t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def weigh(name,head,p):
    "which bones move a point p of a part, in the rest pose, before the legs are lifted"
    x,y,z=p; S='L' if x>0 else 'R'; s=1 if x>0 else -1
    if head:
        if name.startswith(('hijab','fold','pin','braid','tie','tuft','sidelock')):
            k=ss(z,.74,.90); return {'head':k,'chest':1-k}
        return {'head':1}
    if name.startswith(('arm','sleeve','cuff','palm','f','ft','th','tt')) and not name.startswith(('foot','front')) and name.split('.')[0] in('arm','sleeve','cuff','palm','f','ft','th','tt'):
        a,e,w=REST(s); q=Vector(p); d1=(e-a).normalized(); d2=(w-e).normalized(); n=(d1+d2).normalized(); k=ss((q-e).dot(n),-.035,.035)
        if name.split('.')[0] in('palm','f','ft','th','tt'): return {'hand.'+S:1}
        c=1-ss((q-a).dot(d1),-.03,.035) if name.split('.')[0]=='sleeve' else 0
        return {'chest':c*.7,'upper_arm.'+S:(1-k)*(1-c*.7),'forearm.'+S:k}
    b=name.split('.')[0]
    if b in('shoe',): return {'foot.'+S:1}
    if b in('leg','tr','sock','shorts'):
        k=ss(z,.19,.26); f=ss(z,.02,.075); h=ss(z,.38,.47) if b!='shorts' else ss(z,.33,.45); return {'hips':h,'thigh.'+S:(1-h)*k,'shin.'+S:(1-h)*(1-k)*f,'foot.'+S:(1-h)*(1-k)*(1-f)}
    # clothes on the body, and long skirts that follow both legs
    if z<.45:
        k=(1-ss(z,.16,.44))*.62; l=ss(x,-.09,.09); return {'hips':1-k,'thigh.L':k*l,'thigh.R':k*(1-l)}
    a=ss(z,.47,.57); c=ss(z,.60,.70); n=ss(z,.785,.84)
    return {'hips':1-a,'spine':a*(1-c),'chest':a*c*(1-n),'neck':a*c*n}
def rigged(make,name,scale,cn='People'):
    "builds a person in the rest pose, joins it to one mesh and hangs it on the shared skeleton"
    into('tmp'); wipe('tmp'); was=PERSON[0]; PERSON[0]=True; make((0,0,0),0); PERSON[0]=was; bpy.context.view_layer.update(); parts=[o for o in coll('tmp').objects if o.type=='MESH' and not any(under(o,k) for k in BASKET)]
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]; root=next(o for o in coll('tmp').objects if o.type=='EMPTY' and o.parent is None and o not in BASKET); inv=root.matrix_world.inverted()
    mats={o:inv@o.matrix_world for o in parts}; heads={o:any(p.name.startswith('Head') for p in parents(o)) for o in parts}; names={o:o.name for o in parts}
    bpy.ops.object.convert(target='MESH')
    for o in parts:
        me=o.data
        if me.users>1: me=o.data=me.copy()
        me.transform(mats[o]); 
        if mats[o].determinant()<0: me.flip_normals()
        nm=names[o]
        if nm.split('.')[0]=='head':
            l=me.uv_layers.new(name='uv')
            for lp in me.loops:
                x,y,z=me.vertices[lp.vertex_index].co; z-=HZ; y+=.005; s=1 if x>0 else -1; u=.5+x*1.82 if y<-.03 else .5+s*(abs(x)*1.82+(y+.03)*4); l.data[lp.index].uv=(u,.548+z*1.82)
        elif not me.uv_layers: me.uv_layers.new(name='uv')
        g={}
        for v in me.vertices:
            for b,w in weigh(nm,heads[o],v.co).items():
                if w>.003: (g.get(b) or g.setdefault(b,o.vertex_groups.new(name=b))).add([v.index],w,'REPLACE')
        for v in me.vertices: v.co.z=lift(v.co.z)
        o.parent=None; o.matrix_world=Matrix(); me.update()
    bpy.ops.object.join(); body=bpy.context.view_layer.objects.active; body.name=body.data.name=name+'_Body'
    for k in list(coll('tmp').objects):
        if k!=body and not (k in BASKET or any(under(k,b) for b in BASKET)): bpy.data.objects.remove(k,do_unlink=True)
    for k in [q for q in coll('tmp').objects if q!=body]: coll('tmp').objects.unlink(k); coll('Baskets').objects.link(k)
    outline(body)
    return figure(name,body.data,scale,cn,[g.name for g in body.vertex_groups],body)
# Bimo and Tala in the still pictures. They stand close to the camera there, so they get rounder hands and hair than in the
# game. Their arms and sleeves are not on the skeleton, which pinches a sleeve when the arm goes up: fit_arms() makes them
# for each pose, and shot() of storykit.py calls it.
# cloth, edge, skin, how far down the upper arm the sleeve goes, and how wide it is from the shoulder to the edge
SLEEVES=dict(Bimo=('tee-yellow.person','tee-rib.person','skin-bimo-b',.60,(.054,.060,.058,.053)),Tala=('tee-blue.person','white.person','skin-tala-b',.68,(.046,.064,.078,.049)))
FITTED=[]
def still_person(make,name,scale=1.):
    "rigs a person for a still picture"
    global few,tube,arm; BASKET.clear()
    if name.split('_')[0] not in SLEEVES: return rigged(make,name,scale)
    was=few,tube,arm
    def only_hand(par,sh,el,wr,sk,*a,**k): s=1 if sh[0]>0 else -1; _,e,w=REST(s); d=(w-e).normalized(); hand(par,w-d*.008,d,sk,BACK(s),mirror=s<0)
    few,tube,arm=lambda seg,r:max(seg,20),lambda *a,**k:was[1](*a,**{**k,'n':2*k.get('n',14)}),only_hand
    o=rigged(make,name,scale); few,tube,arm=was; FITTED.append(name); return o
def bend(*p): return [sum((v*k for v,k in zip(p,((1-t)**2,2*t*(1-t),t*t) if len(p)==3 else ((1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3))),Vector()) for t in[i/12 for i in range(13)]]     # one soft bend, without a corner
def fit_arms():
    "the arms and the sleeves of the FITTED people who are in the picture, along their arms as they are posed now"
    if not FITTED: return
    bpy.context.view_layer.update(); was=CUR[0]; into('People'); mat=bpy.data.materials.get
    for q in [q for q in coll('People').objects if 'fitted' in q]: me=q.data; bpy.data.objects.remove(q); bpy.data.meshes.remove(me)
    for name in FITTED:
        o=bpy.data.objects[name]; skin_=next(c for c in o.children if c.type=='MESH')
        if skin_.hide_render: continue
        B=o.pose.bones; cloth_,edge,sk,far,wide=SLEEVES[name.split('_')[0]]; c=B['chest']; M=o.matrix_world@c.matrix@c.bone.matrix_local.inverted()
        for s,S in((1,'.L'),(-1,'.R')):
            a,e,w=[o.matrix_world@B[k+S].head for k in('upper_arm','forearm','hand')]; u=(e-a).normalized(); end=a.lerp(e,far)
            parts=[tube('arm',bend(a,a.lerp(e,.95),e.lerp(w,.12),w+(w-e)*.06),[.036,.035,.031,.024],mat(sk),seg=20,n=32),
                tube('sleeve',bend(M@V(s*.050,0,.728),a+M.to_3x3()@Vector((s*.006,0,.012)),end),list(wide),mat(cloth_),seg=28,n=32,cap=False),tube('cuff',[end-u*.009,end+u*.004],wide[-1]+.002,mat(edge),seg=28,n=2,cap=False)]
            for q in parts[1:]: t=q.modifiers.new('t','SOLIDIFY'); t.thickness=.005
            for q in parts: outline(q); q['fitted']=1; q.visible_shadow=skin_.visible_shadow
    into(was)
def parents(o):
    while o.parent: o=o.parent; yield o
def under(o,k): return o==k or k in parents(o)
def figure(name,mesh,scale,cn,groups,body=None,wear=None):
    "a skeleton with a body on it. `wear` swaps materials, on the same mesh"
    a=bpy.data.objects.new(name,skeleton()); coll(cn).objects.link(a); a.scale=(scale,)*3
    if body is None:
        body=bpy.data.objects.new(name+'_Body',mesh); src=next(o for o in bpy.data.objects if o.data==mesh and o!=body)
        for g in groups: body.vertex_groups.new(name=g)
        outline(body)
    else: coll('tmp').objects.unlink(body)
    coll(cn).objects.link(body); body.parent=a; body.matrix_parent_inverse=Matrix()
    m=body.modifiers.new('Skeleton','ARMATURE'); m.object=a; body.modifiers.move(len(body.modifiers)-1,0)
    body['mood']=0
    for i,sl in enumerate(body.material_slots):
        n=(wear or {}).get(sl.material.name.split('.')[0])
        if n: sl.link='OBJECT'; sl.material=n
    bpy.context.view_layer.update()
    for pb in a.pose.bones: pb.rotation_mode='QUATERNION'
    a.show_in_front=False; a.hide_render=False; a.display_type='WIRE'; return a
# ---- movements: made once on the skeleton, used by everyone ----
def frame3(d,b):
    d=Vector(d).normalized(); b=Vector(b); b=(b-d*b.dot(d)).normalized(); return Matrix((d,b,d.cross(b))).transposed()
RX=lambda a:Matrix.Rotation(radians(a),3,'X'); RY=lambda a:Matrix.Rotation(radians(a),3,'Y'); RZ=lambda a:Matrix.Rotation(radians(a),3,'Z')
def armd(s,d,back): 
    a,e,w=REST(s); return d,back
def solve(arm_data,D,loc):
    """D: turn of a bone from the rest pose, as seen on the body (3x3), or for arms (direction, back).
    A bone that is not named follows its parent."""
    out={}; M={}; T={}
    for b in arm_data.bones:
        R=b.matrix_local; r3=R.to_3x3(); p=b.parent
        base=M[p.name]@p.matrix_local.inverted()@R if p else R.copy()
        turn=T[p.name] if p else Matrix.Identity(3)
        q=D.get(b.name)
        if isinstance(q,tuple):
            s=1 if b.name.endswith('L') else -1; rest=(b.tail_local-b.head_local); rb=BACK(s)
            body=T['chest']; q=body@frame3(*q)@frame3(rest,rb).transposed(); t=q
        elif q is not None: t=turn@q if not b.name.startswith(('head',)) else q
        else: t=turn
        T[b.name]=t; m=(t@r3).to_4x4(); m.translation=base.translation+(Vector(loc) if b.name=='hips' else Vector())
        M[b.name]=m; out[b.name]=base.inverted()@m
    return out
def action(o,name,keys,loop=False):
    "keys: [(frame, turns, move of the hips)]"
    old=bpy.data.actions.get(name)
    if old: bpy.data.actions.remove(old)
    act=bpy.data.actions.new(name); act.use_fake_user=True; o.animation_data_create(); o.animation_data.action=act
    prev={}
    for f,D,loc in keys:
        for n,m in solve(o.data,D,loc).items():
            pb=o.pose.bones[n]; pb.rotation_mode='QUATERNION'; q=m.to_quaternion()
            if n in prev and prev[n].dot(q)<0: q.negate()
            prev[n]=q; pb.rotation_quaternion=q; pb.keyframe_insert('rotation_quaternion',frame=f,group=n)
            if n=='hips': pb.location=m.to_translation(); pb.keyframe_insert('location',frame=f,group=n)
    act.use_frame_range=True; act.frame_start=keys[0][0]; act.frame_end=keys[-1][0]; act.use_cyclic=loop
    o.animation_data.action=None
    for pb in o.pose.bones: pb.rotation_quaternion=(1,0,0,0); pb.location=(0,0,0)
    return act
def hang(s,sw=0,out=.30,bend=.18):
    "an arm that hangs, sw degrees forward"
    a=radians(sw); u=(s*out,-sin(a),-cos(a)); f=(s*out*.45,-sin(a+bend),-cos(a+bend)); return u,f
def arms(D,s,u,f,ub=None,fb=None,h=None,hb=None):
    S='L' if s>0 else 'R'; ub=ub or (s,0.15,.1); fb=fb or ub; D['upper_arm.'+S]=(u,ub); D['forearm.'+S]=(f,fb); D['hand.'+S]=(h or f,hb or fb)
def movements(o):
    A={}
    # breathing
    K=[]
    for f in range(0,73,9):
        t=2*pi*f/72; D={'chest':RX(1.2*sin(t)),'head':RX(1.5*sin(t-.7))@RZ(2.5*sin(t))}
        for s in(-1,1): u,g=hang(s,3+2*sin(t-.5),.34+.02*sin(t),.35); arms(D,s,u,g)
        K.append((f,D,(0,0,.004*sin(t))))
    A['Idle']=action(o,'Idle',K,True)
    # a bouncy walk: 20 frames, two steps
    K=[]
    for f in range(0,21,2):
        t=2*pi*f/20; D={'hips':RZ(7*sin(t))@RY(3.2*sin(t)),'spine':RX(4),'chest':RZ(-13*sin(t)),'head':RX(2+2*sin(2*t))}
        for s in(-1,1):
            p=t if s>0 else t+pi; th=-31*sin(p)-4; kn=8+46*max(0,cos(p))**1.4*(1 if True else 0); S='L' if s>0 else 'R'
            D['thigh.'+S]=RX(th)@RZ(-7*sin(t)); D['shin.'+S]=RX(kn); D['foot.'+S]=RX(-10*max(0,sin(p))+16*max(0,-sin(p))-kn*.25)
            u,g=hang(s,-34*sin(p),.30,.75); arms(D,s,u,g)
        K.append((f,D,(0,0,-.012+.022*abs(cos(t)))))
    A['Walk']=action(o,'Walk',K,True)
    # one hand on the counter or the basket, the other one points at the goods: "I want these"
    K=[]
    for f,k in((0,0),(8,1),(16,.85),(24,1),(34,.9),(44,0)):
        D={'chest':RX(3*k)@RZ(7*k),'head':RX(4*k)@RZ(10*k)}; u,g=hang(-1,4,.34,.4); arms(D,-1,u,g)
        u,g=hang(1,3,.34,.35); U=Vector(u).lerp(Vector((.42,-.62,-.55)),k); G=Vector(g).lerp(Vector((.30,-1,.12)),k); arms(D,1,U,G,(1,.15,.1),Vector((1,.15,.1)).lerp(Vector((.35,.1,1)),k)); K.append((f,D,(0,0,0)))
    A['Ask']=action(o,'Ask',K)
    # holds the money out
    K=[]
    for f,k in((0,0),(7,1.08),(11,1),(30,1),(38,0)):
        D={'spine':RX(5*k),'chest':RX(4*k)@RZ(12*k),'head':RX(1*k)@RZ(9*k)}; u,g=hang(-1,4,.34,.4); arms(D,-1,u,g)
        u,g=hang(1,3,.34,.35); U=Vector(u).lerp(Vector((.50,-.72,-.32)),k); G=Vector(g).lerp(Vector((.42,-1,.20)),k); arms(D,1,U,G,(1,.15,.1),Vector((1,.15,.1)).lerp(Vector((1,.45,.25)),k)); K.append((f,D,(0,-.012*k,0)))
    A['Pay']=action(o,'Pay',K)
    K=[]
    for f in range(0,49,4):
        k=ss(f,0,8)*(1-ss(f,40,48)); w=sin(2*pi*(f-8)/12)*k; D={'spine':RY(-3*k),'chest':RY(-3*k+1.5*w),'head':RY(7*k+2*w)@RX(-3*k)}; u,g=hang(1,3,.34,.35); arms(D,1,u,g)
        u,g=hang(-1,3,.34,.35); U=Vector(u).lerp(Vector((-.88,-.28,-.30)),k); G=Vector(g).lerp(Vector((-.42-.34*w,-.25,1)),k) if k>0 else Vector(g)
        if 0<k<1: G=Vector(g).lerp(Vector((-1,-.35,.1)),min(1,k*2)).lerp(Vector((-.42-.34*w,-.25,1)),max(0,k*2-1))
        b=Vector((-1,.15,.1)).lerp(Vector((-.2,1,.25)),k); arms(D,-1,U,G,b,b); K.append((f,D,(0,0,.006*abs(w))))
    A['Wave']=action(o,'Wave',K)
    # both hands rest on the counter
    K=[]
    for f in range(0,73,9):
        t=2*pi*f/72; D={'spine':RX(3),'chest':RX(2+1.2*sin(t)),'head':RX(1.5*sin(t-.7))@RY(3*sin(t))}
        for s in(-1,1): arms(D,s,(s*.55,-.55,-.62),(s*-.12,-1,-.06),(s*.5,.2,.8),(0,.1,1))
        K.append((f,D,(0,0,.003*sin(t))))
    A['Counter']=action(o,'Counter',K,True)
    return A

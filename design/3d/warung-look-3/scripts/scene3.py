exec(open(HERE+"village3.py").read())
CT=.64   # top of the counter
def label(name,file): return tex(name,file,(1,1),shade=SHADE)
def egg(x,y,z,par=None,s=1): return ball('egg',(.088*s,.088*s,.112*s),(x,y,z+.108*s),toon('egg','#f0b98a',rim=.3,gloss=.55),par,shape=lambda c:(c[0]*(1-.16*c[2]),c[1]*(1-.16*c[2]),c[2]))
def bottle(x,y,z,s=1,par=None,turn=0):
    e=empty('kecap',(x,y,z),turn,s); 
    if par: e.parent=par
    dk=toon('kecap-glass','#4a2620',rim=.5,gloss=.8); lathe('b',[(0,.058,.058),(.012,.066,.066),(.15,.066,.066),(.185,.05,.05),(.21,.026,.026),(.262,.024,.024)],dk,parent=e,seg=28,cap=True)
    lathe('l',[(.03,.0675,.0675),(.128,.0675,.0675)],label('l-kecap','kecap.png'),parent=e,seg=28,uv=(1,10.2),off=.001).data; 
    lathe('c',[(.255,.031,.031),(.30,.031,.031),(.305,.0,.0)],red_(),parent=e,seg=20); fixuv(e,'l',(1,1)); return e
def fixuv(e,pre,_):
    for o in e.children:
        if o.name.startswith(pre) and o.data.uv_layers:
            zs=[v.co.z for v in o.data.vertices]; a,b=min(zs),max(zs)
            for l in o.data.loops: uv=o.data.uv_layers[0].data[l.index]; uv.uv=((uv.uv[0]+.25)%1.0001 if False else uv.uv[0]+.25,(o.data.vertices[l.vertex_index].co.z-a)/(b-a))
def packet(x,y,z,file,s=1,par=None,turn=0,tilt=-14,w=.17,h=.19,d=.035):
    e=empty('pack',(x,y,z),turn,s); e.rotation_euler[0]=radians(tilt)
    if par: e.parent=par
    vs=[];fs=[];uv=[]; nx,ny=12,14
    for sd in(-1,1):
        for j in range(ny+1):
            for i in range(nx+1):
                u,v=i/nx,j/ny; b=(max(0,sin(pi*u))**.5)*(max(0,sin(pi*min(1,max(0,(v-.07)/.86))))**.5); zig=(.006 if i%2 else 0)*(1 if j in(0,ny) else 0); vs.append(((u-.5)*w,sd*d*b,v*h+(zig if j==ny else -zig))); uv.append((u,v))
    M=(nx+1)*(ny+1)
    for sd in(0,1):
        for j in range(ny):
            for i in range(nx): a=sd*M+j*(nx+1)+i; q=(a,a+1,a+nx+2,a+nx+1); fs.append(q if sd==0 else q[::-1])
    o=obj('p',(vs,[],fs),label('l-'+file,file+'.png'),parent=e); l=o.data.uv_layers.new(name='uv')
    for lp in o.data.loops: l.data[lp.index].uv=uv[lp.vertex_index]
    return e
def soap(x,y,z,s=1,par=None,turn=0):
    e=empty('soap',(x,y,z),turn,s)
    if par: e.parent=par
    b=box('sb',(.21,.10,.115),(0,0,.058),toon('soap','#f47fb0',gloss=.4),.012,parent=e)
    o=obj('sl',([(-.1,-.0515,.006),(.1,-.0515,.006),(.1,-.0515,.108),(-.1,-.0515,.108)],[],[(0,1,2,3)]),label('l-sabun','sabun.png'),parent=e,smooth=False); l=o.data.uv_layers.new(name='uv')
    for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]): l.data[i].uv=q
    for p,r in(((.04,0,.15),.028),((.085,-.01,.185),.019),((-.0,.01,.178),.013)): ball('bub',r,p,toon('bubble','#d3ecfb',rim=.7,gloss=1.),e,seg=14)
    return e
def tray(x,y,z,r=.17,par=None):
    e=empty('tray',(x,y,z)); 
    if par: e.parent=par
    lathe('tr',[(.0,.0,.0),(.004,r*.86,r*.86),(.022,r,r),(.026,r*1.03,r*1.03),(.012,r*.88,r*.88),(.010,0,0)],WOVEN2(),parent=e,seg=36,uv=(18,120)); tube('rim',[(cos(2*pi*i/24)*r*1.02,sin(2*pi*i/24)*r*1.02,.024) for i in range(25)],.008,toon('rattan','#cf9550'),e,seg=6,n=48); return e
def WOVEN2():
    def f(n):
        p=n.add('ShaderNodeTexCoord').outputs['Object']; return n.add('ShaderNodeTexChecker',ins={'Vector':p,'Scale':34.,'Color1':srgb('#ecc68a'),'Color2':srgb('#d3a05c')}).outputs[0]
    return toon('woven2',f)
def sculpt(name,parts,triangles,mat,parent,uv,voxel=.0055,soft=9,side=lambda c:abs(c.x)>.08):
    """many balls and tubes become one soft skin, as in sculpting: join, voxel remesh, smooth, and fewer triangles. One half
    is made and mirrored, so that both sides are the same and an edge runs down the middle. uv(x,z,front) with x from the middle"""
    bm=bmesh.new(); bpy.context.view_layer.update()
    for o in parts: me=o.data.copy(); me.transform(o.matrix_basis); bm.from_mesh(me); bpy.data.meshes.remove(me); bpy.data.objects.remove(o)
    def solid(bm,*mods):
        o=obj('tmp',bm); 
        for ty,kw in mods:
            m=o.modifiers.new('m',ty)
            for k,v in kw.items(): setattr(m,k,v)
        bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); q=bmesh.new(); q.from_mesh(me); bpy.data.meshes.remove(me); return q
    bm=solid(bm,('REMESH',dict(mode='VOXEL',voxel_size=voxel)),('SMOOTH',dict(factor=.5,iterations=soft)))
    bmesh.ops.bisect_plane(bm,geom=[*bm.verts,*bm.edges,*bm.faces],plane_co=(0,0,0),plane_no=(1,0,0),clear_inner=True)
    n=sum(len(f.verts)-2 for f in bm.faces); bm=solid(bm,('DECIMATE',dict(ratio=triangles/2/n,use_collapse_triangulate=True)))
    for e in bm.edges:
        if e.is_boundary:
            for v in e.verts: v.co.x=0
    vs=[v.co.copy() for v in bm.verts]; fs=[[v.index for v in f.verts] for f in bm.faces]; bm.free(); k=len(vs); other=[i if v.x==0 else k+i for i,v in enumerate(vs)]
    bm=bmesh.new(); V_=[bm.verts.new(v) for v in vs]+[bm.verts.new((-v.x,v.y,v.z)) for v in vs]
    made=set()
    for f in fs:
        corners=frozenset(f)
        if corners in made or all(vs[i].x==0 for i in f): continue     # twice the same, or flat on the middle, where its mirror is the same
        made.add(corners)
        bm.faces.new([V_[i] for i in f]); bm.faces.new([V_[other[i]] for i in reversed(f)])
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); o=obj(name,bm,mat,parent=parent); l=o.data.uv_layers.new(name='uv')
    for p in o.data.polygons:
        for i in p.loop_indices: c=o.data.vertices[o.data.loops[i].vertex_index].co; l.data[i].uv=uv(abs(c.x),c.z,p.normal.y<.35 and(p.center.y<0 or side(p.center)))
    return o
def oyen(loc,turn,s=1,wave=False):
    """Oyen, a slim kitten who sits. His picture, tex/oyen.png, has half of his head at the left, half of his body in the
    middle and his tail at the right, seen from the front: the head 2560 pixels to a metre and the body 2100. faces3.mjs draws it"""
    into('Cat'); P=empty('Oyen',loc,turn,s); H=empty('OH',(0,-.040,.425),0,.90); H.parent=P; H.rotation_euler=(radians(-4),radians(5),0); PX=2560/1024
    F=toon('fur',lambda n:img(n,'oyen.png',n.add('ShaderNodeTexCoord').outputs['UV'],'EXTEND').outputs[0],shade=srgb('#efc8b4'),soft=(-.06,.10),rim=.10,ao=.25); bare=(660/1024,120/1024)
    b=[tube('tmp',[(0,.075,.085),(0,.050,.17),(0,.005,.26),(0,-.020,.36)],[.098,.094,.070,.044],None),ball('tmp',(.066,.054,.095),(0,-.040,.225),None)]
    for q in(-1,1):
        b+=[ball('tmp',(.056,.096,.084),(q*.084,.040,.080),None),ball('tmp',(.034,.056,.025),(q*.112,-.052,.025),None)]
        b+=[tube('tmp',[(q*.046,-.022,.235),(q*.046,-.062,.14),(q*.044,-.076,.03)],[.040,.033,.031],None),ball('tmp',(.036,.046,.028),(q*.044,-.092,.027),None)]
    BX=2100/1024; sculpt('cat',b,1000,F,P,lambda x,z,front:(470/1024+x*BX,304/1024+z*BX) if front else bare,soft=6)
    def face(c):
        "wide at the cheeks and narrow at the chin"
        x,y,z=c; low=max(0,-z)
        return x*(1+.06*sin(pi*min(1,low*1.3))-.20*low*low),(y*(.94+.06*abs(y)) if y<0 else y),z*(1-.04*low)
    h=[ball('tmp',(.156,.132,.134),(0,0,0),None,shape=face)]
    for q in(-1,1):
        h+=[ball('tmp',(.034,.034,.028),(q*.020,-.110,-.050),None)]
        h+=[tube('tmp',[(q*.070,.012,.055),(q*.100,.008,.125),(q*.116,.002,.200)],lambda t:.078*(1-t)**.75+.012,None,flatten=.5,up=(0,1,0)),ball('tmp',(.016,.012,.016),(q*.115,.002,.196),None)]
    sculpt('cat-head',h,1300,F,H,lambda x,z,front:(x*PX,(z+.158)*PX) if front else bare,voxel=.005,soft=16,side=lambda c:c.z>.07)
    # the tail in one piece with a round end, curled around him on the counter. Its rings are in the picture, from its root at the bottom to its end at the top
    way=[(.02,.13,.045),(.13,.165,.038),(.225,.10,.037),(.255,.01,.037),(.225,-.065,.037),(.170,-.100,.037)]; n=26; t=tube('tail',way,lambda t:(.032+.006*t)*math.sqrt(max(0,1-max(0,(t-.86)/.14)**2)),F,P,seg=10,n=n)
    for p in t.data.polygons:
        for i in p.loop_indices: t.data.uv_layers[0].data[i].uv=(960/1024,.01+.98*(t.data.loops[i].vertex_index//10)/n)
    # whiskers, and a red bow with his bell
    w=toon('whisker','#fff6e6',ao=0,rim=0); r=red_()
    for q in(-1,1):
        for z,u,l in((-.042,.022,.205),(-.056,-.014,.200)): tube('in-whisker',[(q*.042,-.143,z),(q*.120,-.138,z+u*.5),(q*l,-.100,z+u)],[.0028,.0024,.0008],w,H,seg=3,n=4)
        tube('bow',[(q*.004,-.082,.288),(q*.034,-.090,.293),(q*.064,-.082,.297)],[.011,.026,.031],r,P,seg=10,n=5,flatten=.5,up=(0,1,0)); tube('bow',[(q*.004,-.082,.282),(q*.020,-.104,.258),(q*.034,-.104,.236)],[.008,.013,.016],r,P,seg=8,n=4,flatten=.4,up=(0,1,0))
    ball('bell',.018,(0,-.108,.287),toon('gold','#f5c542',gloss=.5),P,seg=9)
    return P
def stall():
    into('Stall'); top=wood('wood-top','#f2b95c','#ffd383',0); dk=wood('wood-dark','#b9713a','#d28b4c',0); up=wood('wood-up','#b9713a','#d28b4c',2); teal=toon('teal','#1fa39a'); td=toon('teal-d','#157f7b'); cream=toon('cream','#fff1cf')
    W=2.9
    for i in range(3): box('plank',(W+.16,.205,.045),(0,-.21+.21*i,CT-.022),top,.012)
    box('edge',(W+.2,.05,.09),(0,-.335,CT-.04),dk,.015); box('base',(W-.05,.5,CT-.09),(0,0,(CT-.09)/2+.02),up,.01); box('foot',(W+.05,.56,.07),(0,0,.035),dk,.012)
    p=obj('front',([(-W/2+.06,-.256,.09),(W/2-.06,-.256,.09),(W/2-.06,-.256,CT-.1),(-W/2+.06,-.256,CT-.1)],[],[(0,1,2,3)]),tex('kawung','kawung.png',(1,1),shade=srgb('#8f82b8')),smooth=False); l=p.data.uv_layers.new(name='uv'); H=(CT-.19)
    for i,q in enumerate([(0,0),(6.0,0),(6.0,6.0*H/(W-.12)),(0,6.0*H/(W-.12))]): l.data[i].uv=q
    for z in(.085,CT-.095): box('trim',(W-.06,.03,.03),(0,-.262,z),toon('gold','#f5c542'),.006)
    for x in(-W/2+.03,W/2-.03): box('corner',(.08,.08,CT-.08),(x,-.235,(CT-.08)/2+.02),dk,.012)
    X,Y0,Y1=1.72,.30,2.15
    for x in(-X,X):
        for y,h in((Y0,1.93),(Y1,2.38)): 
            box('post',(.085,.085,h),(x,y,h/2),teal,.015); box('shoe',(.17,.17,.09),(x,y,.045),td,.02)
        b=box('side',(.06,Y1-Y0,.06),(x,(Y0+Y1)/2,.62),teal,.01)
    # awning: stripes that sag a little, and round flaps
    cols=13; vs=[];fs=[];mi=[]; xa=X+.28; ya,za,yb,zb=-.16,1.98,2.45,2.62; ns=5; m=10
    for j in range(m+1):
        t=j/m
        for i in range(cols*ns+1):
            u=i/(cols*ns); q=(i%ns)/ns; vs.append((-xa+2*xa*u, ya+(yb-ya)*t, za+(zb-za)*t-.05*sin(pi*t)-.012*sin(pi*q)))
    n=cols*ns+1
    for j in range(m):
        for i in range(cols*ns): fs.append((j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i)); mi.append((i//ns)%2)
    mats=[toon('awning-red','#e0453a',shade=srgb('#96649a')),toon('awning-cream','#fff3da',shade=srgb('#a99fcb'))]
    a=obj('awning',(vs,[],fs),mats); a.data.polygons.foreach_set('material_index',mi); s=a.modifiers.new('t','SOLIDIFY'); s.thickness=.02
    vs=[];fs=[];mi=[]; w=2*xa/cols
    for c in range(cols):
        x0=-xa+c*w; i=len(vs); vs+=[(x0,ya,za),(x0+w,ya,za),(x0+w,ya-.02,za-.13)]
        for k in range(1,9): a_=pi*k/9; vs.append((x0+w/2+cos(a_)*w/2,ya-.025,za-.13-sin(a_)*.10))
        vs.append((x0,ya-.02,za-.13)); fs.append(tuple(range(i,len(vs)))); mi.append(c%2)
    a=obj('flaps',(vs,[],fs),mats,smooth=False); a.data.polygons.foreach_set('material_index',mi); s=a.modifiers.new('t','SOLIDIFY'); s.thickness=.016
    tube('pipe',[(-xa-.02,ya,za+.012),(xa+.02,ya,za+.012)],.024,toon('gold','#f5c542'),n=1)
    # the name of the shop, on the roof
    e=empty('sign',(0,.02,2.17)); e.rotation_euler=(radians(-14),0,0); box('board',(1.62,.06,.43),(0,.03,.0),dk,.03,parent=e)
    o=obj('name',([(-.77,-.008,-.19),(.77,-.008,-.19),(.77,-.008,.19),(-.77,-.008,.19)],[],[(0,1,2,3)]),label('l-sign','sign.png'),parent=e,smooth=False); l=o.data.uv_layers.new(name='uv')
    for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]): l.data[i].uv=q
    # shelves at the back
    sh=wood('wood-shelf','#d8954f','#efb572',0,shade=srgb('#b89ab8'))
    for x in(-1.55,1.55): box('sp',(.07,.4,1.18),(x,1.9,.59),up,.01)
    box('back',(3.1,.04,1.16),(0,2.1,.58),toon('back','#ffe2a8',shade=srgb('#c9a8b4')),.005)
    for z in(.18,.62,1.08): box('sh',(3.12,.42,.045),(0,1.9,z),sh,.01)
    R=random.Random(3); kinds=['mi','kopi','teh','permen']
    for z in(.205,.645,1.105):
        x=-1.36
        while x<1.4:
            k=R.choice(['mi','kopi','bottle','jar','soap','permen','jar','tin'])
            if k in kinds: 
                for q in range(2): packet(x+q*.05,1.78+q*.05,z,k,1.25,tilt=-6)
                x+=.33
            elif k=='bottle':
                for q in range(2): bottle(x+q*.16,1.8,z,1.05)
                x+=.40
            elif k=='soap': soap(x+.03,1.8,z,1.1); x+=.33
            elif k=='tin':
                lathe('tin',[(0,.08,.08),(.2,.08,.08),(.205,.07,.07),(.206,0,0)],label('l-teh','teh.png'),(x,1.8,z),seg=24,uv=(1,5)); x+=.27
            else:
                c=R.choice(['#ff8fb0','#ffd45a','#8fd0ff','#ffab5a']); lathe('jar',[(0,.09,.09),(.02,.1,.1),(.17,.1,.1),(.2,.08,.08)],toon('jar'+c,c,rim=.6,gloss=.8),(x,1.8,z),seg=24); lathe('lid',[(.2,.088,.088),(.235,.088,.088),(.24,0,0)],red_(),(x,1.8,z),seg=24); x+=.27
    # strings of sachets at both front corners
    for x,f in((-1.52,'kopi'),(-1.33,'permen'),(1.38,'kopi')):
        tube('string',[(x,.02,1.9),(x,.02,1.62)],.005,toon('string','#6b5a4a'),n=1,seg=5)
        for k in range(4): packet(x,.02+.004*k,1.5-.135*k,f,.82,tilt=0,d=.014)
    # bananas
    B=empty('bananas',(1.60,.0,1.60)); tube('bs',[(0,0,.3),(0,0,.02)],.012,toon('stem2','#7f7a3a'),B,seg=6,n=1)
    for r in range(3):
        for k in range(7): a=2*pi*k/7+r*.4; tube('ban',[(0,0,.0-r*.085),(cos(a)*.075,sin(a)*.075,-.02-r*.085),(cos(a)*.115,sin(a)*.115,.05-r*.085),(cos(a)*.12,sin(a)*.12,.115-r*.085)],[.008,.024,.026,.022,.007],toon('banana','#ffd43f',gloss=.4),B,seg=8,n=9)
def goods_on_counter():
    into('Goods'); y=-.10
    for x in(-1.02,-.62,-.22): tray(x,y,CT)
    bottle(-1.02,y,CT+.012,1.0); packet(-.62,y+.02,CT+.012,'mi',1.28); soap(-.22,y,CT+.012,1.12)
    # what always stands there
    J=empty('jar',(.98,.1,CT)); lathe('jr',[(0,.075,.075),(.012,.085,.085),(.15,.085,.085),(.175,.068,.068)],toon('jarglass','#bfe8ee',rim=.8,gloss=.9),parent=J,seg=24); lathe('jl',[(.175,.075,.075),(.205,.075,.075),(.21,0,0)],red_(),parent=J,seg=24)
def basket(x,y,kind,r=.24):
    K=empty('bas',(x,y,0)); K.rotation_euler=(radians(12),0,0); lathe('bk',[(0,r*.75,r*.75),(.02,r*.82,r*.82),(.2,r*1.04,r*1.04),(.215,r*1.08,r*1.08)],WOVEN(),parent=K,cap=False,uv=(12,16)); lathe('in',[(.15,r*.98,r*.98),(.151,0,0)],toon('basket-in','#8a5a30'),parent=K)
    R=random.Random(kind)
    for i in range(22):
        a=R.uniform(0,6.3); q=r*.86*math.sqrt(R.random()); c=(cos(a)*q,sin(a)*q,.19+R.uniform(0,.05)+.05*(1-q/r))
        if kind=='mango': ball('m',(.06,.052,.05),c,toon('mango'+str(i%3),['#f7b23a','#e8842f','#a9c33c'][i%3],gloss=.5),K,rot=(R.random(),R.random(),R.random()),seg=14)
        elif kind=='tomato': ball('t',.055,c,toon('tomato','#ea4a36',gloss=.75),K,seg=14); ball('ts',(.022,.022,.008),(c[0],c[1],c[2]+.052),toon('leaf','#5daa45'),K,seg=6)
        else: ball('g',(.05,.05,.046),c,toon('lime','#7fbf3f',gloss=.5),K,seg=14)
def pot(x,y,s=1,flower=None,z=0):
    lathe('pot',[(0,.09*s,.09*s),(.02,.1*s,.1*s),(.18*s,.135*s,.135*s),(.185*s,.15*s,.15*s),(.225*s,.15*s,.15*s),(.215*s,.125*s,.125*s),(.2*s,0,0)],toon('terracotta','#d9774a'),(x,y,z),seg=28); leaves('plant',(x,y,z+.36*s),.2*s,n=150,size=.075*s)
    if flower:
        for i in range(9): a=i*2.4; ball('fl',.032*s,(x+cos(a)*.15*s,y+sin(a)*.15*s-.03,z+(.42+.02*(i%4))*s),toon('bloom'+flower,flower),seg=10)
def palm(x,y,h=3.6,lean=.5,n=9):
    e=empty('palm',(x,y,0)); pts=[(0,0,0),(lean*.15,0,h*.35),(lean*.5,0,h*.72),(lean,0,h)]
    def f(nn):
        p=nn.add('ShaderNodeTexCoord').outputs['Object']; z=nn.add('ShaderNodeSeparateXYZ',ins={0:p}).outputs[2]; r=nn.math('FRACT',nn.math('MULTIPLY',z,6.)); return nn.mix(nn.smooth(r,.7,.95),srgb('#c99a68'),srgb('#9c6f4a'))
    tube('trunk',pts,[.15,.11,.09,.085],toon('palm-trunk',f),e,n=20)
    for i in range(n):
        a=2*pi*i/n+.2; L=RND.uniform(1.25,1.6); d=Vector((cos(a),sin(a),0)); s=Vector((-sin(a),cos(a),0)); top=Vector((lean,0,h)); vs=[];fs=[];K=14
        for k in range(K+1):
            t=k/K; c=top+d*(L*t)+Vector((0,0,.42*sin(pi*min(1,t*1.25))*(1-t*.3)-.75*t*t)); w=.30*sin(pi*min(1,.12+t*.88))**.7
            j=.62 if k%2 else 1.; vs+=[tuple(c+s*w*j-Vector((0,0,.16*w/.3))),tuple(c+Vector((0,0,.02))),tuple(c-s*w*j-Vector((0,0,.16*w/.3)))]
        for k in range(K): q=k*3; fs+=[(q,q+1,q+4,q+3),(q+1,q+2,q+5,q+4)]
        obj('frond',(vs,[],fs),toon('frond%d'%(i%2),['#58a83f','#74bf48'][i%2],ao=.2),parent=e)
    for i in range(4): a=i*1.6; ball('coco',.1,(lean+cos(a)*.12,sin(a)*.12,h-.11),toon('coconut','#8fb04a'),e,seg=14)
def banana_tree(x,y,h=1.5,s=1):
    e=empty('btree',(x,y,0),RND.uniform(0,360),s); tube('bt',[(0,0,0),(.02,0,h*.5),(0,0,h)],[.1,.085,.05],toon('bt','#b9c46a'),e)
    for i in range(7):
        a=2*pi*i/7; L=RND.uniform(.9,1.2); d=Vector((cos(a),sin(a),0)); sd=Vector((-sin(a),cos(a),0)); vs=[];fs=[];K=9
        for k in range(K+1):
            t=k/K; c=Vector((0,0,h-.05))+d*(L*.8*t)+Vector((0,0,.75*sin(pi*t*.62)-.35*t*t)); w=.17*sin(pi*min(1,.06+t*.94))**.6; vs+=[tuple(c+sd*w+Vector((0,0,.05))),tuple(c),tuple(c-sd*w+Vector((0,0,.05)))]
        for k in range(K): q=k*3; fs+=[(q,q+1,q+4,q+3),(q+1,q+2,q+5,q+4)]
        obj('bl',(vs,[],fs),toon('bleaf%d'%(i%2),['#6cbb45','#8fd055'][i%2],ao=.2),parent=e)
def house(x,y,turn,w=3.2,d=2.2,wall='#fbe3b8',shut='#2aa39b',roof=('#dc6b40','#c55633'),s=1):
    e=empty('house',(x,y,0),turn,s); H=1.55; wm=toon('wall'+wall,wall,shade=srgb('#a893bd')); wd=wood('wood-door','#8f5a38','#ab7147',2); tr=toon('cream','#fff1cf')
    box('plinth',(w+.2,d+.2,.2),(0,0,.1),toon('plinth','#c9b8ae'),.02,parent=e); box('walls',(w,d,H),(0,0,H/2+.15),wm,.01,parent=e); box('low',(w+.02,d+.02,.34),(0,0,.35),toon('low'+shut,shut),.01,parent=e)
    f=-d/2
    box('df',(.66,.05,1.15),(0,f-.015,.76),tr,.01,parent=e); box('door',(.54,.06,1.06),(0,f-.03,.73),wd,.01,parent=e); ball('knob',.03,(.19,f-.075,.72),toon('gold','#f5c542'),e,seg=10)
    for q in(-1,1):
        X=q*w*.32; box('wf',(.62,.05,.62),(X,f-.015,.98),tr,.01,parent=e); box('glass',(.5,.055,.5),(X,f-.02,.98),toon('glass','#8fd3e0',rim=0),.005,parent=e); box('bar',(.035,.07,.5),(X,f-.025,.98),tr,.004,parent=e); box('bar',(.5,.07,.035),(X,f-.025,.98),tr,.004,parent=e)
        for r in(-1,1): box('shut',(.24,.05,.62),(X+r*.44,f-.04,.98),toon('shut'+shut,shut),.01,rot=(0,0,r*.18),parent=e)
        box('sill',(.66,.18,.06),(X,f-.1,.64),tr,.01,parent=e)
    zt=H+.12; sl=math.hypot(d/2+.45,.95); ang=math.atan2(.95,d/2+.45)
    for q in(1,-1): tiles(e,'roof',w+.7,sl,(0,0,zt+.95),(ang if q>0 else -ang,0,0) if q>0 else (ang,0,pi),roof)
    tube('ridge',[(-w/2-.36,0,zt+.97),(w/2+.36,0,zt+.97)],.075,toon('ridge',roof[1]),e,n=1)
    for q in(-1,1): obj('gable',([(q*w/2,-d/2,zt-.1),(q*w/2,d/2,zt-.1),(q*w/2,0,zt+.82)],[],[(0,1,2)]),wm,parent=e,smooth=False)
    return e
def wall():
    into('Wall'); b=bricks('brick','#d98a5e','#c06f4c','#efd3ae'); cap=toon('cap','#e9dac6',shade=srgb('#a99ac4'))
    def seg(x0,y0,x1,y1,h=.72):
        L=math.hypot(x1-x0,y1-y0); a=math.atan2(y1-y0,x1-x0); box('w',(L,.22,h),((x0+x1)/2,(y0+y1)/2,h/2),b,.012,rot=(0,0,a)); box('cap',(L+.06,.32,.09),((x0+x1)/2,(y0+y1)/2,h+.04),cap,.02,rot=(0,0,a))
    def pil(x,y): box('pil',(.38,.38,.98),(x,y,.49),cap,.03); box('pc',(.5,.5,.1),(x,y,1.02),cap,.03); ball('pb',.15,(x,y,1.2),cap,seg=20)
    seg(-7,3.55,-4.2,3.75); seg(-4.2,3.75,2.35,3.75); seg(3.95,3.75,8,3.55); pil(2.35,3.75); pil(3.95,3.75); pil(-4.2,3.75)
    # a flower bed in brick at the left
    pl=bricks('stonebrick','#cfc3c4','#b9adb8','#e9ddd0'); box('bed',(1.7,.62,.42),(-3.25,2.35,.21),pl,.02,rot=(0,0,.16)); box('soil',(1.55,.48,.04),(-3.25,2.35,.425),toon('soil','#8d5c3e'),.01,rot=(0,0,.16))
    for i in range(6): t=i/5-.5; leaves('bed',(-3.25+t*1.4,2.35+t*.22,.52),.2,n=90,size=.075)
    into('Flowers')
    for i in range(8): t=i/7-.5; flowers(-3.25+t*1.4,2.33+t*.22,.06,.11,9,['#ff7fa6','#f0445e','#ffb3cc'],h=.26,z=.45)
def lamp(x,y):
    into('Lamp'); k=toon('iron','#3b4a63',shade=srgb('#7a78ac'),rim=.4); box('lb',(.44,.44,.1),(x,y,.05),toon('cap','#e9dac6'),.03); lathe('lp',[(.1,.15,.15),(.16,.15,.15),(.2,.09,.09),(.62,.075,.075),(.66,.10,.10),(.71,.055,.055),(2.3,.042,.042),(2.36,.085,.085),(2.42,.05,.05)],k,(x,y,0),seg=12); lathe('ll',[(2.42,.07,.07),(2.68,.13,.13)],toon('lampglass','#fff0b8',rim=0,ao=0),(x,y,0),seg=6); lathe('lt',[(2.68,.17,.17),(2.74,.13,.13),(2.84,.03,.03),(2.92,.02,.02)],k,(x,y,0),seg=6)
def bunting(a,b,n=11,sag=.35):
    a,b=Vector(a),Vector(b); P=[a.lerp(b,i/20)-Vector((0,0,sag*sin(pi*i/20))) for i in range(21)]; tube('rope',P,.008,toon('string','#6b5a4a'),seg=5,n=40)
    cs=['#e0453a','#fff3da','#ffc53d','#2f9f97','#fff3da']; d=(b-a).normalized()
    for i in range(n):
        t=(i+.5)/n; c=a.lerp(b,t)-Vector((0,0,sag*sin(pi*t))); o=obj('flag',([tuple(c-d*.085),tuple(c+d*.085),tuple(c+Vector((0,-.03,-.2)))],[],[(0,1,2)]),toon('flag'+cs[i%5],cs[i%5],ao=0),smooth=False)
def hen(x,y,turn,s=1,c='#fff3e0'):
    P=empty('hen',(x,y,0),turn,s); m=toon('hen'+c,c); y_=toon('beak','#ffb12e')
    ball('b',(.10,.14,.10),(0,0,.17),m,P); tube('n',[(0,-.08,.2),(0,-.13,.29),(0,-.135,.34)],[.07,.05,.045],m,P); ball('h',.052,(0,-.14,.345),m,P,seg=14); tube('bk',[(0,-.185,.34),(0,-.225,.33)],[.018,.002],y_,P,seg=8,n=3)
    for i in range(3): ball('cm',(.012,.024,.026),(0,-.155+i*.03,.398-.005*i),red_(),P,seg=10)
    ball('wt',(.012,.014,.024),(0,-.185,.31),red_(),P,seg=10)
    for q in(-1,1): ball('e',.009,(q*.043,-.165,.355),toon('eye','#2a1a16'),P,seg=8); ball('w',(.03,.09,.065),(q*.092,.01,.18),m,P); tube('l',[(q*.04,0,.09),(q*.04,0,.0)],.009,y_,P,seg=6,n=1); ball('ft',(.03,.04,.008),(q*.04,-.02,.008),y_,P,seg=10)
    for i in range(4): lock('t',[(0,.10,.2),((i-1.5)*.03,.17,.27),((i-1.5)*.05,.21,.36-.02*abs(i-1.5))],.035,m,P)
def stool(x,y,s=1):
    t=wood('wood-top','#f2b95c','#ffd383',0); lathe('st',[(.30*s,.0,.0),(.301*s,.17*s,.17*s),(.345*s,.175*s,.175*s),(.35*s,.0,.0)],t,(x,y,0),seg=28)
    for a in(.8,2.4,3.9,5.5): tube('sl',[(x+cos(a)*.11*s,y+sin(a)*.11*s,.31*s),(x+cos(a)*.15*s,y+sin(a)*.15*s,0)],.022*s,toon('teal-d','#157f7b'),n=1,seg=8)
def build():
    for c in('Ground','Grass','Flowers','Stall','Goods','Cat','Wall','Lamp','Village','People','Test','Props','Sky','tmp','Baskets','Villagers','Film'): wipe(c)
    for m in list(bpy.data.materials): bpy.data.materials.remove(m)
    purge(); ground()
    grass(lambda x,y: (abs(x)<1.75 and -.35<y<2.3) or y>3.6 or (abs(x+3.25)<1 and abs(y-2.35)<.45))
    into('Flowers')
    for a in((2.35,1.0,.35,.25,34,['#ffffff','#ffd84a','#7db8f2']),(-2.45,.95,.3,.22,26,['#ff9fc0','#ffffff','#ffd84a']),(4.6,1.7,.4,.35,34,['#7db8f2','#ffffff']),(-4.7,2.2,.4,.4,24,['#ffd84a','#ffffff']),(1.9,3.1,.4,.2,20,['#ff9fc0','#ffd84a'])): flowers(*a)
    stall(); goods_on_counter(); oyen((1.12,-.03,CT),-14,.92); wall(); lamp(-3.55,.55)
    into('Props'); basket(1.95,-.18,'mango'); basket(2.38,.18,'tomato',.21); basket(2.02,.36,'lime',.19); pot(-2.12,.95,1.0,'#ff7fa6'); pot(4.75,3.2,1.2,'#ffd84a'); pot(1.75,3.35,1.0,'#ff7fa6'); stool(-2.55,1.75); hen(2.42,-.66,-50); hen(2.02,-.72,60,.55,'#ffd95a'); hen(2.1,-.98,110,.5,'#ffd95a'); hen(1.72,-.62,20,.5,'#ffd95a')
    into('Village'); house(-1.5,6.6,4,3.5,2.3); house(5.9,6.7,-9,3.2,2.2,'#d9efe6','#ea8f3c',('#c96a4a','#b4553c')); house(-6.6,6.2,14,3.0,2.2,'#ffd9c4','#4a7fc4')
    palm(2.75,5.4,3.3,.45); palm(-4.2,5.6,3.0,-.5); banana_tree(4.5,2.6,1.25,.95); banana_tree(2.2,2.9,1.0,.8); banana_tree(-5.4,3.0,1.3)
    for x,y,r in((-5.6,4.6,.75),(-3.2,4.55,.5),(1.3,4.5,.5),(7.2,4.7,.8),(4.6,4.6,.45),(-6.4,1.6,.55),(6.4,2.4,.6)): leaves('bush',(x,y,r*.6),r,n=int(420*r/.6),size=.12)
    for x,y,z,r in((-8,9,2.2,1.6),(-3.8,9.6,2.2,1.6),(1.6,9.6,2.0,1.5),(4.2,10,2.4,1.7),(8.5,9.4,2.3,1.7)): leaves('tree',(x,y,z),r,('#3f8a45','#7ab94e'),n=620,size=.24)
    bunting((-3.55,.55,2.45),(-1.98,-.05,2.02),7,.18); bunting((1.98,-.05,2.02),(3.2,5.4,3.0),15,.45)
    people()
    into('Sky'); o=obj('sky',([(-40,30,-6),(40,30,-6),(40,30,20),(-40,30,20)],[],[(0,1,2,3)]),flat('sky','#a9dff0'),smooth=False)
    for x,y,z,a,b,c_ in((-12,20,-1.5,9,4,'#9fd08a'),(3,22,-1.5,12,4.6,'#8cc787'),(16,20,-1.5,9,4.2,'#9fd08a')): ball('hill',(a,3,b),(x,y,z),toon('hill'+c_,c_,rim=0,ao=0),seg=40)

MAKE=dict(Tala=(tala,1.0),Ibu=(ibu,1.0),Kid=(kid,.93),Bapak=(bapak,1.12),Nenek=(nenek,.98))
def put(o,x,y,turn): o.location=(x,y,0); o.rotation_euler=(0,0,radians(turn))
def hue(name,file,h,sat=1.,val=1.):
    "the same pattern in another color"
    def f(n):
        c=n.add('ShaderNodeTexCoord').outputs['UV']; return n.add('ShaderNodeHueSaturation',ins={'Hue':h,'Saturation':sat,'Value':val,'Color':img(n,file,c).outputs[0]}).outputs[0]
    return toon(name,f)
def people():
    BASKET.clear(); F={}; PERSON[0]=True
    for n,(f,sc) in MAKE.items(): F[n]=rigged(f,n,sc)
    put(F['Tala'],.42,.52,-6); put(F['Ibu'],-1.92,-.36,26); put(F['Kid'],-2.72,-.66,30); put(F['Bapak'],-3.5,-.42,34); put(F['Nenek'],4.2,.95,-34)
    # the same bodies in other clothes: no new models
    def again(src,name,x,y,turn,scale,wear):
        b=F[src].children[0]; a=figure(name,b.data,scale,'Villagers',[g.name for g in b.vertex_groups],wear=wear); put(a,x,y,turn); return a
    navy=toon('navy-school','#2f4f9a'); coral=toon('sew-ibu-coral',lambda n:(lambda t:n.mix(t.outputs[1],srgb('#f0815a'),t.outputs[0]))(img(n,'sew-ibu.png',n.add('ShaderNodeTexCoord').outputs['UV'])))
    V=[again('Ibu','Villager_1',3.0,3.1,24,1.0,{'hijab':toon('hijab-mint','#62c7ab'),'hijab-in':toon('hijab-mint-in','#46ab90'),'gamis':toon('gamis-coral','#f0815a'),'sew-ibu':coral}),
       again('Kid','Villager_2',3.55,2.75,14,1.02,{'red':navy,'red-dark':toon('navy-dark','#223c7a'),'bag-blue':toon('bag-orange','#f08a3c'),'bag-dark':toon('bag-orange-d','#cf6a22')}),
       again('Bapak','Villager_3',-5.15,1.5,62,1.1,{'batik-bapak':hue('batik-blue','batik.png',.08,.9),'batik-dark':toon('batik-blue-d','#31456f'),'trousers':toon('trousers-sand','#a98d6c')})]
    A=movements(F['Tala']); K=[k for k in BASKET][0]
    for o in list(coll('Baskets').objects): coll('Baskets').objects.unlink(o); coll('People').objects.link(o); (outline(o) if o.type=='MESH' else None)
    c=K.constraints.new('COPY_LOCATION'); c.target=F['Ibu']; c.subtarget='forearm.L'; c.head_tail=.62; c.use_offset=True; K.location=(.03,0,-.285); K.rotation_euler=(0,0,radians(20)); K.name='Ibu_Basket'; PERSON[0]=False
    return F,V,A
def play(o,name,start,repeat=1,blend=6,base=False,scale=1.):
    "puts a shared movement on someone's timeline"
    ad=o.animation_data_create(); a=bpy.data.actions[name]; t=ad.nla_tracks.new(); t.name=name; s=t.strips.new(name,int(start),a); s.action_slot=a.slots[0]; s.repeat=repeat; s.scale=scale; s.extrapolation='HOLD' if base else 'NOTHING'
    if not base: s.use_auto_blend=False; s.blend_in=blend; s.blend_out=blend
    return s
def line_all():
    for c in('Goods','Cat','Props'):
        for o in coll(c).objects:
            if o.type=='MESH' and not o.name.startswith(('tr','rim','in')): outline(o,.0028)

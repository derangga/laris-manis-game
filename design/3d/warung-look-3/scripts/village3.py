exec(open(HERE+"rig.py").read())
RND=random.Random(7)
def nz(x,y,s=1.,o=0): return noise.noise(Vector((x*s+o,y*s-o,o*.37)))
def stone_at(x,y): 
    edge=-.62+.32*nz(x,0,.55,3)+.10*nz(x,y,2.6,5)+ (0.9*max(0,(-x-2.0))**.9 if x<-2 else 0)*.62
    return (edge-y)
def dirt_at(x,y):
    a=.42-abs(stone_at(x,y))+.22*nz(x,y,1.3,9)               # along the stones
    b=1.0-math.hypot((x+0.2)/2.3,(y+.25)/.75)+.28*nz(x,y,1.5,2)   # worn by the customers
    px=3.1+.35*sin(y*.9); c=.42-abs(x-px)+.25*nz(x,y,1.2,4) if y>-.6 else -1      # a path to the houses
    return max(a,b*.9,c)
def painted(n,vec,base,c1,c2,scale=1.2,streak=None):
    a=n.add('ShaderNodeTexNoise',ins={'Vector':vec,'Scale':scale,'Detail':3.}).outputs[0]
    c=n.mix(n.smooth(a,.35,.65),srgb(c1),srgb(c2)); return c
def ground(area=(-12,12,-5.5,18),fine=(280,250),more=None):
    "more: the finer paint of grounds.py, as a material of its own"
    into('Ground'); nx,ny=fine; x0,x1,y0,y1=area
    vs=[];st=[];di=[]
    for j in range(ny+1):
        for i in range(nx+1):
            x=x0+(x1-x0)*i/nx; y=y0+(y1-y0)*(j/ny)**1.25; s=stone_at(x,y); d=dirt_at(x,y)
            vs.append((x,y,.02*nz(x,y,.9,1)*(1 if s<0 else 0))); st.append(s); di.append(d)
    fs=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]
    def f(n):
        p=n.add('ShaderNodeNewGeometry').outputs['Position']
        A=lambda k:n.add('ShaderNodeAttribute',attribute_name=k).outputs['Fac']
        fine=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':9.,'Detail':4.}).outputs[0]; j=n.math('MULTIPLY',n.math('SUBTRACT',fine,.5),.5)
        # grass
        str_=n.add('ShaderNodeMapping',ins={'Vector':p,'Scale':(26,9,1),'Rotation':(0,0,.2)}).outputs[0]; blades=n.add('ShaderNodeTexNoise',ins={'Vector':str_,'Scale':1.,'Detail':2.}).outputs[0]
        g=painted(n,p,None,'#79b23e','#9ccb4b',.8); g=n.mix(n.math('MULTIPLY',n.smooth(blades,.5,.72),.55),g,srgb('#c0dd66')); g=n.mix(n.math('MULTIPLY',n.smooth(blades,.48,.28),.45),g,srgb('#5d9a38'))
        # dirt
        d=painted(n,p,None,'#dcb67c','#ebcf98',1.7); d=n.mix(n.math('MULTIPLY',n.smooth(fine,.55,.75),.4),d,srgb('#c79a62'))
        # stones
        w=n.add('ShaderNodeVectorMath',operation='ADD',ins={0:p}); nn=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':2.2}); sc=n.add('ShaderNodeVectorMath',operation='SCALE',ins={0:nn.outputs[1]}); sc.inputs[3].default_value=.28; n.l.new(sc.outputs[0],w.inputs[1])
        sq=n.add('ShaderNodeMapping',ins={'Vector':w.outputs[0],'Scale':(1.,1.25,0)}).outputs[0]
        edge=lambda v:n.add('ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE',voronoi_dimensions='2D',ins={'Vector':v,'Scale':1.75}).outputs[0]; e=edge(sq)
        cell=n.add('ShaderNodeTexVoronoi',voronoi_dimensions='2D',ins={'Vector':sq,'Scale':1.75}); rnd=n.add('ShaderNodeSeparateColor',ins={0:cell.outputs['Color']})
        s=n.mix(rnd.outputs[0],srgb('#d6c3b4'),srgb('#c2b2bd')); s=n.mix(n.math('MULTIPLY',n.smooth(rnd.outputs[1],.6,.9),.7),s,srgb('#ead8bd'))
        mot=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':6.,'Detail':5.}).outputs[0]; s=n.mix(n.math('MULTIPLY',n.smooth(mot,.5,.75),.35),s,srgb('#f3e7d2')); s=n.mix(n.math('MULTIPLY',n.smooth(mot,.48,.25),.3),s,srgb('#a08fa6'))
        if more: g,d,s,e=more(n,p,sq,edge,e,g,d,s)
        gap=n.smooth(n.math('ADD',e,n.math('MULTIPLY',j,.05)),.018,.05); hi=n.math('MULTIPLY',n.smooth(e,.05,.075),n.math('SUBTRACT',1.,n.smooth(e,.085,.13)))
        s=n.mix(n.math('MULTIPLY',hi,.35),s,srgb('#fff3dc')); s=n.mix(gap,srgb('#94806f'),s)
        c=n.mix(n.smooth(n.math('ADD',A('dirt'),j),-.04,.16),g,d)
        return n.mix(n.smooth(n.math('ADD',A('stone'),n.math('MULTIPLY',j,.4)),-.03,.05),c,s)
    o=obj('ground',(vs,[],fs),toon('ground-fine' if more else 'ground',f,rim=0,ao=.7,soft=(.05,.35)))
    for k,v in (('stone',st),('dirt',di)): a=o.data.attributes.new(k,'FLOAT','POINT'); a.data.foreach_set('value',v)
def up_normals(o,fn=lambda c:(0,0,1)):
    o.data.normals_split_custom_set_from_vertices([Vector(fn(v.co)).normalized() for v in o.data.vertices])
def grass(blocked,area=(-7,7,-1,5),count=2300):
    into('Grass'); vs=[];fs=[];tone=[]
    def tuft(x,y,h,k):
        for _ in range(k):
            a=RND.uniform(0,2*pi); w=RND.uniform(.010,.017); l=RND.uniform(.35,1)*h; bx,by=x+RND.gauss(0,.03),y+RND.gauss(0,.03); lean=RND.uniform(.1,.55)*l; la=RND.uniform(0,2*pi)
            i=len(vs); t=RND.random(); px,py=cos(a)*w,sin(a)*w; lx,ly=cos(la)*lean,sin(la)*lean
            vs.extend([(bx-px,by-py,0),(bx+px,by+py,0),(bx+px*.7+lx*.4,by+py*.7+ly*.4,l*.6),(bx-px*.7+lx*.4,by-py*.7+ly*.4,l*.6),(bx+lx,by+ly,l)]); fs.extend([(i,i+1,i+2,i+3),(i+3,i+2,i+4)]); tone.extend([0,0,.6,.6,.7+.3*t])
    k=0
    while k<count:
        x=RND.uniform(*area[:2]); y=RND.uniform(*area[2:])
        if stone_at(x,y)>-.05 or dirt_at(x,y)>.05 or blocked(x,y): continue
        if nz(x,y,1.1,12)<-.08 and RND.random()<.8: continue
        tuft(x,y,RND.uniform(.06,.15),RND.randint(5,9)); k+=1
    def f(n): 
        t=n.add('ShaderNodeAttribute',attribute_name='tone').outputs['Fac']; return n.mix(t,srgb('#5f9c39'),srgb('#b9dc62'))
    o=obj('grass',(vs,[],fs),toon('grass',f,rim=0,ao=0)); a=o.data.attributes.new('tone','FLOAT','POINT'); a.data.foreach_set('value',tone); up_normals(o)
def flowers(cx,cy,sx,sy,n,cols,h=.13,z=0):
    vs=[];fs=[];mi=[]; mats=[toon('stem','#4f9438',rim=0)]+[toon('fl'+c,c,rim=0,ao=0) for c in cols]+[toon('fl-mid','#ffd24a',rim=0,ao=0)]
    for _ in range(n):
        x,y=cx+RND.gauss(0,sx),cy+RND.gauss(0,sy); hh=h*RND.uniform(.6,1.2); r=RND.uniform(.03,.042); i=len(vs)
        vs+= [(x-.005,y,z),(x+.005,y,z),(x,y,z+hh)]; fs.append((i,i+1,i+2)); mi.append(0); m=1+RND.randrange(len(cols)); a0=RND.random()
        for k in range(5):
            a=a0+2*pi*k/5; i=len(vs); q=[(0,0),(cos(a-.45)*r*.8,sin(a-.45)*r*.8),(cos(a)*r*1.15,sin(a)*r*1.15),(cos(a+.45)*r*.8,sin(a+.45)*r*.8)]
            vs+=[(x+u,y+v*.8-.0,z+hh+v*.5+.004) for u,v in q]; fs.append((i,i+1,i+2,i+3)); mi.append(m)
        i=len(vs); vs+=[(x+cos(2*pi*k/6)*r*.34,y+sin(2*pi*k/6)*r*.27-.004,z+hh+sin(2*pi*k/6)*r*.17+.012) for k in range(6)]; fs.append(tuple(range(i,i+6))); mi.append(len(mats)-1)
    o=obj('flowers',(vs,[],fs),mats,smooth=False); o.data.polygons.foreach_set('material_index',mi); up_normals(o)
def leaves(name,loc,r,cols=('#4f9a3c','#86c24a'),n=420,size=.10,squash=.85,core=True,parent=None):
    "a crown of leaves, lit as one round shape"
    vs=[];fs=[];tone=[];nor=[]; R=Vector((r,r,r*squash)) if not isinstance(r,tuple) else Vector(r)
    for _ in range(n):
        d=Vector((RND.gauss(0,1),RND.gauss(0,1),RND.gauss(0,1))).normalized()
        if d.z<-.5: d.z*=-.4
        k=RND.uniform(.82,1.08)*(1+.16*noise.noise(d*2.3+Vector((loc[0],loc[1],0)))); c=Vector((d.x*R.x,d.y*R.y,d.z*R.z))*k
        a=(d+Vector((RND.gauss(0,.45),RND.gauss(0,.45),RND.gauss(0,.45)))).normalized(); u=a.orthogonal().normalized(); u.rotate(Matrix.Rotation(RND.uniform(0,6.3),3,a)); v=a.cross(u); s=size*RND.uniform(.7,1.25); i=len(vs); t=min(1,max(0,.35+.45*d.z+RND.uniform(-.25,.25)))
        for q in (-u*s,v*s*.45,u*s,-v*s*.45): vs.append(tuple(c+q)); tone.append(t); nor.append((d*.8+a*.2).normalized())
        fs.append((i,i+1,i+2,i+3))
    key='leaves'+cols[0]+cols[1]
    def f(n_): return n_.mix(n_.add('ShaderNodeAttribute',attribute_name='tone').outputs['Fac'],srgb(cols[0]),srgb(cols[1]))
    o=obj(name,(vs,[],fs),toon(key,f,rim=.08,ao=.35),loc,parent=parent); a=o.data.attributes.new('tone','FLOAT','POINT'); a.data.foreach_set('value',tone); o.data.normals_split_custom_set_from_vertices(nor)
    if core: ball(name+'-core',tuple(R*.86),loc,toon('core'+cols[0],cols[0],rim=0),parent,seg=18)
    return o
def wood(name,a,b,axis=0,scale=1.,shade=SHADE):
    def f(n):
        p=n.add('ShaderNodeTexCoord').outputs['Object']; sc=[34*scale]*3; sc[axis]=2.6*scale
        m=n.add('ShaderNodeMapping',ins={'Vector':p,'Scale':tuple(sc)}).outputs[0]; g=n.add('ShaderNodeTexNoise',ins={'Vector':m,'Scale':1.,'Detail':3.}).outputs[0]
        i=n.add('ShaderNodeObjectInfo').outputs['Random']; c=n.mix(n.smooth(g,.35,.7),srgb(a),srgb(b)); return n.mix(n.math('MULTIPLY',i,.35),c,srgb(a))
    return toon(name,f,shade=shade)
def bricks(name,c1,c2,mortar,scale=2.2,plane='xz'):
    def f(n):
        p=n.add('ShaderNodeNewGeometry').outputs['Position']; s=n.add('ShaderNodeSeparateXYZ',ins={0:p}); u=n.math('ADD',s.outputs[0],s.outputs[1]); v=n.add('ShaderNodeCombineXYZ',ins={0:u,1:s.outputs[2]}).outputs[0]
        b=n.add('ShaderNodeTexBrick',ins={'Vector':v,'Color1':srgb(c1),'Color2':srgb(c2),'Mortar':srgb(mortar),'Scale':scale,'Mortar Size':.022,'Brick Width':.62,'Row Height':.3,'Mortar Smooth':.3})
        m=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':5.,'Detail':4.}).outputs[0]; return n.mix(n.math('MULTIPLY',n.smooth(m,.45,.75),.35),b.outputs[0],srgb('#f0c79a'))
    return toon(name,f)
def tiles(par,name,w,l,loc,rot,c=('#d9683c','#c4532f')):
    "a roof of rows of round tiles: x along the ridge, y down the slope"
    vs=[];fs=[];cols=max(4,int(w/.2)); rows=max(3,int(l/.26)); X=cols*8
    for r in range(rows):
        for e in (0,1):
            for i in range(X+1):
                x=-w/2+w*i/X; h=.028*abs(sin(pi*i/8)); vs.append((x,-l*(r+e*1.06)/rows,h+(.034 if e else .0)))
    for r in range(rows):
        a=r*2*(X+1)
        for i in range(X): fs.append((a+i,a+i+1,a+X+2+i,a+X+1+i))
    def f(n):
        p=n.add('ShaderNodeTexCoord').outputs['Object']; m=n.add('ShaderNodeMapping',ins={'Vector':p,'Scale':(cols/w,rows/l,0)}).outputs[0]; fl=n.add('ShaderNodeVectorMath',operation='FLOOR',ins={0:m}).outputs[0]; r=n.add('ShaderNodeTexWhiteNoise',ins={0:fl}).outputs[0]
        return n.mix(r,srgb(c[0]),srgb(c[1]))
    o=obj(name,(vs,[],fs),toon('tiles'+c[0],f),loc,parent=par,rot=rot); s=o.modifiers.new('t','SOLIDIFY'); s.thickness=.03; s.offset=-1; return o

BASKET=[]
# People about 1.3 m high and 3 heads tall. They face -y.
exec(open(HERE+"kit3.py").read())
HZ=1.03   # middle of the head
HR=(.235,.222,.235)
def headshape(c):
    "a flat face, full cheeks and a small chin"
    x,y,z=c
    if y<0: y=-.94*abs(y)**.80
    if z<0: t=-z; x*=1+.075*sin(pi*min(1,t*1.05)); y=y*(1+.06*sin(pi*min(1,t)))-.10*t**2.5*(1 if y<=0 else .3); z*=1+.05*t
    return x,y,z
def skin(name,hexc,face=None):
    def f(n):
        base=srgb(hexc)
        if not face: return base
        c=n.add('ShaderNodeTexCoord').outputs['UV']; s=n.add('ShaderNodeSeparateXYZ',ins={0:c}); u,v=s.outputs[0],s.outputs[1]
        inside=n.math('MULTIPLY',n.math('MULTIPLY',n.math('GREATER_THAN',u,.02),n.math('LESS_THAN',u,.98)),n.math('MULTIPLY',n.math('GREATER_THAN',v,.02),n.math('LESS_THAN',v,.98)))
        # 0 calm, 1 happy, 2 sad, 3 blink: a number on the person picks a quarter of the picture
        k=n.add('ShaderNodeAttribute',attribute_type='OBJECT',attribute_name='mood').outputs['Fac']; k=n.math('ROUND',k)
        col=n.math('MODULO',k,2.); row=n.math('FLOOR',n.math('DIVIDE',k,2.))
        uv=n.add('ShaderNodeCombineXYZ',ins={0:n.math('MULTIPLY',n.math('ADD',u,col),.5),1:n.math('MULTIPLY',n.math('ADD',v,n.math('SUBTRACT',1.,row)),.5)}).outputs[0]
        t=img(n,'face-'+face+'.png',uv,'CLIP'); return n.mix(n.math('MULTIPLY',t.outputs[1],inside),base,t.outputs[0])
    return toon(name,f,shade=srgb('#e2a59d'),soft=(.10,.17),rim=.05,ao=0.)
def on_head(th,z,out=1.0):
    "a point on the head: th degrees from the front to the right of the picture, z from -1 to 1"
    a=radians(th); r=math.sqrt(max(0,1-z*z)); x,y,zz=headshape((sin(a)*r,-cos(a)*r,z))
    return Vector((x*HR[0]*out,y*HR[1]*out,zz*HR[2]*out))
def lock(name,pts,w,mat,par,fl=.45):
    P=[Vector(p) for p in pts]; mid=P[len(P)//2]
    return tube(name,P,[w*.6,w*1.05,w,w*.62,.003],mat,par,seg=8,n=9,flatten=fl,up=tuple(mid.normalized()))
def head(par,sk,ears=True):
    h=ball('head',HR,(0,0,0),sk,par,seg=30,shape=headshape)
    if ears:
        for s in (-1,1): ball('ear',(.027,.042,.052),(s*.235,.016,-.045),sk,par,rot=(0,s*.15,s*.3))
    return h
def scalp(par,mat,out=1.07,front=.42,side=-.35,back=-.6,seg=32):
    "the hair on the skull: everything over a hairline that goes from the forehead down to the neck"
    vs=[];fs=[];rows=12; out+=.02
    for i in range(rows+1):
        for j in range(seg):
            th=360*j/seg; a=abs((th+180)%360-180)
            low=front if a<48 else (front+(side-front)*min(1,(a-48)/22) if a<95 else side+(back-side)*min(1,(a-95)/45))
            z=1-(1-low)*(i/rows)**.9
            o=out+.02*sin(radians(th*9))*(i/rows)
            vs.append(tuple(on_head(th,z,o)))
    for i in range(rows):
        for j in range(seg):
            a=i*seg+j;b=i*seg+(j+1)%seg; fs.append((a,a+seg,b+seg,b))
    o=obj('scalp',(vs,[],fs),mat,parent=par); s=o.modifiers.new('t','SOLIDIFY'); s.thickness=.02; s.offset=-1; return o
def hand(par,p,d,mat,palm=None,s=1.0,mirror=False):
    "a small hand at p along d: the fingers together in one soft shape, and a thumb"
    e=empty('hand',p); e.parent=par; d=Vector(d).normalized(); up=Vector(palm or (0,0,1)); 
    x=d.cross(up).normalized(); up=x.cross(d); m3=Matrix((x*(-1 if mirror else 1),d,up)).transposed(); e.matrix_local=Matrix.Translation(p)@m3.to_4x4()@Matrix.Scale(s,4)
    # the game puts a note between the thumb and the fingers, see NOTE_ASIDE in figures.ts
    tube('palm',[(0,-.012,0),(0,.02,0),(-.002,.055,-.002),(-.004,.10,-.012)],[.021,.034,.033,.010],mat,e,seg=10,n=7,flatten=.55,up=(0,0,1))
    tube('th',[(.022,.012,0),(.046,.036,-.003),(.053,.060,-.007)],[.013,.0125,.0085],mat,e,seg=7,n=4)
    return e
def REST(s): return Vector((s*.135,0,.735)),Vector((s*.232,0,.605)),Vector((s*.318,0,.478))
def arm(par,sh,el,wr,sk,cloth,upto=1.0,r=(.062,.052,.05),cuff=None,palm=None,d=None,wide=None,puff=False):
    "puff: a short sleeve with a gathered edge"
    s=1 if sh[0]>0 else -1; sh,el,wr=REST(s); dd=(wr-el).normalized(); w=wide or r[2]
    tube('arm',[sh,el,wr],[.034,.031,.023],sk,par,n=10)
    if puff: upto=.74; tube('sleeve',[Vector((s*.05,0,.742)),sh+Vector((s*.01,0,.006)),sh.lerp(el,.42),sh.lerp(el,.74)],[.035,.066,.086,.050],cloth,par,n=9)
    elif upto>=1: tube('sleeve',[Vector((s*.05,0,.742)),sh+Vector((s*.012,0,-.004)),sh.lerp(el,.5),el,el.lerp(wr,.9)],[.03,r[0]*.9,r[0]*.94,r[1],w*1.12],cloth,par,n=13)
    else: tube('sleeve',[Vector((s*.05,0,.742)),sh+Vector((s*.012,0,-.004)),sh.lerp(el,.45),sh.lerp(el,upto)],[.03,r[0]*.92,r[0]*1.06,r[1]*1.2],cloth,par,n=10)
    if cuff:
        long=upto>=1; p=el.lerp(wr,.88) if long else sh.lerp(el,upto); q=dd if long else (el-sh).normalized()
        tube('cuff',[p-q*.012,p+q*.014],w*1.18 if long else .054 if puff else r[1]*1.2,cuff,par,n=2)
    hand(par,wr-dd*.008,dd,sk,BACK(s),mirror=s<0)
def BACK(s): return Vector((s*.83,0,.56))
def leg(par,s,sk,length=.4,shoe=None,sock=None,x=.075,trouser=None,step=0):
    tube('leg',[(s*x,0,length),(s*x,step*.5,length*.5),(s*x,step,.05)],[.055,.044,.034],trouser or sk,par,n=10)
    if trouser: tube('tr',[(s*x,0,length+.05),(s*x,step*.5,length*.5),(s*x,step,.06)],[.085,.075,.07],trouser,par)
    if sock: tube('sock',[(s*x,step*.9,.15),(s*x,step,.05)],[.044,.04],sock,par,n=3)
    ball('shoe',(.052,.088,.045),(s*x,step-.028,.04),shoe,par,shape=lambda c:(c[0],c[1],max(c[2],-.75)))
def torso(par,mat,prof=None,**k):
    return lathe('torso',prof or [(.36,.135,.105),(.42,.14,.11),(.52,.133,.105),(.62,.138,.105),(.70,.135,.1),(.76,.105,.08),(.795,.055,.05),(.83,.045,.045)],mat,parent=par,**k)
def headroot(par,tilt=(0,0,0)):
    e=empty('Head',(0,-.005,HZ)); e.parent=par; return e
def glossy(name,hexc,hi,z=.35):
    "hair with a painted band of light"
    def f(n):
        c=n.add('ShaderNodeTexCoord').outputs['Generated']
        w=n.add('ShaderNodeTexNoise',ins={'Vector':c,'Scale':9.}).outputs[0]
        nn=n.add('ShaderNodeNewGeometry').outputs['Normal']; sz=n.add('ShaderNodeSeparateXYZ',ins={0:nn}).outputs[2]
        v=n.math('ADD',sz,n.math('MULTIPLY',w,.30)); band=n.math('MULTIPLY',n.smooth(v,z+.22,z+.26),n.math('SUBTRACT',1.,n.smooth(v,z+.40,z+.44)))
        return n.mix(n.math('MULTIPLY',band,.62),srgb(hexc),srgb(hi))
    return toon(name,f,shade=srgb('#8f7fb4'),rim=.06)
def tex(name,file,scale=(1,1),coord='UV',**k):
    def f(n):
        c=n.add('ShaderNodeTexCoord').outputs[coord]; mp=n.add('ShaderNodeMapping',ins={'Vector':c,'Scale':(scale[0],scale[1],1)}).outputs[0]
        return img(n,file,mp).outputs[0]
    return toon(name,f,**k)
def sew(name,base):
    "a cloth in one color with a sewn border, tex/<name>.png, which repeats around the body. In the game all borders share one picture, see SEWN in export3.py"
    def f(n): t=img(n,name+'.png',n.add('ShaderNodeTexCoord').outputs['UV']); return n.mix(t.outputs[1],srgb(base),t.outputs[0])
    m=toon(name,f); m['base']=base; return m
def pleats(n,a,h0=0,h1=1):
    "folds of a skirt, deepest at its hem. h0 and h1: which part of the skirt this piece is"
    return lambda t,h:1+a*(1-h0-(h1-h0)*h)*(1-2*abs(sin(t*n/2))**.6)
WHITE=lambda: toon('white','#fdf8ee',shade=srgb('#a9a3cf'))

def apron(P,low,waist,chest):
    "the apron of the warung, which both cousins wear: a sewn border below and a red band above. Each is (z, rx, ry)"
    red=toon('red','#dd3f33',shade=srgb('#a5668f')); cream=toon('apron','#fff6e2',shade=srgb('#bda9cb')); k=dict(parent=P,arc=(-.95,.95),off=.012,seg=16)
    mid=(low[0]+.08,(low[1]+waist[1])/2-.004,(low[2]+waist[2])/2-.004)
    lathe('apron',[low,mid,waist],sew('sew-apron','#fff6e2'),uv=(4,1/(waist[0]-low[0]),low[0]),**k); lathe('apron',[waist,((waist[0]+chest[0])/2,min(waist[1],chest[1])-.004,min(waist[2],chest[2])-.003),chest],cream,**k)
    lathe('band',[(.60,.141,.110),(.638,.142,.109)],red,parent=P,arc=(-.95,.95),off=.02,seg=14)
    for s in(-1,1):
        tube('strap',[(s*.09,-.118,.625),(s*.085,-.1,.74),(s*.06,-.02,.815),(s*.05,.06,.77)],.013,red,P,flatten=.5,seg=8,n=10)
        lock('bow',[(s*.01,.115,.49),(s*.07,.15,.54),(s*.11,.155,.50),(s*.05,.13,.465)],.035,red,P)
def tala(loc,turn,wave=False):
    P=empty('Tala',loc,turn); sk=skin('skin-tala','#f0b98c','tala'); s2=skin('skin-tala-b','#f0b98c')
    hair=glossy('hair-dark','#4b2c37','#a9707f'); blue=toon('tee-blue','#2f74cf'); red=toon('red','#dd3f33',shade=srgb('#a5668f'))
    for s in(-1,1): leg(P,s,s2,shoe=red,sock=WHITE())
    lathe('petti',[(.245,.238,.212),(.30,.22,.195)],WHITE(),parent=P,seg=30,fold=pleats(10,.05,0,.3))
    lathe('skirt',[(.27,.262,.234),(.32,.240,.212),(.39,.190,.16)],sew('sew-skirt','#27509b'),parent=P,seg=40,fold=pleats(10,.05,0,.6),uv=(8,1/.12,.27))
    lathe('skirt',[(.39,.190,.16),(.46,.124,.097)],toon('navy','#27509b'),parent=P,seg=40,fold=pleats(10,.05,.6,1))
    torso(P,blue,[(.44,.122,.096),(.52,.116,.092),(.62,.130,.10),(.70,.135,.1),(.76,.105,.08),(.795,.055,.05)])
    apron(P,(.30,.262,.236),(.46,.137,.110),(.60,.137,.109)); lathe('belt',[(.455,.128,.102),(.50,.128,.102)],red,parent=P,off=.004,seg=20)
    lathe('collar',[(.775,.092,.078),(.80,.10,.088),(.815,.062,.055)],WHITE(),parent=P)
    tube('neck',[(0,0,.76),(0,0,.88)],.036,s2,P,n=2)
    for s in(-1,1): arm(P,(s*.135,0,.735),None,None,s2,blue,cuff=WHITE(),puff=True)
    H=headroot(P,(4,0,0)); head(H,sk); scalp(H,hair,out=1.08,front=.40,side=-.35,back=-.70)
    for a,b,w,z in[(-50,-64,.066,-.10),(-34,-46,.066,.10),(-16,-27,.068,.19),(3,-7,.070,.23),(22,14,.068,.21),(38,36,.066,.12),(52,62,.064,-.08)]:
        lock('bang',[on_head(a*.35,.95,1.06),on_head(a*.8,.76,1.17),on_head(b*.95,.46,1.19),on_head(b*1.02,z,1.11)],w,hair,H,.5)
    for s in(-1,1): lock('sidelock',[on_head(s*70,.62,1.10),(s*.254,-.045,.03),(s*.246,-.090,-.06),(s*.212,-.135,-.145)],.050,hair,H,.5)
    # behind her shoulder, or it goes through her sleeve when she leans on the counter
    c=spline([(-.15,.13,-.10),(-.225,.145,-.19),(-.235,.165,-.29),(-.205,.175,-.39),(-.185,.170,-.47)],6)
    for i,p in enumerate(c):
        k=1-.05*i
        for s in(-1,1): ball('braid',(.050*k,.047*k,.060*k),p+Vector((s*.022,0,s*(.014 if i%2 else -.014))),hair,H,rot=(0,s*.6,0),seg=10)
    e=c[-1]; lock('tuft',[e+Vector((0,0,-.05)),e+Vector((-.01,-.01,-.09)),e+Vector((.012,-.005,-.155))],.043,hair,H,1)
    for s in(-1,1): ball('tie',(.040,.018,.026),e+Vector((s*.032,-.022,-.05)),red,H,rot=(0,s*.5,0),seg=10)
    yl=toon('pencil','#ffcf3f'); q=[Vector((.245,-.13,.10)),Vector((.265,.10,.17))]; tube('pencil',q,.0125,yl,H,seg=6,n=1); d=(q[0]-q[1]).normalized()
    tube('tip',[q[0],q[0]+d*.035],[.0125,.001],toon('wood-tip','#f3d2a0'),H,seg=6,n=2); tube('rub',[q[1],q[1]-d*.02],.0135,toon('rubber','#ee7f8e'),H,seg=8,n=1)
    return P
def bimo(loc,turn):
    P=empty('Bimo',loc,turn); sk=skin('skin-bimo','#cf8f5f','bimo'); s2=skin('skin-bimo-b','#cf8f5f')
    hair=glossy('hair-bimo','#33232b','#80606c'); tee=toon('tee-yellow','#ffca3a',shade=srgb('#c48f98')); rib=toon('tee-rib','#dd9a1c'); red=toon('red','#dd3f33',shade=srgb('#a5668f')); navy=toon('navy','#27509b')
    for s in(-1,1): leg(P,s,s2,shoe=red,sock=WHITE()); tube('shorts',[(s*.07,0,.42),(s*.08,0,.26)],[.09,.094],navy,P,n=5)
    lathe('hips',[(.25,.09,.045),(.4,.142,.112),(.45,.14,.11)],navy,parent=P,cap=True)
    torso(P,tee,[(.40,.150,.120),(.44,.150,.120),(.54,.138,.11),(.62,.138,.105),(.70,.135,.1),(.76,.105,.08),(.795,.055,.05),(.83,.045,.045)])
    apron(P,(.29,.205,.196),(.46,.154,.124),(.60,.141,.112))
    lathe('collar',[(.785,.075,.066),(.805,.07,.064),(.82,.054,.05)],rib,parent=P); tube('neck',[(0,0,.76),(0,0,.88)],.043,s2,P,n=2)
    for s in(-1,1): arm(P,(s*.135,0,.735),(s*.225,-.07,.60),(s*.17,-.2,.555),s2,tee,.66,cuff=rib)
    # short at the sides, and swept up to the right of the picture
    H=headroot(P); head(H,sk); scalp(H,hair,out=1.06,front=.47,side=-.15,back=-.52)
    for a,b,w,z in [(-44,-60,.052,.02),(-26,-38,.056,.24),(-8,-16,.056,.34),(12,8,.056,.30),(30,34,.054,.30),(48,60,.05,.06)]:
        lock('bang',[on_head(a*.5,.92,1.05),on_head(a*.85,.74,1.13),on_head(b,.5,1.15),on_head(b*1.04,z,1.09)],w,hair,H)
    for s in(-1,1):
        for k in range(3): lock('sideb',[on_head(s*(80+k*24),.45,1.08),on_head(s*(86+k*24),.05,1.13),on_head(s*(80+k*24),-.36-.07*k,1.09)],.042,hair,H)
    for pts,w in(([(-.17,-.06,.13),(-.08,-.09,.25),(.03,-.07,.315),(.12,-.05,.41)],.088),([(-.05,.0,.2),(.05,.0,.275),(.17,.01,.30),(.31,.02,.335)],.085),([(.05,.03,.17),(.15,.04,.22),(.25,.05,.215),(.365,.06,.17)],.075),([(-.1,.08,.18),(0,.12,.25),(.1,.13,.28),(.2,.14,.34)],.08),([(0,.15,.1),(.1,.19,.14),(.2,.2,.13),(.28,.2,.09)],.07)): lock('spike',pts,w,hair,H,.6)
    return P
def ibu(loc,turn):
    P=empty('Ibu',loc,turn); sk=skin('skin-ibu','#f6c49b','ibu'); s2=skin('skin-ibu-b','#f6c49b')
    pink=toon('hijab','#f0669f',shade=srgb('#b57cb8')); inner=toon('hijab-in','#fff0e2',shade=srgb('#c9a8c4')); blue=toon('gamis','#3f7fd4'); gold=toon('gold','#f5c542')
    for s in(-1,1): ball('shoe',(.05,.08,.035),(s*.07,-.09,.035),toon('shoe-ibu','#8d4a3a'),P)
    lathe('dress',[(.03,.285,.25),(.14,.262,.228),(.30,.205,.172)],sew('sew-ibu','#3f7fd4'),parent=P,seg=40,fold=pleats(9,.06,0,.6),uv=(8,1/.27,.03))
    lathe('dress',[(.30,.205,.172),(.44,.142,.112)],blue,parent=P,seg=40,fold=pleats(9,.06,.6,1)); lathe('dress',[(.44,.142,.112),(.50,.126,.10),(.60,.134,.105),(.70,.138,.104),(.76,.1,.08),(.8,.05,.05)],blue,parent=P)
    lathe('belt',[(.475,.13,.102),(.515,.126,.10)],gold,parent=P,off=.01)
    for s in(-1,1): arm(P,(s*.135,0,.73),None,None,s2,blue,1.,cuff=gold,wide=.056)
    # shopping basket on the arm
    rat=toon('rattan','#cf9550'); K=empty('basket',(0,0,0)); BASKET.append(K)
    lathe('bk',[(0,.085,.07),(.02,.1,.08),(.13,.125,.095),(.14,.13,.1)],WOVEN(),parent=K,cap=True,uv=(6,14)); tube('bh',[(-.11,0,.13),(-.07,0,.25),(0,0,.28),(.07,0,.25),(.11,0,.13)],.011,rat,K,seg=8)
    for i,(x,y,c) in enumerate([(-.04,0,'#ea6a3a'),(.045,.02,'#e14435'),(.02,-.04,'#f0a03a')]): ball('fr',.043,(x,y,.145),toon('fruit%d'%i,c,gloss=.6),K,seg=16)
    for a in range(5): lock('leaf',[(.0+a*.012,.04,.13),(-.05+a*.03,.05,.22),(-.09+a*.045,.05,.27)],.022,toon('leaf','#5daa45'),K)
    H=headroot(P,(5,0,0)); head(H,sk,False)
    # hijab: a shell with an egg-shaped opening, which falls over the shoulders and to a point in front
    vs=[];fs=[];R=20;S=40; neck_=1.15*(1-.20*.8**1.6)
    for i in range(R+1):
        t=i/R
        for j in range(S):
            th=2*pi*j/S; f=cos(th)
            if t<.60:
                z=1-(t/.60)*1.80; r=math.sqrt(max(0,1-max(0,z)**2))*1.15; low=max(0,-z); k=1-.20*low**1.6
                p=(sin(th)*r*HR[0]*k,-cos(th)*(r+.05*max(0,-f))*HR[1]*(1-.10*low),z*HR[2]*(1.17 if z>0 else 1.05))
            else:
                u=(t-.60)/.40; e=u*u*(3-2*u); drop=.13*max(0,f)**6+.05*max(0,-f); w=1+.07*u*sin(th*7+.8+2.2*u)
                p=(sin(th)*(neck_*HR[0]*(1-e)+.262*e)*w,-cos(th)*(1.15*.92*HR[1]*(1-e)+.205*e)*w,-.84*HR[2]-(.15+drop)*u)
            vs.append(p)
    CX,CZ,Z0=.160,.178,-.026
    def egg(a,k=1): return cos(a)*CX*(1-.13*max(0,-sin(a))**2)*k,sin(a)*CZ*k+Z0
    def opening(p): x,y,z=p; ex,ez=egg(math.atan2((z-Z0)/CZ,x/CX)); return y<0 and x*x+(z-Z0)**2<ex*ex+(ez-Z0)**2
    def deep(x,z): return -HR[1]*1.10*math.sqrt(max(0,1-(x/(HR[0]*1.18))**2-(z/(HR[2]*1.25))**2))-.004
    for i in range(R):
        for j in range(S):
            q=(i*S+j,(i+1)*S+j,(i+1)*S+(j+1)%S,i*S+(j+1)%S)
            if not all(opening(vs[k]) for k in q): fs.append(q)
    # pull the edge of the hole onto the egg
    used={}
    for q in fs:
        for a,b in zip(q,q[1:]+q[:1]): used[(min(a,b),max(a,b))]=used.get((min(a,b),max(a,b)),0)+1
    for v in {v for e,c in used.items() if c==1 for v in e}:
        x,y,z=vs[v]
        if y<0 and z>-.23: ex,ez=egg(math.atan2((z-Z0)/CZ,x/CX)); vs[v]=(ex,deep(ex,ez),ez)
    obj('hijab',(vs,[],fs),pink,parent=H)
    ring=[egg(2*pi*i/28) for i in range(28)]; ring=[(x,deep(x,z),z) for x,z in ring]; tube('rim',ring+[ring[0]],.0115,pink,H,seg=6,n=44,cap=False)
    edge=[(pi*(.10+.80*i/14)) for i in range(15)]; tube('inner',[(egg(a,.95)[0],deep(*egg(a))+.004,egg(a,.95)[1]) for a in edge],.014,inner,H,seg=6,n=18,flatten=.6)
    # the cloth that crosses under the chin, and a flower that holds it
    lock('fold',[(-.17,-.10,-.17),(-.06,-.205,-.245),(.09,-.215,-.235),(.19,-.10,-.15)],.045,pink,H,.4)
    for i in range(5): a=2*pi*i/5; ball('pin',.013,(.125+cos(a)*.017,-.232,-.232+sin(a)*.017),toon('petal','#fff6e6'),H)
    ball('pin',.010,(.125,-.243,-.232),gold,H)
    return P
def WOVEN():
    def f(n):
        c=n.add('ShaderNodeTexCoord').outputs['UV']
        b=n.add('ShaderNodeTexChecker',ins={'Vector':c,'Scale':6.,'Color1':srgb('#d9a35c'),'Color2':srgb('#b57a3a')}); return b.outputs[0]
    return toon('woven',f)
def kid(loc,turn):
    P=empty('Kid',loc,turn,.93); sk=skin('skin-kid','#d99a68','kid'); s2=skin('skin-kid-b','#d99a68'); hair=glossy('hair-dark','#4b2c37','#a9707f'); red=toon('red','#d8392d',shade=srgb('#8c5f8f')); w=WHITE()
    for s in(-1,1):
        leg(P,s,s2,shoe=toon('shoe-black','#3a3f52'),sock=w); tube('shorts',[(s*.07,0,.42),(s*.08,0,.25)],[.09,.095],red,P,n=5)
    lathe('hips',[(.25,.09,.045),(.4,.142,.112),(.45,.14,.11)],red,parent=P,cap=True)
    torso(P,w,[(.42,.146,.116),(.44,.148,.118),(.54,.138,.11),(.66,.14,.106),(.72,.128,.096),(.77,.09,.075),(.80,.052,.05)])
    lathe('belt',[(.415,.15,.12),(.445,.15,.12)],toon('belt','#3a3f52'),parent=P)
    for s in(-1,1): lock('coll',[(s*.01,-.075,.80),(s*.045,-.1,.785),(s*.07,-.105,.745)],.03,w,P)
    vs=[(0,-.112,.775),(.02,-.118,.755),(-.02,-.118,.755)]; tube('knot',[(0,-.1,.785),(0,-.112,.75)],[.022,.016],red,P,seg=8,n=3,flatten=.7,up=(0,-1,0)); tube('tie',[(0,-.112,.75),(0,-.125,.66),(0,-.128,.59),(0,-.127,.555)],[.013,.03,.034,.002],red,P,seg=8,flatten=.25,up=(0,-1,0))
    arm(P,(-.13,0,.735),(-.225,-.03,.62),(-.24,-.16,.70),s2,w,.7,d=(.1,-.6,.8),palm=(0,.8,.6))
    arm(P,(.13,0,.735),(.225,0,.61),(.235,-.08,.485),s2,w,.7,d=(0,-.4,-1))
    # school bag
    b=box('bag',(.24,.11,.27),(0,.165,.60),toon('bag-blue','#2e9bb5'),.045,parent=P); box('pocket',(.17,.05,.12),(0,.235,.54),toon('bag-yellow','#ffc53d'),.02,parent=P)
    for s in(-1,1): tube('strap',[(s*.08,.11,.71),(s*.085,0,.785),(s*.095,-.1,.70),(s*.12,-.09,.58),(s*.125,.06,.50)],.016,toon('bag-dark','#217f97'),P,flatten=.45,seg=8,n=18)
    tube('neck',[(0,0,.76),(0,0,.88)],.043,s2,P,n=2)
    H=headroot(P,(-2,0,-4)); head(H,sk); scalp(H,hair,out=1.03,front=.5,side=-.12,back=-.5)
    for a,b,wd,z in [(-46,-58,.042,.1),(-28,-34,.045,.25),(-8,-12,.048,.32),(12,10,.046,.28),(30,36,.045,.2),(48,60,.042,.06)]:
        lock('bang',[on_head(a*.8,.52,.97),on_head(a,.47,1.05),on_head(b,.42,1.13),on_head(b*1.05,z,1.09)],wd,hair,H)
    for s in(-1,1):
        for k in range(3): lock('sideb',[on_head(s*(82+k*22),.35,1.08),on_head(s*(86+k*22),0,1.12),on_head(s*(80+k*22),-.38-.07*k,1.1)],.04,hair,H)
    # cap, a little back on the head
    C=empty('cap',(0,.02,.092)); C.parent=H; C.rotation_euler=(radians(-10),0,0)
    lathe('capd',[(0,.257,.247),(.05,.257,.247),(.11,.235,.226),(.16,.185,.178),(.192,.105,.1),(.2,.0,.0)],red,parent=C,seg=48); lathe('capb',[(-.012,.26,.25),(.03,.262,.252)],toon('red-dark','#b52a24',shade=srgb('#8c5f8f')),parent=C,seg=48)
    vs=[];fs=[]
    for i in range(9):
        for j in range(21):
            a=-1.0+2.0*j/20; r=1+.0; k=i/8; ext=.135*k*cos(a*1.35); vs.append((sin(a)*(.255+ext*.55),-cos(a)*(.245+ext),.012-.05*k*k-.03*abs(sin(a))*k))
    for i in range(8):
        for j in range(20): a=i*21+j; fs.append((a,a+1,a+22,a+21))
    v=obj('visor',(vs,[],fs),red,parent=C); s=v.modifiers.new('t','SOLIDIFY'); s.thickness=.014
    ball('button',.017,(0,0,.202),w,C,seg=12); 
    box('badge',(.075,.01,.06),(0,-.245,.085),toon('gold','#f5c542'),.004,rot=(radians(18),0,0),parent=C)
    return P
def bapak(loc,turn):
    P=empty('Bapak',loc,turn,1.12); sk=skin('skin-bapak','#c98a5c','bapak'); s2=skin('skin-bapak-b','#c98a5c'); bat=tex('batik-bapak','batik.png',(1,1),shade=srgb('#8f80ad')); dk=toon('trousers','#4a4560'); grey=glossy('hair-grey','#8b8794','#c9c6cf')
    for s in(-1,1): leg(P,s,s2,shoe=toon('sandal','#6b3f2c'),trouser=dk,x=.08)
    lathe('shirt',[(.33,.178,.15),(.36,.18,.152),(.5,.168,.145),(.62,.155,.12),(.70,.148,.108),(.76,.11,.085),(.80,.055,.052)],bat,parent=P,seg=48,uv=(4,4))
    lathe('coll',[(.775,.092,.075),(.805,.1,.085),(.82,.066,.06)],toon('batik-dark','#7d3826'),parent=P)
    for z in(.70,.62,.54,.46): ball('btn',.011,(0,-.112-(.70-z)*.17,z),toon('gold','#f5c542'),P,seg=10)
    arm(P,(-.145,0,.735),(-.25,.0,.59),(-.2,-.13,.545),s2,bat,.82,r=(.07,.066,.06),d=(.5,-.6,-.1))
    arm(P,(.145,0,.735),(.25,.0,.60),(.24,-.03,.44),s2,bat,.82,r=(.07,.066,.06),d=(0,-.25,-1))
    tube('neck',[(0,0,.76),(0,0,.88)],.05,s2,P,n=2)
    H=headroot(P,(3,0,0)); head(H,sk); scalp(H,grey,out=1.035,front=.62,side=-.1,back=-.42)
    for o in H.children:      # flat under the peci, so nothing comes through its top
        if o.type=='MESH':
            for v in o.data.vertices: v.co.z=min(v.co.z,.18)
    lathe('peci',[(0,.238,.238),(.012,.243,.243),(.112,.226,.229),(.124,.216,.22),(.128,.17,.17),(.129,.0,.0)],toon('peci','#2c2a3e',shade=srgb('#7a72a8')),(0,.012,.078),parent=H,seg=48,rot=(radians(-6),0,0))
    return P
def nenek(loc,turn):
    P=empty('Nenek',loc,turn,.98); sk=skin('skin-nenek','#e0a679','nenek'); s2=skin('skin-nenek-b','#e0a679'); pur=toon('kebaya','#9a55c4'); bat=tex('batik-nenek','batik.png',(1,1),shade=srgb('#9a84b4')); g=glossy('hair-white','#e4e0e6','#ffffff')
    for s in(-1,1): ball('shoe',(.05,.08,.035),(s*.07,-.05,.035),toon('sandal','#6b3f2c'),P)
    lathe('sarong',[(.06,.165,.14),(.2,.168,.142),(.36,.165,.135),(.44,.15,.12)],bat,parent=P,seg=48,uv=(4,4))
    lathe('kebaya',[(.36,.190,.162),(.38,.188,.160),(.47,.155,.127)],sew('sew-nenek','#9a55c4'),parent=P,seg=30,uv=(6,1/.11,.36))
    lathe('kebaya',[(.47,.155,.127),(.56,.142,.114),(.68,.142,.106),(.76,.105,.08),(.8,.052,.05)],pur,parent=P,seg=48)
    lathe('hemk',[(.350,.194,.166),(.366,.194,.166)],toon('gold','#f5c542'),parent=P,seg=48)
    for s in(-1,1): tube('v',[(s*.05,-.07,.80),(s*.035,-.112,.73),(0,-.122,.62)],[.02,.016,.008],toon('cream','#fff1cf'),P,flatten=.35,up=(0,-1,0),seg=8)
    for z in(.57,.52,.47): ball('btn',.0095,(0,-.13-(.57-z)*.06,z),toon('gold','#f5c542'),P,seg=10)
    arm(P,(-.135,0,.73),(-.235,-.04,.60),(-.13,-.16,.555),s2,pur,1.,d=(1,-.5,0),wide=.05); arm(P,(.135,0,.73),(.235,-.04,.60),(.13,-.165,.56),s2,pur,1.,d=(-1,-.5,0),wide=.05)
    H=headroot(P,(5,0,0)); head(H,sk); scalp(H,g,front=.7,side=-.22,back=-.5)
    for s in(-1,1):
        for k in range(4): lock('front',[on_head(s*4,.93-.0*k,1.06),on_head(s*(24+k*9),.72-.1*k,1.12),on_head(s*(50+k*8),.42-.17*k,1.12),on_head(s*(78+k*7),.05-.17*k,1.08)],.05,g,H)
    ball('bun',(.105,.1,.095),(0,.07,.275),g,H); lathe('bunring',[(-.01,.075,.072),(.012,.08,.077),(.03,.07,.067)],toon('purple-d','#7a3aa6'),(0,.055,.205),parent=H)
    tube('stick',[(-.13,.06,.31),(.13,.08,.27)],.008,toon('gold','#f5c542'),H,seg=8,n=1); ball('sb',.018,(-.135,.06,.311),red_(),H,seg=12)
    gm=toon('glasses','#2d6f7d')
    for s in(-1,1):
        c=[]; 
        for i in range(24):
            a=2*pi*i/24; x=s*.079+cos(a)*.062; z=.004+sin(a)*.06; c.append((x,-.236+abs(x)**2*1.9,z))
        tube('gl',c+[c[0]],.0065,gm,H,seg=8,n=48); tube('gs',[(s*.14,-.198,.012),(s*.215,-.1,.02),(s*.236,.0,.0)],.0055,gm,H,seg=6)
    tube('br',[(-.018,-.238,.012),(0,-.243,.02),(.018,-.238,.012)],.006,gm,H,seg=6,n=6)
    return P
def red_(): return toon('red','#d8392d',shade=srgb('#8c5f8f'))

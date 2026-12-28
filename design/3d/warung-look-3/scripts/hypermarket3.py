# The hypermarket of World 5: a high hall with long aisles, the glass doors to the city, the awning over the
# counter, and the parts that the game draws only sometimes. Run scene3.py, market3.py, minimarket3.py (its
# block, quads, note and table places are used here) and hypermarketgoods.py (the fan and the rice cooker) first.
# hypermarketexport.py writes the model. World coordinates: x right, y away from the camera, z up.
# Run by itself, this file draws scripts/tex/hyper-*.png. From this folder's parent:
#   $B -b --factory-startup -P scripts/hypermarket3.py
import bpy,os,sys,random
from math import sin,cos,pi,radians

if '-P' in sys.argv and os.path.basename(sys.argv[sys.argv.index('-P')+1])=='hypermarket3.py':
    HERE=os.path.dirname(os.path.abspath(__file__))+'/'
    bpy.ops.wm.read_homefile(use_empty=True)
    exec(open(HERE+'kit3.py').read())
    src=open(HERE+'minimarketgoods.py').read(); exec(src[src.index('s=bpy.context.scene'):src.index('def money')])
    def board(text,back,edge,ink,size):
        def draw(w,h):
            poly('b',[(0,0),(w,0),(w,h),(0,h)],0,edge); poly('r',rrect(20,20,w-20,h-20,36),-.01,back); poly('i',rrect(34,34,w-34,h-34,24),-.02,edge); poly('j',rrect(44,44,w-44,h-44,16),-.03,back)
            words(text,w/2,h/2,size,ink,-.04,.035)
        return draw
    texture('hyper-buka',512,320,board('Baru\nbuka!','#fff3dc','#ee7a1d','#a8231c',124))
    texture('hyper-obral',512,320,board('Obral\nmalam!','#ffd84a','#c2302a','#8f1f1a',118))
    def half(w,h):
        poly('b',[(0,0),(w,0),(w,h),(0,h)],0,'#ffd84a'); words('½',w/2,h/2,190,'#c2302a',-.01,.035)
    def star(w,h):
        poly('b',[(0,0),(w,0),(w,h),(0,h)],0,'#ffd84a'); poly('s',[(w/2+sin(pi*i/5)*(80 if i%2==0 else 34),h/2+6-cos(pi*i/5)*(80 if i%2==0 else 34)) for i in range(10)],-.01,'#c2302a')
    texture('hyper-half',256,192,half); texture('hyper-star',256,192,star)
    sys.exit(0)

ORANGE='#f0801f'; HCREAM='#fff1d8'
DOOR=(-4.25,-1.3,2.3); WALL_Y=5.8   # the glass doors in the entrance wall: x from, x to, height
FAR_Y=10.8; TOP=7.0                 # the last wall of the hall
LAMP_AT=(-.9,5.5,1.42)             # the standing lamp by the doors, which glows in the evening
SHOP_AT=(-.9,.2,1.25)
SIGN_AT=(-.66,3.0,1.2)       # between the customer and Nenek: a face would cover it beside Tala once it hangs lower
BULB_Z=2.21; BULB_Y=.56; BULB_SAG=.11
PALE=['#f8c9c2','#c9ddf4','#fce5a4','#cdead0','#e0d0f0','#fbd5ae']

def hm(name,c,ao=.2,**k):
    k.setdefault('shade',srgb('#c7a59a')); return toon('hm-'+name,c,ao=ao,rim=.06,**k)
def CREAMM(): return hm('cream','#f8ead0')
def WOODM(): return hm('shelf','#efd39c')
def ORANGEM(): return hm('orange',ORANGE,gloss=.2)
def disc(mat,c,u,r,par=None,n=8,ry=None):
    "a flat round shape on the front that the map `c(u,z,d)` describes"
    quads(mat,[[c(u[0]+cos(2*pi*i/n)*r,u[1]+sin(2*pi*i/n)*(ry or r),u[2]) for i in range(n)]],par)
def face_to(x,y,way):
    "the map of a front at (x,y): along it, up, and out towards who sees it. way: '-y', '-x' or '+x'"
    ux,uy,nx,ny={'-y':(1,0,0,-1),'-x':(0,-1,-1,0),'+x':(0,1,1,0)}[way]
    return lambda u,z,d=0.: (x+ux*u+nx*d,y+uy*u+ny*d,z)
def goods(R,c,u0,u1,z,hmax,skip=None):
    "a shelf of pale goods as the 2D drawing has them: heaps of three, boxes with a band, tubs with a dot"
    white=hm('label','#fdf8ee'); u=u0+.04
    while u<u1-.2:
        col=R.choice(PALE); m=hm('pk'+col,col); kind=R.choice(('heap','heap','box','box','tub','flat')); w={'heap':.34,'box':.30,'tub':.26,'flat':.34}[kind]
        if u+w>u1: break
        if skip and skip(c(u+w/2,z,0)): u+=w+.06; continue
        h=hmax*R.uniform(.72,.92)
        def rect(mat,a,b,lo,hi,d=0.): quads(mat,[[c(a,z+lo,d),c(b,z+lo,d),c(b,z+hi,d),c(a,z+hi,d)]])
        if kind=='heap':
            r=min(.09,h*.3)
            for du,dz,d in((r,r,.01),(w-r,r,.01),(w/2,r*2.5,0.)): disc(m,c,(u+du,z+dz,d),r)
        elif kind=='box':
            for a in(u,u+w/2+.01): rect(m,a,a+w/2-.02,0,h); rect(white,a,a+w/2-.02,h*.38,h*.62,.006)
        elif kind=='tub':
            quads(m,[[c(u+.03,z,0),c(u+w-.03,z,0),c(u+w,z+h,0),c(u,z+h,0)]]); disc(white,c,(u+w/2,z+h*.55,.008),min(.06,h*.22),n=6)
        else:
            k=min(.1,h*.32)
            for i in range(2+R.randint(0,1)):
                if i*(k+.02)+k<hmax: rect(m,u+.01*i,u+w-.01*i,i*(k+.02),i*(k+.02)+k)
        u+=w+.06
def tag(x,y,z,kind='half',turn=0,w=.34):
    "a yellow sale sign on a shelf"
    into('Signs'); picture('p','hyper-'+kind,None,w,w*.75,(x,y,z),(0,0,radians(turn)))
def shelves(c,length,levels,h,depth,R,posts,skip=None,back=True,low=.12):
    "a run of shelves behind the front `c`: uprights, boards with a pale edge, goods"
    w=WOODM(); step=(h-low)/levels
    def slab(mat,a,b,lo,hi,d0,d1):
        "a board from a to b along the front, from d0 behind it to d1 before it"
        p,q=c(a,lo,d0),c(b,hi,d1); block(*(f(i,j) for i,j in zip(p,q) for f in(min,max)),mat,.006,name='p')
    for u in posts: slab(w,u,u+.06,0,h,-depth,.01)
    if back: quads(hm('back','#f8e6c2',ao=.1),[[c(0,0,-depth+.02),c(length,0,-depth+.02),c(length,h,-depth+.02),c(0,h,-depth+.02)]])
    for i in range(levels):
        z=low+step*i
        quads(hm('edge','#e8b877'),[[c(0,z-.06,.012),c(length,z-.06,.012),c(length,z,.012),c(0,z,.012)]])
        quads(w,[[c(0,z,.012),c(length,z,.012),c(length,z,-depth),c(0,z,-depth)]])
        goods(R,lambda u,zz,d=0.: c(u,zz,d-.07),.06,length-.06,z,step-.1,skip)
    quads(ORANGEM(),[[c(-.02,h,.02),c(length+.02,h,.02),c(length+.02,h+.09,.02),c(-.02,h+.09,.02)]])
# ---- floor ----
def tile_floor(area=(-12,12,-5.5,18),more=None):
    "more: the finer paint of grounds.py"
    into('Ground'); x0,x1,y0,y1=area
    def f(n):
        p=n.add('ShaderNodeNewGeometry').outputs['Position']
        b=n.add('ShaderNodeTexBrick',offset=0.,ins={'Vector':p,'Color1':(0,0,0,1),'Color2':(1,1,1,1),'Mortar':(.5,.5,.5,1),'Scale':1.,'Mortar Size':.014,'Mortar Smooth':.2,'Brick Width':.9,'Row Height':.9})
        t=n.add('ShaderNodeRGBToBW',ins={'Color':b.outputs[0]}).outputs[0]; c=n.mix(n.smooth(t,.1,.9),srgb('#f2e7d4'),srgb('#e9dcc6'))
        m=n.add('ShaderNodeTexNoise',ins={'Vector':p,'Scale':1.8,'Detail':3.}).outputs[0]; c=n.mix(n.math('MULTIPLY',n.smooth(m,.45,.75),.35),c,srgb('#f7f0e2'))
        # the lines fade out before the far picture of the ground, which is too coarse for them
        y=n.add('ShaderNodeSeparateXYZ',ins={0:p}).outputs[1]; fade=n.math('SUBTRACT',1.,n.math('MULTIPLY',n.smooth(y,2.4,3.8),.85)); k=n.math('MULTIPLY',b.outputs[1],fade)
        if more: c=more(n,p,b,c,fade)
        return n.mix(k,c,srgb('#d3bfa2'))
    obj('ground',([(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0)],[],[(0,1,2,3)]),toon('ground-fine' if more else 'ground',f,shade=srgb('#d0b2b4'),rim=0,ao=.6,soft=(.05,.35)))
# ---- the counter and the work table: the places and heights of the minimarket ----
def counter():
    into('Stall'); w=hm('counter','#f7bd42',ao=.35); lt=hm('counter-top','#ffd569',ao=.35); o=ORANGEM(); W=2.9
    block(-W/2-.08,W/2+.08,-.335,.31,CT-.055,CT,lt,.018)
    block(-W/2-.1,W/2+.1,-.36,-.325,CT-.085,CT-.012,o,.012)
    for x in(-W/2-.085,W/2+.015): block(x,x+.07,-.34,.315,CT-.06,CT+.008,o,.008)
    block(-W/2-.015,W/2+.015,.27,.315,CT-.01,CT+.022,o,.006)
    block(-W/2+.025,W/2-.025,-.25,.25,.06,CT-.05,w,.02); block(-W/2-.02,W/2+.02,-.27,.27,0,.08,o,.012)
    block(-W/2+.02,W/2-.02,-.262,-.245,.30,.40,o,.004); block(-W/2+.02,W/2-.02,-.262,-.245,.245,.275,lt,.004)
def work_table():
    into('Table'); top=hm('table','#fac24a',shade=srgb('#c98f6a'))
    block(-9,8,-6.6,TABLE_Y-.08,0,TABLE_Z-.02,top,.01)
    block(-9,8,TABLE_Y-.1,TABLE_Y,TABLE_Z-.09,TABLE_Z,ORANGEM(),.02)
    z=TABLE_Z-.018
    quads(hm('table-light','#ffd978'),[[(-9,TABLE_Y-.19,z),(8,TABLE_Y-.19,z),(8,TABLE_Y-.14,z),(-9,TABLE_Y-.14,z)]])
    # the joints of the boards, running away from the child
    quads(hm('table-line','#e5a232'),[[(x*1.35-.015,-6.6,z),(x*1.35+.015,-6.6,z),(x+.012,TABLE_Y-.2,z),(x-.012,TABLE_Y-.2,z)] for x in(-4.4,-3.3,-2.2,-1.1,0,1.1,2.2)])
# ---- the entrance with its doors, the hall behind it ----
def entrance():
    into('Room'); wall=CREAMM(); a,b,h=DOOR; y=WALL_Y; o=ORANGEM()
    for x0,x1 in((a-.45,a),(b,b+.45)): block(x0,x1,y,y+.14,0,h,wall,.006); block(x0,x1,y-.015,y,0,.14,o,.003)
    block(a-.45,b+.45,y,y+.14,h,2.82,wall,.006); quads(o,[panel(a-.45,b+.45,2.58,2.7,y-.004)])
def doors():
    into('Doors'); a,b,h=DOOR; y=WALL_Y; fr=hm('frame','#b4bfc6',gloss=.5); m=(a+b)/2
    for x in(a-.05,m-.06,m+.01,b): block(x,x+.05,y-.06,y+.08,0,h,fr,.008)
    for x in((a+m)/2,(m+b)/2): block(x-.015,x+.015,y-.03,y+.03,0,h,fr,.004)
    block(a-.05,b+.05,y-.06,y+.08,h-.02,h+.09,fr,.01); block(a,b,y-.05,y+.05,0,.08,fr,.006)
    for x in(m-.17,m+.13): tube('p',[(x,y-.1,.62),(x,y-.1,1.04)],.022,ORANGEM(),seg=6,n=1)
    g=lit('hm-glint','#ffffff')
    for x0 in(a+.14,m+.2): quads(g,[[(x0+dx,y-.035,1.0),(x0+dx+w,y-.035,1.0),(x0+dx+.4+w,y-.035,1.9),(x0+dx+.4,y-.035,1.9)] for dx,w in((0,.05),(.1,.022))])
    box('mat',(2.6,.6,.012),((a+b)/2,5.28,.006),ORANGEM(),.004); box('mat',(2.36,.44,.014),((a+b)/2,5.28,.007),CREAMM(),.004)
def hall():
    "the far wall of tall shelves, the aisles that lead to it, and the beams high above"
    R=random.Random(3); wall=hm('wall','#fbebcb',ao=.15)
    into('Room'); block(-12,11,FAR_Y+.45,FAR_Y+.55,0,TOP,wall,.004)
    into('Shelves'); behind=lambda p:DOOR[0]-.2<p[0]<DOOR[1]+.2 and p[2]<1.7
    x=-10.4
    for i in range(7):
        shelves(face_to(x,FAR_Y,'-y'),2.75,5,3.5,.4,R,(0,2.69),behind)
        if i%2==0: tag(x+1.4,FAR_Y-.09,1.55,'star' if i%4 else 'half',w=.6)
        x+=2.85
    # the aisles: gondolas that run into the depth, with a sale sign on the end of each
    for i,(x,y0) in enumerate(((-7.3,5.5),(-5.5,5.25),(-.1,5.4),(1.55,4.9),(3.2,4.1))):
        y1=9.7; wd=.56
        for way in(('+x',) if x<-3 else ('-x',)):
            c=face_to(x+wd/2 if way=='+x' else x-wd/2,y0 if way=='+x' else y1,way)
            shelves(c,y1-y0,3,1.34,wd/2,R,(0,(y1-y0)/2,y1-y0-.06),back=True)
        into('Shelves')
        block(x-wd/2-.02,x+wd/2+.02,y0-.02,y0+.04,0,1.34,CREAMM(),.008,name='p')
        block(x-wd/2-.02,x+wd/2+.02,y0-.02,y1,1.34,1.41,ORANGEM(),.008,name='p')
        e=face_to(x-wd/2,y0-.03,'-y')
        for z in(.14,.56): goods(R,e,0,wd,z,.34); quads(hm('edge','#e8b877'),[[e(0,z-.05),e(wd,z-.05),e(wd,z),e(0,z)]])
        tag(x,y0-.05,1.14,'half' if i%2==0 else 'star',w=.4)
    # posts, beams and rafters
    into('Beams'); beam=hm('beam','#e2a862')
    for x in(-10.2,-6.4,-4.75,-.8,.75,4.0):
        for y in((5.98,) if x in(-4.75,-.8) else (8.4,)):
            block(x-.09,x+.09,y,y+.18,0,3.15,beam,.012); block(x-.12,x+.12,y-.03,y+.21,0,.22,ORANGEM(),.008)
    for y in(6.0,8.4): block(-11,9,y,y+.14,2.98,3.2,beam,.012)
    for y in(7.2,9.6): block(-11,9,y,y+.12,3.5,3.68,beam,.012)
    for x in(-6.4,-4.75,-2.8,-.8,.75,4.0): block(x-.06,x+.06,6.0,FAR_Y+.4,3.2,3.34,beam,.008)
    # high windows and more beams on the last wall, for a tall screen
    into('Room')
    for x in(-8.4,-5.6,-2.8,0.,2.8,5.6): quads(lit('hm-window','#d4effa'),[panel(x-1.,x+1.,3.95,4.9,FAR_Y+.44)])
    into('Beams')
    for z in(5.1,6.0): block(-12,11,FAR_Y+.3,FAR_Y+.45,z,z+.2,beam,.012)
    for x in(-9.8,-7.0,-4.2,-1.4,1.4,4.2,7.0): block(x-.09,x+.09,FAR_Y+.33,FAR_Y+.45,3.6,TOP,beam,.012)
    # the right side: tall shelves that face the room
    into('Shelves'); shelves(face_to(4.9,4.4,'-x'),3.9,5,2.9,.45,R,(0,1.3,2.6,3.84))
    for u in(.9,2.9): tag(4.86,4.4-u,1.45,'half' if u<2 else 'star',turn=-90,w=.45)
# ---- the awning over the counter, and what stands about ----
def hm_awning():
    into('Awning'); awning(-6.2,5.2,.55,2.42,.82,2.53,36,ORANGE,HCREAM,flap=.07,sag=.02,m=2,ns=2)
    tube('p',[(-6.2,.55,2.43),(5.2,.55,2.43)],.02,ORANGEM(),seg=6,n=1)
    for x in(-6.2,5.16): block(x-.04,x+.04,.78,.86,0,2.55,ORANGEM(),.008); block(x-.09,x+.09,.73,.91,0,.06,hm('beam','#e2a862'),.006)
def balloons(x,y,z,foot=0.,seed=1,s=1.):
    into('Balloons'); R=random.Random(seed); cols=['#f7988c','#8fbdf0','#ffd65a','#98d9ab','#c3a4ee']; R.shuffle(cols); string=hm('string','#b08a80')
    for i,(dx,dz) in enumerate(((-.17,0),(.17,.04),(0,.27),(.02,-.2))):
        p=(x+dx*s,y+(.06 if i>1 else 0),z+dz*s)
        ball('p',(.15*s,.14*s,.185*s),p,hm('balloon'+cols[i],cols[i],gloss=.8),seg=10)
        tube('p',[(x,y,foot),(p[0],p[1],p[2]-.17*s)],.006,string,seg=3,n=1,cap=False)
def lamp():
    into('Lamps'); x,y,z=LAMP_AT; m=hm('frame','#b4bfc6',gloss=.5)
    tube('p',[(x,y,0),(x,y,z-.1)],.028,m,seg=8,n=1); lathe('p',[(0,.17,.17),(.06,.12,.12),(.09,.03,.03)],m,(x,y,0),seg=10,cap=True)
    ball('p',.13,(x,y,z),toon('hm-lamp','#fff3bd',shade=srgb('#f4e2c8'),rim=.4,ao=0),seg=14)
    lathe('p',[(.11,.17,.17),(.24,.05,.05)],ORANGEM(),(x,y,z),seg=12,cap=True)
def display():
    "boxes of sale goods on a low pallet, out of every way"
    into('Props'); R=random.Random(12); block(2.0,3.5,1.5,2.3,0,.12,hm('beam','#e2a862'),.01)
    for x,y,z,w,h in((2.08,1.6,.12,.42,.3),(2.54,1.62,.12,.42,.3),(3.0,1.58,.12,.42,.3),(2.3,1.64,.42,.42,.28),(2.76,1.66,.42,.42,.28)):
        col=R.choice(PALE); block(x,x+w,y,y+.55,z,z+h-.01,hm('pk'+col,col),.02); quads(hm('label','#fdf8ee'),[panel(x+.08,x+w-.08,z+.08,z+h-.1,y-.004)])
    block(2.98,3.02,1.52,1.56,.12,.87,hm('beam','#e2a862'),.004); tag(3.0,1.5,.97,'half',w=.4)      # before the boxes and clear of them, under the shadow of the awning
def room():
    tile_floor(); counter(); work_table(); entrance(); doors(); hall(); hm_awning(); lamp(); display()
    balloons(-4.55,5.5,1.05,seed=1); balloons(.3,5.1,1.12,seed=2,s=.9); balloons(1.55,4.75,1.72,foot=1.38,seed=3,s=.85); balloons(-5.5,5.1,1.7,foot=1.38,seed=4,s=.85)
    balloons(4.45,3.8,1.6,seed=5)
# ---- the parts that the game draws only sometimes ----
def shutter():
    "the rolling door with an orange edge, down. The game slides it from above"
    e=part('shutter'); a,b,h=DOOR; y=WALL_Y-.17; n=13; s=(h+.02)/n
    m=[hm('shut','#d3d6da',gloss=.35,shade=srgb('#a9a6b8')),hm('shut-d','#babfc6',gloss=.35,shade=srgb('#9c98ac'))]
    for i in range(n): block(a-.1,b+.1,y+(.012 if i%2 else 0),y+.05,i*s,(i+1)*s-.008,m[i%2],.014,e)
    block(a-.14,b+.14,y-.02,y+.05,0,.2,ORANGEM(),.015,e); block((a+b)/2-.18,(a+b)/2+.18,y-.05,y-.015,.07,.13,hm('frame','#b4bfc6',gloss=.5),.012,e)
    block(a-.14,b+.14,y-.02,y+.06,h,h+.14,hm('shut-d','#babfc6'),.012,e)
def city_view(name,time):
    "what is seen through the doors, as flat cards. All have colors of their own, without sun or shade"
    e=part(name); Y=6.42; a,b,h=DOOR; X0,X1=a-.45,b+.4
    def card(c,pts,d=0): quads(lit('hv-'+c,c),[[(x,Y-d,z) for x,z in pts]],e)
    def rect(c,x0,x1,z0,z1,d=0): card(c,[(x0,z0),(x1,z0),(x1,z1),(x0,z1)],d)
    def circle(c,x,z,r,d=0,n=14): card(c,[(x+cos(2*pi*i/n)*r,z+sin(2*pi*i/n)*r) for i in range(n)],d)
    sky={'day':('#e3f6fb','#cdeefa','#b8e4f7','#a4d8f3'),'eve':('#ffd29a','#fbab86','#d98aa2','#9d73ab'),'night':('#2c3a78','#232f66','#1b2556','#141c47')}[time]
    for c,z0,z1 in zip(sky,(0,.95,1.4,1.85),(.95,1.4,1.85,2.6)): rect(c,X0,X1,z0,z1)
    if time=='day':
        for x,z in((-3.75,.96),(-2.05,1.8)):
            for dx,dz,r in((-.16,0,.11),(0,.05,.16),(.17,0,.11)): circle('#ffffff',x+dx,z+dz,r,.01)
    elif time=='eve': circle('#ffe28c',-2.2,.82,.26,.01,20)
    else:
        circle('#fff1b8',-2.18,.87,.15,.01,20); circle(sky[0],-2.1,.91,.125,.02,20)
        R=random.Random(7)
        for i in range(34):
            x=R.uniform(a,b); z=R.uniform(.62,2.1); r=R.choice((.014,.018,.028))
            card('#fdf6d0',[(x-r,z),(x,z-r),(x+r,z),(x,z+r)],.015)
    walls={'day':('#f4d9c2','#cfe4df','#f6e4bd','#dcd3ee','#f5cfd2','#cbdcf2'),'eve':('#96688e','#7d5a89','#a5708a','#6c5183','#8d6390','#75598c'),'night':('#37407a','#2a3268','#414a86','#30396f','#3a447e','#2e376d')}[time]
    glass={'day':'#f7fbfc','eve':'#ffdc7a','night':'#ffd45c'}[time]; R=random.Random(5)
    for i,(x,w,top) in enumerate(((-4.92,.55,1.2),(-4.32,.42,.7),(-3.86,.5,.95),(-3.3,.62,.6),(-2.62,.46,.66),(-2.12,.55,.5),(-1.52,.45,1.12),(-1.02,.4,.8))):
        wall=walls[i%6]; rect(wall,x,x+w,.2,top,.03+.001*i); rect(wall,x+w*.3,x+w*.7,top,top+.09,.03+.001*i)
        z=.34
        while z<top-.12:
            for k in range(3):
                if time=='day' or R.random()<.55: u=x+.06+k*(w-.12)/3; rect(glass,u,u+(w-.12)/3-.05,z,z+.09,.05)
            z+=.2
    tree={'day':('#b4dca4','#c8e8b4'),'eve':('#5d5a80','#6d688e'),'night':('#1e3a55','#26465f')}[time]
    for x in(-4.6,-3.45,-2.35,-1.25):
        rect({'day':'#c9ab92','eve':'#5a3f5e','night':'#191f42'}[time],x-.028,x+.028,.2,.45,.06); circle(tree[0],x,.52,.17,.07); circle(tree[1],x-.05,.57,.09,.08)
    rect({'day':'#f3ead9','eve':'#8a7095','night':'#414a80'}[time],X0,X1,0,.24,.09)
    road={'day':'#cfd0da','eve':'#5d4a70','night':'#252d5c'}[time]; rect(road,X0,X1,.05,.16,.1)
    for x in(-4.8,-4.1,-3.4,-2.7,-2.0,-1.3): rect({'day':'#ffffff','eve':'#d9b888','night':'#8f98c8'}[time],x,x+.3,.09,.115,.11)
def bulb_points():
    xs=[-6.1,-4.9,-3.7,-2.5,-1.3,-.1,1.1,2.3,3.5,4.7]
    for x0,x1 in zip(xs,xs[1:]): yield [(x0+(x1-x0)*t,BULB_Y-.07,BULB_Z-BULB_SAG*sin(pi*t)) for t in(0,.25,.5,.75,1)]
def bulbs():
    "colored bulbs on a string under the awning, for the night"
    e=part('bulbs'); wire=lit('hb-wire','#4a3f6a'); cols=['#ffd23c','#ff5a4a','#4fd0ff','#7be06a','#ff7ad0']; i=0
    for pts in bulb_points():
        tube('p',pts,.008,wire,e,seg=3,n=4,cap=False)
        for p in pts[1:4]:
            c=cols[i%5]; i+=1; ball('p',(.042,.042,.056),(p[0],p[1],p[2]-.055),lit('hb'+c,c),e,seg=6)
def sign(name,file,edge):
    "a hanging sign. Both hang at the same place, one at a time"
    e=part(name); x,y,z=SIGN_AT; b=empty('sg',(x,y,z)); b.parent=e; b.rotation_euler=(radians(-12),0,0)
    box('board',(1.4,.06,.88),(0,.035,0),hm('sign'+edge,edge),.03,parent=b); picture('name',file,b,1.32,.8,(0,-.001,0))
    for dx in(-.52,.52): tube('p',[(x+dx,y+.05,z+.43),(x+dx,y+.05,3.2)],.01,hm('string','#b08a80'),e,seg=4,n=1)
def big(name,make,solid):
    "a big item on its own, its foot at the origin. Its solid parts get the line of the game"
    into('Goods'); made=make((0,0,0))
    for o in made[1:]:
        if o.name.split('.')[0] in solid: outline(o,.0032)
        o.name='p'     # light.py leaves these as they are
def parts(spot=lambda i:(-3.2+.6*i,-3.8,.06)):
    "every part, under the names of its empties"
    note(50,spot(0)); note(100,spot(1))
    shutter(); city_view('view-day','day'); city_view('view-eve','eve'); city_view('view-night','night'); bulbs()
    sign('buka','hyper-buka',ORANGE); sign('obral','hyper-obral','#c2302a')
    big('kipas',kipas3,('foot','neck','motor','ring','hub')); big('penanak',penanak3,('body','lid','handle','ear'))
def hypermarket():
    room(); parts()
# name in the game: start of the name of its empty
PARTS=dict(Uang50='uang50',Uang100='uang100',Shutter='shutter',View_Day='view-day',View_Evening='view-eve',View_Night='view-night',Bulbs='bulbs',Buka='buka',Obral='obral',Kipas='kipas',Penanak='penanak')

# The sharp floor of each world and of each city of World 6, each in two sizes and with more paint than the picture inside its model:
# the game puts it in place of that one. It saves no .blend. It needs ffmpeg. From this folder's parent, World 1
# from the light scene, and a later place (market, bakery, minimarket, hypermarket,
# bandung, yogya, bali, jakarta) as its export builds it:
#   PYTHONHASHSEED=0 $B -b --factory-startup ../warung-look-3-light.blend -P scripts/grounds.py -- ../../../apps/web/src/world/ground
#   PYTHONHASHSEED=0 $B -b --factory-startup -P scripts/grounds.py -- ../../../apps/web/src/world/ground market
# The pictures that the export of a place needs must be drawn first, as for that export.
import bpy,math,os,sys,subprocess,textwrap
import numpy as np
from mathutils.bvhtree import BVHTree
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; OUT=os.path.abspath(sys.argv[sys.argv.index('--')+1])+'/'; os.makedirs(OUT,exist_ok=True)
PLACE=(sys.argv[sys.argv.index('--')+2:]+['village'])[0]
if PLACE=='village':
    # the light scene, because the soft dark of the corners is the one export3.py paints
    assert os.path.basename(bpy.data.filepath)=='warung-look-3-light.blend','open warung-look-3-light.blend first'
    exec(open(HERE+"village3.py").read()); OWN=None
else:
    # the scene as the export of the place builds it, up to where that one writes the model
    file=PLACE
    # a city of World 6 has no export script of its own: they share one, which takes the city as its word
    if not os.path.exists(HERE+file+'export.py'): file='branch'; sys.argv=sys.argv[:sys.argv.index('--')]+['--',PLACE,'']
    src=open(HERE+file+'export.py').read(); exec(src[:src.index("exec(open(HERE+'export3.py')")])
C=bpy.data.objects; s=bpy.context.scene; s.frame_set(1)
def take(file,a,b):
    "the lines of another script from `a` up to `b`"
    src=open(HERE+file).read(); i=src.rindex('\n',0,src.index(a))+1; return textwrap.dedent(src[i:src.index(b,i)])
exec(take('light.py','NEAR=','KEEP=')); exec(take('light.py','def ground_picture','def ground():'))
exec(take('mapkit.py','def webp','def map_files'))
for a,b in(('def hexc','# ---- the pictures'),('def pixels','def noise2'),('L=512;','TMP='),('dg=bpy.context','W,K=C[')): exec(take('export3.py',a,b))
# ---- more to see up close, on the same stones, tiles and colors ----
def tools(n,p):
    "the small brushes, at the places `p`"
    noise=lambda v,scale,detail=2.: n.add('ShaderNodeTexNoise',ins={'Vector':v,'Scale':scale,'Detail':detail}).outputs[0]
    move=lambda v,by: n.add('ShaderNodeVectorMath',operation='ADD',ins={0:v,1:by}).outputs[0]
    mul=lambda a,b: n.math('MULTIPLY',a,b)
    less=lambda a,b: mul(a,n.math('SUBTRACT',1.,b))
    # none of it at the edge of the area, where the far picture goes on without it
    x0,x1,y0,y1=NEAR; at=n.add('ShaderNodeSeparateXYZ',ins={0:p}).outputs
    side=lambda axis,lo,hi: n.math('MINIMUM',n.math('SUBTRACT',at[axis],lo),n.math('SUBTRACT',hi,at[axis]))
    inside=n.smooth(n.math('MINIMUM',side(0,x0,x1),side(1,y0,y1)),0.,.8)
    lay=lambda c,mask,colour,k: n.mix(mul(mask,mul(inside,k)),c,colour if not isinstance(colour,str) else srgb(colour))
    def dots(v,scale,size,share):
        "small round things, in `share` of the cells, with a number of its own for each"
        t=n.add('ShaderNodeTexVoronoi',voronoi_dimensions='2D',ins={'Vector':v,'Scale':scale}); rnd=n.add('ShaderNodeSeparateColor',ins={0:t.outputs['Color']}).outputs
        return mul(n.smooth(t.outputs['Distance'],size*1.2,size*.8),n.math('GREATER_THAN',rnd[0],1-share)),rnd[1]
    def bent(v,scale,by):
        "a place pushed about by noise, so that nothing is a neat line or circle"
        push=n.add('ShaderNodeVectorMath',operation='SCALE',ins={0:n.add('ShaderNodeTexNoise',ins={'Vector':v,'Scale':scale,'Detail':3.}).outputs[1]}); push.inputs[3].default_value=by
        return move(v,push.outputs[0])
    return noise,move,mul,less,inside,lay,dots,bent
def joints(n,w,h,shift=0.):
    "how far a place is from the nearest joint of tiles of w by h, laid as ShaderNodeTexBrick lays them"
    def edge(v):
        at=n.add('ShaderNodeSeparateXYZ',ins={0:v}).outputs
        even=n.math('SUBTRACT',1.,n.math('FLOORED_MODULO',n.math('FLOOR',n.math('DIVIDE',at[1],h)),2.))
        def side(a,size): f=n.math('FLOORED_MODULO',a,size); return n.math('MINIMUM',f,n.math('SUBTRACT',size,f))
        return n.math('MINIMUM',side(n.math('ADD',at[0],n.math('MULTIPLY',even,w*shift)),w),side(at[1],h))
    return edge
def fine_stones(n,p,sq,edge,e,st):
    "grain, a few pits, small cracks with a light lip, chips off their edges, a light upper side and a dark lower one"
    noise,move,mul,less,inside,lay,dots,bent=tools(n,p)
    grain=noise(p,48.,2.); st=lay(st,n.smooth(grain,.58,.7),'#937f8c',.45); st=lay(st,n.smooth(grain,.42,.3),'#fff3e0',.4)
    pit,_=dots(bent(p,30.,.03),15.,.14,.12); st=lay(st,pit,'#8f7b80',.55)
    split=bent(p,7.,.16)
    def cracks(v):
        line=n.add('ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE',voronoi_dimensions='2D',ins={'Vector':v,'Scale':2.9}).outputs[0]
        return mul(mul(n.smooth(line,.019,.007),n.smooth(noise(v,2.3,1.),.52,.6)),n.smooth(e,.04,.09))
    crack=cracks(split); st=lay(st,crack,'#7f6a5c',.8); st=lay(st,less(cracks(move(split,(0,.011,0))),crack),'#fff5e2',.65)
    rim=n.smooth(e,.14,.065)
    for by,colour,k in((.035,'#fff6e6',.55),(-.035,'#877080',.6)):
        # nearer to an edge a little further that way: that edge is on that side
        st=lay(st,mul(n.smooth(n.math('SUBTRACT',e,edge(move(sq,(0,by*1.25,0)))),.004,.045),rim),colour,k)
    return st,n.math('SUBTRACT',e,mul(mul(inside,.05),n.smooth(noise(p,12.,2.),.6,.7)))
def fine_sand(n,p,d):
    "grains, and pebbles of two sizes with their shadow"
    noise,move,mul,less,inside,lay,dots,bent=tools(n,p)
    grit=noise(p,58.,2.); d=lay(d,n.smooth(grit,.58,.7),'#b4844c',.55); d=lay(d,n.smooth(grit,.42,.3),'#fff0c8',.5)
    for scale,size,share in((11.,.2,.22),(23.,.2,.3)):
        at_=bent(p,scale*1.7,.45/scale); stone,tone=dots(at_,scale,size,share); over=dots(move(at_,(0,.011,0)),scale,size,share)[0]
        d=lay(d,less(over,stone),'#a57a46',.75); d=lay(d,stone,n.mix(tone,srgb('#c29c6b'),srgb('#e6cd9e')),1.); d=lay(d,less(stone,over),'#fbebc6',.7)
    return d
def fine_grass(n,p,g):
    "blades finer than before, leaning two ways"
    noise,move,mul,less,inside,lay,dots,bent=tools(n,p)
    for turn,seed in((.35,0),(-.4,7)):
        m=n.add('ShaderNodeMapping',ins={'Vector':p,'Location':(seed,seed,0),'Scale':(70,19,1),'Rotation':(0,0,turn)}).outputs[0]; b=noise(m,1.,1.)
        g=lay(g,n.smooth(b,.6,.72),'#cbe56c',.55); g=lay(g,n.smooth(b,.4,.28),'#4c8c2e',.5)
    return g
def fine_tiles(n,p,v,edge,c,keep,shade,light):
    "a shop floor that is looked after: faint wear, specks and a few scuffs that hardly show, and a soft bevel at each joint"
    noise,move,mul,less,inside,lay,dots,bent=tools(n,p)
    wear=noise(bent(p,3.,.1),1.7,4.); c=lay(c,n.smooth(wear,.54,.74),shade,.16); c=lay(c,n.smooth(wear,.46,.26),light,.3)
    grain=noise(p,55.,2.); c=lay(c,n.smooth(grain,.6,.72),shade,.1); c=lay(c,n.smooth(grain,.4,.28),light,.3)
    speck,tone=dots(p,26.,.2,.2); c=lay(c,speck,n.mix(n.smooth(tone,.45,.55),srgb(shade),srgb(light)),.22)
    for turn,seed in((.5,3),(-.7,11)):
        m=n.add('ShaderNodeMapping',ins={'Vector':p,'Location':(seed,seed,0),'Scale':(7,60,1),'Rotation':(0,0,turn)}).outputs[0]
        c=lay(c,mul(n.smooth(noise(m,1.,0.),.66,.74),n.smooth(noise(p,1.9,1.),.6,.68)),shade,.14)
    # light on the far and left side of a tile, shade on the near and right one, as the highlight of the game falls
    e=edge(v); rim=mul(n.smooth(e,.055,.025),keep)
    for way,colour,k in((1,light,.6),(-1,shade,.3)):
        c=lay(c,mul(n.smooth(n.math('SUBTRACT',e,edge(move(v,(-.016*way,.022*way,0)))),.002,.016),rim),colour,k)
    return c
# one for each floor painter, with what that one has in hand
def village_paint(n,p,sq,edge,e,g,d,st):
    st,e=fine_stones(n,p,sq,edge,e,st); return fine_grass(n,p,g),fine_sand(n,p,d),st,e
def market_paint(n,p,v,b,st,d,joint):
    far=joints(n,b.inputs['Brick Width'].default_value,b.inputs['Row Height'].default_value,b.offset)
    edge=lambda q:n.math('MULTIPLY',far(q),1.75)      # in the measure of the stones of World 1
    st,e=fine_stones(n,p,v,edge,edge(v),st)
    return st,fine_sand(n,p,d),n.math('MAXIMUM',joint,n.smooth(e,.028,.018))      # the chips run into the joint
def bakery_paint(n,p,m,c,d):
    # the checker counts in tiles of 1 by 1 in `m`. Its two colors are the pattern, so the bevel stays faint
    k=1/m.node.inputs['Scale'].default_value[0]; to=n.add('ShaderNodeVectorMath',operation='SCALE',ins={0:m}); to.inputs[3].default_value=k
    return fine_tiles(n,p,to.outputs[0],joints(n,k,k),c,.4,'#b39170','#fff8ea'),fine_sand(n,p,d)
def shop_paint(shade,light):
    def more(n,p,b,c,fade): return fine_tiles(n,p,p,joints(n,b.inputs['Brick Width'].default_value,b.inputs['Row Height'].default_value,b.offset),c,fade,shade,light)
    return more
def board_paint(n,p,m,b,c,fade):
    "the boards of a branch: the wear of a shop floor along them, and a bevel at each joint"
    far=joints(n,b.inputs['Brick Width'].default_value,b.inputs['Row Height'].default_value,b.offset)
    return fine_tiles(n,p,m,far,c,fade,'#b98a5a','#fff2d8')
# the world that casts the soft dark is the scene as export3.py has it, and only then the ground gives way
for o in(C['ground'],bpy.data.images['ground-near']): (bpy.data.objects if isinstance(o,bpy.types.Object) else bpy.data.images).remove(o)
{'village':lambda:ground(more=village_paint),'market':lambda:paving(more=market_paint),'bakery':lambda:paving(more=bakery_paint),
 'minimarket':lambda:tile_floor(more=shop_paint('#a29db4','#ffffff')),'hypermarket':lambda:tile_floor(more=shop_paint('#bb9d7a','#fffbf0')),
 'bandung':lambda:bandung_floor(board_paint),'yogya':lambda:yogya_floor(board_paint),'bali':lambda:bali_floor(board_paint),'jakarta':lambda:jakarta_floor(board_paint)}[PLACE]()
G=C['ground']
wide=4096; ground_picture('ground-near',NEAR,wide)
exec(take('export3.py','    g=G; near=pixels','    me=g.data'))
# the soft dark of things that stand at the edge: it ends there in the grass of World 1, and goes on under the shelves and walls of the others
dark=0. if PLACE=='village' else a
# into the far picture at the edges, as soft as the game draws that one, so that no line shows where they meet
h,w,_=near.shape; far=resize(pixels('ground-far'),L,L); x0,x1,y0,y1=NEAR; X0,X1,Y0,Y1=FAR
x=x0+(np.arange(w)+.5)/w*(x1-x0); y=y0+(np.arange(h)+.5)/h*(y1-y0)
def at(p,low,high):
    "for every pixel: the two of the far picture around it, and how far it is from the first"
    q=(p-low)/(high-low)*L-.5; i=q.astype(int).clip(0,L-2); return i,q-i
(i,fx),(j,fy)=at(x,X0,X1),at(y,Y0,Y1); fx=fx[:,None]; fy=fy[:,None,None]; a=far[j]; b=far[j+1]
soft=(a[:,i]*(1-fx)+a[:,i+1]*fx)*(1-fy)+(b[:,i]*(1-fx)+b[:,i+1]*fx)*fy
keep=smooth(np.minimum(np.minimum(x-x0,x1-x)[None,:],np.minimum(y-y0,y1-y)[:,None]),0,.5)[...,None]
c=lin(soft[...,:3]*255); near[...,:3]=enc(c*(1-dark)+c*TINT*dark)/255*(1-keep)+near[...,:3]*keep
i=bpy.data.images.new('tmp-floor',w,h,alpha=False); i.pixels.foreach_set(np.clip(near,0,1).astype('f4').ravel()); png=os.path.join(bpy.app.tempdir,'floor.png'); i.file_format='PNG'; i.filepath_raw=png; i.save()
# for a phone, and for a tablet or a computer: apps/web/src/village/ground.ts picks
for end,wide_,quality in(('',3072,45),('-large',4096,50)):
    to=OUT+PLACE+'-ground'+end+'.webp'; webp(png,to,quality,'scale=%d:-2:flags=lanczos'%wide_); print('GROUND',to,os.path.getsize(to))

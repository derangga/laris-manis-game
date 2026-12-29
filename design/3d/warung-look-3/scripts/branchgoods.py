# The pictures of the page for the souvenirs of World 6, with the village shader and light on a see-through ground.
# From this folder's parent:
#   $B -b --factory-startup -P scripts/branchgoods.py -- ../../../apps/web/src/world/branch/pictures
# It fails if a picture is over 14 KB, or all ten over 100 KB, or a maker has too many triangles.
# The shops of World 6 take their shelves from here: exec() this file after kit3.py, and call jaket3(), syal3(),
# bakpia3(), batik3(), gelang3(), kain3(), bajaj3(), gantungan_andong3(), gantungan_monas3() or kotak3().
# Each takes (loc,turn,par), is at most 0.78 wide and high, and faces -y. Then nothing is rendered.
import bpy,bmesh,os,sys
from math import sin,cos,pi,radians,hypot
from mathutils import Vector
def _br(name,hexc,**k): k.setdefault('ao',.35); return toon('br-'+name,hexc,**k)
def _path(d,n=6):
    "the points of a path of design/bundle.js (M L H V C Z), in units: the 78 x 80 box stands on z=0"
    t=d.replace('Z',' ')
    for c in 'MLHVC': t=t.replace(c,' '+c+' ')
    t=t.split(); out=[]; i=0; cmd=''; x=y=0.
    while i<len(t):
        if t[i] in 'MLHVC': cmd=t[i]; i+=1
        if cmd=='H': x=float(t[i]); i+=1; out.append((x,y))
        elif cmd=='V': y=float(t[i]); i+=1; out.append((x,y))
        elif cmd in 'ML': x,y=float(t[i]),float(t[i+1]); i+=2; out.append((x,y))
        else:
            p=[(x,y)]+[(float(t[i+k]),float(t[i+k+1])) for k in(0,2,4)]; i+=6
            for k in range(1,n+1):
                u=k/n; b=((1-u)**3,3*u*(1-u)**2,3*u*u*(1-u),u**3); out.append(tuple(sum(b[j]*p[j][q] for j in range(4)) for q in(0,1)))
            x,y=p[3]
    if hypot(out[0][0]-out[-1][0],out[0][1]-out[-1][1])<.01: out.pop()
    return [((a-39)/100,(77-b)/100) for a,b in out]
def _P(X,Y,y=0): return ((X-39)/100,y,(77-Y)/100)      # a point of the box, y towards the back
def _slab(d,m,y,depth,round_=.02,name='s'):
    "the shape of a path, `depth` thick around y, with soft edges"
    bm=bmesh.new(); p=_path(d) if isinstance(d,str) else d
    front=bm.faces.new([bm.verts.new((x,y-depth/2,z)) for x,z in p]); ext=bmesh.ops.extrude_face_region(bm,geom=[front])
    bmesh.ops.translate(bm,vec=(0,depth,0),verts=[v for v in ext['geom'] if isinstance(v,bmesh.types.BMVert)])
    o=obj(name,bm,m,smooth=False)
    if round_: bevel(o,round_,2)
    return o
def _paint(d,hexc,y):
    "a flat mark on a front: no line around it, no shade on it"
    p=_path(d) if isinstance(d,str) else d
    return obj('flat',([(x,y,z) for x,z in p],[],[tuple(range(len(p)))]),_br('p'+hexc,hexc,rim=0,ao=0),smooth=False)
def _stroke(d,r,m,y,name='flat-line',n=8,seg=6):
    return tube(name,[(x,y,z) for x,z in _path(d)],r,m,seg=seg,n=n)
def _ring(at,rx,ry,r,m,name='ring',n=20,seg=6):
    "a loop that faces the camera, around a point of the box"
    c=Vector(_P(*at))
    return tube(name,[tuple(c+Vector((rx/100*cos(2*pi*i/n),0,ry/100*sin(2*pi*i/n)))) for i in range(n+1)],r,m,seg=seg,n=n,cap=False)
def _made(name,loc,turn,par,parts):
    e=empty(name,loc,turn); e.parent=par
    for o in parts: o.parent=e
    return [e]+parts
def jaket3(loc,turn=0,par=None):
    "the green travel jacket with a zip and a fur collar"
    green=_br('jacket','#3f7f63',gloss=.15); dark=_br('jacket-shade','#2e6350'); cream=_br('fur','#fff4dc',shade=srgb('#d9bcae')); gold=_br('gold','#f2c230',gloss=.5)
    o=[_slab('M24 12L6 24L2 68C2 72 14 73 15 69L19 44V76H59V44L63 69C64 73 76 72 76 68L72 24L54 12Z',green,0,.11,.028),
       _slab('M18.500 69H59.500V77H18.500Z',dark,0,.128,.012),
       _slab('M1.600 62L15.800 63.500L15 70C10 73 3 72 1.800 68Z',dark,0,.128,.012),
       _slab('M76.400 62L62.200 63.500L63 70C68 73 75 72 76.200 68Z',dark,0,.128,.012)]
    o+=[_stroke(d,.006,dark,-.056,n=2,seg=5) for d in('M19 45L22.500 24','M59 45L55.500 24')]
    o+=[_stroke('M39 24V69',.015,cream,-.058,'flat-zip',2,5)]
    o+=[_stroke(d,.015,cream,-.058,n=2,seg=5) for d in('M25 56L33 53','M53 56L45 53')]
    o.append(box('pull',(.04,.03,.075),_P(39,35,-.075),gold,.012))
    fur=lambda t:.052*(1+.2*abs(sin(9*pi*t)))
    o.append(tube('fur-back',[_P(X,Y,.02) for X,Y in((25,14),(29,8),(39,6),(49,8),(53,14))],fur,cream,seg=6,n=18))
    o.append(tube('fur',[_P(X,Y,-.055) for X,Y in((24,12),(27,21),(33,26),(39,27),(45,26),(51,21),(54,12))],fur,cream,seg=7,n=28))
    return _made('jaket',loc,turn,par,o)
def syal3(loc,turn=0,par=None):
    "the folded scarf, red with cream stripes, its end hanging with a fringe"
    red=_br('shawl','#c23f5c'); dark=_br('shawl-shade','#992b45'); cream=_br('fur','#fff4dc',shade=srgb('#d9bcae'))
    o=[_slab('M12 12H66C71 12 74 16 74 21V42C74 47 71 50 66 50H12C7 50 4 47 4 42V21C4 16 7 12 12 12Z',red,0,.17,.045)]
    o+=[_slab('M%s 11.400H%sV50.600H%sZ'%(x,x+6,x),cream,0,.178,.012) for x in(14,56)]
    o.append(_stroke('M6 31C24 34 54 34 72 31',.008,dark,-.09,'flat-fold',12,5))
    o.append(_slab('M24 38H52L54 69H22Z',red,-.095,.06,.018))
    for Y,w in((48,27),(60,29)): o.append(_slab('M%s %sH%sV%sH%sZ'%(39-w/2-.4,Y,39+w/2+.4,Y+6,39-w/2-.4),cream,-.096,.066,.006))
    o+=[tube('fringe',[_P(X,68,-.095),_P(X+(X-38)*.05,76,-.095)],[.016,.012],cream,seg=5,n=1) for X in(26,32,38,44,50)]
    return _made('syal',loc,turn,par,o)
def bakpia3(loc,turn=0,par=None):
    "one bakpia lying flat: a small thick round cake, pale golden at its side and toasted on top"
    # close colors one above the other fade into each other, and the export of a shop takes plain colors
    rings=((0,.3),(.02,.345),(.06,.368),(.13,.374),(.19,.368),(.225,.345),(.25,.305),(.267,.245),(.278,.17),(.284,.08),(.286,0))
    colors=('#d9953a','#f0c062','#f4c566','#efba59','#e6a94a','#da953b','#cb812e','#bd7025','#b16320','#a95a1c')
    o=lathe('cake',[(z,r,r) for z,r in rings],[_br('bakpia%d'%i,c,shade=srgb('#c98d80'),rim=0) for i,c in enumerate(colors)],seg=36,cap=True)
    for f in o.data.polygons: f.material_index=f.index//36 if f.index<360 else 0
    brown=_br('bakpia-speck','#8a4517',rim=0)
    specks=[ball('flat-spot',(r,r,.006),(x,y,z),brown,seg=6) for x,y,z,r in((-.05,-.03,.288,.014),(.09,.07,.284,.011),(.12,-.13,.276,.009))]
    return _made('bakpia',loc,turn,par,[o]+specks)
def _fade(o,stops):
    "one material whose color runs with the height: rings of plain colors can be counted on a picture this large"
    def color(n):
        z=n.add('ShaderNodeSeparateXYZ',ins={0:n.add('ShaderNodeTexCoord').outputs['Object']}).outputs['Z']
        ramp=n.add('ShaderNodeValToRGB',ins={0:n.math('DIVIDE',z,stops[-1][0])}); els=ramp.color_ramp.elements
        while len(els)<len(stops): els.new(1)
        for e,(at,c) in zip(els,stops): e.position=at/stops[-1][0]; e.color=srgb(c)
        return ramp.outputs[0]
    o.data.materials.clear(); o.data.materials.append(toon('br-fade',color,shade=srgb('#c98d80'),ao=.35,rim=0))
    for f in o.data.polygons: f.material_index=0
def batik3(loc,turn=0,par=None):
    "the brown batik shirt with short sleeves and golden curls"
    brown=_br('sogan','#8a4a1f',gloss=.15); dark=_br('sogan-shade','#5c3416'); gold=_br('gold','#f2c230',gloss=.5); cream=_br('fur','#fff4dc',shade=srgb('#d9bcae'))
    o=[_slab('M26 9L5 21L10 42L20 38V76H58V38L68 42L73 21L52 9Z',brown,0,.10,.025)]
    y=-.053
    for d in('M20 38L23 23','M58 38L55 23'): o.append(_stroke(d,.006,dark,y,n=2))
    o+=[_stroke(d,.007,dark,y,n=2) for d in('M8 35L19 31','M70 35L59 31')]
    leaf=[(x+.39,z-.77) for x,z in _path('M0 -5.500C3 -2.500 3 2 0 5.500C-3 2 -3 -2.500 0 -5.500Z',5)]
    gilt=_br('gilt','#f2c230',rim=0,ao=0)
    for X,Y,up in((13,25,1),(29,33,-1),(27,50,1),(29,66,-1),(49,33,1),(65,25,-1),(51,50,-1),(49,66,1)):
        # a sprig of the cloth: two leaves that open up or down, and a seed
        for side in(-1,1):
            t=radians(-40*side*up); cx,_,cz=_P(X+3.2*side,Y)
            o.append(_paint([(cx+u*cos(t)-w*sin(t),cz+u*sin(t)+w*cos(t)) for u,w in leaf],'#f2c230',y-.001))
        o.append(ball('flat-seed',(.014,.008,.014),_P(X,Y+6.5*up,y),gilt,seg=6))
    o.append(_stroke('M39 22V75',.007,gold,y,n=2))
    o+=[ball('flat-button',(.018,.012,.018),_P(39,Y,y-.006),cream,seg=8) for Y in(32,47,62)]
    for d in('M27 8L39 23L30 27L24 11Z','M51 8L39 23L48 27L54 11Z'): o.append(_slab(d,cream,-.052,.035,.008))
    o.append(_paint('M29 8.500H49L39 21Z','#d99a6c',-.0505))
    return _made('batik',loc,turn,par,o)
def _shell(cx,cy,k,y):
    "the cowrie of design/bundle.js, its middle at (cx,cy) of the box, k times as large"
    def at(d): return [(((x*100+39)*k+cx-39)/100,(77-(77-z*100)*k-cy)/100) for x,z in _path(d,8)]
    body=_br('seashell','#fbe3cf',shade=srgb('#dcae9e'),gloss=.3); edge=_br('seashell-shade','#efc1a0'); line=_br('seashell-line','#c07a55')
    o=[_slab(at('M-4.500 7H4.500L3.500 13H-3.500Z'),edge,y,.05,.012),
       _slab(at('M0 10C-6 10 -14 2 -14 -4C-14 -11 -6 -13 0 -13C6 -13 14 -11 14 -4C14 2 6 10 0 10Z'),body,y,.085,.035)]
    for x,z in at('M-9 -6L-4.500 -9.500L4.500 -9.500L9 -6'):
        o.append(tube('flat-ridge',[(at('M0 8L1 8L0 9Z')[0][0],y-.046,at('M0 8L1 8L0 9Z')[0][1]),(x,y-.046,z)],[.006,.01],line,seg=5,n=2))
    return o
def gelang3(loc,turn=0,par=None):
    "the bracelet: beads of many colors around one shell"
    o=[_ring((39,37),28,25,.014,_br('sea-shade','#0f7f8d'),'string')]
    beads=(('#e9559a',67,37),('#ffd84a',62,52),('#f0715c',16,52),('#e9559a',11,37),('#ffd84a',16,22),('#16a3b4',30,13),('#ffffff',48,13),('#f0715c',62,22))
    o+=[ball('bead',.08,_P(X,Y),_br('bead'+c,c,gloss=.8,shade=srgb('#b7a6cf')),seg=10) for c,X,Y in beads]
    o+=_shell(39,62,1.15,-.03)
    return _made('gelang',loc,turn,par,o)
def kain3(loc,turn=0,par=None):
    "the folded beach cloth, coral with white frangipani"
    coral=_br('pantai','#f0715c'); dark=_br('pantai-shade','#c94f42'); white=_br('petal','#ffffff',shade=srgb('#c9c0e0'),rim=0); yellow=_br('petal-heart','#ffc21a'); leaf=_br('leaf','#3f9a63')
    # two folds, one on the other
    o=[_slab('M10 16C10 12 13 10 17 10H61C65 10 68 12 68 16V46H10Z',dark,.035,.11,.035),
       _slab('M7 27C7 23 10 21 14 21H64C68 21 71 23 71 27V71C71 74 68 76 64 76H14C10 76 7 74 7 71Z',coral,-.005,.13,.04)]
    y=-.072
    o.append(_stroke('M9 63C28 66 50 66 69 63',.008,dark,y,'flat-fold',12,5))
    o+=[_stroke(d,.016,leaf,y,'flat-leaf',6,5) for d in('M36 36C42 31 46 32 50 36','M28 55C31 60 36 61 40 59','M57 61C62 58 64 55 64 51')]
    for cx,cy,k,a0 in((23,39,1.15,0),(55,47,1.3,30),(33,66,.9,15)):
        for i in range(5):
            a=radians(a0+72*i); X,Y=cx+sin(a)*6.2*k,cy-cos(a)*6.2*k
            o.append(ball('flat-petal',(.042*k,.014,.066*k),_P(X,Y,y-.002-i*.0012),white,seg=7,rot=(0,a+.3,0)))
        o.append(ball('flat-heart',(.028*k,.015,.028*k),_P(cx,cy,y-.014),yellow,seg=7))
    return _made('kain',loc,turn,par,o)
def bajaj3(loc,turn=0,par=None):
    "the orange toy bajaj with a dark roof, its front to the right"
    orange=_br('bajaj','#e8642a',gloss=.45); dark=_br('bajaj-roof','#1f4a50',gloss=.3); glass=_br('glass','#c3e8ef',gloss=.8); yellow=_br('smile','#ffd84a'); cream=_br('fur','#fff4dc',shade=srgb('#d9bcae'))
    tyre=_br('tyre','#2b3a44'); hub=_br('hub','#cfd8dc',gloss=.6)
    o=[_slab('M6 64V30C6 18 14 14 24 14H46C54 14 58 20 62 32L72 44C76 49 76 56 74 64Z',orange,0,.24,.05),
       _slab('M3 30C2 14 10 6 24 6H47C57 6 62 13 66 27L58 29C56 21 52 19 45 19H22C15 19 13 23 12 30Z',dark,0,.29,.03)]
    y=-.123
    for d in('M14 25H27V43H14Z','M50 24H55L65 42H50Z'): o.append(_slab(d,glass,y,.018,.006))
    o.append(_slab('M31 23H45V60H31Z',cream,y,.018,.006))
    o.append(_paint('M33 26H43V41H33Z','#2b4f57',y-.012))
    for d in('M8 50H29V55H8Z','M47 50H74V55H47Z'): o.append(_slab(d,yellow,y,.022,.005))
    o.append(ball('lamp',(.038,.03,.038),_P(69,44.5,-.115),yellow,seg=10))
    for X,r in((20,11),(62,10)):
        for Y_ in(-.135,.135):
            o.append(ball('wheel',(r/100,.045,r/100),_P(X,77-r,Y_),tyre,seg=11))
        o.append(ball('flat-hub',(r/240,.02,r/240),_P(X,77-r,-.18),hub,seg=10))
    return _made('bajaj',loc,turn,par,o)
def _keyring():
    "the ring and the chain, the same for both key rings. The charm hangs from 23 of the box down to 77"
    steel=_br('steel','#b9c8d0',gloss=.8)
    return [_ring((39,9),7.5,7.5,.02,steel),_ring((39,19),2.8,4.6,.012,steel,'link',10)]
def gantungan_andong3(loc,turn=0,par=None):
    "the key ring with a small horse cart, the horse to the left"
    red=_br('andong-roof','#d3322b',gloss=.3); green=_br('andong','#2f9e5b',gloss=.3); wood=_br('andong-wood','#f2c230',gloss=.3); coat=_br('horse','#a8642f'); hair=_br('horse-hair','#46281a'); nose=_br('horse-nose','#f3d3b0')
    o=_keyring()
    o+=[_slab('M32 29C36 22 42 22 54 22C66 22 72 23 76 30V33H32Z',red,0,.19,.02),
        _slab('M39 51H75L71 63H45Z',green,0,.15,.02),
        _slab('M37 47.500H77V52H37Z',wood,0,.17,.008)]
    o+=[tube('post',[_P(X,32),_P(X,49)],.019,wood,seg=6,n=1) for X in(42,71)]
    o.append(tube('shaft',[_P(26,60,-.04),_P(48,58,-.08)],.012,hair,seg=5,n=1))
    o.append(_ring((59,65),10.5,10.5,.024,hair,'wheel',14))
    o+=[tube('flat-spoke',[_P(59-9*cos(a),65-9*sin(a)),_P(59+9*cos(a),65+9*sin(a))],.01,wood,seg=4,n=1) for a in(0,pi/4,pi/2,3*pi/4)]
    o.append(ball('axle',(.03,.035,.03),_P(59,65),red,seg=8))
    o+=[tube('leg',[_P(X,58,z),_P(X+d,75,z)],[.038,.029],coat,seg=6,n=1) for X,d,z in((16,-1.5,.03),(21,0,-.045),(29,0,.03),(33,1.5,-.045))]
    o.append(ball('body',(.13,.09,.095),_P(25,56),coat,seg=12))
    o.append(tube('neck',[_P(19,57),_P(14,49),_P(13,42)],[.075,.055,.052],coat,seg=7,n=4))
    o.append(tube('head',[_P(14,41,-.015),_P(10,45,-.015),_P(5,51,-.015)],[.066,.052,.042],coat,seg=8,n=4))
    o.append(ball('nose',(.046,.05,.044),_P(5,51,-.02),nose,seg=8))
    o+=[tube('ear',[_P(X,37),_P(X+1.5,29.5)],[.026,.004],coat,seg=5,n=2) for X in(11,17)]
    o.append(tube('mane',[_P(16,35,-.03),_P(20,43,-.05),_P(23,52,-.06)],[.02,.036,.016],hair,seg=6,n=5))
    o.append(tube('tail',[_P(36,52),_P(40,56),_P(38,68)],[.022,.032,.006],hair,seg=6,n=5))
    o.append(ball('flat-eye',(.015,.008,.015),_P(11,42,-.084),_br('eye','#12363a',gloss=.6),seg=8))
    return _made('gantungan-andong',loc,turn,par,o)
def _tier(Y0,Y1,w0,w1,m,dark):
    "a square block of the monument from Y1 up to Y0 of the box, as wide as w0 at its top and w1 at its foot, a corner turned to the camera"
    c,d=cos(radians(30)),sin(radians(30)); vs=[]
    for Y,w in((Y1,w1),(Y0,w0)):
        h=w/200/(c+d)      # half a side, so that the turned square is w wide
        vs+=[_P(39+100*(x*c+y*d)*h,Y,(y*c-x*d)*h) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]
    o=obj('tier',(vs,[],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7),(3,2,1,0)]),[m,dark],smooth=False)
    o.data.polygons[1].material_index=1      # the side that turns away from the sun
    return o
def gantungan_monas3(loc,turn=0,par=None):
    "the key ring with Monas: steps, the wide square cup on its stem, the square column, the deck and the gold flame"
    white=_br('monas','#fbf8f3',shade=srgb('#b7aacb')); shade=_br('monas-side','#b9b0c9'); stone=_br('monas-base','#e0a582'); deep=_br('monas-base-side','#b0735f')
    flame=_br('flame','#dc9a12',gloss=.9,shade=srgb('#b9828a'))
    o=_keyring()
    o+=[_tier(74,77,40,40,stone,deep),_tier(71,74,29,29,stone,deep),
        _tier(66,71,12,12,white,shade),
        _tier(59.5,66,36,21,white,shade),
        _tier(34,59.5,7,13,white,shade),
        _tier(31,34,15,13,stone,deep),
        _slab('M41 21.500C41 24 43 25 45 24C46.500 28 43 31.500 39 31.500C34 31.500 32 28 34 24.500C35 26 36 26.500 37 26C36 24 38 22 41 21.500Z',flame,0,.09,.018),
        _stroke('M36 28.500C36.500 30 38 30 39.500 29.800',.008,_br('flame-shine','#ffe9a0',ao=0),-.05,'flat-shine',5,5)]
    return _made('gantungan-monas',loc,turn,par,o)
def kotak3(loc,turn=0,par=None):
    "the box of 10 with a batik edge. Its front, where a page lays the souvenir, is plain"
    carton=_br('carton','#e9c48f',shade=srgb('#c79a98')); brown=_br('sogan','#8a4a1f',gloss=.15); gold=_br('gold','#f2c230',gloss=.5)
    o=[_slab('M7 27H71V76H7Z',carton,0,.24,.022),_slab('M3 12H75V30H3Z',brown,0,.28,.025)]
    y=-.142
    o+=[_stroke(d,.008,gold,y,'flat-edge',2) for d in('M5 15H73','M5 27H73')]
    for k in range(7):      # a row of kawung, the four seeds of batik
        X=10+k*9.7
        o+=[ball('flat-seed',(.0095,.006,.02),_P(X+dx,21+dy,y),gold,seg=6,rot=(0,radians(t),0)) for dx,dy,t in((-1.9,-1.9,-45),(1.9,-1.9,45),(-1.9,1.9,45),(1.9,1.9,-45))]
    return _made('kotak',loc,turn,par,o)
def triangles(objects):
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); n=0
    for o in objects:
        if o.type=='MESH': m=o.evaluated_get(dg).to_mesh(); m.calc_loop_triangles(); n+=len(m.loop_triangles)
    return n

# ---- the pictures: only when Blender runs this file itself ----
if '-P' in sys.argv and os.path.basename(sys.argv[sys.argv.index('-P')+1])=='branchgoods.py':
    HERE=os.path.dirname(os.path.abspath(__file__))+'/'
    OUT=os.path.abspath(sys.argv[sys.argv.index('--')+1])+'/'; os.makedirs(OUT,exist_ok=True)
    bpy.ops.wm.read_homefile(use_empty=True)
    exec(open(HERE+'kit3.py').read())
    s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    for n in w.node_tree.nodes:
        if n.type=='BACKGROUND': n.inputs[1].default_value=0
    s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'; s.render.film_transparent=True
    sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
    cam=bpy.data.objects.new('Flat',bpy.data.cameras.new('Flat')); s.collection.objects.link(cam); cam.data.type='ORTHO'; s.camera=cam
    # the same picture as hypermarketgoods.py: 320 x 328, 0.85 units high, seen 12 degrees from above
    a=radians(12); cam.location=Vector((0,0,.36))+Vector((0,-cos(a),sin(a)))*5; cam.rotation_euler=(radians(90)-a,0,0); cam.data.ortho_scale=.85
    r=s.render; r.resolution_x,r.resolution_y=320,328; r.image_settings.file_format='WEBP'; r.image_settings.color_mode='RGBA'; r.image_settings.quality=82; s.eevee.taa_render_samples=16
    # name: maker, turn, line, most triangles
    GOODS={'jaket':(jaket3,0,.016,1800),'syal':(syal3,0,.016,1200),'bakpia':(bakpia3,0,.017,900),'batik':(batik3,0,.016,1500),
           'gelang':(gelang3,0,.014,1800),'kain':(kain3,0,.016,1800),'bajaj':(bajaj3,-14,.015,2200),
           'gantungan-andong':(gantungan_andong3,0,.014,2000),'gantungan-monas':(gantungan_monas3,0,.014,1400),'kotak':(kotak3,0,.016,1400)}
    for name,(maker,turn,line,limit) in GOODS.items():
        into('g'); made=maker((0,0,0),turn); meshes=made[1:]
        n=triangles(meshes); print('TRIANGLES',name,n); assert n<=limit,'too many triangles'
        if name=='bakpia':      # it lies flat in a shop. For its picture it leans to the camera and stands on the ground
            made[0].rotation_euler.x=radians(13); made[0].location.z=.12
            _fade(made[1],((0,'#d9953a'),(.05,'#f6cc70'),(.18,'#f8d27a'),(.232,'#eaab4e'),(.258,'#cb7f2c'),(.286,'#a95a1c')))
        for o in meshes:
            if not o.name.startswith('flat'): outline(o,line)
        r.filepath=OUT+name+'.webp'; bpy.ops.render.render(write_still=True); wipe('g')
    sizes={n:os.path.getsize(OUT+n+'.webp') for n in GOODS}
    for n,b in sizes.items(): print('PICTURE',n,b)
    print('TOTAL',sum(sizes.values()))
    assert max(sizes.values())<=14*1024 and sum(sizes.values())<=100*1024,'too large'

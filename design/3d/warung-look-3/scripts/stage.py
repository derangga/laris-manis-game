# Adds what the game needs and the film does not have: the egg, the bag, the note, more room between the
# trays, a place for Nenek, a lighter face for the boy, a rounder Tala, and the cheer. Changes
# ../../warung-look-3-light.blend and saves it.
# In Blender: open warung-look-3-light.blend, then Scripting > Open > this file > Run Script.
# Or from this folder's parent, after light.py and before export3.py:
#   $B -b --factory-startup ../warung-look-3-light.blend -P scripts/stage.py
import bpy,os
FILE=bpy.data.filepath
assert os.path.basename(FILE)=='warung-look-3-light.blend','open warung-look-3-light.blend first'
HERE=os.path.join(os.path.dirname(FILE),'warung-look-3','scripts','')
exec(open(HERE+"scene3.py").read())
LINE=.0028; D=bpy.data.objects
def again(name):
    "an empty for a new thing, without what an earlier run left. It lies in front of the shop, and no render shows it"
    for o in [o for o in D if o.name.split('.')[0]==name and o.type=='EMPTY' and o.get('stage')]:
        for c in [*o.children_recursive,o]: D.remove(c)
    into('Goods'); e=empty(name,SPOT[name]); e['stage']=1; return e
def done(e):
    for o in e.children_recursive:
        o.hide_render=True
        if o.type=='MESH' and not o.get('flat'): o['line']=LINE
SPOT={'egg':(-3.2,-3.2,0),'bag':(-2.7,-3.2,0),'note':(-2.2,-3.2,.06)}
def color(name): return bpy.data.materials.get(name) or toon(name,{'red':'#d8392d','red-dark':'#b52a24','bag-in':'#7c1f22','paper':'#fff6e2','note-blue':'#7fb2f0'}[name])
def flat_piece(e,name,points,mat):
    o=obj(name,(points,[],[tuple(range(len(points)))]),mat,parent=e,smooth=False); o['flat']=1; return o
def new_egg():
    e=again('egg'); ball('eg',(.088,.088,.112),(0,0,.108),toon('egg','#f0b98a',rim=.3,gloss=.55),e,seg=18,shape=lambda c:(c[0]*(1-.16*c[2]),c[1]*(1-.16*c[2]),c[2])); done(e)
def new_bag(w=.105,d=.062,h=.23,open_=1.12):
    e=again('bag'); ring=lambda z,k,i=0:[(-w*k+i,-d*k+i,z),(w*k-i,-d*k+i,z),(w*k-i,d*k-i,z),(-w*k+i,d*k-i,z)]
    vs=ring(0,1)+ring(h,open_)+ring(h,open_,.006)+ring(h*.72,1.05,.006); fs=[(3,2,1,0)]; mi=[1]
    for a,b in((0,4),(4,8),(8,12)):
        for i in range(4): j=(i+1)%4; fs.append((a+i,a+j,b+j,b+i)); mi.append((2 if a else 1 if i%2 else 0))
    fs.append((12,13,14,15)); mi.append(2)
    o=obj('bb',(vs,[],fs),[color('red'),color('red-dark'),color('bag-in')],parent=e,smooth=False); o.data.polygons.foreach_set('material_index',mi)
    for s in(-1,1): tube('bh',[(-.045,s*d*1.05,h-.03),(-.04,s*d*1.0,h+.06),(0,s*d*.9,h+.085),(.04,s*d*1.0,h+.06),(.045,s*d*1.05,h-.03)],.0085,color('red-dark'),e,seg=6,n=10)
    at=lambda x,z,out:(x,-d*(1+(open_-1)*z/h)-out,z); flat_piece(e,'bc',[at(.058*cos(2*pi*i/20),.115+.058*sin(2*pi*i/20),.0015) for i in range(20)],color('paper'))
    for a,b in(((-.028,.112),(-.008,.09)),((-.008,.09),(.032,.138))):
        p,q=Vector(a),Vector(b); n=(q-p).normalized(); s=Vector((-n.y,n.x))*.0075; p-=n*.006; q+=n*.006; flat_piece(e,'bk',[at(v.x,v.y,.003) for v in(p-s,q-s,q+s,p+s)],color('red'))
    done(e)
def new_note(w=.1,h=.056):
    e=again('note'); box('no',(2*w,.008,2*h),(0,0,0),color('note-blue'),.003,parent=e); r=lambda k,y:[(-w*k,y,-h*k),(w*k,y,-h*k),(w*k,y,h*k),(-w*k,y,h*k)]
    for s in(-1,1):
        y=s*.0055; turn=(lambda p:p) if s<0 else (lambda p:p[::-1]); a,b=w-.012,h-.012
        for x0,x1,z0,z1 in((-a,a,b-.006,b),(-a,a,-b,-b+.006),(-a,-a+.006,-b,b),(a-.006,a,-b,b)): flat_piece(e,'nl',turn([(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)]),color('paper'))
        flat_piece(e,'nc',turn([(.034*cos(2*pi*i/16),y*1.1,.027*sin(2*pi*i/16)) for i in range(16)]),color('paper'))
    done(e)
def trays():
    "7 cm further apart, so that a finger finds each of them on a small phone"
    for o,x in zip(sorted((o for o in D if o.type=='EMPTY' and o.name.split('.')[0]=='tray'),key=lambda o:o.location.x),(-1.09,-.62,-.15)): o.location.x=x
def nenek_place(): o=D['Nenek']; o.location=(.95,1.0,0); o.rotation_euler=(0,0,radians(-18))
def boy():
    "his cap covers his whole face, so the shade on his skin is lighter than on others"
    for o in(D['Kid_Body'],D['Villager_2_Body']):
        for k in o.material_slots:
            m=k.material
            if m.name.split('.')[0]!='skin-kid': continue
            if m.library: m=bpy.data.materials.get(('skin-kid.light',None)) or m.copy(); m.name='skin-kid.light'; k.material=m
            g=next(n for n in m.node_tree.nodes if n.type=='GROUP'); g.inputs['Shade'].default_value=srgb('#e8d2d6'); g.inputs['Corners'].default_value=.2
def tala(triangles=6500):
    "she is in every picture and close by, so she gets more triangles than the others"
    o=D['Tala_Body']; m=o.modifiers['less']; m.ratio=triangles/sum(len(p.vertices)-2 for p in o.data.polygons)
def cheer():
    "both arms up and a hop, again and again, for the end of a good shift"
    o=D.new('tmp-cheer',bpy.data.armatures[0]); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); K=[]
    for f in range(0,17,2):
        t=2*pi*f/16; w=sin(t); T={'chest':RX(-4)@RY(3*w),'head':RX(-5)@RY(5*w)}
        for s in(-1,1): b=Vector((s*.2,1,.25)); arms(T,s,Vector((s*.86,-.22,.18+.10*cos(t))),Vector((s*(.34+.10*s*w),-.18,1)),b,b)
        K.append((f,T,(0,0,.035*(1-cos(t)))))
    action(o,'Cheer',K,True); D.remove(o)
tala(); cheer(); new_egg(); new_bag(); new_note(); trays(); nenek_place(); boy(); bpy.context.view_layer.update(); bpy.ops.wm.save_mainfile(); print('STAGE saved',FILE)

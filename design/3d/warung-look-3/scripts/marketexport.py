# Writes the game's market. It borrows the skeleton, the people of World 1, Oyen, the bag and some pictures
# from village.glb, so export that one first. It builds the market itself and saves no .blend. From this folder's parent:
#   $B -b --factory-startup -P scripts/marketexport.py -- ../../../apps/web/src/world/market.glb
import bpy,sys,os,json,struct
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','marketpeople3.py','market3.py'): exec(open(HERE+n).read())
s=bpy.context.scene; sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.rotation_euler=(radians(44),radians(-22),0)
market(); wipe('Goods'); into('Goods')
# in front of the stall, where nothing is in their light
for i,k in enumerate(GOODS): good(k,(-3.2+.5*i,-3.2,0))
uang(10,(-3.2,-3.8,.06)); uang(20,(-2.7,-3.8,.06))
for o in coll('Goods').objects:
    if o.type=='MESH' and not o.name.startswith(('nn','cl')): outline(o,.0028)
for i,(n,(f,size)) in enumerate(MARKET.items()): put(rigged(f,n,size),-6+i,-9,0)
# the cameras of World 1. The close one stands farther back, so that the queue is in the picture
m=Vector((-.58,-1.09,.67)); camera("Look_Wide",(-.45,-11.6,6.0),(-.45,1.6,1.12),35); camera("Look_Count",Vector((-.72,-4.85,2.8))+m,Vector((-.72,.1,.86))+m,36)
for i in bpy.data.images:
    if i.source=='FILE' and not i.packed_file: i.pack()
bpy.context.view_layer.update()
# lighter, as light.py does it for the village
src=open(HERE+'light.py').read(); C=bpy.data.objects; LIGHT=dict(globals()); exec(src[src.index('PERSON=4500'):src.index('frame=bpy.context.scene.frame_current')],LIGHT)
for n in('ground','roofs','leaves','lighter'): LIGHT[n]()
bpy.context.view_layer.update()
# what the market has of its own
raw=open(HERE+'../../../../apps/web/src/world/village.glb','rb').read(); village=json.loads(raw[20:20+struct.unpack('<I',raw[12:16])[0]])
PICTURES={'sayur':(0,0,256,80),'roti':(256,0,256,80),'buah':(0,80,256,80),'uang10':(256,80,128,72),'uang20':(384,80,128,72),'jagung':(0,160,128,128)}       # x, y from the bottom, size
def pictures():
    p=clear(512,512)
    for n,(x,y,w,h) in PICTURES.items(): p[y:y+h,x:x+w]=np.tile(resize(pixels(n+'.png'),64,64),(2,2,1)) if n=='jagung' else resize(pixels(n+'.png'),w,h)
    return p
def layers():
    "the list of the village. The market's pictures take the place of three that only the warung shows, and its faces come last"
    for i in village['images'][1:]: layer(i['name'],None)
    for old,new,p in(('brick','market',pictures()),('stonebrick','kembang',resize(pixels('kembang.png'),L,L)),('ground-far','ground-far',ground_far())): LAYERS[new]=(LAYERS.pop(old)[0],p)
    for n in MARKET: layer('face-'+n.lower(),resize(pixels('face-'+n.lower()+'.png'),L,L))
OWN=dict(layers=layers,looks=village['extras']['looks'],bones=village['extras']['bones'],labels={n:('market',b) for n,b in PICTURES.items()},people=list(MARKET),
    cloths=dict(kembang=lambda u,v:('kembang',u,v),jagung=lambda u,v:('market',(1+u/2*126)/512,(161+v/2*126)/512)),
    goods={'Pisang':'pisang','Ikan':'ikan','Kelapa':'kelapa','Jagung':'jagung','Wortel':'wortel','Tomat':'tomat','Cabai':'cabai','Uang10':'uang10','Uang20':'uang20'})
exec(open(HERE+'export3.py').read(),globals())

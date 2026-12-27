# ownkit: the shared part of an export that borrows from the models before it. Run it with exec, after HERE is set
# and the scene is built. It gives the dict OWN that export3.py reads. marketexport.py is the example.
# A chain is a list of .glb files, in the order in which the game reads them. The first is village.glb, the last
# file of a full chain is a place:
#   World 2: village, market-people, market
#   World 3: village, market-people, bakery-people, bakery
#   World 4: village, market-people, bakery-people, minimarket-people, minimarket
#   World 5: village, market-people, bakery-people, minimarket-people, hypermarket-people, hypermarket
# A file borrows from the people before it only, so the bases of a place never hold another place.
#
# Exact calls, after exec(open(HERE+'ownkit.py').read()) in the same globals:
#   OWN=people(names, bases, cloths={})
#   OWN=place(goods, pictures, bases, cloths={})
#   exec(open(HERE+'export3.py').read(),globals())
# names: the new people, e.g. ['Ojek','Koki']. bases: paths, e.g. [MODELS+'village.glb',MODELS+'market-people.glb'].
# goods: {part name in the game: prefix of the name of its empty in the collection 'Goods'}.
# pictures: {name: (x,y,w,h) or (x,y,w,h,n)}, see below. cloths: {material name: f(u,v) -> (layer,u,v)}.
#
# The scene, for people: exec scene3.py and the script with your people, then for each
#   put(rigged(make,name,scale),x,y,turn)       make(loc,turn) builds them, as in marketpeople3.py
# name is the name in the game. Their skin materials are skin('skin-<name lower>','#color','<name lower>') and
# 'skin-<name lower>-b', their face picture is scripts/tex/face-<name lower>.png. The scene holds nothing else.
# Two bodies share a face when the second is named <name>_2 and wears the skin of the first (Kembar, Kembar_2).
# Their materials may use the pictures of the village, 'kembang', plain toon colors and their own faces, never
# 'brick', 'stonebrick', 'l-...' labels or other pictures: a place takes those slots.
# toon(name,...) returns the material of that name if one is there, so give a new look a name of its own.
#
# The scene, for a place: build it with no people in it. The ground is one object 'ground', as paving() of
# market3.py makes it. The goods are empties in the collection 'Goods', one for each entry of goods, with their
# meshes as children; each becomes a part, in the space of its empty. A part that the game draws only sometimes
# (a garland, a flag) is also an entry of goods, with its empty at the origin. Trays are left out (name 'tray').
# Everything else is World, Casters and Ground. Meshes outlined by outline(o,w) in 'Goods' get the line of the game.
#
# Picture slots that a place may fill: only 'brick' (its atlas of 512 x 512, built from `pictures`) and
# 'ground-far'. 'stonebrick' is 'kembang' since market-people. It adds no layer: faces stay last.
# A texture gets a label like this: put <name>.png in scripts/tex, add name:(x,y,w,h) to pictures (x,y from the
# bottom of the atlas, do not overlap), and give the mesh the material label('l-<name>','<name>.png') with a UV
# map from 0 to 1. With (x,y,w,h,n) the picture is repeated n x n times in its rectangle, for a cloth that
# repeats: cloths={'mat':lambda u,v:('own',(x+1+u/n*(w-2))/512,(y+1+v/n*(h-2))/512)}. 'own' is the atlas.
# A cloth is a material name that dye() does not know: cloths maps its UV to a layer and a place in it.
# 'kembang' is registered already. The loading of its .png is done by tex() when the material is made.
#
# Cameras: 'Look_Wide' and 'Look_Count' are made as the market's, unless the scene has its own already (made
# with camera(name,eye,at,fov) before the call). Keep the market's ones for a world that rests in the drawer
# view: export3.py keeps what that view sees too, lower and wider than Look_Wide and Look_Count (see framed).
#
# Full example, from design/3d/warung-look-3 (B=/Applications/Blender.app/Contents/MacOS/Blender):
#   $B -b --factory-startup -P scripts/marketexport.py -- ../../../apps/web/src/world/market-people.glb people
#   $B -b --factory-startup -P scripts/marketexport.py -- ../../../apps/web/src/world/market.glb place
# people first, because the place borrows its looks and its list of pictures.
import bpy,json,struct
from mathutils import Vector
from math import radians
C=bpy.data.objects
MODELS=HERE+'../../../../apps/web/src/world/'
def glb(path):
    raw=open(path,'rb').read(); return json.loads(raw[20:20+struct.unpack('<I',raw[12:16])[0]])
def finish():
    "the light, the cameras, and as light as light.py makes the village"
    if 'Sun' not in C: sun=C.new('Sun',bpy.data.lights.new('Sun','SUN')); bpy.context.scene.collection.objects.link(sun); sun.rotation_euler=(radians(44),radians(-22),0)
    # the cameras of World 1. The close one stands farther back, so that the queue is in the picture
    m=Vector((-.58,-1.09,.67))
    if 'Look_Wide' not in C: camera("Look_Wide",(-.45,-11.6,6.0),(-.45,1.6,1.12),35)
    if 'Look_Count' not in C: camera("Look_Count",Vector((-.72,-4.85,2.8))+m,Vector((-.72,.1,.86))+m,36)
    for i in bpy.data.images:
        if i.source=='FILE' and not i.packed_file: i.pack()
    bpy.context.view_layer.update()
    src=open(HERE+'light.py').read(); LIGHT=dict(globals()); exec(src[src.index('PERSON=4500'):src.index('frame=bpy.context.scene.frame_current')],LIGHT)
    for n in(('ground',) if 'ground' in C else ())+('roofs','leaves','lighter'): LIGHT[n]()
    bpy.context.view_layer.update()
def borrowed(bases,layers,goods,labels,people,cloths):
    "the list of looks starts with that of the last base; the skeleton is only in the village"
    looks=list(glb(bases[-1])['extras']['looks'])
    return dict(layers=layers,looks=looks,bones=glb(bases[0])['extras']['bones'],goods=goods,labels=labels,people=people,cloths=dict(kembang=lambda u,v:('kembang',u,v),**cloths))
def slots(bases): return [i['name'] for i in glb(bases[-1])['images'][1:]]       # without the ground
def people(names,bases,cloths={}):
    finish()
    def layers():
        for n in slots(bases):
            # the first people after the village bring the cloth of the Tante, in a slot that no place has
            if n=='stonebrick': layer('kembang',resize(pixels('kembang.png'),L,L))
            else: layer(n,None)
        for n in dict.fromkeys(n.split('_')[0].lower() for n in names): layer('face-'+n,resize(pixels('face-'+n+'.png'),L,L))
    return borrowed(bases,layers,{},{},list(names),cloths)
def place(goods,pictures,bases,cloths={}):
    assert not bpy.data.armatures,'a place has no people'
    finish()
    def atlas_of():
        p=clear(512,512)
        for n,(x,y,w,h,*k) in pictures.items():
            k=k[0] if k else 1; p[y:y+h,x:x+w]=np.tile(resize(pixels(n+'.png'),w//k,h//k),(k,k,1))
        return p
    def layers():
        names=slots(bases); assert 'brick' in names and 'ground-far' in names,'the bases must end with people, not with a place'
        for n in names:
            if n=='brick': layer('own',atlas_of())
            else: layer(n,ground_far() if n=='ground-far' else None)
    return borrowed(bases,layers,goods,{n:('own',tuple(b[:4])) for n,b in pictures.items()},[],cloths)

# The pictures of the bread page of World 3: the five breads, and the plate, tray and boxes they lie in, with the
# shader and the sun of the village and nothing behind them. From this folder's parent:
#   $B -b --factory-startup -P scripts/bakerygoods.py -- ../../../apps/web/src/world/bread/pictures
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
OUT=os.path.abspath(sys.argv[sys.argv.index('--')+1])+'/'; os.makedirs(OUT,exist_ok=True)
import bpy; bpy.ops.wm.read_homefile(use_empty=True)
for n in('scene3.py','marketpeople3.py','market3.py','bakery3.py'): exec(open(HERE+n).read())
s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
for n in w.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'; s.render.film_transparent=True; s.render.dither_intensity=0
sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun); sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
cam=camera('Pic',(0,0,10),(0,0,0)); cam.data.type='ORTHO'
def save(name,wpx,hpx):
    s.camera=cam; r=s.render; r.resolution_x,r.resolution_y=wpx,hpx; s.eevee.taa_render_samples=32; st=r.image_settings; st.file_format='WEBP'; st.color_mode='RGBA'; st.quality=82; r.filepath=OUT+name+'.webp'; bpy.ops.render.render(write_still=True); print('PICTURE',name,(wpx,hpx),os.path.getsize(r.filepath))
def clear_goods():
    for o in list(coll('Goods').objects): bpy.data.objects.remove(o,do_unlink=True)

# ---- the breads: 78:80, seen from a little above, standing near the bottom of the picture as in the 2D drawings ----
W,H=320,328; UP=radians(40)
for name,make in BREADS.items():
    into('Goods'); e=empty(name,(0,0,0)); make(e)
    for o in list(coll('Goods').objects):
        if o.type=='MESH': outline(o,.022)
    cam.location=(0,-10*cos(UP),10*sin(UP)); cam.rotation_euler=(pi/2-UP,0,0); bpy.context.view_layer.update()
    inv=cam.matrix_world.inverted(); dg=bpy.context.evaluated_depsgraph_get()
    p=[inv@o.matrix_world@v.co for o in coll('Goods').objects if o.type=='MESH' for v in o.evaluated_get(dg).data.vertices]
    x0,x1,y0,y1=min(q.x for q in p),max(q.x for q in p),min(q.y for q in p),max(q.y for q in p)
    unit=min(.94*W/(x1-x0),.90*H/(y1-y0))     # pixels of one unit
    cam.data.ortho_scale=H/unit; up=cam.matrix_world.to_3x3()@Vector((0,1,0)); right=Vector((1,0,0))
    cam.location+=right*(x0+x1)/2+up*(y0+(H/2-H*3/80)/unit)
    save(name,W,H); clear_goods()

# ---- the plate, tray and boxes: from straight above, in the CSS pixels of packages/art/src/bakery-packing.ts ----
def card(x,y,wd,hg,r,z,color,bevel=2.):
    "a rounded slab of wd x hg pixels, its top left corner at (x,y) of the drawing, its top at height z"
    pts=[]
    for cx,cy,a0 in((x+wd-r,y+r,-pi/2),(x+wd-r,y+hg-r,0),(x+r,y+hg-r,pi/2),(x+r,y+r,pi)): pts+=[((cx+cos(a0+pi/2*k/6)*r)/100,-(cy+sin(a0+pi/2*k/6)*r)/100) for k in range(7)]
    pts=pts[::-1]; n=len(pts); z/=100
    o=obj('card',([(a,b,z-.04) for a,b in pts]+[(a,b,z) for a,b in pts],[],[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]),toon('card'+color,color,rim=0,ao=.25),smooth=False)
    if bevel: m=o.modifiers.new('b','BEVEL'); m.width=bevel/100; m.segments=3; m.limit_method='ANGLE'; o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
def flat_picture(name,bx,by,wd,hg,k):
    "the frame is the box of the drawing: from (bx,by), wd x hg, k pixels to one of CSS"
    cam.location=((bx+wd/2)/100,-(by+hg/2)/100,10); cam.rotation_euler=(0,0,0); cam.data.ortho_scale=max(wd,hg)/100; save(name,round(wd*k),round(hg*k)); clear_goods()
def plate_(wd=200,hg=44):
    into('Goods'); card(0,4,wd,hg,8,0,'#9fb0b8'); card(0,0,wd,hg,8,4,'#cfd8dc'); card(3,3,wd-8,hg-8,6,6,'#e6ecee',1.5)
    flat_picture('plate',0,0,wd,hg+4,3.5)
def tray_(wd=84):
    into('Goods'); card(0,4,wd,37,7,0,'#9fb0b8'); card(0,0,wd,37,7,4,'#cfd8dc'); card(3,3,wd-6,31,4,6,'#e6ecee',1.5)
    flat_picture('tray',-7,-3,wd+22,59,4)
def box_(name,closed,wd=360):
    into('Goods'); cell=(wd-40)/10
    card(0,4,wd,56,10,0,'#c73c7e'); card(0,0,wd,56,10,4,'#12363a'); card(3,3,wd-6,50,7,6,'#2f9e5b' if closed else '#d98fb0',1)
    for i in range(10): x=8+i*(cell+2)+(6 if i>4 else 0); card(x,8,cell,40,6,9,'#fbd3e3',2.5)
    flat_picture(name,0,0,wd,60,3.5)
def open_(wd=204,hg=96):
    into('Goods'); card(0,0,wd,hg,5,8,'#fbd3e3'); card(wd-5,3,5,hg-8,2,9,'#eeb0cb',1.5); card(0,hg-9,wd,9,4,10,'#e9559a',2.5); card(5,5,wd-10,hg-14,3,8.6,'#d98fb0',1)
    flat_picture('box-open',0,0,wd,hg,3.5)
plate_(); tray_(); box_('box',False); box_('box-closed',True); open_()

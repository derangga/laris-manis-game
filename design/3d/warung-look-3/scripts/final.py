import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'      # the folder to write to
import bpy,os; bpy.ops.wm.read_homefile(use_empty=True)
exec(open(HERE+"run3.py").read())
R=OUT; D=R+"warung-look-3/"; os.makedirs(D,exist_ok=True)
main=R+"warung-look-3.blend"; assert not os.path.exists(main)
for i in bpy.data.images:
    if i.source=='FILE' and not i.packed_file: i.pack()
s.frame_set(1); s.camera=bpy.data.objects['Film_Camera']; s.render.resolution_x=1224; s.render.resolution_y=780; s.eevee.taa_render_samples=32
MOVES=('Idle','Walk','Ask','Pay','Wave','Counter')
bpy.ops.wm.save_as_mainfile(filepath=main)
def apart(file,groups):
    "moves these things to their own file, and links them back here"
    old=[(k,x.name,x) for k,xs in groups.items() for x in xs]
    bpy.data.libraries.write(D+file,{x for _,_,x in old},fake_user=True)
    with bpy.data.libraries.load(D+file,link=True,relative=True) as (src,dst):
        for k,xs in groups.items(): setattr(dst,k,[x.name for x in xs])
    lib=next(l for l in bpy.data.libraries if l.filepath.endswith(file))
    for k,n,x in old:
        new=getattr(bpy.data,k)[n,lib.filepath]; x.user_remap(new); x.use_fake_user=False
    for k,n,x in old: getattr(bpy.data,k).remove(x)
apart('materials.blend',{'materials':[m for m in bpy.data.materials if m.users and not m.library]})
apart('skeleton.blend',{'armatures':[bpy.data.armatures['Skeleton']],'actions':[bpy.data.actions[n] for n in MOVES]})
bpy.ops.outliner.orphans_purge(do_local_ids=True,do_linked_ids=False,do_recursive=True)
bpy.ops.wm.save_mainfile()
print('LOCAL materials',[m.name for m in bpy.data.materials if not m.library],'armatures',[(a.name,bool(a.library),a.users) for a in bpy.data.armatures],'actions',[a.name for a in bpy.data.actions if a.library])

import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'      # the folder to write to
import bpy,sys
a,b=map(int,ARGS[1:]); s=bpy.context.scene
dg=bpy.context.evaluated_depsgraph_get()
if a==1:
    t=0; p=0
    for o in s.objects:
        if o.type!='MESH': continue
        m=o.evaluated_get(dg).to_mesh(); m.calc_loop_triangles(); t+=len(m.loop_triangles); p+=len(m.loop_triangles) if o.parent and o.parent.type=='ARMATURE' else 0
    print('TRIS with outlines',t,'people',p,'missing',[l.filepath for l in bpy.data.libraries if l.is_missing])
s.frame_start,s.frame_end=a,b; s.render.filepath=OUT+"film/"; s.render.image_settings.file_format='PNG'
bpy.ops.render.render(animation=True)

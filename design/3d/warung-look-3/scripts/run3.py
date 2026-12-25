exec(open(HERE+"scene3.py").read())
exec(open(HERE+"film.py").read())
s=bpy.context.scene
w=s.world or bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
for n in w.node_tree.nodes:
    if n.type=='BACKGROUND': n.inputs[0].default_value=(0,0,0,1); n.inputs[1].default_value=0
s.view_settings.view_transform='Standard'; s.render.engine='BLENDER_EEVEE'
for g in [g for g in bpy.data.node_groups if g.name.startswith('Toon')]: bpy.data.node_groups.remove(g)
for o in list(bpy.data.objects):
    if o.type in('ARMATURE',) or o.name.startswith(('Film_Camera',)): bpy.data.objects.remove(o,do_unlink=True)
for a in list(bpy.data.armatures): bpy.data.armatures.remove(a)
build(); line_all()
sun=bpy.data.objects.get('Sun')
if not sun: sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); s.collection.objects.link(sun)
sun.data.energy=3.2; sun.data.angle=radians(1.5); sun.rotation_euler=(radians(44),radians(-22),0)
camera("Look_Wide",(-.45,-11.6,6.0),(-.45,1.6,1.12),35); camera("Look_Count",(-.72,-4.85,2.8),(-.72,.1,.86),36)
film()

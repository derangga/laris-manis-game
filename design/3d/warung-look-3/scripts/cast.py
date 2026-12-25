import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT=os.path.abspath(ARGS[0])+'/'      # the folder to write to
import bpy
from math import radians
from mathutils import Vector
s=bpy.context.scene; W={'Tala','Ibu','Kid','Bapak','Nenek','Villager_1','Villager_2','Villager_3'}
for o in s.objects:
    r=o
    while r.parent: r=r.parent
    if o.type in('MESH','CURVE') and r.name not in W: o.hide_render=True; o.animation_data_clear()
for i,n in enumerate(('Tala','Ibu','Villager_1','Kid','Villager_2','Bapak','Villager_3','Nenek')):
    o=bpy.data.objects[n]; o.animation_data_clear(); o.location=(-2.45+.7*i,0,0); o.rotation_euler=(0,0,radians(8))
    for b,q in {'upper_arm.L':0,'upper_arm.R':0}.items(): pass
    a=bpy.data.actions['Wave' if n in('Tala','Nenek') else 'Idle']; ad=o.animation_data_create(); ad.action=a; ad.action_slot=a.slots[0]
    b=next(c for c in o.children if c.type=='MESH' and c.name.startswith(n)); b.animation_data_clear(); b['mood']=1 if n in('Tala','Kid','Nenek','Villager_1') else 0
c=s.camera; c.animation_data_clear(); c.data.animation_data_clear(); c.location=(0,-9,1.75); c.rotation_euler=(Vector((0,0,.74))-c.location).to_track_quat('-Z','Y').to_euler(); c.data.angle=radians(36)
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.80,.90,.80,1); s.world.node_tree.nodes['Background'].inputs[1].default_value=0
s.render.film_transparent=True; s.render.resolution_x=1800; s.render.resolution_y=640; s.frame_set(20); s.render.filepath=OUT+"cast.png"; bpy.ops.render.render(write_still=True)

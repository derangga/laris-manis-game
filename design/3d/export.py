# Writes the open .blend as a .glb. In Blender: Scripting > Open > this file > Run Script.
# Then make it small, in a terminal at the root of the repo:
#   bun scripts/pack-model.ts design/3d/warung.glb apps/web/src/world/warung.glb
import os

import bpy

PEOPLE = ("Ibu", "Kid", "Bapak", "Nenek")
PARTS = (
    "", "_Body", "_Head", "_Eyes", "_Face_Calm", "_Face_Sad", "_Face_Happy",
    "_Arm_R", "_Forearm_R", "_Arm_L", "_Forearm_L",
)
GOODS = ("Egg", "Noodles", "Soap", "SoySauce", "Bag", "Note", "Money_Pile")
# The game looks these up by name (apps/web/src/shift3d).
NEEDED = {
    *(person + part for person in PEOPLE for part in PARTS),
    *GOODS,
    *("Shadow_" + good for good in GOODS),
    "Shadow_Person", "Shadow_Hand",
    "Oyen_Body", "Oyen_Head", "Oyen_Tail", "Sachets_Pink", "Sachets_Green",
    *(f"Slot_{count}_{i + 1}" for count in (2, 3, 5) for i in range(count)),
    "Place_Station", "Place_Queue_1", "Place_Queue_2", "Place_Offstage", "Place_Nenek",
    "Place_Note", "Place_Pile", "Place_Bag_Waiting", "Place_Bag_Given",
    "Camera_Customer", "Camera_Work", "Camera_Pay",
}

missing = NEEDED - set(bpy.data.objects.keys())
if missing:
    raise SystemExit(f"Not in the scene: {sorted(missing)}")

target = os.path.splitext(bpy.data.filepath)[0] + ".glb"
bpy.ops.export_scene.gltf(
    filepath=target,
    export_format="GLB",
    use_visible=False,
    use_renderable=False,
    export_apply=True,
    export_cameras=True,
    export_lights=False,
    export_animations=False,
    export_texcoords=False,
    export_vertex_color="ACTIVE",
    export_all_vertex_colors=False,
)
print(target, os.path.getsize(target))

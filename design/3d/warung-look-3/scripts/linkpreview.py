# The pictures that linkpreview.ts makes the link preview and the icons from: Nenek and the cousins before
# the warung, with room at the left for the logo, and Oyen alone on the counter.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/linkpreview.py -- /tmp/preview
# Writes preview.png, icon.png and face.png to that folder. SCALE=1 makes a draft.
import os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; MARK='PICTURES={'
code=open(HERE+'story.py').read(); assert code.count(MARK)==1
ns=dict(__file__=HERE+'story.py'); exec(code.split(MARK)[0],ns)
exec('''
DRAFT=float(os.environ.get('SCALE',4))/4
stage(dict(Bimo=(-1.18,-.82,12,'StoryCheer',1),Nenek=(-.34,-.62,0,'StoryHand0',1),Tala=(.42,-.84,-8,'StoryCheer',1)))
look((-1.04,-8,2.1),6.1,40); cam.data.shift_y=0; shot(OUT+'preview.png',1200,630,2*DRAFT)
stage({},sign=False); o=D['Oyen']; o.location=(0,-.06,CT); o.rotation_euler=(0,0,0); o.scale=(1.15,)*3; bpy.context.view_layer.update()
# the shelves behind him go soft, so that he stands out at the size of an icon
cam.data.dof.use_dof=True; cam.data.dof.focus_distance=4.8; cam.data.dof.aperture_fstop=1.1
look((.07,-5,1.565),7,12.2); cam.data.shift_y=0; shot(OUT+'icon.png',512,512,2*DRAFT)
look((0,-5,1.745),7,5.1); cam.data.shift_y=0; shot(OUT+'face.png',192,192,2*DRAFT)
''',{**ns,'os':os})

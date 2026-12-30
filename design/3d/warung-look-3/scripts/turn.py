# The picture behind the portrait screen, "Putar HP-mu untuk main": Oyen alone on the counter of the warung.
# Run from this folder's parent:
#   $B -b --factory-startup -P scripts/turn.py -- /tmp/turn ../../../apps/web/src/turn
# Writes the large picture to the first folder. With a second one, it also writes the file of the game
# there. It needs ffmpeg. SCALE=1 makes a draft, without the file of the game.
import os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; SCALE=float(os.environ.get('SCALE',4)); MARK='PICTURES={'
code=open(HERE+'story.py').read(); assert code.count(MARK)==1
ns=dict(__file__=HERE+'story.py'); exec(code.split(MARK)[0],ns)
# 3 to 4, as an upright tablet. A phone shows the whole height and less of the sides
exec('''
stage({},sign=False); o=D['Oyen']; o.location=(0,-.06,CT); o.rotation_euler=(0,0,0); o.scale=(1.15,)*3; bpy.context.view_layer.update()
look((0,-5,1.62),7,13); cam.data.shift_y=0
shot(OUT+'turn.png',450,600,SCALE)
if GAME and SCALE==4: webp(OUT+'turn.png',GAME+'turn.webp',60)
''',{**ns,'SCALE':SCALE})

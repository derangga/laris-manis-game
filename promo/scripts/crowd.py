# Draws media/everyone.png: every customer, as at the end of the game, by the same camera with a wider view.
#   cd promo && /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P scripts/crowd.py -- media
# It runs the script of the ending for this scene alone, which then writes nothing into the game.
import os

# How much more it shows at each side and below, where the picture of the game is 844 wide.
SIDE, LOW = 240, 140

os.environ["ONLY_SCENE"] = "3"
os.environ.setdefault("SCALE", "2.4")
__file__ = os.path.abspath(__file__ + "/../../../design/3d/warung-look-3/scripts/storyending.py")
code = open(__file__).read()
draws = "shot(OUT+'ending-%d.png'%k,W,ALL,SCALE)"
assert code.count(draws) == 1, "storyending.py must draw its pictures in one line"


def wider(data, width):
    full = width + 2 * SIDE
    data.angle = 2 * math.atan(math.tan(data.angle / 2) * full / width)
    data.shift_y = (data.shift_y * width - LOW / 2) / full
    return full


exec(code.replace(draws, "shot(OUT+'everyone.png',wider(cam.data,W),ALL+LOW,SCALE)"))

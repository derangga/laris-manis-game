"""Writes the weight of Grandstander that the videos use, as TrueType, from the game's own font."""

import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

WEIGHT = 900
font = instantiateVariableFont(TTFont(sys.argv[1]), {"wght": WEIGHT}, updateFontNames=False)
font["OS/2"].usWeightClass = WEIGHT
# The file is named after its thinnest weight, and fframes looks for the name of the family.
names = font["name"]
for name_id, text in ((1, "Grandstander"), (2, "Regular"), (4, "Grandstander"), (6, f"Grandstander-{WEIGHT}")):
    names.setName(text, name_id, 3, 1, 0x409)
for name_id in (16, 17, 21, 22, 25):
    names.removeNames(nameID=name_id)
font.flavor = None
Path("media").mkdir(exist_ok=True)
font.save(f"media/Grandstander-{WEIGHT}.ttf")

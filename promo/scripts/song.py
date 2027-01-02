"""Writes the song of the promo, media/song.wav: 30 bars at 128 beats a minute, so 56.25 seconds.

The notes are written here, FluidSynth plays them with the FluidR3 sounds, and the mix is made here,
by SoX (reverb) and by FFmpeg (the last loudness). The melody is the one of World 1, from
apps/web/src/sound/tracks.ts. Run it in `nix develop .#promo`.
"""

import os
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import mido
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000
BPM = 128
BEAT = 60 / BPM
LENGTH = int(56.25 * SR)
OUT = Path("media/song.wav")
WORK = Path(tempfile.mkdtemp(prefix="song-"))
rng = np.random.default_rng(12)

CHORDS = {
    "C": (48, 60, 64, 67), "Am": (45, 57, 60, 64), "F": (41, 57, 60, 65), "G": (43, 59, 62, 67),
    "Dm": (50, 57, 62, 65), "Em": (40, 59, 64, 67), "A": (45, 57, 61, 64),
}
# As in tracks.ts: "1" is C5, "8" is C6, and a dot is a rest.
SIGNS = "0123456789a"
SCALE = [71, 72, 74, 76, 77, 79, 81, 83, 84, 86, 88]

stems: dict[str, list[tuple[float, float, int, int]]] = {}


def note(stem, beat, length, midi, velocity):
    """`beat` counts from the start of the song."""
    late = 0 if beat == 0 else rng.normal(0, 0.006)
    loud = int(np.clip(velocity + rng.normal(0, 4), 1, 127))
    stems.setdefault(stem, []).append((max(0, beat + late), length, midi, loud))


def tune(stem, bar, signs, velocity=100, up=0, length=0.45):
    for step, sign in enumerate(signs):
        if sign != ".":
            accent = 10 if step % 4 == 0 else 0
            note(stem, bar * 4 + step / 2, length, SCALE[SIGNS.index(sign)] + up, velocity + accent)


def strum(stem, beat, chord, velocity, length=0.2, up=0):
    for i, midi in enumerate(CHORDS[chord][1:]):
        note(stem, beat + i * 0.018, length, midi + up, velocity)


def drums(bar, pattern, midi, velocity, stem="kit"):
    """One sign for each sixteenth: x a hit, o a lighter one."""
    for step, sign in enumerate(pattern):
        if sign in "xo":
            note(stem, bar * 4 + step / 4, 0.1, midi, velocity if sign == "x" else velocity - 30)


KICK, SNARE, CLAP, HAT, OPEN, CRASH = 36, 40, 39, 42, 46, 49
TAMB, MARACAS, CONGA_MUTE, CONGA, TUMBA = 54, 70, 62, 63, 64
BLOCK, BLOCK_LOW = 76, 77
TOMS = (48, 47, 45, 43)
kicks: list[float] = []


def kick(beat):
    kicks.append(beat)
    note("kit", beat, 0.1, KICK, 118)


def groove(bar, kendang=True):
    for beat in range(4):
        kick(bar * 4 + beat)
    drums(bar, "....x.......x...", SNARE, 104)
    drums(bar, "....x.......x...", CLAP, 118, "claps")
    drums(bar, "..x...x...x...x.", OPEN, 78)
    drums(bar, "x.o.x.o.x.o.x.o.", HAT, 74)
    drums(bar, "xoxoxoxoxoxoxoxo", MARACAS, 78, "shaker")
    if kendang:
        # The gallop of the hand drums of dangdut koplo.
        drums(bar, "x..o..x...x.x.o.", TUMBA, 104, "kendang")
        drums(bar, "..x..x.x..x..x.x", CONGA, 98, "kendang")
        drums(bar, ".o..o...o..o..o.", CONGA_MUTE, 88, "kendang")


def bass(bar, chord, up=0, beats=4):
    root = CHORDS[chord][0] + up - (12 if CHORDS[chord][0] + up >= 48 else 0)
    for step, (sign, above) in enumerate(zip("x.xxx.xx"[: beats * 2], (0, 0, 12, 0, 7, 0, 12, 7))):
        if sign == "x":
            note("bass", bar * 4 + step / 2, 0.38, root + above, 108 if step % 4 == 0 else 92)


def skank(bar, chord, up=0, beats=4):
    for step in range(beats):
        strum("guitar", bar * 4 + step + 0.5, chord, 92, up=up)
    if beats == 4:
        strum("guitar", bar * 4 + 3.25 - 0.5, chord, 66, up=up)


def stab(beat, chord, velocity=112, length=0.3, up=0):
    for midi in CHORDS[chord][1:]:
        note("brass", beat, length, midi + up, velocity)
    note("brass", beat, length, CHORDS[chord][0] + up, velocity - 10)


def crash(beat, velocity=100):
    note("kit", beat, 2, CRASH, velocity)


# Bars 1 and 2, the sum: a tag lands on beats 1 and 3, then three knocks to count in.
for step in range(8):
    note("pizz", step / 2, 0.3, (60, 67, 72, 67)[step % 4], 84 + step * 2)
    note("pizz", 4 + step / 2, 0.3, (59, 67, 74, 67)[step % 4], 96 + step * 2)
for beat, midis in ((0, (72, 76, 79)), (2, (72, 76, 84)), (3, (76, 79, 88))):
    for midi in midis:
        note("marimba", beat, 0.5, midi, 112)
for beat in range(4):
    note("claps", beat, 0.1, CLAP, 104)
    note("bass", beat, 0.4, 36, 92)
drums(0, "..x...x...x...x.", TAMB, 80)
drums(1, "x.o.x.o.x.o.x.o.", TAMB, 84)
for beat in range(4, 7):
    note("blocks", beat, 0.2, BLOCK_LOW, 122)
    note("marimba", beat, 0.3, 67, 104)
    kick(beat)
note("blocks", 7, 0.2, BLOCK, 127)
drums(1, "............oxxx", SNARE, 112)
for step in range(4):
    note("kit", 7 + step / 4, 0.1, TOMS[step], 92 + step * 9)
for step in range(8):
    note("glock", 7 + step / 8, 0.12, 79 + (0, 2, 4, 5, 7, 9, 11, 12)[step], 70 + step * 5)
note("riser", 4.1, 3.9, 60, 108)

# Bars 3 to 10: the tune of World 1, with everyone, and lighter from bar 7, where the sale is.
crash(8, 118)
SONG = (
    (2, "C", "3.5.8.6."), (3, "Am", "5..3...."), (4, "F", "6.86.5.."), (5, "G", "3.2....."),
    (6, "C", "3535.8.."), (7, "Am", "6.5.3..."), (8, "F", "6868.9.."), (9, "G", "5......."),
)
for bar, chord, signs in SONG:
    groove(bar)
    bass(bar, chord)
    skank(bar, chord)
    tune("marimba", bar, signs, 112)
    tune("whistle", bar, signs, 94 if bar < 6 else 74, 12)
    if bar < 6:
        tune("glock", bar, signs, 78, 12)
    for step, above in enumerate((1, 2, 3, 2, 1, 2, 3, 2)):
        note("steel", bar * 4 + step / 2, 0.3, CHORDS[chord][above] + 12, 62)
for beat, chord in ((8, "C"), (8.75, "C"), (9.5, "C"), (12, "Am"), (12.75, "Am"), (13.5, "Am")):
    stab(beat, chord)
# The answers of the brass, where the tune rests.
for beat, midi in ((14, 72), (14.5, 76), (15, 79), (15.5, 81)):
    note("brass", beat, 0.35, midi, 100)
for beat, midi in ((22, 79), (22.5, 77), (23, 74), (23.5, 71)):
    note("brass", beat, 0.35, midi, 100)
    note("steel", beat, 0.3, midi, 92)
crash(16, 88)
drums(5, "............xxxx", SNARE, 100)
crash(24, 100)
for step, midi in enumerate((74, 76, 77, 79, 81, 83)):
    note("steel", 38.5 + step / 4, 0.22, midi, 92 + step * 3)

# Bars 11 to 18, the worlds: two bars each, a hit where it starts, and the melody and the lead that the
# world has in the game. The bakery has a waltz there, so it gets the second part of World 1.
WORLDS = (
    (10, "steel", 10, (("C", "5.356.5."), ("F", "6.468.6."))),
    (12, "marimba", 0, (("Dm", "9..98.6."), ("G", "5......."))),
    (14, "vibes", 0, (("C", "5..8..a."), ("Am", "8.6.3..."))),
    (16, "pizz", 8, (("F", "88.6.4.6"), ("G", "9.75.5.."))),
)
for first, lead, louder, bars in WORLDS:
    crash(first * 4, 96)
    stab(first * 4, bars[0][0], 116, 0.5)
    for bar, (chord, signs) in enumerate(bars, first):
        groove(bar)
        bass(bar, chord)
        skank(bar, chord)
        tune(lead, bar, signs, 104 + louder)
        tune("whistle", bar, signs, 84, 12)
        tune("glock", bar, signs, 78, 12)
for bar in (11, 13, 15):
    drums(bar, "............x.xx", SNARE, 92)
drums(17, "........x.x.xxxx", SNARE, 108)

# Bars 19 to 24, the four cities: 6 beats each, the melody of World 6 with the lead of the city.
CITIES = (
    ("flute", 12, ("F", "88..6.4."), ("C", "55..")), ("vibes", 12, ("Am", "8.65.3.."), ("Em", "55..")),
    ("steel", 0, ("Dm", "46.9.86."), ("G", "5.72")), ("horn", 0, ("F", "4.68.a8."), ("G", "97..")),
)
for bar in range(18, 24):
    groove(bar)
for i, (lead, up, (chord, signs), (turn, rest)) in enumerate(CITIES):
    first = (72 + i * 6) / 4
    crash(first * 4, 96)
    stab(first * 4, chord, 116, 0.4)
    bass(first, chord)
    skank(first, chord)
    bass(first + 1, turn, beats=2)
    skank(first + 1, turn, beats=2)
    tune(lead, first, signs + rest, 116, up, 0.6)
    tune("marimba", first, signs + rest, 84)
drums(23, "........x.x.xxxx", SNARE, 108)

# Bars 25 and 26, the stars: the beat stops for three chimes, which are sounds of the game on beats 1 to 3.
crash(96, 104)
for midi in (48, 60, 64, 67, 72):
    note("vibes", 96, 3, midi, 84)
for beat, midi in ((96, 72), (97, 76), (98, 79)):
    note("glock", beat, 1, midi + 12, 88)
    note("claps", beat, 0.1, CLAP, 92)
    note("pizz", beat, 0.4, midi - 12, 108)
# The gold one, and then the band comes back in.
stab(99, "F", 112, 0.6)
crash(99, 96)
for beat in range(99, 104):
    kick(beat)
    note("claps", beat, 0.1, CLAP, 100)
bass(25, "G")
skank(25, "G")
tune("steel", 25, "5.5.79..", 100)
tune("glock", 25, "5.5.79..", 84, 12)
drums(25, "x.o.x.o.x.o.x.o.", TAMB, 84)
# Up to D, so the last part is brighter than the first.
stab(103, "A", 112, 0.6)
drums(25, "............xxxx", SNARE, 116)
for step in range(4):
    note("kit", 103 + step / 4, 0.1, TOMS[step], 110)

# Bars 27 to 30: the tune again, one tone higher, and home.
crash(104, 122)
for bar, chord, signs in ((26, "C", "3.5.8.6."), (27, "Am", "5..3...."), (28, "F", "6.8.9.a.")):
    groove(bar)
    bass(bar, chord, 2)
    skank(bar, chord, 2)
    tune("marimba", bar, signs, 118, 2)
    tune("whistle", bar, signs, 98, 14)
    tune("glock", bar, signs, 88, 14)
    tune("steel", bar, signs, 96, 2)
for beat, chord in (
    (104, "C"), (104.75, "C"), (105.5, "C"), (108, "Am"), (108.75, "Am"), (109.5, "Am"),
    (112, "F"), (113, "F"), (114, "G"), (115, "G"),
):
    stab(beat, chord, 116, 0.35, 2)
drums(28, "........x.x.xxxx", SNARE, 112)
END = 116
crash(END, 124)
kick(END)
stab(END, "C", 122, 0.9, 2)
for midi in (50, 62, 66, 69, 74, 78):
    note("vibes", END, 3, midi, 100)
    note("guitar", END, 2, midi, 104)
note("bass", END, 1.6, 38, 118)
for lead, midi in (("marimba", 86), ("whistle", 86), ("glock", 98), ("steel", 86)):
    note(lead, END, 1, midi, 112)
for step in range(6):
    note("marimba", END + 0.5 + step / 4, 0.2, (74, 78, 81, 86, 90, 93)[step], 96)
note("claps", END + 2, 0.1, CLAP, 122)
stab(END + 2, "C", 118, 0.25, 2)
kick(END + 2)
note("bass", END + 2, 0.3, 38, 118)

# Of General MIDI, from 0. Each stem: the sound, its volume in dB, where it is from -1 (left) to 1,
# the lowest frequency it keeps, how much goes to the reverb, and how far it ducks under the kick.
# The ones in WIDE also come back a moment later on the other side, as if two people played them.
WIDE = {"guitar": 0.017, "brass": 0.013, "shaker": 0.011, "steel": 0.021, "claps": 0.012}
DRUMS = None
MIX = {
    "kit": (DRUMS, 0.0, 0.0, 30, 0.05, 0.0),
    "claps": (DRUMS, -1.0, 0.0, 300, 0.22, 0.0),
    "shaker": (DRUMS, -5.0, 0.5, 2500, 0.05, 0.3),
    "kendang": (DRUMS, -5.0, -0.5, 110, 0.12, 0.2),
    "blocks": (DRUMS, 1.0, 0.0, 300, 0.3, 0.0),
    "bass": (33, 0.0, 0.0, 35, 0.0, 0.55),
    "guitar": (24, -3.0, -0.8, 180, 0.15, 0.3),
    "pizz": (45, 0.0, 0.2, 150, 0.25, 0.0),
    "marimba": (12, 3.0, 0.2, 180, 0.16, 0.1),
    "whistle": (78, -8.0, -0.1, 400, 0.25, 0.15),
    "glock": (9, -5.0, 0.5, 600, 0.3, 0.1),
    "steel": (114, -6.5, 0.8, 250, 0.2, 0.25),
    "brass": (61, -4.5, 0.0, 130, 0.2, 0.25),
    "flute": (73, 0.0, -0.3, 300, 0.25, 0.0),
    "vibes": (11, -6.0, 0.25, 150, 0.3, 0.0),
    "horn": (60, 1.0, 0.0, 120, 0.25, 0.0),
    "riser": (119, 0.0, 0.0, 200, 0.2, 0.0),
}


def play(stem):
    program = MIX[stem][0]
    channel = 9 if program is DRUMS else 0
    events = []
    for beat, length, midi, velocity in stems[stem]:
        events.append((beat, 1, mido.Message("note_on", channel=channel, note=midi, velocity=velocity)))
        events.append((beat + length, 0, mido.Message("note_off", channel=channel, note=midi)))
    file = mido.MidiFile(ticks_per_beat=960)
    track = mido.MidiTrack()
    file.tracks.append(track)
    track.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(BPM)))
    if program is not DRUMS:
        track.append(mido.Message("program_change", program=program))
    last = 0
    for beat, _, message in sorted(events, key=lambda event: event[:2]):
        tick = round(beat * 960)
        track.append(message.copy(time=tick - last))
        last = tick
    file.save(WORK / f"{stem}.mid")
    subprocess.run(
        ["fluidsynth", "-niq", "-R", "0", "-C", "0", "-g", "0.5", "-r", str(SR), "-O", "float", "-T", "wav",
         "-F", WORK / f"{stem}.wav", os.environ["SOUNDFONT"], WORK / f"{stem}.mid"],
        check=True, stdout=subprocess.DEVNULL,
    )
    samples = wavfile.read(WORK / f"{stem}.wav")[1].astype(np.float64)
    out = np.zeros((LENGTH, 2))
    out[: min(LENGTH, len(samples))] = samples[:LENGTH]
    return out


assert stems.keys() == MIX.keys(), stems.keys() ^ MIX.keys()
with ThreadPoolExecutor(4) as pool:
    played = dict(zip(stems, pool.map(play, stems)))

# A round, deep kick under the one of the kit, which is thin on its own.
time = np.arange(int(0.28 * SR)) / SR
thump = np.sin(2 * np.pi * (48 * time + 110 * 0.035 * (1 - np.exp(-time / 0.035)))) * np.exp(-time / 0.09)
thump *= np.minimum(1, time / 0.002)
pump = np.ones(LENGTH)
low = np.zeros(LENGTH)
dip = 1 - np.exp(-np.arange(int(BEAT * 0.75 * SR)) / SR / 0.09)
for beat in kicks:
    at = int(beat * BEAT * SR)
    low[at : at + len(thump)] += thump[: LENGTH - at]
    span = pump[at : at + len(dip)]
    np.minimum(span, dip[: len(span)], out=span)

dry = np.zeros((LENGTH, 2))
wet = np.zeros((LENGTH, 2))
for stem, (_, volume, side, floor, send, duck) in MIX.items():
    sound = sosfilt(butter(2, floor, "high", fs=SR, output="sos"), played[stem], axis=0)
    # Each one to the same level first, so the volumes above are the balance.
    loud = np.abs(sound).max()
    sound *= 10 ** (volume / 20) * 0.35 / loud
    sound *= (1 - duck + duck * pump)[:, None]
    angle = (side + 1) * np.pi / 4
    middle = sound.mean(axis=1)
    sound = middle[:, None] * [np.cos(angle), np.sin(angle)] * 1.4
    if stem in WIDE:
        late = int(WIDE[stem] * SR)
        sound += np.roll(middle, late)[:, None] * [np.sin(angle), np.cos(angle)] * 0.9
    dry += sound
    wet += sound * send
dry += low[:, None] * 0.42

wavfile.write(WORK / "send.wav", SR, wet.astype(np.float32))
subprocess.run(["sox", "-V1", WORK / "send.wav", WORK / "reverb.wav", "reverb", "-w", "38", "40", "70"], check=True)
room = wavfile.read(WORK / "reverb.wav")[1]
room = room[:LENGTH].astype(np.float64) / (2**31 if room.dtype == np.int32 else 1)
mixed = dry
mixed[: len(room)] += room * 2.2
# The sum stays back and grows, so the drop at bar 3 is a step up.
at = np.arange(LENGTH) / SR / BEAT
mixed *= (10 ** (np.interp(at, [0, 4, 7.9, 8], [-6, -4.5, -2.5, 0]) / 20))[:, None]
mixed = np.tanh(mixed * 1.1)
fade = int(0.35 * SR)
mixed[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
wavfile.write(WORK / "mix.wav", SR, (mixed * 0.9).astype(np.float32))

SHAPE = (
    "equalizer=f=300:t=q:w=1:g=-2,highshelf=f=5000:g=5,"
    "acompressor=threshold=-14dB:ratio=2:attack=15:release=120"
)


def master(gain, *out):
    chain = f"{SHAPE},volume={gain}dB,alimiter=limit=0.8:level=0:attack=3:release=60,ebur128=peak=true"
    log = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-y", "-i", WORK / "mix.wav", "-af", chain, *out],
        check=True, capture_output=True, text=True,
    ).stderr
    return float(log.rsplit("I:", 1)[1].split()[0])


# One gain for the whole song, because loudnorm would make the quiet start as loud as the rest. The
# limiter takes some back, so it is measured twice.
gain = 0.0
for _ in range(2):
    gain += -14 - master(gain, "-f", "null", "-")
print("loudness", master(gain, "-ar", str(SR), "-c:a", "pcm_s16le", OUT), "LUFS")

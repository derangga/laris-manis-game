//! What the scenes share: the beat, the ways to move, and the parts of the shop that are drawn here.

use fframes::{
    Clip, FFramesContext, FontQuery, Frame, Svgr,
    animation::{AnimationRuntime, Easing},
};
use std::sync::LazyLock;

pub const INK: &str = "#12363a";
pub const PAPER: &str = "#ffffff";
pub const CREAM: &str = "#fff4dc";
pub const RED: &str = "#d3322b";
pub const YELLOW: &str = "#f4c542";
pub const RIGHT: &str = "#cdefd8";
pub const PANEL: &str = "#0e4b4f";
pub const HIDDEN: &str = "#ffe9a6";

/// The song has 128 beats a minute, so a beat is 28.125 frames.
const BEAT_FRAMES: f32 = 60.0 * 60.0 / 128.0;

pub fn frame_of(beat: f32) -> usize {
    (beat * BEAT_FRAMES).round() as usize
}

/// Seconds from the start of a scene to a beat of it.
pub fn at(beat: f32) -> f32 {
    beat * BEAT_FRAMES / 60.0
}

/// How many beats of the scene have passed.
pub fn beats(frame: &Frame) -> f32 {
    frame.index as f32 / BEAT_FRAMES
}

static EASE_OUT: LazyLock<AnimationRuntime> = LazyLock::new(|| AnimationRuntime::new(1.0, &Easing::EaseOut));
static EASE_IN: LazyLock<AnimationRuntime> = LazyLock::new(|| AnimationRuntime::new(1.0, &Easing::EaseIn));
static EASE_IN_OUT: LazyLock<AnimationRuntime> = LazyLock::new(|| AnimationRuntime::new(1.0, &Easing::EaseInOut));
static BOUNCE: LazyLock<AnimationRuntime> =
    LazyLock::new(|| AnimationRuntime::new(1.6, &Easing::Spring { mass: 1.0, stiffness: 320.0, damping: 15.0 }));

fn part(now: f32, start: f32, length: f32) -> f32 {
    ((now - start) / length).clamp(0.0, 1.0)
}

/// The four ways to go from 0 to 1. `now`, `start` and `length` are in beats.
pub fn arrive(now: f32, start: f32, length: f32) -> f32 {
    EASE_OUT.solve(&part(now, start, length))
}
pub fn leave(now: f32, start: f32, length: f32) -> f32 {
    EASE_IN.solve(&part(now, start, length))
}
pub fn glide(now: f32, start: f32, length: f32) -> f32 {
    EASE_IN_OUT.solve(&part(now, start, length))
}
/// Goes past 1 and comes back.
pub fn bounce(now: f32, start: f32) -> f32 {
    let seconds = at(now - start);
    if seconds <= 0.0 {
        0.0
    } else if seconds >= 1.6 {
        1.0
    } else {
        BOUNCE.solve(&seconds)
    }
}

pub fn mix(from: f32, to: f32, k: f32) -> f32 {
    from + (to - from) * k
}

/// A slow swing of a hanging sign, in degrees.
pub fn swing(now: f32, degrees: f32) -> f32 {
    (now * std::f32::consts::PI / 2.0).sin() * degrees
}

#[derive(Debug, Clone, Copy)]
pub struct View {
    pub w: f32,
    pub h: f32,
}

impl View {
    pub fn tall(&self) -> bool {
        self.h > self.w
    }
    pub fn pick<T>(&self, wide: T, tall: T) -> T {
        if self.tall() { tall } else { wide }
    }
}

/// Where the camera stands over a recording: its upper left corner in the points of the game, and the
/// pixels of the video for each point.
#[derive(Debug, Clone, Copy)]
pub struct Pose {
    pub x: f32,
    pub y: f32,
    pub scale: f32,
}

pub const fn pose(x: f32, y: f32, scale: f32) -> Pose {
    Pose { x, y, scale }
}

impl Pose {
    pub fn to(self, other: Pose, k: f32) -> Pose {
        pose(mix(self.x, other.x, k), mix(self.y, other.y, k), mix(self.scale, other.scale, k))
    }
}

/// A recording of the game with its size in points.
#[derive(Debug)]
pub struct Footage {
    clip: Clip<'static>,
    size: (f32, f32),
}

impl Footage {
    pub fn phone(file: &'static str) -> Self {
        Footage { clip: Clip::new(file, 0.0..), size: (844.0, 390.0) }
    }
    pub fn square(file: &'static str) -> Self {
        Footage { clip: Clip::new(file, 0.0..), size: (1000.0, 996.0) }
    }
    pub fn wide(file: &'static str) -> Self {
        Footage { clip: Clip::new(file, 0.0..), size: (844.0, 475.0) }
    }
    pub fn starts(mut self, beat: f32) -> Self {
        self.clip = self.clip.at(at(beat));
        self
    }
    /// The recording as the camera at `from` sees it. `left` and `top` move it on the video.
    pub fn draw<'a>(&self, frame: &Frame, ctx: &FFramesContext<'a, '_>, from: Pose, left: f32, top: f32) -> Svgr<'a> {
        let Some(image) = self.clip.image(frame, ctx) else {
            return Svgr::empty();
        };
        fframes::svgr!(<image href={image.href()}
            x={left - from.x * from.scale} y={top - from.y * from.scale}
            width={self.size.0 * from.scale} height={self.size.1 * from.scale} preserveAspectRatio="none" />)
    }
}

/// Words on a sign with the outline of the game's own signs. It pops in at `beat` and can hang crooked.
pub struct Sign {
    pub text: &'static str,
    pub x: f32,
    pub y: f32,
    pub size: f32,
    pub fill: &'static str,
    pub ink: &'static str,
    pub beat: f32,
    pub turn: f32,
    pub swell: f32,
}

pub fn text_width(frame: &mut Frame, ctx: &FFramesContext, text: &'static str, size: f32) -> f32 {
    let font = FontQuery { family: "Grandstander", size: size as usize, weight: 900, ..Default::default() };
    frame.text_width(ctx, font, text).map_or(text.len() as f32 * size * 0.6, |width| width as f32)
}

impl Sign {
    pub fn new(text: &'static str, x: f32, y: f32, size: f32, beat: f32) -> Self {
        Sign { text, x, y, size, beat, fill: CREAM, ink: INK, turn: -1.5, swell: 1.0 }
    }
    pub fn color(mut self, fill: &'static str, ink: &'static str) -> Self {
        self.fill = fill;
        self.ink = ink;
        self
    }
    pub fn turn(mut self, degrees: f32) -> Self {
        self.turn = degrees;
        self
    }
    /// Grows the whole sign. A `size` that changes from frame to frame jumps: words are measured in whole sizes.
    pub fn swell(mut self, times: f32) -> Self {
        self.swell = times;
        self
    }
    pub fn draw<'a>(&self, frame: &mut Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let now = beats(frame);
        if now < self.beat {
            return Svgr::empty();
        }
        let wide = text_width(frame, ctx, self.text, self.size) + self.size * 1.1;
        let high = self.size * 1.55;
        let scale = mix(0.7, 1.0, bounce(now, self.beat)) * self.swell;
        let edge = self.size * 0.09;
        let place = format!("translate({} {}) rotate({}) scale({scale})", self.x, self.y, self.turn);
        fframes::svgr!(<g transform={place} opacity={arrive(now, self.beat, 0.2)}>
            <rect x={-wide / 2.0} y={-high / 2.0 + self.size * 0.1} width={wide} height={high} rx={self.size * 0.3} fill={INK} stroke={INK} stroke-width={edge} />
            <rect x={-wide / 2.0} y={-high / 2.0} width={wide} height={high} rx={self.size * 0.3} fill={self.fill} stroke={INK} stroke-width={edge} />
            <text x="0" y={self.size * 0.37} text-anchor="middle" font-family="Grandstander" font-weight="900" font-size={self.size} fill={self.ink}>{self.text}</text>
        </g>)
    }
}

/// The front of an awning, whose scallops end at `bottom`.
pub fn awning<'a>(view: View, color: &'static str, bottom: f32, height: f32) -> Svgr<'a> {
    let count = view.pick(13, 7);
    let wide = view.w / count as f32;
    let round = wide / 2.0;
    let edge = bottom - round;
    let stripes: Vec<Svgr> = (0..count)
        .map(|i| {
            let x = i as f32 * wide;
            let fill = if i % 2 == 0 { color } else { CREAM };
            fframes::svgr!(<path d={format!("M{x} {} V{edge} A{round} {round} 0 0 0 {} {edge} V{} Z", bottom - height, x + wide, bottom - height)} fill={fill} />)
        })
        .collect();
    fframes::svgr!(<g>
        <path d={format!("M0 {edge} H{} V{} H0 Z", view.w, edge + 14.0)} fill={INK} opacity="0.12" />
        {stripes}
        <rect x="0" y={edge - 16.0} width={view.w} height="16" fill={YELLOW} />
    </g>)
}

/// How long the awning takes to come down, in beats.
pub const DOWN: f32 = 0.8;

/// An awning that rolls down over the picture just before `beat`, and rolls up again on the next one.
pub fn curtain<'a>(view: View, now: f32, beat: f32, color: &'static str) -> Svgr<'a> {
    const UP: f32 = 1.1;
    if now < beat - DOWN || now > beat + UP {
        return Svgr::empty();
    }
    let k = if now < beat { leave(now, beat - DOWN, DOWN * 0.9) } else { 1.0 - glide(now, beat + 0.05, UP - 0.05) };
    let full = view.h + view.pick(90.0, 100.0);
    awning(view, color, full * k, full + 200.0)
}

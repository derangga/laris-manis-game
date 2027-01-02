//! The promo of Laris Manis, 56.25 seconds for 120 beats of the song. One struct for each scene, with its
//! times in beats. Every scene knows a wide and a tall layout.

use fframes::{
    AudioMap, AudioTimestamp::*, AudioTrack, CombinedMediaProvider, Duration, EncoderOptions,
    FFramesContext, Frame, MediaDirectory, MediaProvider, RenderOptions, Scene, Scenes,
    StaticMediaProvider, Svgr, Video, cli, include_media_dir,
};
use fframes_skia_renderer::{
    SkiaFFramesRenderer, SkiaPipelineConfig, metal::SkiaMetalCtx,
};
use std::process::ExitCode;

mod draw;
use draw::*;

include_media_dir!(pub struct Media, "media", stereo);

/// The first beat of each scene, and the end.
const QUIZ: f32 = 0.0;
const TITLE: f32 = 10.0;
const STORY: f32 = 16.0;
const SALE: f32 = 24.0;
const WORLDS: f32 = 40.0;
const CITIES: f32 = 72.0;
const STARS: f32 = 96.0;
const OUTRO: f32 = 104.0;
const END: f32 = 120.0;
/// How long each world and each city stays, in beats.
const WORLD: f32 = 8.0;
const CITY: f32 = 6.0;

fn lasts<'a>(from: f32, to: f32) -> Duration<'a> {
    Duration::Frames(frame_of(to) - frame_of(from))
}

/// The sound of a tap in the game is on the beat of that tap in scripts/capture.ts.
fn sound<'a>(file: &'a str, beat: f32, gain: f32) -> AudioTrack<'a> {
    AudioTrack::new(file, Second(at(beat))..Eof).gain_db(gain)
}

/// A picture of the story, which is 2430 x 2303.
fn picture<'a>(ctx: &FFramesContext<'a, '_>, file: &str, x: f32, y: f32, scale: f32) -> Svgr<'a> {
    let Some(image) = ctx.get_image(file) else {
        return Svgr::empty();
    };
    fframes::svgr!(<image href={image.href()} x={x} y={y} width={2430.0 * scale} height={2303.0 * scale} preserveAspectRatio="none" />)
}

/// The two signs of the logo, which fall into place one after the other.
fn logo<'a>(ctx: &FFramesContext<'a, '_>, now: f32, beat: f32, x: f32, y: f32, width: f32) -> Svgr<'a> {
    let height = width * 236.0 / 460.0;
    let board = |file: &str, lands: f32, turn: f32| {
        let Some(image) = ctx.get_image(file) else {
            return Svgr::empty();
        };
        if now < lands - 0.4 {
            return Svgr::empty();
        }
        // It falls in from above, and rocks for a moment when it lands.
        let fall = leave(now, lands - 0.4, 0.4);
        let rock = (1.0 - bounce(now, lands)) * turn * fall.floor();
        let place = format!(
            "translate({} {}) rotate({}) translate({} {})",
            x + width / 2.0,
            y + height / 2.0 + mix(-height * 2.2, 0.0, fall),
            turn * (1.0 - fall) + rock,
            -width / 2.0,
            -height / 2.0,
        );
        fframes::svgr!(<g transform={place}><image href={image.href()} x="0" y="0" width={width} height={height} /></g>)
    };
    fframes::svgr!(<g>{board("logo-manis.png", beat + 1.0, 7.0)}{board("logo-laris.png", beat, -7.0)}</g>)
}

/// 7 + 5: a card that fills in on the beat, a count of three, and the answer on the drop.
#[derive(Debug)]
struct Quiz {
    view: View,
    shop: Footage,
}

impl Quiz {
    const ANSWER: f32 = 8.0;

    fn card<'a>(&self, frame: &Frame) -> Svgr<'a> {
        let now = beats(frame);
        let unit = self.view.pick(1.0, 0.92);
        let (x, y) = self.view.pick((960.0, 205.0), (540.0, 520.0));
        let solved = now >= Self::ANSWER;
        let cell = |text: &'static str, left: f32, beat: f32, boxed: Option<&'static str>| {
            if now < beat {
                return Svgr::empty();
            }
            let scale = mix(0.5, 1.0, bounce(now, beat));
            let tag = boxed.map(|fill| {
                fframes::svgr!(<g>
                    <rect x="-96" y="-84" width="192" height="180" rx="26" fill={INK} stroke={INK} stroke-width="9" />
                    <rect x="-96" y="-96" width="192" height="180" rx="26" fill={fill} stroke={INK} stroke-width="9" />
                </g>)
            });
            fframes::svgr!(<g transform={format!("translate({left} 0) scale({scale})")}>
                {tag}
                <text x="0" y="48" text-anchor="middle" font-family="Grandstander" font-weight="900" font-size="150" fill={INK}>{text}</text>
            </g>)
        };
        let answer = if solved {
            cell("12", 352.0, Self::ANSWER, Some(RIGHT))
        } else {
            cell("?", 352.0, 3.0, Some(HIDDEN))
        };
        // Three dots go out, one on each knock.
        let dots: Vec<Svgr> = (0..3)
            .filter(|_| (3.0..Self::ANSWER).contains(&now))
            .map(|i| {
                let knock = 4.0 + i as f32;
                let fill = if now >= knock { RED } else { PAPER };
                let big = 1.0 + 0.5 * (arrive(now, knock, 0.12) - arrive(now, knock + 0.12, 0.5));
                fframes::svgr!(<circle cx={(i as f32 - 1.0) * 74.0} cy="176" r={22.0 * big} fill={fill} stroke={INK} stroke-width="8" />)
            })
            .collect();
        let pop = mix(0.86, 1.0, bounce(now + 0.5, 0.0)) * unit;
        fframes::svgr!(<g transform={format!("translate({x} {y}) scale({pop}) rotate({})", swing(now, 0.5))}>
            <rect x="-490" y="-120" width="980" height="270" rx="44" fill={INK} stroke={INK} stroke-width="11" />
            <rect x="-490" y="-136" width="980" height="270" rx="44" fill={CREAM} stroke={INK} stroke-width="11" />
            {cell("7", -352.0, -0.35, Some(PAPER))}
            {cell("+", -176.0, 1.0, None)}
            {cell("5", 0.0, 2.0, Some(PAPER))}
            {cell("=", 176.0, 3.0, None)}
            {answer}
            {dots}
        </g>)
    }
}

impl Scene for Quiz {
    fn duration(&self) -> Duration<'_> {
        lasts(QUIZ, TITLE)
    }
    fn audio(&self) -> AudioMap<'_> {
        AudioMap::from([
            sound("price.wav", 0.0, -3.0),
            sound("price.wav", 2.0, -3.0),
            sound("right.wav", Self::ANSWER, 0.0),
            sound("cloth.wav", 9.5, -6.0),
        ])
    }
    fn render_frame<'a>(&'a self, mut frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let now = beats(&frame);
        let closer = glide(now, 0.0, 8.0);
        let camera = self.view.pick(
            pose(0.0, 46.0, 3.14).to(pose(18.0, 61.0, 3.3), closer),
            pose(0.0, 138.0, 2.36).to(pose(0.0, 172.0, 2.48), closer),
        );
        let yes = self.view.pick((960.0, 455.0, 92.0), (700.0, 795.0, 104.0));
        fframes::svgr!(<g>
            {self.shop.draw(&frame, ctx, camera, 0.0, 0.0)}
            {self.card(&frame)}
            {Sign::new("Pas!", yes.0, yes.1, yes.2, Self::ANSWER + 0.25).color(RED, PAPER).turn(-4.0).draw(&mut frame, ctx)}
        </g>)
    }
}

#[derive(Debug)]
struct Title {
    view: View,
    shop: Footage,
}

impl Title {
    const LOGO: f32 = 1.0;
}

impl Scene for Title {
    fn duration(&self) -> Duration<'_> {
        lasts(TITLE, STORY)
    }
    fn audio(&self) -> AudioMap<'_> {
        AudioMap::from([
            sound("box.wav", Self::LOGO, 0.0),
            sound("box.wav", Self::LOGO + 1.0, 0.0),
            sound("meow.wav", 4.0, -2.0),
        ])
    }
    fn render_frame<'a>(&'a self, mut frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let now = beats(&frame);
        let move_in = glide(now, 0.0, 6.0);
        let camera = self.view.pick(
            pose(151.0, 0.0, 2.77).to(pose(181.0, 14.0, 2.9), move_in),
            pose(495.0, 55.0, 2.18).to(pose(515.0, 75.0, 2.28), move_in),
        );
        let (x, y, width) = self.view.pick((70.0, 130.0, 960.0), (50.0, 210.0, 980.0));
        let words = self.view.pick((560.0, 745.0, 62.0), (540.0, 1480.0, 60.0));
        fframes::svgr!(<g>
            {self.shop.draw(&frame, ctx, camera, 0.0, 0.0)}
            {logo(ctx, now, Self::LOGO, x, y, width)}
            {Sign::new("Bantu Nenek, jadi Jagoan Warung!", words.0, words.1, words.2 * 0.9, 3.0).turn(0.0).draw(&mut frame, ctx)}
        </g>)
    }
}

/// The calculator is dead and the line is long, until the children come.
#[derive(Debug)]
struct Story {
    view: View,
}

impl Story {
    const SAD: f32 = 1.5;
    const HELP: f32 = 4.0;
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        lasts(STORY, SALE)
    }
    fn audio(&self) -> AudioMap<'_> {
        AudioMap::from([
            sound("cloth.wav", 0.0, -8.0),
            sound("again.wav", Self::SAD, 0.0),
            sound("cloth.wav", Self::HELP - 0.3, -6.0),
            sound("hello.wav", Self::HELP + 0.5, -1.0),
        ])
    }
    fn render_frame<'a>(&'a self, mut frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let now = beats(&frame);
        // The camera goes along the line of people to Nenek.
        let along = glide(now, 0.3, self.view.pick(3.2, 2.2));
        let queue = self.view.pick((-20.0, -940.0, 0.88, -218.0), (-10.0, 0.0, 0.834, -930.0));
        let drift = now - Self::HELP;
        let help = self.view.pick((-330.0, -1010.0, 0.97), (-248.0, 225.0, 0.74));
        // The second picture pushes the first one away.
        let push = glide(now, Self::HELP - 0.35, 0.7) * self.view.w;
        let sad = self.view.pick((1230.0, 150.0, 96.0), (540.0, 440.0, 84.0));
        let glad = self.view.pick((960.0, 150.0, 110.0), (540.0, 440.0, 92.0));
        let first = (now < Self::HELP + 0.4).then(|| {
            fframes::svgr!(<g transform={format!("translate({} 0)", -push)}>
                {picture(ctx, "queue.jpg", mix(queue.0, queue.3, along), queue.1, queue.2)}
                {Sign::new("Kalkulator Nenek mati!", sad.0, sad.1, sad.2, Self::SAD).draw(&mut frame, ctx)}
            </g>)
        });
        let second = (now > Self::HELP - 0.4).then(|| {
            let scale = help.2 * (1.0 + 0.012 * drift);
            fframes::svgr!(<g transform={format!("translate({} 0)", self.view.w - push)}>
                <rect x="0" y="0" width={self.view.w} height={self.view.h} fill="#a9dfef" />
                {picture(ctx, "help.jpg", help.0 - 12.0 * drift, help.1 - 18.0 * drift, scale)}
                {Sign::new("Yuk, bantu hitung!", glad.0, glad.1, glad.2, Self::HELP + 0.5).color(RED, PAPER).turn(2.0).draw(&mut frame, ctx)}
            </g>)
        });
        fframes::svgr!(<g>{first}{second}</g>)
    }
}

/// One whole sale: three prices, the sum, the money and the bag.
#[derive(Debug)]
struct Sale {
    view: View,
    shop: Footage,
    /// The number panel of the tall layout, from the wide recording of the same sale.
    panel: Footage,
}

impl Scene for Sale {
    fn duration(&self) -> Duration<'_> {
        lasts(SALE, WORLDS)
    }
    fn audio(&self) -> AudioMap<'_> {
        AudioMap::from([
            sound("price.wav", 0.0, -2.0),
            sound("price.wav", 2.0, -2.0),
            sound("price.wav", 4.0, -2.0),
            sound("key.wav", 8.0, 2.0),
            sound("key.wav", 9.0, 2.0),
            sound("right.wav", 10.5, 0.0),
            sound("money.wav", 12.5, 1.0),
            sound("bag.wav", 13.0, 0.0),
            sound("bye.wav", 13.5, -2.0),
            sound("cloth.wav", WORLDS - SALE - DOWN, -6.0),
        ])
    }
    fn render_frame<'a>(&'a self, mut frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let now = beats(&frame);
        // To the numbers for the sum, and back to the counter for the money.
        let count = glide(now, 4.6, 1.2) - glide(now, 11.2, 1.2);
        let words = Sign::new("Kamu yang hitung!", 0.0, 0.0, 0.0, 5.0).color(RED, PAPER);
        if self.view.tall() {
            // As wide as the shop, so Tala and Nenek are both in it. An awning fills the top until the sum.
            let zoom = 1.7;
            let top_of_shop = mix(228.0, -512.0, count);
            // The panel comes up from below, large enough to read, with the keys 1 to 9.
            let scale = 3.6;
            let (left, wide) = ((self.view.w - 227.0 * scale) / 2.0, 227.0 * scale);
            let top = mix(self.view.h + 14.0, 810.0, count);
            let panel = (count > 0.0).then(|| {
                fframes::svgr!(<g>
                    <rect x="0" y={top} width={self.view.w} height="1200" fill={PANEL} />
                    <rect x="0" y={top - 14.0} width={self.view.w} height="14" fill={YELLOW} />
                    <clipPath id="panel"><rect x={left} y={top} width={wide} height="1200" /></clipPath>
                    <g clip-path="url(#panel)">{self.panel.draw(&frame, ctx, pose(617.0, 0.0, scale), left, top + 10.0)}</g>
                </g>)
            });
            return fframes::svgr!(<g>
                {self.shop.draw(&frame, ctx, pose(0.0, 0.0, zoom), 0.0, top_of_shop)}
                {awning(self.view, RED, top_of_shop + 149.0, 400.0)}
                {panel}
                {Sign { x: 540.0, y: 733.0 * zoom + top_of_shop, size: 88.0, ..words }.draw(&mut frame, ctx)}
            </g>);
        }
        let camera = pose(0.0, 46.0, 3.14).to(pose(151.0, 0.0, 2.77), count);
        fframes::svgr!(<g>
            {self.shop.draw(&frame, ctx, camera, 0.0, 0.0)}
            {Sign { x: mix(1060.0, 690.0, count), y: 120.0, size: 104.0, ..words }.draw(&mut frame, ctx)}
        </g>)
    }
}

/// A shop of a later world and the kind of sum that is new there.
#[derive(Debug)]
struct World {
    view: View,
    from: f32,
    to: f32,
    shop: Footage,
    word: &'static str,
    color: &'static str,
    sounds: &'static [(&'static str, f32)],
}

impl Scene for World {
    fn duration(&self) -> Duration<'_> {
        lasts(self.from, self.to)
    }
    fn audio(&self) -> AudioMap<'_> {
        self.sounds.iter().map(|&(file, beat)| sound(file, beat, -1.0)).collect::<Vec<_>>().into()
    }
    fn render_frame<'a>(&'a self, mut frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let sign = |x, y, size| Sign::new(self.word, x, y, size, 0.6).color(self.color, PAPER);
        if !self.view.tall() {
            // The shop and the number panel side by side, below an awning that holds the word. The panel is
            // a little smaller than in the game, so that its sum is clear of the awning.
            let small = 2.06;
            let left = self.view.w - 232.0 * small;
            let scale = left / 612.0;
            let top = self.view.h - 360.0 * scale;
            let edge = top + 44.0;
            return fframes::svgr!(<g>
                {self.shop.draw(&frame, ctx, pose(0.0, 30.0, scale), 0.0, top)}
                <rect x={left} y="0" width={self.view.w} height={self.view.h} fill={PANEL} />
                <clipPath id="sum"><rect x={left} y="0" width={self.view.w} height={self.view.h} /></clipPath>
                <g clip-path="url(#sum)">{self.shop.draw(&frame, ctx, pose(612.0, 0.0, small), left, edge - 2.0)}</g>
                {awning(self.view, self.color, edge, edge + 200.0)}
                {sign(960.0, top / 2.0 - 8.0, 112.0).color(CREAM, INK).draw(&mut frame, ctx)}
            </g>);
        }
        // The front of a shop: its awning, the counter, a sign, and the number panel below it.
        let (top, scale) = (330.0, self.view.w / 612.0);
        let high = 344.0 * scale;
        let (below, zoom) = (top + high, 3.3);
        let (left, wide) = ((self.view.w - 227.0 * zoom) / 2.0, 227.0 * zoom);
        fframes::svgr!(<g>
            <clipPath id="window"><rect x="0" y={top} width={self.view.w} height={high} /></clipPath>
            <g clip-path="url(#window)">{self.shop.draw(&frame, ctx, pose(0.0, 46.0, scale), 0.0, top)}</g>
            <rect x="0" y={below} width={self.view.w} height={self.view.h} fill={PANEL} />
            <clipPath id="keys"><rect x={left} y={below} width={wide} height={self.view.h} /></clipPath>
            <g clip-path="url(#keys)">{self.shop.draw(&frame, ctx, pose(617.0, 0.0, zoom), left, below + 195.0)}</g>
            <rect x="0" y={below} width={self.view.w} height="16" fill={YELLOW} />
            {awning(self.view, self.color, top + 50.0, top + 250.0)}
            {sign(540.0, below + 88.0, 116.0).turn(-2.0).draw(&mut frame, ctx)}
        </g>)
    }
}

/// Four cities as photos that land on a pile, 6 beats each.
#[derive(Debug)]
struct Cities {
    view: View,
    photos: [(Footage, &'static str); 4],
}

impl Scene for Cities {
    fn duration(&self) -> Duration<'_> {
        lasts(CITIES, STARS)
    }
    fn audio(&self) -> AudioMap<'_> {
        (0..4)
            .flat_map(|i| {
                let lands = i as f32 * CITY;
                [sound("tray.wav", lands, 3.0), sound("scan.wav", lands + 2.5, -2.0)]
            })
            .collect::<Vec<_>>()
            .into()
    }
    fn render_frame<'a>(&'a self, mut frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let now = beats(&frame);
        const TURNS: [f32; 4] = [-3.0, 2.0, -1.5, 1.2];
        const IDS: [&str; 4] = ["photo-1", "photo-2", "photo-3", "photo-4"];
        // What the photo shows, in points of the game, without the bar at the top.
        let (wide, high, scale) = (612.0, 344.0, self.view.pick(2.3, 1.52));
        let (w, h) = (wide * scale, high * scale);
        let pile: Vec<Svgr> = self
            .photos
            .iter()
            .enumerate()
            .filter(|(i, _)| now >= *i as f32 * CITY - 0.2)
            .map(|(i, (footage, name))| {
                let land = bounce(now, i as f32 * CITY - 0.2);
                let place = format!(
                    "translate({} {}) rotate({}) scale({})",
                    self.view.w / 2.0,
                    self.view.h / 2.0 - self.view.pick(50.0, 40.0) + mix(self.view.h * 0.5, 0.0, land),
                    mix(TURNS[i] * 4.0, TURNS[i], land),
                    mix(1.25, 1.0, land),
                );
                fframes::svgr!(<g transform={place}>
                    <rect x={-w / 2.0 - 30.0} y={-h / 2.0 - 30.0} width={w + 60.0} height={h + 178.0} rx="18" fill={PAPER} stroke={INK} stroke-width="9" />
                    <clipPath id={IDS[i]}><rect x={-w / 2.0} y={-h / 2.0} width={w} height={h} rx="8" /></clipPath>
                    <g clip-path={format!("url(#{})", IDS[i])}>{footage.draw(&frame, ctx, pose(0.0, 46.0, scale), -w / 2.0, -h / 2.0)}</g>
                    <text x="0" y={h / 2.0 + 112.0} text-anchor="middle" font-family="Grandstander" font-weight="900" font-size="108" fill={INK}>{*name}</text>
                </g>)
            })
            .collect();
        // The lattice of Nenek's counter, as the table.
        fframes::svgr!(<g>
            <defs><pattern id="lattice" width="120" height="120" patternUnits="userSpaceOnUse">
                <rect width="120" height="120" fill="#7d4a22" />
                <path d="M0 60 L60 0 L120 60 L60 120 Z" fill="none" stroke="#f2c230" stroke-width="7" opacity="0.45" />
                <circle cx="60" cy="60" r="11" fill="#f2c230" opacity="0.5" />
            </pattern></defs>
            <rect x="0" y="0" width={self.view.w} height={self.view.h} fill="url(#lattice)" />
            {pile}
            {self.view.tall().then(|| Sign::new("Buka cabang di 4 kota!", 540.0, 330.0, 78.0, 0.6).draw(&mut frame, ctx))}
        </g>)
    }
}

#[derive(Debug)]
struct Stars {
    view: View,
    all: Footage,
    board: Footage,
    shop: Footage,
}

impl Scene for Stars {
    fn duration(&self) -> Duration<'_> {
        lasts(STARS, OUTRO)
    }
    fn audio(&self) -> AudioMap<'_> {
        AudioMap::from([
            sound("star-1.wav", 0.0, 2.0),
            sound("star-2.wav", 1.0, 2.0),
            sound("star-3.wav", 2.0, 2.0),
            sound("gold.wav", 3.0, 1.0),
            sound("cloth.wav", OUTRO - STARS - DOWN, -6.0),
        ])
    }
    fn render_frame<'a>(&'a self, frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let now = beats(&frame);
        let closer = now / 8.0;
        if !self.view.tall() {
            return self.all.draw(&frame, ctx, pose(0.0, 0.0, 2.275).to(pose(8.0, 6.0, 2.32), closer), 0.0, 0.0);
        }
        // The board with the stars, and below it the shop with Tala, Nenek and Oyen.
        let (top, below) = (150.0, 880.0);
        fframes::svgr!(<g>
            {self.board.draw(&frame, ctx, pose(18.0, 22.0, 2.14).to(pose(20.0, 24.0, 2.16), closer), 0.0, top)}
            <clipPath id="shop"><rect x="0" y={below} width={self.view.w} height={self.view.h} /></clipPath>
            <g clip-path="url(#shop)">{self.shop.draw(&frame, ctx, pose(400.0, 45.0, 2.43).to(pose(404.0, 48.0, 2.47), closer), 0.0, below)}</g>
            <rect x="0" y={below} width={self.view.w} height="16" fill={YELLOW} />
            {awning(self.view, RED, top + 50.0, top + 250.0)}
        </g>)
    }
}

/// Everyone at the warung, the name of the game, and where to play it.
#[derive(Debug)]
struct Outro {
    view: View,
}

impl Outro {
    const LOGO: f32 = 3.0;
    const FREE: f32 = 5.0;
    const ADDRESS: f32 = 6.5;
}

impl Scene for Outro {
    fn duration(&self) -> Duration<'_> {
        lasts(OUTRO, END)
    }
    fn audio(&self) -> AudioMap<'_> {
        AudioMap::from([
            sound("box.wav", Self::LOGO, 0.0),
            sound("box.wav", Self::LOGO + 1.0, 0.0),
            sound("price.wav", Self::FREE, -2.0),
            sound("price.wav", Self::ADDRESS, -2.0),
            sound("meow.wav", 14.0, 2.0),
        ])
    }
    fn render_frame<'a>(&'a self, mut frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let now = beats(&frame);
        // From close by back to where every customer is in the picture, with the sky for the name.
        // Where their feet are, and how large they stand.
        let back = glide(now, 1.6, 2.0);
        let near = self.view.pick((1002.0, 2.5), (1650.0, 2.5));
        let far = self.view.pick((1055.0, 1.8), (1700.0, 1.34));
        let feet = mix(near.0, far.0, back);
        let scale = mix(near.1, far.1, back) * (1.0 + 0.0016 * (now - 3.6).max(0.0));
        let (x, y, width) = self.view.pick((70.0, 50.0, 700.0), (90.0, 190.0, 900.0));
        let free = self.view.pick((1360.0, 120.0, 70.0), (540.0, 785.0, 74.0));
        let address = self.view.pick((1360.0, 285.0, 74.0), (540.0, 965.0, 76.0));
        // The address breathes, so the last picture is not a still.
        let breath = 1.0 + 0.02 * ((now - 9.0) * std::f32::consts::FRAC_PI_2).sin() * glide(now, 9.0, 1.5);
        fframes::svgr!(<g>
            <rect x="0" y="0" width={self.view.w} height={self.view.h} fill="#a9dfef" />
            {self.everyone(ctx, feet, scale)}
            {logo(ctx, now, Self::LOGO, x, y, width)}
            {Sign::new("Main gratis, tanpa iklan", free.0, free.1, free.2, Self::FREE).turn(-1.5).draw(&mut frame, ctx)}
            {Sign::new("larismanis.rangga.site", address.0, address.1, address.2, Self::ADDRESS).color(RED, PAPER).turn(0.0).swell(breath).draw(&mut frame, ctx)}
        </g>)
    }
}

impl Outro {
    /// The picture of scripts/crowd.py, 1324 x 940. In it their middle is at 698 and their feet at 745.
    fn everyone<'a>(&self, ctx: &FFramesContext<'a, '_>, feet: f32, scale: f32) -> Svgr<'a> {
        let Some(image) = ctx.get_image("everyone.png") else {
            return Svgr::empty();
        };
        let (x, y) = (self.view.w / 2.0 - 698.0 * scale, feet - 745.0 * scale);
        fframes::svgr!(<image href={image.href()} x={x} y={y} width={1324.0 * scale} height={940.0 * scale} preserveAspectRatio="none" />)
    }
}

#[derive(Debug)]
pub struct Promo<const W: usize, const H: usize> {
    view: View,
    quiz: Quiz,
    title: Title,
    story: Story,
    sale: Sale,
    worlds: [World; 4],
    cities: Cities,
    stars: Stars,
    outro: Outro,
}

const TARP: &str = "#2f9460";
const PINK: &str = "#e9559a";
const PURPLE: &str = "#7a3fa0";
const ORANGE: &str = "#ef7d1a";
const SOGAN: &str = "#7d4a22";

impl<const W: usize, const H: usize> Promo<W, H> {
    fn new() -> Self {
        let view = View { w: W as f32, h: H as f32 };
        let pick = |wide, tall| if view.tall() { Footage::square(tall) } else { Footage::phone(wide) };
        let world = |order: usize, file, word, color, sounds| {
            let from = WORLDS + order as f32 * WORLD;
            World { view, from, to: from + WORLD, shop: Footage::phone(file), word, color, sounds }
        };
        Promo {
            view,
            quiz: Quiz { view, shop: pick("quiz-phone.mp4", "quiz-tall.mp4") },
            title: Title { view, shop: pick("title-phone.mp4", "title-tall.mp4") },
            story: Story { view },
            sale: Sale {
                view,
                shop: pick("sale-phone.mp4", "sale-tall.mp4"),
                panel: Footage::phone("sale-phone.mp4"),
            },
            worlds: [
                world(0, "market-phone.mp4", "Kembalian", TARP,
                    &[("coin.wav", 2.5), ("coin.wav", 4.0), ("right.wav", 5.5)]),
                world(1, "bakery-phone.mp4", "Perkalian", PINK,
                    &[("price.wav", 1.5), ("key.wav", 3.5), ("key.wav", 4.5), ("right.wav", 5.5)]),
                world(2, "minimarket-phone.mp4", "Dua antrean", PURPLE,
                    &[("hello.wav", 1.0), ("scan.wav", 3.5), ("key.wav", 5.0), ("key.wav", 6.0), ("right.wav", 6.75)]),
                world(3, "hypermarket-phone.mp4", "Diskon", ORANGE,
                    &[("scan.wav", 1.5), ("key.wav", 3.5), ("key.wav", 4.5), ("right.wav", 5.5)]),
            ],
            cities: Cities {
                view,
                photos: [
                    (Footage::phone("bandung-phone.mp4"), "Bandung"),
                    (Footage::phone("yogya-phone.mp4").starts(CITY - 0.2), "Yogyakarta"),
                    (Footage::phone("bali-phone.mp4").starts(CITY * 2.0 - 0.2), "Bali"),
                    (Footage::phone("jakarta-phone.mp4").starts(CITY * 3.0 - 0.2), "Jakarta"),
                ],
            },
            stars: Stars {
                view,
                all: Footage::wide("stars-all-wide.mp4"),
                board: Footage::wide("stars-board-wide.mp4"),
                shop: Footage::wide("stars-shop-wide.mp4"),
            },
            outro: Outro { view },
        }
    }
}

impl<const W: usize, const H: usize> Video for Promo<W, H> {
    const FPS: usize = 60;
    const WIDTH: usize = W;
    const HEIGHT: usize = H;

    fn duration(&self) -> Duration<'_> {
        Duration::Auto
    }
    fn audio(&self) -> AudioMap<'_> {
        AudioMap::from([AudioTrack::new("song.wav", Second(0.0)..Eof).gain_db(-2.1)])
    }
    fn define_scenes(&self) -> Scenes<'_> {
        let mut scenes: Vec<&dyn Scene> = vec![&self.quiz, &self.title, &self.story, &self.sale];
        scenes.extend(self.worlds.iter().map(|world| world as &dyn Scene));
        scenes.extend([&self.cities as &dyn Scene, &self.stars, &self.outro]);
        Scenes::from(scenes)
    }
    fn render_frame<'a>(&'a self, frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let now = frame.index as f32 / frame_of(1000.0) as f32 * 1000.0;
        let cuts = [
            (TITLE, RED),
            (WORLDS, TARP),
            (WORLDS + WORLD, PINK),
            (WORLDS + 2.0 * WORLD, PURPLE),
            (WORLDS + 3.0 * WORLD, ORANGE),
            (CITIES, SOGAN),
            (OUTRO, RED),
        ];
        let curtains: Vec<Svgr> = cuts.iter().map(|&(beat, color)| curtain(self.view, now, beat, color)).collect();
        fframes::svgr!(<svg xmlns="http://www.w3.org/2000/svg" width={W} height={H}>
            <rect width={W} height={H} fill={CREAM} />
            {ctx.render_scenes(&frame)}
            {curtains}
        </svg>)
    }
}

pub fn run<const W: usize, const H: usize>() -> ExitCode {
    let embedded = Media::prepare().expect("media");
    let folder = MediaDirectory::read_folder("footage").expect("run scripts/capture.ts first");
    let footage = folder.process_media_source().expect("footage");
    let media = CombinedMediaProvider::from([&embedded as &dyn MediaProvider, &footage]);
    let video = Promo::<W, H>::new();
    let gpu = SkiaMetalCtx::new(W, H).expect("GPU context");
    cli::new(
        &video,
        RenderOptions {
            media: Some(&media),
            video_encoder_options: EncoderOptions {
                // Apple's hardware encoder: the x264 of nixpkgs does not match the prebuilt ffmpeg.
                preferred_encoder: Some("h264_videotoolbox"),
                bitrate: Some(20_000_000),
                ..Default::default()
            },
            ..Default::default()
        },
    )
    .backend(
        SkiaFFramesRenderer::new_metal(
            &gpu,
            SkiaPipelineConfig::default(),
        )
        .expect("skia renderer"),
    )
    .preview(fframes_native_player::cli_preview)
    .run()
}

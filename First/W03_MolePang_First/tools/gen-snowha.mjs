// Data/Snowha.json 생성 스크립트 : node tools/gen-snowha.mjs
// ★ 에디터에서 Snowha.json 을 고친 뒤에는 다시 돌리지 않는다 (옮긴 위치·크기가 사라진다).
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = 720, H = 1280;

// ---------------- 리소스 ----------------
const IMG = "Resources/Images/";
const ResImage = [
    { GroupName: "Game", Path: IMG, Filename: "bg.webp",     FrameX: 1, FrameY: 1, width: 720, height: 1280 },
    { GroupName: "Game", Path: IMG, Filename: "mole.webp",   FrameX: 2, FrameY: 2, width: 360, height: 360 },
    { GroupName: "Game", Path: IMG, Filename: "hole.webp",   FrameX: 1, FrameY: 1, width: 220, height: 118 },
    { GroupName: "Game", Path: IMG, Filename: "hammer.webp", FrameX: 1, FrameY: 1, width: 150, height: 166 },
    { GroupName: "UI",   Path: IMG, Filename: "star.webp",   FrameX: 1, FrameY: 1, width: 64,  height: 62 },
    { GroupName: "UI",   Path: IMG, Filename: "clock.webp",  FrameX: 1, FrameY: 1, width: 64,  height: 69 },
];
const R = { Bg: 0, Mole: 1, Hole: 2, Hammer: 3, Star: 4, Clock: 5 };

const SND = "Resources/Sound/";
const ResSound = ["BGM:bgm", "Click:click", "Miss:miss", "Pop:pop", "Star:star", "Tick:tick", "Win:win"]
    .map(s => { const [Name, f] = s.split(":"); return { Name, Path: SND, Filename: f + ".m4a" }; });

const ResFont = [{ Family: "Jua", Source: "google", Url: "https://fonts.googleapis.com/css2?family=Jua&display=swap", Path: "", Filename: "" }];

const F = px => `${px}px "Jua", sans-serif`;
function Style(Name, px, align, fill, stroke = "", sw = 0, shadow = false) {
    return {
        Name, Font: F(px), TextBaseline: "middle", TextAlign: align, FillStyle: fill, StrokeStyle: stroke || "#000000", StrokeWidth: sw,
        ShadowColor: "rgba(0,0,0,0.35)", ShadowBlur: shadow ? 4 : 0, ShadowOffsetX: 0, ShadowOffsetY: shadow ? 5 : 0,
        GradientType: 0, GradientColors: [], GradientColorsPos: [],
    };
}
const ResTextStyle = [
    { ...Style("Title", 104, "center", "#FFE14D", "#6B3A1A", 9, true), GradientType: 2, GradientColors: ["#FFF27A", "#FFB300"], GradientColorsPos: [0, 1] },
    Style("Sub", 38, "center", "#FFFFFF", "#6B3A1A", 5),
    Style("Hud", 52, "left", "#FFFFFF", "#5A3214", 6),
    Style("Button", 48, "center", "#FFFFFF", "#2D5A1B", 4),
    Style("Combo", 58, "center", "#FFF6C8", "#E0561B", 7, true),
    Style("Popup", 46, "center", "#FFE14D", "#6B3A1A", 6),
    Style("ResultTitle", 84, "center", "#FFB300", "#6B3A1A", 7, true),
    Style("Label", 40, "left", "#7A4A24"),
    Style("Value", 48, "right", "#E0561B", "#FFFFFF", 4),
    Style("NewRecord", 46, "center", "#FF3B6B", "#FFFFFF", 6, true),
];
const TS = Object.fromEntries(ResTextStyle.map((s, i) => [s.Name, i]));

const ResText = [];
// ---------------- 오브젝트 도우미 ----------------
function O(Name, x, y, w, h, ObjectType, ResIdx, opt = {}) {
    return {
        Name, x, y, Rotation: 0, Frame: opt.Frame ?? 0, width: w, height: h, Visible: opt.Visible ?? true,
        ResIdx, Click: opt.Click ?? 0, ObjectType, Color: opt.Color ?? [1, 1, 1, 1], Radius: opt.Radius ?? 0,
    };
}
const Img = (n, x, y, w, h, r, opt) => O(n, x, y, w, h, 0, r, opt);
const Box = (n, x, y, w, h, color, opt = {}) => O(n, x, y, w, h, 6, 0, { ...opt, Color: color });
const Area = (n, x, y, w, h, click) => O(n, x, y, w, h, 4, 0, { Click: click });
function Txt(n, x, y, w, h, text, style, opt = {}) {
    ResText.push({ Text: text, StyleIndex: TS[style], LineHeight: h, MaxLine: 1 });
    return O(n, x, y, w, h, 1, ResText.length - 1, opt);
}
function Paper(Name, Obj, opt = {}) {
    return {
        Name, x: 0, y: 0, Visible: opt.Visible ?? false, UseKey: false, UseMouse: opt.UseMouse ?? true,
        Direction: opt.Direction ?? 0, Movement: opt.Movement ?? 0, Parent: opt.Parent ?? "",
        UseScissor: !!opt.ClipRect, ClipRect: opt.ClipRect ?? [0, 0, W, H], ScrollType: 0, ScrollBar: false,
        BackColor: opt.BackColor ?? [0, 0, 0, 0], BlockInput: opt.BlockInput ?? false, Obj,
    };
}

// 판 배치 (Modules/Define.js 의 zBoard 와 같은 값)
const HoleX = [15, 250, 485], HoleY = [530, 785, 1040];
const HOLE_W = 220, HOLE_H = 118, MOLE = 180, CLIP_BOTTOM = 68, CLIP_TOP = 150;

const GREEN = [0.35, 0.72, 0.24, 1], BLUE = [0.27, 0.58, 0.9, 1];

// ---------------- Title ----------------
const Title = Paper("Title", [
    Img("Bg", 0, 0, W, H, R.Bg),
    Txt("TitleText", 40, 150, 640, 140, "두더지 팡!", "Title"),
    Txt("SubText", 40, 300, 640, 56, "30초 동안 두더지를 잡아라!", "Sub"),
    Img("MoleL", 80, 660, MOLE, MOLE, R.Mole, { Frame: 0 }),
    Img("HoleL", 60, 790, HOLE_W, HOLE_H, R.Hole),
    Img("MoleR", 460, 680, MOLE, MOLE, R.Mole, { Frame: 2 }),
    Img("HoleR", 440, 790, HOLE_W, HOLE_H, R.Hole),
    Img("Hammer", 285, 470, 150, 166, R.Hammer),
    Box("BestBack", 160, 940, 400, 70, [0, 0, 0, 0.25], { Radius: 35 }),
    Img("BestStar", 180, 944, 64, 62, R.Star),
    Txt("BestText", 230, 945, 320, 60, "최고 기록 0", "Sub"),
    Box("BtnStart", 160, 1060, 400, 116, GREEN, { Radius: 58, Click: 7 }),
    Txt("BtnStartText", 160, 1060, 400, 116, "시작하기", "Button"),
], { Visible: true });

// ---------------- Play ----------------
const playObj = [
    Img("Bg", 0, 0, W, H, R.Bg),
    Area("Field", 0, 160, W, H - 160, 1),
    Box("HudBack", 20, 30, 680, 110, [1, 1, 1, 0.5], { Radius: 40 }),
    Img("StarIcon", 44, 54, 64, 62, R.Star),
    Txt("ScoreText", 118, 50, 280, 70, "0", "Hud"),
    Img("ClockIcon", 470, 51, 64, 69, R.Clock),
    Txt("TimeText", 544, 50, 140, 70, "30", "Hud"),
    Txt("ComboText", 110, 175, 500, 80, "", "Combo", { Visible: false }),
];
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
    playObj.push(Img("Hole" + (r * 3 + c), HoleX[c], HoleY[r], HOLE_W, HOLE_H, R.Hole));
const Play = Paper("Play", playObj);

// 줄마다 두더지 Paper (구멍 입구 아래는 잘려서 구멍에서 나오는 것처럼 보인다)
const Rows = [0, 1, 2].map(r => Paper("PlayRow" + r,
    [0, 1, 2].map(c => Img("Mole" + c, HoleX[c] + (HOLE_W - MOLE) / 2, HoleY[r] + CLIP_BOTTOM, MOLE, MOLE, R.Mole, { Click: 1 })),
    { Parent: "Play", ClipRect: [0, HoleY[r] - CLIP_TOP, W, CLIP_TOP + CLIP_BOTTOM] }));

const fxObj = [Img("Hammer", 0, 0, 150, 166, R.Hammer, { Visible: false })];
for (let i = 0; i < 6; i++) fxObj.push(Txt("Float" + i, 0, 0, 200, 60, "+10", "Popup", { Visible: false }));
const PlayFx = Paper("PlayFx", fxObj, { Parent: "Play", UseMouse: false });

// ---------------- Result (팝업) ----------------
const Result = Paper("Result", [
    Box("Panel", 70, 230, 580, 880, [1, 0.97, 0.88, 1], { Radius: 44 }),
    Box("PanelLine", 90, 250, 540, 840, [1, 0.85, 0.5, 0.35], { Radius: 34 }),
    Img("Star0", 236, 270, 64, 62, R.Star),
    Img("Star1", 328, 250, 64, 62, R.Star),
    Img("Star2", 420, 270, 64, 62, R.Star),
    Txt("TitleText", 70, 340, 580, 110, "시간 종료!", "ResultTitle"),
    Box("Row0", 120, 480, 480, 84, [1, 0.88, 0.65, 0.6], { Radius: 24 }),
    Txt("LabelScore", 145, 487, 220, 70, "점수", "Label"),
    Txt("ScoreValue", 330, 487, 245, 70, "0", "Value"),
    Box("Row1", 120, 580, 480, 84, [1, 0.88, 0.65, 0.6], { Radius: 24 }),
    Txt("LabelCombo", 145, 587, 220, 70, "최고 콤보", "Label"),
    Txt("ComboValue", 330, 587, 245, 70, "0", "Value"),
    Box("Row2", 120, 680, 480, 84, [1, 0.88, 0.65, 0.6], { Radius: 24 }),
    Txt("LabelBest", 145, 687, 220, 70, "최고 기록", "Label"),
    Txt("BestValue", 330, 687, 245, 70, "0", "Value"),
    Txt("NewRecord", 70, 780, 580, 70, "신기록!", "NewRecord", { Visible: false }),
    Box("BtnRetry", 140, 860, 440, 104, GREEN, { Radius: 52, Click: 7 }),
    Txt("BtnRetryText", 140, 860, 440, 104, "다시 하기", "Button"),
    Box("BtnHome", 140, 980, 440, 104, BLUE, { Radius: 52, Click: 7 }),
    { ...Txt("BtnHomeText", 140, 980, 440, 104, "처음으로", "Button") },
], { Direction: 5, Movement: 27, BackColor: [0, 0, 0, 0.6], BlockInput: true });

// ---------------- 파티클 ----------------
function P(o) {
    return {
        ResImage: [6, -1], Width: 10, Height: 10, Gravity: [0, 0],
        CreateInstanceCount: 10, IncreaseCount: 0, CreateInstanceInterval: 0, InstanceLifeTime: 0.6, CreateCount: 1,
        ParticleRotationType: 0, ParticleCreateType: 1, RotationDirection: 0, RotationSpeed: 0,
        StartScale: [1, 1], EndScale: [1, 1], MotionScale: 0, StartColor: [1, 1, 1, 1], EndColor: [1, 1, 1, 0],
        Speed: 1, Force: 100, SpreadStartAngle: 0, SpreadEndAngle: 360, AngleInterval: 30,
        PositionScope: [10, 10], MoveType: 5, MaxFrame: 0, FrameSpeed: 0,
        Radius: 0, LifeTimeRandom: 0.2, ScaleRandom: 0.2, ForceRandom: 0.3, RotationSpeedRandom: 0.3,
        ColorMoveType: 0, AlphaMoveType: 1, FadeIn: 0, ScopeType: 1, ...o,
    };
}
const ResParticle = [
    { Name: "StarBurst", Particles: [
        P({ Width: 150, Height: 150, CreateInstanceCount: 1, InstanceLifeTime: 0.28, StartScale: [0.3, 0.3], EndScale: [1.2, 1.2], MotionScale: 5,
            StartColor: [1, 1, 0.8, 0.9], EndColor: [1, 1, 1, 0], Force: 0, Radius: 9999, LifeTimeRandom: 0, ScaleRandom: 0 }),
        P({ ResImage: [0, R.Star], Width: 52, Height: 50, CreateInstanceCount: 9, ParticleCreateType: 0, AngleInterval: 40, InstanceLifeTime: 0.65,
            ParticleRotationType: 2, RotationSpeed: 4, StartScale: [1, 1], EndScale: [0.35, 0.35], Force: 150, Gravity: [0, 3] }),
        P({ Width: 12, Height: 12, CreateInstanceCount: 12, InstanceLifeTime: 0.45, StartColor: [1, 0.95, 0.5, 1], EndColor: [1, 0.6, 0.2, 0],
            Force: 110, Radius: 9999, StartScale: [1.2, 1.2], EndScale: [0.3, 0.3] }),
    ] },
    { Name: "GoldBurst", Particles: [
        P({ Width: 230, Height: 230, CreateInstanceCount: 1, InstanceLifeTime: 0.35, StartScale: [0.3, 0.3], EndScale: [1.3, 1.3], MotionScale: 5,
            StartColor: [1, 0.85, 0.2, 0.9], EndColor: [1, 1, 0.6, 0], Force: 0, Radius: 9999, LifeTimeRandom: 0, ScaleRandom: 0 }),
        P({ ResImage: [0, R.Star], Width: 64, Height: 62, CreateInstanceCount: 16, ParticleCreateType: 0, AngleInterval: 22.5, InstanceLifeTime: 0.85,
            ParticleRotationType: 2, RotationSpeed: 5, StartScale: [1.1, 1.1], EndScale: [0.3, 0.3], Force: 230, Gravity: [0, 4] }),
        P({ Width: 14, Height: 14, CreateInstanceCount: 24, InstanceLifeTime: 0.7, StartColor: [1, 1, 0.6, 1], EndColor: [1, 0.7, 0, 0],
            Force: 180, Radius: 9999, StartScale: [1.3, 1.3], EndScale: [0.2, 0.2] }),
        P({ Width: 90, Height: 10, CreateInstanceCount: 12, ParticleCreateType: 0, AngleInterval: 30, InstanceLifeTime: 0.35, ParticleRotationType: 1,
            StartColor: [1, 1, 0.8, 1], EndColor: [1, 0.8, 0.2, 0], Force: 160, StartScale: [0.3, 1], EndScale: [1, 0.3], Radius: 5 }),
    ] },
    { Name: "Escape", Particles: [
        P({ Width: 30, Height: 30, CreateInstanceCount: 7, InstanceLifeTime: 0.5, SpreadStartAngle: 190, SpreadEndAngle: 350, Force: 50,
            StartColor: [0.65, 0.48, 0.32, 0.8], EndColor: [0.75, 0.6, 0.45, 0], StartScale: [0.6, 0.6], EndScale: [1.4, 1.4], Radius: 9999,
            PositionScope: [90, 10] }),
    ] },
    { Name: "TapRing", Particles: [
        P({ Width: 70, Height: 70, CreateInstanceCount: 1, InstanceLifeTime: 0.25, StartScale: [0.4, 0.4], EndScale: [1.2, 1.2], MotionScale: 5,
            StartColor: [1, 1, 1, 0.6], EndColor: [1, 1, 1, 0], Force: 0, Radius: 9999, LifeTimeRandom: 0, ScaleRandom: 0 }),
    ] },
    { Name: "Confetti", Particles: [
        [1, 0.35, 0.4, 1], [0.3, 0.75, 1, 1], [1, 0.85, 0.2, 1], [0.45, 0.85, 0.35, 1],
    ].map(color => P({ Width: 16, Height: 26, CreateInstanceCount: 10, CreateCount: 3, CreateInstanceInterval: 0.15, InstanceLifeTime: 1.6,
        SpreadStartAngle: 220, SpreadEndAngle: 320, Force: 520, Gravity: [0, 14], ParticleRotationType: 2, RotationSpeed: 6,
        StartColor: color, EndColor: [color[0], color[1], color[2], 0], AlphaMoveType: 16, MoveType: 2, PositionScope: [200, 20], Radius: 3 })) },
    { Name: "Sparkle", Particles: [
        P({ ResImage: [0, R.Star], Width: 30, Height: 29, CreateInstanceCount: 2, InstanceLifeTime: 0.9, StartScale: [0.2, 0.2], EndScale: [1, 1],
            MotionScale: 27, Force: 10, PositionScope: [560, 120], AlphaMoveType: 16, FadeIn: 0.3, ParticleRotationType: 2, RotationSpeed: 2 }),
    ] },
];

const data = {
    ScreenWidth: W, ScreenHeight: H, WhiteBoxStroke: 4,
    Paper: [Title, Play, ...Rows, PlayFx, Result],
    Group: [], ResImage, ResVideo: [], ResPack: [], ResText, ResTextStyle, ResInputStyle: [], ResInput: [], ResSound, ResFont, ResParticle,
};
writeFileSync(path.join(ROOT, "Data", "Snowha.json"), JSON.stringify(data, null, 2));
console.log("Snowha.json :", data.Paper.map(p => `${p.Name}(${p.Obj.length})`).join(", "));

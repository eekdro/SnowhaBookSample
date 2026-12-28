// =====================================================================
// Data/Snowha.json 생성 스크립트 (처음 구성용)
//   node tools/gen-snowha.mjs
// ★ 콘솔 에디터로 Snowha.json 을 고친 뒤에는 다시 돌리지 않는다 (에디터에서 옮긴 위치·크기가 사라진다).
// 그림·소리 원본 : VibeGames/Assets/W11_SkySquad (images/*.webp, sounds/*.m4a) → Resources/ 로 그대로 복사
// =====================================================================
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const W = 720, H = 1280;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// ---------------- 리소스 ----------------
const ResImage = [
    { GroupName: "Images", Path: "Resources/Images/", Filename: "bg.webp", FrameX: 1, FrameY: 1, width: 720, height: 1280 },
    { GroupName: "Images", Path: "Resources/Images/", Filename: "planes.webp", FrameX: 2, FrameY: 2, width: 480, height: 480 },
    { GroupName: "Images", Path: "Resources/Images/", Filename: "items.webp", FrameX: 2, FrameY: 2, width: 480, height: 480 },
];
const IMG = { Bg: 0, Planes: 1, Items: 2 };

const ResSound = [
    { Name: "Shoot", Path: "Resources/Sound/", Filename: "shoot.m4a" },
    { Name: "Boom", Path: "Resources/Sound/", Filename: "boom.m4a" },
    { Name: "Hurt", Path: "Resources/Sound/", Filename: "hurt.m4a" },
];

const FONT = "\"Jua\", sans-serif";
function Style(Name, size, TextAlign, FillStyle, StrokeStyle, StrokeWidth, shadow = null) {
    return {
        Name, Font: `${size}px ${FONT}`, TextBaseline: "top", TextAlign, FillStyle, StrokeStyle, StrokeWidth,
        ShadowColor: shadow ? shadow : "rgba(0,0,0,0)", ShadowBlur: 0,
        ShadowOffsetX: 0, ShadowOffsetY: shadow ? 6 : 0,
        GradientType: 0, GradientColors: [], GradientColorsPos: [],
    };
}
const ResTextStyle = [
    Style("Title", 104, "center", "#ffffff", "#1b2a6b", 10, "rgba(10,20,60,0.45)"),
    Style("Sub", 44, "center", "#fff36b", "#1b2a6b", 7),
    Style("Button", 48, "center", "#ffffff", "#7a2a00", 6),
    Style("Hint", 34, "center", "#ffffff", "#1b2a6b", 6),
    Style("Score", 58, "left", "#ffffff", "#1b2a6b", 7, "rgba(10,20,60,0.35)"),
    Style("Float", 40, "center", "#fff36b", "#7a2a00", 6),
    Style("PanelTitle", 72, "center", "#ff5a3c", "#1b2a6b", 8),
    Style("PanelLabel", 38, "center", "#4a5a8c", "#ffffff", 0),
    Style("PanelScore", 96, "center", "#ffb21e", "#1b2a6b", 9),
];
const TS = Object.fromEntries(ResTextStyle.map((s, i) => [s.Name, i]));

const ResText = [];
const ResFont = [{ Family: "Jua", Source: "google", Url: "https://fonts.googleapis.com/css2?family=Jua&display=swap", Path: "", Filename: "" }];

// ---------------- 오브젝트 도우미 ----------------
const WHITE = [1, 1, 1, 1];
function Obj(Name, x, y, width, height, ObjectType, ResIdx, opt = {}) {
    return {
        Name, x, y, Rotation: 0, Frame: opt.Frame ?? 0, width, height, Visible: opt.Visible ?? true,
        ResIdx, Click: opt.Click ?? 0, ObjectType, Color: opt.Color ?? WHITE, Radius: opt.Radius ?? 0,
    };
}
const Img = (Name, x, y, w, h, res, Frame = 0, opt = {}) => Obj(Name, x, y, w, h, 0, res, { ...opt, Frame });
const Box = (Name, x, y, w, h, Color, Radius = 0, opt = {}) => Obj(Name, x, y, w, h, 6, 0, { ...opt, Color, Radius });
const Area = (Name, x, y, w, h, Click = 0) => Obj(Name, x, y, w, h, 4, 0, { Click });
function Txt(Name, text, style, x, y, w, lineH, opt = {}) {
    ResText.push({ Text: text, StyleIndex: TS[style], LineHeight: lineH, MaxLine: 1 });
    return Obj(Name, x, y, w, lineH, 1, ResText.length - 1, opt);
}
function Paper(Name, Obj, opt = {}) {
    return {
        Name, x: 0, y: 0, Visible: opt.Visible ?? false, UseKey: false, UseMouse: opt.UseMouse ?? true,
        Direction: opt.Direction ?? 0, Movement: opt.Movement ?? 0, Parent: opt.Parent ?? "",
        UseScissor: false, ClipRect: [0, 0, W, H], ScrollType: 0, ScrollBar: false,
        BackColor: opt.BackColor ?? [0, 0, 0, 0], BlockInput: opt.BlockInput ?? false, Obj,
    };
}

// ---------------- 화면 ----------------
const ORANGE = [1, 0.55, 0.12, 1];
const Papers = [
    // 타이틀
    Paper("Title", [
        Img("Bg", 0, 0, W, H, IMG.Bg),
        Txt("Logo", "SKY SQUAD", "Title", 40, 250, 640, 124),
        Txt("Sub", "하늘 비행대", "Sub", 160, 384, 400, 56),
        Img("Plane", 270, 560, 180, 180, IMG.Planes, 0),
        Box("BtnStart", 200, 900, 320, 116, ORANGE, 58, { Click: 7 }),
        Txt("BtnStartText", "시작", "Button", 200, 928, 320, 60),
        Txt("Hint", "끌어서 비행기를 움직여요", "Hint", 60, 1080, 600, 44),
    ], { Visible: true }),

    // 게임 (바다 배경 · 적 · 총알은 Papers/Game.js 에서 직접 그린다)
    Paper("Game", [
        Img("BgGuide", 0, 0, W, H, IMG.Bg, 0, { Visible: false }),  // 편집 화면 위치 확인용 (게임에서는 숨김)
        Img("Player", 300, 1040, 120, 120, IMG.Planes, 0),
        Area("Pad", 0, 0, W, H, 0),                                  // 화면 전체 끌기
    ]),

    // 게임 위 효과 · HUD (폭발, 점수 글자, 파티클) - 총알 위에 보인다
    Paper("GameFx", [
        Txt("Score", "0", "Score", 28, 28, 400, 72),
        Img("Heart0", 470, 32, 64, 64, IMG.Items, 3),
        Img("Heart1", 544, 32, 64, 64, IMG.Items, 3),
        Img("Heart2", 618, 32, 64, 64, IMG.Items, 3),
    ], { Parent: "Game", UseMouse: false }),

    // 결과 팝업
    Paper("Result", [
        Box("Panel", 100, 360, 520, 560, [1, 1, 1, 1], 48),
        Box("PanelTop", 100, 360, 520, 150, [0.85, 0.94, 1, 1], 48),
        Txt("ResultTitle", "GAME OVER", "PanelTitle", 100, 392, 520, 90),
        Txt("ScoreLabel", "점수", "PanelLabel", 100, 540, 520, 50),
        Txt("ResultScore", "0", "PanelScore", 100, 596, 520, 116),
        Box("BtnRetry", 170, 756, 380, 112, ORANGE, 56, { Click: 7 }),
        Txt("BtnRetryText", "다시 하기", "Button", 170, 782, 380, 60),
        Box("BtnHome", 250, 948, 220, 84, [0.2, 0.3, 0.6, 1], 42, { Click: 7 }),
        Txt("BtnHomeText", "처음으로", "Hint", 250, 966, 220, 50),
    ], { Direction: 5, Movement: 27, BackColor: [0, 0, 0.1, 0.6], BlockInput: true }),
];

// ---------------- 파티클 (단색 원) ----------------
function P(o) {
    return Object.assign({
        ResImage: [6, -1], Width: 16, Height: 16, Gravity: [0, 0],
        CreateInstanceCount: 12, IncreaseCount: 0, CreateInstanceInterval: 0.05, InstanceLifeTime: 0.5, CreateCount: 1,
        ParticleRotationType: 0, ParticleCreateType: 1, RotationDirection: 0, RotationSpeed: 0,
        StartScale: [1, 1], EndScale: [0.2, 0.2], MotionScale: 2,
        StartColor: [1, 1, 1, 1], EndColor: [1, 1, 1, 0],
        Speed: 1, Force: 120, SpreadStartAngle: 0, SpreadEndAngle: 360, AngleInterval: 30,
        PositionScope: [10, 10], MoveType: 5, MaxFrame: 0, FrameSpeed: 0,
        Radius: 9999, LifeTimeRandom: 0.3, ScaleRandom: 0.3, ForceRandom: 0.4, RotationSpeedRandom: 0,
        ColorMoveType: 0, AlphaMoveType: 1, FadeIn: 0, ScopeType: 2,
    }, o);
}
const ResParticle = [
    { Name: "Boom", Particles: [
        P({ Width: 22, Height: 22, CreateInstanceCount: 14, Force: 110, StartColor: [1, 0.85, 0.2, 1], EndColor: [1, 0.25, 0, 0] }),
        P({ Width: 34, Height: 34, CreateInstanceCount: 6, Force: 40, InstanceLifeTime: 0.6, StartColor: [0.9, 0.9, 0.9, 0.8], EndColor: [0.6, 0.6, 0.65, 0], StartScale: [0.6, 0.6], EndScale: [1.4, 1.4] }),
    ] },
    { Name: "BigBoom", Particles: [
        P({ Width: 30, Height: 30, CreateInstanceCount: 22, Force: 190, InstanceLifeTime: 0.7, StartColor: [1, 0.9, 0.3, 1], EndColor: [1, 0.2, 0, 0], PositionScope: [40, 40] }),
        P({ Width: 48, Height: 48, CreateInstanceCount: 10, Force: 70, InstanceLifeTime: 0.8, StartColor: [0.95, 0.95, 0.95, 0.85], EndColor: [0.55, 0.55, 0.6, 0], StartScale: [0.6, 0.6], EndScale: [1.6, 1.6], PositionScope: [50, 50] }),
        P({ Width: 10, Height: 26, Radius: 5, CreateInstanceCount: 16, Force: 260, InstanceLifeTime: 0.45, ParticleRotationType: 1, StartColor: [1, 1, 0.6, 1], EndColor: [1, 0.5, 0, 0], ScopeType: 3, PositionScope: [30, 30], ParticleCreateType: 0, AngleInterval: 22.5 }),
    ] },
    { Name: "Hurt", Particles: [
        P({ Width: 18, Height: 18, CreateInstanceCount: 16, Force: 140, StartColor: [1, 0.3, 0.3, 1], EndColor: [1, 0, 0.2, 0] }),
        P({ Width: 120, Height: 120, CreateInstanceCount: 1, Force: 0, InstanceLifeTime: 0.35, StartScale: [0.5, 0.5], EndScale: [1.8, 1.8], StartColor: [1, 1, 1, 0.7], EndColor: [1, 0.4, 0.4, 0], ScaleRandom: 0, PositionScope: [0, 0] }),
    ] },
    { Name: "Spark", Particles: [
        P({ Width: 10, Height: 10, CreateInstanceCount: 6, Force: 60, InstanceLifeTime: 0.3, StartColor: [1, 1, 0.6, 1], EndColor: [1, 0.8, 0.2, 0] }),
    ] },
    { Name: "Tap", Particles: [
        P({ Width: 14, Height: 14, CreateInstanceCount: 18, Force: 160, InstanceLifeTime: 0.6, StartColor: [1, 1, 0.7, 1], EndColor: [1, 0.6, 0.2, 0], ScopeType: 3, PositionScope: [80, 40], ParticleCreateType: 0, AngleInterval: 20 }),
    ] },
    { Name: "Score", Particles: [
        P({ Width: 12, Height: 12, CreateInstanceCount: 10, Force: 70, InstanceLifeTime: 0.5, StartColor: [1, 1, 0.5, 1], EndColor: [1, 1, 1, 0], Gravity: [0, -2] }),
    ] },
];

const data = {
    ScreenWidth: W, ScreenHeight: H, WhiteBoxStroke: 4,
    Paper: Papers, Group: [], ResImage, ResText, ResVideo: [], ResPack: [], ResTextStyle,
    ResInputStyle: [], ResInput: [], ResSound, ResFont, ResParticle,
};
writeFileSync(join(root, "Data/Snowha.json"), JSON.stringify(data, null, 2));
console.log("Data/Snowha.json written :", Papers.map(p => `${p.Name}(${p.Obj.length})`).join(", "));

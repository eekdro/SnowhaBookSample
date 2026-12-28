// 화면 구성 Data/Snowha.json 만들기 (처음 한 번).   node tools/gen-snowha.mjs
// ★ 에디터에서 Snowha.json 을 고친 뒤에는 다시 돌리지 않는다 (옮긴 위치가 사라진다)
import { writeFileSync } from "node:fs";

const W = 720, H = 1280;
const FONT = '"Jua", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';

const styles = [], texts = [];
function Style(Name, size, fill, stroke = "#2a1150", strokeW = 0, shadow = false) {
    styles.push({ Name, Font: `${size}px ${FONT}`, TextBaseline: "middle", TextAlign: "center", FillStyle: fill,
        StrokeStyle: stroke, StrokeWidth: strokeW, ShadowColor: "rgba(20,0,40,0.55)", ShadowBlur: shadow ? 6 : 0,
        ShadowOffsetX: 0, ShadowOffsetY: shadow ? 5 : 0, GradientType: 0, GradientColors: [], GradientColorsPos: [] });
}
Style("Title", 104, "#ffd76a", "#3a1670", 10, true);
Style("Sub", 36, "#f1e8ff", "#2a1150", 4);
Style("Btn", 48, "#ffffff", "#8a3a10", 5);
Style("Small", 30, "#d9caff", "#2a1150", 3);
Style("Hud", 46, "#ffffff", "#2a1150", 5);
Style("HudStar", 50, "#ffd84a", "#6a3a00", 5);
Style("Title2", 62, "#ffd76a", "#3a1670", 7, true);
Style("Label", 34, "#cbb8ff");
Style("Big", 76, "#ffffff", "#2a1150", 6);
Style("BigStar", 76, "#ffd84a", "#6a3a00", 6);
Style("Hint", 40, "#ffffff", "#2a1150", 5);
const S = n => styles.findIndex(s => s.Name == n);

const O = (Name, x, y, width, height, ObjectType, extra = {}) => ({
    Name, x, y, Rotation: 0, Frame: 0, width, height, Visible: true, ResIdx: -1, Click: 0, ObjectType,
    Color: [1, 1, 1, 1], Radius: 0, ...extra });
const Box = (Name, x, y, w, h, Color, Radius, Click = 0) => O(Name, x, y, w, h, 6, { Color, Radius, Click });
const Txt = (Name, x, y, w, h, text, style, MaxLine = 1, LineHeight = 0) => {
    texts.push({ Text: text, StyleIndex: S(style), LineHeight: LineHeight || h, MaxLine });
    return O(Name, x, y, w, h, 1, { ResIdx: texts.length - 1 });
};
const Paper = (Name, Obj, opt = {}) => ({
    Name, x: 0, y: 0, Visible: false, UseKey: false, UseMouse: true, Direction: 0, Movement: 0, Parent: "",
    UseScissor: false, ClipRect: [0, 0, W, H], ScrollType: 0, ScrollBar: false, BackColor: [0, 0, 0, 0], BlockInput: false,
    ...opt, Obj });

const ORANGE = [1, 0.53, 0.18, 1];
const papers = [
    // 3D 를 그리는 맨 아래 Paper. 화면 전체 Pad 로 밀기 입력을 받는다
    Paper("World3D", [O("Pad", 0, 0, W, H, 4)], { Visible: true, UseKey: true }),
    Paper("Title", [
        Txt("Logo", 0, 230, W, 140, "별길 달리기", "Title"),
        Txt("Sub", 0, 380, W, 60, "아기 여우와 보라색 밤길을 달려요", "Sub"),
        Box("BtnStart", 200, 1020, 320, 110, ORANGE, 55, 7),
        Txt("BtnStartText", 200, 1020, 320, 110, "달리기 시작", "Btn"),
        Txt("Help", 60, 1150, 600, 100, "← → 옆 길로   ↑ 뛰기\n화면을 밀어도 돼요", "Small", 2, 46),
    ], { Visible: true }),
    Paper("HUD", [
        Box("DistBox", 24, 34, 300, 84, [0.1, 0.04, 0.22, 0.55], 42),
        Txt("DistText", 24, 34, 300, 84, "0 m", "Hud"),
        Box("StarBox", 456, 34, 240, 84, [0.1, 0.04, 0.22, 0.55], 42),
        Txt("StarIcon", 470, 34, 84, 84, "★", "HudStar"),
        Txt("StarText", 540, 34, 140, 84, "0", "Hud"),
        Txt("Hint", 0, 820, W, 70, "옆으로 밀어 피하고, 위로 밀어 뛰어요!", "Hint"),
    ]),
    Paper("Result", [
        Box("Panel", 90, 320, 540, 620, [0.17, 0.09, 0.33, 0.97], 44),
        Box("PanelTop", 90, 320, 540, 120, [0.27, 0.14, 0.5, 1], 44),
        Txt("ResTitle", 90, 330, 540, 100, "쿵! 부딪혔어요", "Title2"),
        Txt("DistLabel", 90, 470, 540, 50, "달린 거리", "Label"),
        Txt("DistValue", 90, 520, 540, 96, "0 m", "Big"),
        Txt("StarLabel", 90, 630, 540, 50, "모은 별", "Label"),
        Txt("StarValue", 90, 680, 540, 96, "★ 0", "BigStar"),
        Box("BtnRetry", 200, 812, 320, 100, ORANGE, 50, 7),
        Txt("BtnRetryText", 200, 812, 320, 100, "다시 하기", "Btn"),
    ], { Direction: 5, Movement: 27, BackColor: [0.05, 0, 0.12, 0.6], BlockInput: true }),
];

// 파티클 (모두 단색 원) ---------------------------------------------
const P = (o) => ({
    ResImage: [6, -1], Width: 14, Height: 14, Gravity: [0, 0],
    CreateInstanceCount: 12, IncreaseCount: 0, CreateInstanceInterval: 0, InstanceLifeTime: 0.6, CreateCount: 1,
    ParticleRotationType: 0, ParticleCreateType: 1, RotationDirection: 0, RotationSpeed: 0,
    StartScale: [1, 1], EndScale: [0.2, 0.2], MotionScale: 0, StartColor: [1, 1, 1, 1], EndColor: [1, 1, 1, 0],
    Speed: 1, Force: 120, SpreadStartAngle: 0, SpreadEndAngle: 360, AngleInterval: 0,
    PositionScope: [10, 10], MoveType: 2, MaxFrame: 0, FrameSpeed: 0,
    Radius: 9999, LifeTimeRandom: 0.3, ScaleRandom: 0.3, ForceRandom: 0.4, RotationSpeedRandom: 0,
    ColorMoveType: 0, AlphaMoveType: 1, FadeIn: 0, ScopeType: 1, ...o });
const particles = [
    { Name: "StarGet", Particles: [
        P({ CreateInstanceCount: 18, Width: 16, Height: 16, Force: 140, StartColor: [1, 0.95, 0.45, 1], EndColor: [1, 0.6, 0.2, 0] }),
        P({ CreateInstanceCount: 24, Width: 10, Height: 10, Force: 70, InstanceLifeTime: 0.45, ParticleCreateType: 0, AngleInterval: 15,
            StartScale: [0.6, 0.6], EndScale: [1.2, 1.2], ScopeType: 3, PositionScope: [40, 40], StartColor: [1, 1, 0.8, 1], EndColor: [1, 0.9, 0.4, 0] }),
    ] },
    { Name: "Crash", Particles: [
        P({ CreateInstanceCount: 30, Width: 22, Height: 22, Force: 260, InstanceLifeTime: 0.8, Gravity: [0, 6],
            StartColor: [1, 0.7, 0.3, 1], EndColor: [1, 0.3, 0.6, 0] }),
        P({ CreateInstanceCount: 14, Width: 60, Height: 60, Force: 90, InstanceLifeTime: 0.9, StartScale: [0.4, 0.4], EndScale: [1.6, 1.6],
            StartColor: [0.9, 0.85, 1, 0.7], EndColor: [0.6, 0.5, 0.9, 0], PositionScope: [40, 40] }),
        P({ CreateInstanceCount: 36, Width: 12, Height: 12, Force: 180, InstanceLifeTime: 0.5, ParticleCreateType: 0, AngleInterval: 10,
            ScopeType: 3, PositionScope: [60, 60], StartColor: [1, 1, 1, 1], EndColor: [1, 0.8, 0.4, 0] }),
    ] },
    { Name: "JumpDust", Particles: [
        P({ CreateInstanceCount: 10, Width: 26, Height: 26, Force: 70, InstanceLifeTime: 0.45, SpreadStartAngle: 150, SpreadEndAngle: 390,
            StartScale: [0.5, 0.5], EndScale: [1.4, 1.4], StartColor: [0.85, 0.75, 1, 0.75], EndColor: [0.6, 0.5, 0.9, 0], PositionScope: [50, 10] }),
    ] },
    { Name: "LaneSwish", Particles: [
        P({ CreateInstanceCount: 6, Width: 18, Height: 18, Force: 50, InstanceLifeTime: 0.3, SpreadStartAngle: 60, SpreadEndAngle: 120,
            StartColor: [1, 0.85, 0.6, 0.8], EndColor: [1, 0.6, 0.3, 0], PositionScope: [30, 20] }),
    ] },
    { Name: "Celebrate", Particles: [
        P({ CreateInstanceCount: 40, Width: 16, Height: 24, Radius: 3, Force: 360, InstanceLifeTime: 1.4, Gravity: [0, 10],
            ParticleRotationType: 2, RotationSpeed: 6, SpreadStartAngle: 200, SpreadEndAngle: 340,
            StartColor: [1, 0.85, 0.3, 1], EndColor: [1, 0.4, 0.8, 0], AlphaMoveType: 4, PositionScope: [200, 20] }),
        P({ CreateInstanceCount: 30, Width: 14, Height: 14, Force: 300, InstanceLifeTime: 1.2, Gravity: [0, 8],
            SpreadStartAngle: 200, SpreadEndAngle: 340, StartColor: [0.6, 0.9, 1, 1], EndColor: [0.8, 0.6, 1, 0], PositionScope: [200, 20] }),
    ] },
    { Name: "Twinkle", Particles: [
        P({ CreateInstanceCount: 3, Width: 10, Height: 10, Force: 10, InstanceLifeTime: 1.2, FadeIn: 0.4, AlphaMoveType: 1,
            StartScale: [0.4, 0.4], EndScale: [1.2, 1.2], ScopeType: 2, PositionScope: [600, 180], StartColor: [1, 0.95, 0.7, 1], EndColor: [1, 0.85, 0.5, 0] }),
    ] },
];

const sounds = ["bgm", "click", "crash", "jump", "lane", "star", "win"].map(n => ({ Name: n[0].toUpperCase() + n.slice(1), Path: "Resources/Sound/", Filename: n + ".m4a" }));

const data = { ScreenWidth: W, ScreenHeight: H, WhiteBoxStroke: 4, Paper: papers, Group: [], ResImage: [], ResText: texts,
    ResVideo: [], ResPack: [], ResTextStyle: styles, ResInputStyle: [], ResInput: [], ResSound: sounds, ResFont: [], ResParticle: particles };
writeFileSync(new URL("../Data/Snowha.json", import.meta.url), JSON.stringify(data, null, 2));
writeFileSync(new URL("../Data/Loading.json", import.meta.url), JSON.stringify({ ScreenWidth: W, ScreenHeight: H,
    BackgroundColor: "#140a28", LoadingColor: "#2b1752", LoadingBarColor: "#ff8a2e",
    LoadingBarX: 160, LoadingBarY: 900, LoadingBarWidth: 400, LoadingBarHeight: 16 }, null, 2));
console.log("Data/Snowha.json 저장 :", papers.map(p => p.Name).join(", "));

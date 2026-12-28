// 회색 상자(그레이박스) 화면 구성 생성 : node tools/gen-snowha.mjs
// ★ 에디터로 Data/Snowha.json 을 고친 뒤에는 다시 돌리지 않는다 (옮긴 위치가 사라진다).
// ★ 물고기 · 너구리 그림(tools/cut-sheets.py)을 넣은 뒤로는 돌리면 회색 상자로 되돌아간다. 다시 돌리지 않는다.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const W = 720, H = 1280;

const ResText = [];
const ResTextStyle = [];
function Style(Name, px, fill, stroke = 0) {
    ResTextStyle.push({
        Name, Font: `bold ${px}px sans-serif`, TextBaseline: "middle", TextAlign: "center",
        FillStyle: fill, StrokeStyle: "#222222", StrokeWidth: stroke,
        ShadowColor: "#000000", ShadowBlur: 0, ShadowOffsetX: 0, ShadowOffsetY: 0,
        GradientType: 0, GradientColors: [], GradientColorsPos: [],
    });
    return ResTextStyle.length - 1;
}
const sBig = Style("Big", 72, "#ffffff", 4);
const sMid = Style("Mid", 40, "#ffffff", 3);
const sSmall = Style("Small", 26, "#dddddd", 0);
const sFish = Style("Fish", 24, "#222222", 0);
const sPop = Style("Pop", 48, "#ffffff", 4);

const g = (v, a = 1) => [v, v, v, a];
function Box(Name, x, y, w, h, gray, opt = {}) {
    return { Name, x, y, Rotation: 0, Frame: 0, width: w, height: h, Visible: opt.Visible ?? true,
        ResIdx: 0, Click: opt.Click ?? 0, ObjectType: 6, Color: Array.isArray(gray) ? gray : g(gray), Radius: opt.Radius ?? 0 };
}
function Text(Name, text, style, x, y, w, h, opt = {}) {
    ResText.push({ Text: text, StyleIndex: style, LineHeight: h, MaxLine: 1 });
    return { Name, x, y, Rotation: 0, Frame: 0, width: w, height: h, Visible: opt.Visible ?? true,
        ResIdx: ResText.length - 1, Click: 0, ObjectType: 1, Color: [1, 1, 1, 1], Radius: 0 };
}
function Area(Name, x, y, w, h, Click) {
    return { Name, x, y, Rotation: 0, Frame: 0, width: w, height: h, Visible: true,
        ResIdx: 0, Click, ObjectType: 4, Color: [1, 1, 1, 1], Radius: 0 };
}
function Paper(Name, Obj, opt = {}) {
    return { Name, x: 0, y: 0, Visible: opt.Visible ?? false, UseKey: opt.UseKey ?? true, UseMouse: true,
        Direction: opt.Direction ?? 0, Movement: opt.Movement ?? 0, Parent: "", UseScissor: false,
        ClipRect: [0, 0, W, H], ScrollType: 0, ScrollBar: false,
        BackColor: opt.BackColor ?? [0, 0, 0, 0], BlockInput: opt.BlockInput ?? false, Obj };
}

// ---------- Play : 지나가는 물고기를 보고, 때맞춰 눌러 줄을 내린다 ----------
const WaterTop = 380;
const play = [
    Box("Sky", 0, 0, W, WaterTop, 0.18),
    Box("Moon", 560, 120, 90, 90, 0.55, { Radius: 45 }),
    Box("Water", 0, WaterTop, W, H - WaterTop, 0.3),
    Box("Bottom", 0, 1250, W, 30, 0.22),
    Box("Line", 358, 350, 4, 10, 0.85),
    Box("Hook", 346, 394, 28, 28, 0.95, { Radius: 4 }),
];
for (let i = 0; i < 8; i++) play.push(Box("Fish" + i, -200, 600, 100, 50, 0.6, { Visible: false, Radius: 14 }));
for (let i = 0; i < 8; i++) play.push(Text("FishLabel" + i, "10", sFish, -200, 600, 100, 50, { Visible: false }));
play.push(
    Box("Boat", 250, 330, 220, 56, 0.5, { Radius: 14 }),
    Box("Raccoon", 316, 236, 88, 96, 0.68, { Radius: 30 }),
    Text("RaccoonLabel", "너구리", sSmall, 300, 266, 120, 36),
    Text("BoatLabel", "배", sSmall, 300, 340, 120, 36),
    Box("TimeBox", 24, 24, 200, 84, g(0, 0.35), { Radius: 16 }),
    Text("TimeLabel", "시간", sSmall, 24, 30, 200, 30),
    Text("TimeText", "40", sMid, 24, 58, 200, 46),
    Box("ScoreBox", 496, 24, 200, 84, g(0, 0.35), { Radius: 16 }),
    Text("ScoreLabel", "점수", sSmall, 496, 30, 200, 30),
    Text("ScoreText", "0", sMid, 496, 58, 200, 46),
    Text("HintText", "눌러서 줄 내리기", sSmall, 160, 1180, 400, 40),
    Text("PopText", "+10", sPop, 260, 200, 200, 60, { Visible: false }),
    Area("TapArea", 0, 0, W, H, 1),
);

// ---------- Result : 점수 보여 주고 바로 다시 ----------
const result = [
    Box("Panel", 110, 380, 500, 520, 0.4, { Radius: 28 }),
    Text("TitleText", "끝!", sBig, 110, 420, 500, 90),
    Text("ScoreLabel", "점수", sSmall, 110, 530, 500, 36),
    Text("ScoreText", "0", sBig, 110, 570, 500, 90),
    Text("CountText", "10점 0 · 20점 0 · 50점 0", sSmall, 110, 670, 500, 36),
    Box("BtnRetry", 200, 750, 320, 100, 0.7, { Radius: 24, Click: 7 }),
    Text("BtnRetryText", "다시 하기", sMid, 200, 770, 320, 60),
];

const data = {
    ScreenWidth: W, ScreenHeight: H, WhiteBoxStroke: 4,
    Paper: [
        Paper("Play", play, { Visible: true }),
        Paper("Result", result, { Direction: 5, Movement: 27, BackColor: [0, 0, 0, 0.6], BlockInput: true }),
    ],
    Group: [], ResImage: [], ResVideo: [], ResSound: [], ResPack: [], ResText, ResTextStyle,
    ResInputStyle: [], ResInput: [], ResFont: [], ResParticle: [],
};
writeFileSync(join(root, "Data/Snowha.json"), JSON.stringify(data, null, 2));
console.log("Data/Snowha.json :", play.length, "+", result.length, "objects");

// Data/Snowha.json · Data/Loading.json 생성 스크립트
// 실행 : node tools/gen-snowha.mjs   (W05_PenguinSlide 폴더에서)
// ★ 콘솔 에디터로 Snowha.json 을 고친 뒤에는 다시 실행하지 않는다 (옮긴 위치·크기가 사라진다). 그때는 json 을 직접 고친다.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const W = 720, H = 1280;

// ---------------------------------------------------------------- 리소스
const ResImage = [];
const img = (file, fx, fy, w, h) => { ResImage.push({ GroupName: "Images", Path: "Resources/Images/", Filename: file, FrameX: fx, FrameY: fy, width: w, height: h }); return ResImage.length - 1; };
const R_BG = img("bg.webp", 1, 1, 720, 1280);
const R_TILES = img("tiles.webp", 3, 2, 360, 240);      // 0 얼음, 1 바위, 2 물고기, 3 닫힌 집, 4 열린 집, 5 밝은 얼음
const R_ICE = img("ice.webp", 2, 1, 240, 120);          // 0 얼음, 1 밝은 얼음 (판 바닥)
const R_PENGUIN = img("penguin.webp", 3, 2, 360, 240);  // 0 앞, 1 뒤, 2 오른쪽, 3 기뻐하기, 4 왼쪽
const R_PENGUIN_BIG = img("penguin_big.webp", 1, 1, 220, 220);
const R_LOCK = img("lock.webp", 1, 1, 60, 77);
const R_STAR = img("star.webp", 1, 1, 120, 116);
const R_STAR_OFF = img("star_off.webp", 1, 1, 120, 116);   // 아직 못 얻은 별

const ResSound = ["Click", "Slide", "Bump", "Eat", "Open", "Star", "Win", "BGM"].map(Name => ({
    Name, Path: "Resources/Sound/", Filename: Name.toLowerCase() + ".m4a",
}));

const ResFont = [{ Family: "Jua", Source: "google", Url: "https://fonts.googleapis.com/css2?family=Jua&display=swap", Path: "", Filename: "" }];

const ResTextStyle = [];
const styleIdx = {};
function style(Name, px, fill, stroke = "rgba(0,0,0,0)", strokeW = 0, opt = {}) {
    ResTextStyle.push({
        Name, Font: `${px}px "Jua", sans-serif`, TextBaseline: "middle", TextAlign: opt.align ?? "center",
        FillStyle: fill, StrokeStyle: stroke, StrokeWidth: strokeW,
        ShadowColor: opt.shadow ?? "rgba(0,0,0,0)", ShadowBlur: 0, ShadowOffsetX: 0, ShadowOffsetY: opt.shadow ? 5 : 0,
        GradientType: opt.grad ? 2 : 0, GradientColors: opt.grad ?? [], GradientColorsPos: opt.grad ? opt.grad.map((_, i, a) => i / (a.length - 1)) : [],
    });
    styleIdx[Name] = ResTextStyle.length - 1;
}
style("Logo", 88, "#3aa0e8", "#ffffff", 9, { grad: ["#8fdcff", "#1f6fd0"], shadow: "rgba(20,50,110,0.35)" });
style("Sub", 32, "#3b6aa0");
style("Hint", 28, "#6b8fbf");
style("Btn", 48, "#ffffff", "rgba(10,40,90,0.35)", 3);
style("BtnSmall", 34, "#ffffff", "rgba(10,40,90,0.35)", 3);
style("BtnDark", 32, "#1f4e8c");
style("Head", 66, "#ffffff", "#1f4e8c", 7, { shadow: "rgba(20,50,110,0.3)" });
style("HeadSky", 56, "#ffffff", "#1f5fa8", 7);
style("Hud", 32, "#3b6aa0");
style("HudNum", 52, "#2a86d6", "#ffffff", 4);
style("HudFish", 44, "#f0782a", "#ffffff", 4);
style("HudBest", 52, "#3c9a45", "#ffffff", 4);
style("CardNum", 66, "#1f4e8c", "#ffffff", 5);
style("CardSmall", 26, "#7a93b8");
style("CardRec", 24, "#3c9a45");
style("ResultTitle", 88, "#ffb300", "#ffffff", 9, { grad: ["#ffe066", "#ff9f1a"], shadow: "rgba(20,50,110,0.35)" });
style("ResultLabel", 34, "#3b6aa0");
style("ResultNum", 100, "#2a86d6", "#ffffff", 6);
style("Perfect", 34, "#e8590c");

const ResText = [];

// ---------------------------------------------------------------- 오브젝트
const O = (Name, x, y, width, height, ObjectType, ResIdx = 0, opt = {}) => ({
    Name, x, y, Rotation: 0, Frame: opt.Frame ?? 0, width, height, Visible: opt.Visible ?? true,
    ResIdx, Click: opt.Click ?? 0, ObjectType, Color: opt.Color ?? [1, 1, 1, 1], Radius: opt.Radius ?? 0,
});
const Img = (name, x, y, w, h, res, opt) => O(name, x, y, w, h, 0, res, opt);
const Box = (name, x, y, w, h, color, radius, opt = {}) => O(name, x, y, w, h, 6, 0, { ...opt, Color: color, Radius: radius });
const Area = (name, x, y, w, h, opt = {}) => O(name, x, y, w, h, 4, 0, opt);
function Txt(name, x, y, w, h, text, styleName, opt) {
    ResText.push({ Text: text, StyleIndex: styleIdx[styleName], LineHeight: h, MaxLine: 1 });
    return O(name, x, y, w, h, 1, ResText.length - 1, opt);
}
// 버튼 = 둥근 사각형(Click 7) + 위에 겹친 글자
const Button = (name, x, y, w, h, color, text, styleName) => [
    Box(name, x, y, w, h, color, Math.floor(h / 2), { Click: 7 }),
    Txt(name + "Text", x, y, w, h, text, styleName),
];

const GREEN = [0.33, 0.73, 0.36, 1], ORANGE = [0.98, 0.6, 0.22, 1], BLUE = [0.27, 0.6, 0.9, 1], WHITE = [1, 1, 1, 0.92];

const paper = (Name, Obj, opt = {}) => ({
    Name, x: 0, y: 0, Visible: opt.Visible ?? false, UseKey: !!opt.UseKey, UseMouse: opt.UseMouse ?? true,
    Direction: opt.Direction ?? 0, Movement: opt.Movement ?? 0, Parent: opt.Parent ?? "",
    UseScissor: !!opt.ClipRect, ClipRect: opt.ClipRect ?? [0, 0, W, H], ScrollType: opt.ScrollType ?? 0, ScrollBar: false,
    BackColor: opt.BackColor ?? [0, 0, 0, 0], BlockInput: !!opt.BlockInput, Obj,
});

// Bg : 모든 화면 뒤에 깔리는 배경 (늘 보인다, 눈이 내린다)
const Bg = paper("Bg", [Img("Bg", 0, 0, W, H, R_BG)], { Visible: true, UseMouse: false });

// Title
const Title = paper("Title", [
    Txt("Logo", 20, 360, 680, 130, "펭귄 얼음 미끄럼", "Logo"),
    Txt("Sub", 40, 495, 640, 50, "물고기를 다 먹고 집으로 쭉~", "Sub"),
    Img("House", 430, 650, 190, 190, R_TILES, { Frame: 4 }),
    Img("Fish", 320, 760, 90, 90, R_TILES, { Frame: 2 }),
    Img("Penguin", 90, 610, 220, 220, R_PENGUIN_BIG),
    ...Button("BtnStart", 185, 1010, 350, 120, GREEN, "시작", "Btn"),
], { Direction: 5, Movement: 27 });

// Stage : 머리 + 스크롤 목록(StageList)
const Stage = paper("Stage", [
    ...Button("BtnBack", 24, 24, 150, 72, WHITE, "◀ 처음", "BtnDark"),
    Txt("Head", 60, 335, 600, 96, "스테이지", "Head"),
    Txt("Progress", 60, 432, 600, 48, "깬 스테이지 0 / 6", "Sub"),
], { Direction: 4, Movement: 5 });

const cards = [];
for (let i = 0; i < 6; i++) {
    const x = 60 + (i % 3) * 215, y = 520 + Math.floor(i / 3) * 260;
    cards.push(
        Box("StageShade" + i, x, y + 8, 170, 230, [0.2, 0.42, 0.75, 0.2], 30),
        Box("StageCard" + i, x, y, 170, 230, [1, 1, 1, 1], 30, { Click: 7 }),
        Txt("StageNum" + i, x, y + 14, 170, 84, String(i + 1), "CardNum"),
        Txt("StageSize" + i, x, y + 96, 170, 36, "6×6", "CardSmall"),
    );
    for (let k = 0; k < 3; k++) cards.push(Img(`StageStar${i}_${k}`, x + 25 + k * 42, y + 138, 36, 35, R_STAR_OFF));
    cards.push(
        Txt("StageRec" + i, x, y + 182, 170, 36, "", "CardRec"),
        Img("StageLock" + i, x + 55, y + 14, 60, 77, R_LOCK, { Visible: false }),
    );
}
const StageList = paper("StageList", cards, { Parent: "Stage", ClipRect: [40, 500, 640, 720], ScrollType: 1 });

// Play : 칸(얼음 · 바위 · 물고기 · 집)은 코드가 OnRenderBefore 에서 그린다. 펭귄만 오브젝트.
//   Pad = 화면 전체 끌기(밀기) 받는 투명 영역. 버튼은 그 위(뒤 순서)에 둔다.
const Play = paper("Play", [
    Area("Pad", 0, 0, W, H),
    Box("BoardBack", 60, 480, 600, 600, [0.3, 0.52, 0.8, 0.22], 26),
    Img("Penguin", 300, 600, 110, 110, R_PENGUIN),
    ...Button("BtnBack", 24, 24, 150, 72, WHITE, "◀ 목록", "BtnDark"),
    Txt("StageTitle", 180, 28, 360, 72, "STAGE 1", "HeadSky"),
    Box("InfoBox", 40, 326, 640, 100, [1, 1, 1, 0.78], 30),
    Txt("MovesLabel", 56, 341, 130, 70, "민 횟수", "Hud"),
    Txt("MovesNum", 180, 336, 90, 80, "0", "HudNum"),
    Img("FishIcon", 284, 346, 60, 60, R_TILES, { Frame: 2 }),
    Txt("FishNum", 340, 336, 110, 80, "0/1", "HudFish"),
    Txt("BestLabel", 458, 341, 90, 70, "최소", "Hud"),
    Txt("BestNum", 548, 336, 110, 80, "3", "HudBest"),
    Txt("Hint", 40, 430, 640, 40, "화면을 밀거나 방향키로 움직여요", "Hint"),
    ...Button("BtnReset", 210, 1112, 300, 92, ORANGE, "처음부터", "Btn"),
], { Direction: 4, Movement: 5, UseKey: true });   // 직접 그린 칸은 Paper 배율을 따라가지 않으므로 Center(5) 대신 옆에서 등장

// Result : 팝업 (뒤 어둡게 + 뒤쪽 입력 막기)
const starPos = [[150, 410], [300, 388], [450, 410]];
const Result = paper("Result", [
    Box("Panel", 80, 200, 560, 820, [0.97, 0.99, 1, 1], 44),
    Txt("Title", 80, 222, 560, 116, "클리어!", "ResultTitle"),
    Txt("StageName", 80, 330, 560, 50, "STAGE 1", "Sub"),
    ...starPos.map(([x, y], k) => Img("StarOff" + k, x, y, 120, 116, R_STAR_OFF)),
    ...starPos.map(([x, y], k) => Img("Star" + k, x, y, 120, 116, R_STAR, { Visible: false })),
    Txt("MovesLabel", 80, 545, 560, 48, "민 횟수", "ResultLabel"),
    Txt("Moves", 80, 590, 560, 110, "0", "ResultNum"),
    Txt("Best", 80, 700, 560, 44, "최소 3회", "ResultLabel"),
    Txt("Perfect", 80, 748, 560, 44, "최소 횟수로 성공!", "Perfect"),
    ...Button("BtnNext", 140, 810, 440, 86, GREEN, "다음 스테이지", "Btn"),
    ...Button("BtnRetry", 140, 915, 210, 76, ORANGE, "다시 하기", "BtnSmall"),
    ...Button("BtnList", 370, 915, 210, 76, BLUE, "목록", "BtnSmall"),
], { Direction: 5, Movement: 27, BackColor: [0, 0, 0, 0.55], BlockInput: true });

// ---------------------------------------------------------------- 파티클 (모두 단색 [6,-1] 이라 이미지가 필요 없다. 별만 star.webp)
const P = (o) => ({
    ResImage: [6, -1], Width: 10, Height: 10, Gravity: [0, 0],
    CreateInstanceCount: 1, IncreaseCount: 0, CreateInstanceInterval: 0.1, InstanceLifeTime: 0.5, CreateCount: 1,
    ParticleRotationType: 0, ParticleCreateType: 1, RotationDirection: 0, RotationSpeed: 0,
    StartScale: [1, 1], EndScale: [1, 1], MotionScale: 0, StartColor: [1, 1, 1, 1], EndColor: [1, 1, 1, 0],
    Speed: 1, Force: 0, SpreadStartAngle: 0, SpreadEndAngle: 360, AngleInterval: 15, PositionScope: [0, 0],
    MoveType: 5, MaxFrame: 0, FrameSpeed: 0, Radius: 9999, LifeTimeRandom: 0, ScaleRandom: 0, ForceRandom: 0,
    RotationSpeedRandom: 0, ColorMoveType: 0, AlphaMoveType: 0, FadeIn: 0, ScopeType: 0, ...o,
});
const ResParticle = [
    // 누른 곳 : 퍼지는 원 + 작은 점
    { Name: "TapRipple", Particles: [
        P({ Width: 80, Height: 80, InstanceLifeTime: 0.45, StartScale: [0.1, 0.1], EndScale: [1.3, 1.3], MotionScale: 5, StartColor: [0.6, 0.85, 1, 0.55], EndColor: [0.7, 0.9, 1, 0] }),
        P({ Width: 7, Height: 7, CreateInstanceCount: 8, ParticleCreateType: 0, AngleInterval: 45, InstanceLifeTime: 0.4, EndScale: [0.3, 0.3], Force: 56, StartColor: [0.5, 0.8, 1, 1], EndColor: [0.6, 0.85, 1, 0] }),
    ] },
    // 미끄러지는 동안 발밑 얼음 가루 (한 칸마다)
    { Name: "IceSpray", Particles: [
        P({ Width: 9, Height: 9, CreateInstanceCount: 4, InstanceLifeTime: 0.45, Force: 30, ForceRandom: 0.6, Gravity: [0, 0.8], ScaleRandom: 0.5,
            PositionScope: [24, 10], ScopeType: 1, EndScale: [0.3, 0.3], StartColor: [0.85, 0.95, 1, 0.95], EndColor: [0.6, 0.85, 1, 0] }),
    ] },
    // 바위에 쿵 : 고리 + 노란 별 조각
    { Name: "Bump", Particles: [
        P({ Width: 70, Height: 70, InstanceLifeTime: 0.3, StartScale: [0.3, 0.3], EndScale: [1.3, 1.3], MotionScale: 5, StartColor: [1, 1, 1, 0.8], EndColor: [0.8, 0.9, 1, 0] }),
        P({ Width: 12, Height: 12, Radius: 2, CreateInstanceCount: 7, InstanceLifeTime: 0.45, ParticleRotationType: 2, RotationSpeed: 8,
            Force: 55, ForceRandom: 0.4, ScaleRandom: 0.3, EndScale: [0.4, 0.4], StartColor: [1, 0.9, 0.35, 1], EndColor: [1, 0.7, 0.2, 0] }),
    ] },
    // 물고기 먹음 : 주황 조각 + 하트처럼 떠오르는 하얀 방울
    { Name: "EatFish", Particles: [
        P({ Width: 90, Height: 90, InstanceLifeTime: 0.35, StartScale: [0.2, 0.2], EndScale: [1.2, 1.2], MotionScale: 5, StartColor: [1, 0.8, 0.4, 0.7], EndColor: [1, 0.6, 0.2, 0] }),
        P({ Width: 11, Height: 11, CreateInstanceCount: 10, InstanceLifeTime: 0.6, Force: 70, ForceRandom: 0.5, Gravity: [0, 1.5], ScaleRandom: 0.4,
            EndScale: [0.4, 0.4], StartColor: [1, 0.55, 0.15, 1], EndColor: [1, 0.75, 0.3, 0] }),
        P({ Width: 8, Height: 8, CreateInstanceCount: 5, InstanceLifeTime: 0.8, Force: 60, SpreadStartAngle: 240, SpreadEndAngle: 300, ForceRandom: 0.4,
            StartColor: [1, 1, 1, 1], EndColor: [0.8, 0.95, 1, 0], FadeIn: 0.1 }),
    ] },
    // 집이 열림 : 금빛 빛 + 반짝이
    { Name: "HouseOpen", Particles: [
        P({ Width: 200, Height: 200, InstanceLifeTime: 0.6, StartScale: [0.2, 0.2], EndScale: [1.4, 1.4], MotionScale: 5, StartColor: [1, 0.95, 0.6, 0.85], EndColor: [1, 0.85, 0.3, 0] }),
        P({ Width: 10, Height: 10, CreateInstanceCount: 18, ParticleCreateType: 0, AngleInterval: 20, InstanceLifeTime: 0.8, Force: 120, ForceRandom: 0.3,
            EndScale: [0.3, 0.3], StartColor: [1, 0.9, 0.3, 1], EndColor: [1, 1, 0.8, 0], AlphaMoveType: 16 }),
    ] },
    // 집에 들어감 : 하얀 빛 + 하늘색 반짝이
    { Name: "EnterHouse", Particles: [
        P({ Width: 180, Height: 180, InstanceLifeTime: 0.5, StartScale: [0.2, 0.2], EndScale: [1.5, 1.5], MotionScale: 5, StartColor: [1, 1, 1, 0.9], EndColor: [0.8, 0.95, 1, 0] }),
        P({ Width: 9, Height: 9, CreateInstanceCount: 14, InstanceLifeTime: 1.0, Force: 130, ForceRandom: 0.5, Gravity: [0, -1.2],
            StartColor: [0.6, 0.9, 1, 1], EndColor: [1, 1, 1, 0], FadeIn: 0.1 }),
    ] },
    // 결과 별이 켜짐
    { Name: "StarGet", Particles: [
        P({ Width: 160, Height: 160, InstanceLifeTime: 0.4, StartScale: [0.3, 0.3], EndScale: [1.3, 1.3], MotionScale: 5, StartColor: [1, 0.95, 0.6, 0.8], EndColor: [1, 0.85, 0.3, 0] }),
        P({ ResImage: [0, R_STAR], Radius: 0, Width: 26, Height: 25, CreateInstanceCount: 8, ParticleCreateType: 0, AngleInterval: 45, InstanceLifeTime: 0.6,
            ParticleRotationType: 2, RotationSpeed: 5, Force: 95, ForceRandom: 0.3, EndScale: [0.3, 0.3], StartColor: [1, 1, 1, 1], EndColor: [1, 1, 1, 0] }),
    ] },
    // 클리어 : 화면 위에서 떨어지는 색종이
    { Name: "Confetti", Particles: [
        [1, 0.45, 0.6, 1], [0.35, 0.7, 1, 1], [1, 0.82, 0.25, 1], [0.45, 0.85, 0.45, 1],
    ].map(c => P({
        Width: 16, Height: 9, Radius: 2, CreateInstanceCount: 4, CreateInstanceInterval: 0.12, CreateCount: 10, InstanceLifeTime: 2.2,
        ParticleRotationType: 2, RotationSpeed: 6, RotationSpeedRandom: 1, Gravity: [0, 5], Force: 120, ForceRandom: 0.6,
        SpreadStartAngle: 60, SpreadEndAngle: 120, PositionScope: [720, 20], ScopeType: 1, MoveType: 0, ScaleRandom: 0.3,
        StartColor: c, EndColor: [c[0], c[1], c[2], 0], AlphaMoveType: 16, LifeTimeRandom: 0.2,
    })) },
    // 배경에 천천히 내리는 눈 (하얀 바탕에서도 보이게 옅은 하늘색)
    { Name: "SnowFall", Particles: [
        P({ Width: 12, Height: 12, CreateInstanceCount: 3, InstanceLifeTime: 7, Force: 1350, ForceRandom: 0.25, SpreadStartAngle: 80, SpreadEndAngle: 100,
            PositionScope: [760, 10], ScopeType: 1, MoveType: 0, ScaleRandom: 0.5, StartColor: [0.75, 0.88, 1, 0.9], EndColor: [0.75, 0.88, 1, 0.2], FadeIn: 0.1 }),
    ] },
];

// ---------------------------------------------------------------- 저장
const data = {
    ScreenWidth: W, ScreenHeight: H, WhiteBoxStroke: 4,
    Paper: [Bg, Title, Stage, StageList, Play, Result],
    Group: [], ResImage, ResText, ResVideo: [], ResPack: [], ResTextStyle, ResInputStyle: [], ResInput: [], ResSound, ResFont, ResParticle,
};
writeFileSync(join(ROOT, "Data", "Snowha.json"), JSON.stringify(data, null, 2) + "\n");

const loading = {
    ScreenWidth: W, ScreenHeight: H,
    BackgroundColor: "#cfe8ff", LoadingColor: "#cfe8ff", LoadingImage: "Resources/Images/bg.webp", LoadingMinTime: 0,
    LoadingBar: "", LoadingBarBack: "", LoadingBarColor: "#3aa0e8",
    LoadingBarX: 160, LoadingBarY: 1000, LoadingBarWidth: 400, LoadingBarHeight: 24, LoadingBarBehind: false,
};
writeFileSync(join(ROOT, "Data", "Loading.json"), JSON.stringify(loading, null, 2) + "\n");
console.log("Papers", data.Paper.map(p => p.Name + "(" + p.Obj.length + ")").join(", "), "Texts", ResText.length);

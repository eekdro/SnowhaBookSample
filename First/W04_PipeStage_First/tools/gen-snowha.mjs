// Data/Snowha.json · Data/Loading.json 생성 스크립트
// 실행 : node tools/gen-snowha.mjs   (W04_PipeStage 폴더에서)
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
const R_PIPE = img("pipe.webp", 3, 2, 360, 240);
const R_FAUCET = img("faucet.webp", 1, 1, 190, 161);
const R_DRY = img("flower_dry.webp", 1, 1, 180, 262);
const R_BLOOM = img("flower_bloom.webp", 1, 1, 180, 321);
const R_LOCK = img("lock.webp", 1, 1, 60, 77);

const ResSound = ["Click", "Rotate", "Water", "Win", "BGM"].map(Name => ({
    Name, Path: "Resources/Sound/", Filename: (Name === "BGM" ? "bgm" : Name.toLowerCase()) + ".m4a",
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
style("Logo", 92, "#3aa0e8", "#ffffff", 9, { grad: ["#7fd6ff", "#2a7fd0"], shadow: "rgba(90,60,20,0.35)" });
style("Sub", 32, "#8a5a2b");
style("Btn", 48, "#ffffff", "rgba(60,40,10,0.35)", 3);
style("BtnSmall", 34, "#ffffff", "rgba(60,40,10,0.35)", 3);
style("BtnDark", 32, "#6b4423");
style("Head", 66, "#ffffff", "#7a4d22", 7, { shadow: "rgba(90,60,20,0.3)" });
style("HeadSky", 56, "#ffffff", "#2a6db0", 7);
style("Hud", 36, "#8a5a2b");
style("HudNum", 54, "#2a86d6", "#ffffff", 4);
style("HudBest", 54, "#3c9a45", "#ffffff", 4);
style("CardNum", 70, "#6b4423", "#ffffff", 5);
style("CardSmall", 28, "#a07a55");
style("CardRec", 26, "#3c9a45");
style("ResultTitle", 88, "#ffb300", "#ffffff", 9, { grad: ["#ffe066", "#ff9f1a"], shadow: "rgba(90,60,20,0.35)" });
style("ResultLabel", 34, "#8a5a2b");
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
    Name, x: 0, y: 0, Visible: opt.Visible ?? false, UseKey: false, UseMouse: opt.UseMouse ?? true,
    Direction: opt.Direction ?? 0, Movement: opt.Movement ?? 0, Parent: opt.Parent ?? "",
    UseScissor: !!opt.ClipRect, ClipRect: opt.ClipRect ?? [0, 0, W, H], ScrollType: opt.ScrollType ?? 0, ScrollBar: false,
    BackColor: opt.BackColor ?? [0, 0, 0, 0], BlockInput: !!opt.BlockInput, Obj,
});

// Back : 모든 화면 뒤에 깔리는 배경 (늘 보인다)
const Back = paper("Back", [Img("Bg", 0, 0, W, H, R_BG)], { Visible: true, UseMouse: false });

// Title
const Title = paper("Title", [
    Txt("Logo", 30, 350, 660, 130, "꽃에 물 주기", "Logo"),
    Txt("Sub", 40, 490, 640, 50, "파이프를 돌려 꽃까지 물길을 이어요", "Sub"),
    Img("Faucet", 60, 745, 190, 161, R_FAUCET),
    Img("DecoPipe0", 245, 790, 100, 100, R_PIPE, { Frame: 3 }),
    Img("DecoPipe1", 345, 790, 100, 100, R_PIPE, { Frame: 3 }),
    Img("Flower", 435, 580, 180, 321, R_BLOOM),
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
        Box("StageCard" + i, x, y, 170, 220, [1, 1, 1, 1], 30, { Click: 7 }),
        Txt("StageNum" + i, x, y + 24, 170, 90, String(i + 1), "CardNum"),
        Txt("StageSize" + i, x, y + 112, 170, 40, "3×3", "CardSmall"),
        Txt("StageRec" + i, x, y + 156, 170, 40, "", "CardRec"),
        Img("StageLock" + i, x + 55, y + 30, 60, 77, R_LOCK, { Visible: false }),
    );
}
const StageList = paper("StageList", cards, { Parent: "Stage", ClipRect: [40, 500, 640, 700], ScrollType: 1 });

// Play : 판은 코드가 스테이지 크기에 맞춰 배치한다 (Cell/Pipe 0~24, 쓰지 않는 칸은 숨김)
const cells = [], pipes = [];
for (let i = 0; i < 25; i++) {
    const x = 110 + (i % 5) * 100, y = 510 + Math.floor(i / 5) * 100;
    cells.push(Box("Cell" + i, x + 4, y + 4, 92, 92, [1, 1, 1, 0.55], 16));
    pipes.push(Img("Pipe" + i, x, y, 100, 100, R_PIPE, { Click: 7 }));
}
const Play = paper("Play", [
    ...Button("BtnBack", 24, 24, 150, 72, WHITE, "◀ 목록", "BtnDark"),
    Txt("StageTitle", 180, 28, 360, 72, "STAGE 1", "HeadSky"),
    Box("InfoBox", 60, 330, 600, 100, [1, 1, 1, 0.7], 30),
    Txt("MovesLabel", 80, 345, 170, 70, "돌린 횟수", "Hud"),
    Txt("MovesNum", 250, 340, 110, 80, "0", "HudNum"),
    Txt("BestLabel", 390, 345, 120, 70, "최소", "Hud"),
    Txt("BestNum", 500, 340, 120, 80, "3", "HudBest"),
    Box("BoardBack", 96, 496, 528, 528, [0.62, 0.42, 0.22, 0.22], 30),
    ...cells,
    ...pipes,
    Img("Faucet", 0, 700, 110, 93, R_FAUCET),
    Img("FlowerDry", 610, 600, 105, 153, R_DRY),
    Img("FlowerBloom", 610, 560, 105, 187, R_BLOOM, { Visible: false }),
    ...Button("BtnReset", 210, 1080, 300, 100, ORANGE, "처음부터", "Btn"),
], { Direction: 5, Movement: 5 });

// Result : 팝업 (뒤 어둡게 + 뒤쪽 입력 막기)
const Result = paper("Result", [
    Box("Panel", 80, 240, 560, 820, [1, 0.98, 0.93, 1], 44),
    Txt("Title", 80, 262, 560, 116, "클리어!", "ResultTitle"),
    Txt("StageName", 80, 372, 560, 50, "STAGE 1", "Sub"),
    Img("Flower", 310, 425, 100, 178, R_BLOOM),
    Txt("MovesLabel", 80, 612, 560, 48, "돌린 횟수", "ResultLabel"),
    Txt("Moves", 80, 655, 560, 110, "0", "ResultNum"),
    Txt("Best", 80, 762, 560, 44, "최소 3회", "ResultLabel"),
    Txt("Perfect", 80, 808, 560, 44, "최소 횟수로 성공!", "Perfect"),
    ...Button("BtnNext", 140, 865, 440, 86, GREEN, "다음 스테이지", "Btn"),
    ...Button("BtnRetry", 140, 965, 210, 76, ORANGE, "다시 하기", "BtnSmall"),
    ...Button("BtnList", 370, 965, 210, 76, BLUE, "목록", "BtnSmall"),
], { Direction: 5, Movement: 27, BackColor: [0, 0, 0, 0.55], BlockInput: true });

// ---------------------------------------------------------------- 파티클 (모두 단색 [6,-1] 이라 이미지가 필요 없다)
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
        P({ Width: 80, Height: 80, InstanceLifeTime: 0.45, StartScale: [0.1, 0.1], EndScale: [1.3, 1.3], MotionScale: 5, StartColor: [1, 1, 1, 0.55], EndColor: [0.7, 0.9, 1, 0] }),
        P({ Width: 7, Height: 7, CreateInstanceCount: 8, ParticleCreateType: 0, AngleInterval: 45, InstanceLifeTime: 0.4, EndScale: [0.3, 0.3], Force: 56, StartColor: [1, 1, 1, 1], EndColor: [0.6, 0.85, 1, 0] }),
    ] },
    // 물이 찬 칸 : 파란 물방울
    { Name: "WaterSplash", Particles: [
        P({ Width: 70, Height: 70, InstanceLifeTime: 0.4, StartScale: [0.3, 0.3], EndScale: [1.2, 1.2], StartColor: [0.55, 0.85, 1, 0.5], EndColor: [0.4, 0.75, 1, 0] }),
        P({ Width: 11, Height: 11, CreateInstanceCount: 7, InstanceLifeTime: 0.55, Gravity: [0, 1.6], Force: 48, ForceRandom: 0.5, ScaleRandom: 0.4, EndScale: [0.5, 0.5], StartColor: [0.45, 0.8, 1, 1], EndColor: [0.3, 0.65, 1, 0] }),
    ] },
    // 꽃이 핌 : 빛 + 노란 꽃잎 + 초록 반짝이
    { Name: "Bloom", Particles: [
        P({ Width: 220, Height: 220, InstanceLifeTime: 0.5, StartScale: [0.2, 0.2], EndScale: [1.4, 1.4], StartColor: [1, 1, 0.8, 0.8], EndColor: [1, 0.95, 0.5, 0] }),
        P({ Width: 20, Height: 13, CreateInstanceCount: 16, ParticleRotationType: 1, InstanceLifeTime: 0.9, Force: 150, ForceRandom: 0.4, Gravity: [0, 1.2], ScaleRandom: 0.3, StartColor: [1, 0.85, 0.2, 1], EndColor: [1, 0.6, 0.1, 0], AlphaMoveType: 16 }),
        P({ Width: 9, Height: 9, CreateInstanceCount: 10, InstanceLifeTime: 1.1, Force: 110, ForceRandom: 0.5, Gravity: [0, -1.5], StartColor: [0.6, 1, 0.5, 1], EndColor: [0.3, 0.9, 0.4, 0], FadeIn: 0.1 }),
    ] },
    // 클리어 : 화면 위에서 떨어지는 색종이 (세 가지 색)
    { Name: "Confetti", Particles: [
        [1, 0.45, 0.6, 1], [0.35, 0.7, 1, 1], [1, 0.82, 0.25, 1], [0.45, 0.85, 0.45, 1],
    ].map(c => P({
        Width: 16, Height: 9, Radius: 2, CreateInstanceCount: 4, CreateInstanceInterval: 0.12, CreateCount: 10, InstanceLifeTime: 2.2,
        ParticleRotationType: 2, RotationSpeed: 6, RotationSpeedRandom: 1, Gravity: [0, 5], Force: 120, ForceRandom: 0.6,
        SpreadStartAngle: 60, SpreadEndAngle: 120, PositionScope: [720, 20], ScopeType: 1, MoveType: 0, ScaleRandom: 0.3,
        StartColor: c, EndColor: [c[0], c[1], c[2], 0], AlphaMoveType: 16, LifeTimeRandom: 0.2,
    })) },
    // Title 수도꼭지 물방울
    { Name: "Drip", Particles: [
        P({ Width: 13, Height: 17, InstanceLifeTime: 0.7, Gravity: [0, 3.5], StartColor: [0.45, 0.8, 1, 1], EndColor: [0.35, 0.7, 1, 0], AlphaMoveType: 16, MoveType: 0 }),
    ] },
    // 배경에 천천히 떠오르는 비눗방울
    { Name: "Bubble", Particles: [
        P({ Width: 22, Height: 22, CreateInstanceCount: 1, InstanceLifeTime: 4, Force: 520, ForceRandom: 0.3, SpreadStartAngle: 255, SpreadEndAngle: 285,
            PositionScope: [640, 10], ScopeType: 1, MoveType: 0, ScaleRandom: 0.5, StartColor: [1, 1, 1, 0.55], EndColor: [0.8, 0.95, 1, 0], FadeIn: 0.2, AlphaMoveType: 16 }),
    ] },
];

// ---------------------------------------------------------------- 저장
const data = {
    ScreenWidth: W, ScreenHeight: H, WhiteBoxStroke: 4,
    Paper: [Back, Title, Stage, StageList, Play, Result],
    Group: [], ResImage, ResText, ResVideo: [], ResPack: [], ResTextStyle, ResInputStyle: [], ResInput: [], ResSound, ResFont, ResParticle,
};
writeFileSync(join(ROOT, "Data", "Snowha.json"), JSON.stringify(data, null, 2) + "\n");

const loading = {
    ScreenWidth: W, ScreenHeight: H,
    BackgroundColor: "#fbd59f", LoadingColor: "#fbd59f", LoadingImage: "Resources/Images/bg.webp", LoadingMinTime: 0,
    LoadingBar: "", LoadingBarBack: "", LoadingBarColor: "#3aa0e8",
    LoadingBarX: 160, LoadingBarY: 1000, LoadingBarWidth: 400, LoadingBarHeight: 24, LoadingBarBehind: false,
};
writeFileSync(join(ROOT, "Data", "Loading.json"), JSON.stringify(loading, null, 2) + "\n");
console.log("Papers", data.Paper.map(p => p.Name + "(" + p.Obj.length + ")").join(", "), "Texts", ResText.length);

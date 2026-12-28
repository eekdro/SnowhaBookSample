// Data/Snowha.json 생성 스크립트 (처음 구성용)
// 실행 : node tools/gen-snowha.mjs
// ★ 콘솔 에디터로 Snowha.json 을 고친 뒤에는 다시 돌리지 않는다 (에디터에서 옮긴 위치·크기가 사라진다).
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const W = 720, H = 1280;

// ---------------------------------------------------------------- 리소스
const ResImage = [];
const Img = (file, w, h, fx = 1, fy = 1) => {
    ResImage.push({ GroupName: "UI", Path: "Resources/UI/", Filename: file, FrameX: fx, FrameY: fy, width: w, height: h });
    return ResImage.length - 1;
};
const IMG_BTN_PINK = Img("BtnPink.webp", 165, 110, 3, 1);   // 3-slice (FrameButton)
const IMG_BTN_BLUE = Img("BtnBlue.webp", 165, 110, 3, 1);
const IMG_PANEL    = Img("Panel.webp", 150, 150, 3, 3);     // 9-slice (FrameBox)
const IMG_RIBBON   = Img("Ribbon.webp", 520, 110);
const IMG_ICONS    = Img("Icons.webp", 720, 120, 6, 1);     // 0 멈춤 1 설정 2 트로피 3 닫기 4 처음 5 다시

const ResSound = [
    ["BGM", "bgm.m4a"], ["Click", "click.m4a"], ["Pop", "pop.m4a"],
    ["Star", "star.m4a"], ["Miss", "miss.m4a"], ["Win", "win.m4a"],
].map(([Name, Filename]) => ({ Name, Path: "Resources/Sound/", Filename }));

const ResFont = [{ Family: "Jua", Source: "google", Url: "https://fonts.googleapis.com/css2?family=Jua&display=swap", Path: "", Filename: "" }];

const ResTextStyle = [];
const Style = (Name, px, fill, stroke = "", strokeW = 0, shadow = null) => {
    ResTextStyle.push({
        Name, Font: `${px}px "Jua", sans-serif`, TextBaseline: "middle", TextAlign: "center",
        FillStyle: fill, StrokeStyle: stroke, StrokeWidth: strokeW,
        ShadowColor: shadow ? shadow[0] : "rgba(0,0,0,0)", ShadowBlur: 0,
        ShadowOffsetX: 0, ShadowOffsetY: shadow ? shadow[1] : 0,
        GradientType: 0, GradientColors: [], GradientColorsPos: [],
    });
    return ResTextStyle.length - 1;
};
const ST_TITLE  = Style("Title", 112, "#ffffff", "#5b3b8f", 10, ["rgba(60,30,110,0.35)", 8]);
const ST_SUB    = Style("Sub", 42, "#ffffff", "#5b3b8f", 6);
const ST_BTN    = Style("Btn", 46, "#ffffff", "rgba(90,40,120,0.85)", 5);
const ST_SCORE  = Style("Score", 120, "#ffffff", "#4b3482", 10, ["rgba(40,20,90,0.3)", 7]);
const ST_PERF   = Style("Perfect", 62, "#fff7b8", "#ff5f9e", 8, ["rgba(120,30,80,0.3)", 5]);
const ST_RIBBON = Style("Ribbon", 48, "#ffffff", "#b23a74", 5);
const ST_LABEL  = Style("Label", 40, "#7a58a8");
const ST_BIGNUM = Style("BigNum", 140, "#ff6fa8", "#4b3482", 8);
const ST_HINT   = Style("Hint", 34, "#ffffff", "#5b3b8f", 5);

const ResText = [];
const Txt = (text, style, h) => { ResText.push({ Text: text, StyleIndex: style, LineHeight: h, MaxLine: 1 }); return ResText.length - 1; };

// ---------------------------------------------------------------- 오브젝트
// ObjectType : 0 Image, 1 Text, 4 Area, 7 FrameBox, 8 FrameButton
const O = (Name, x, y, width, height, ObjectType, ResIdx, opt = {}) => ({
    Name, x, y, Rotation: 0, Frame: opt.Frame ?? 0, width, height, Visible: opt.Visible ?? true,
    ResIdx, Click: opt.Click ?? 0, ObjectType, Color: opt.Color ?? [1, 1, 1, 1], Radius: 0,
});
const Text = (Name, text, style, x, y, w, h, opt) => O(Name, x, y, w, h, 1, Txt(text, style, h), opt);

const Paper = (Name, opt, Obj) => ({
    Name, x: 0, y: 0, Visible: opt.Visible ?? false, UseKey: opt.UseKey ?? false, UseMouse: true,
    Direction: opt.Direction ?? 0, Movement: opt.Movement ?? 0, Parent: "",
    UseScissor: false, ClipRect: [0, 0, W, H], ScrollType: 0, ScrollBar: false,
    BackColor: opt.BackColor ?? [0, 0, 0, 0], BlockInput: opt.BlockInput ?? false, Obj,
});

const BTN_W = 320, BTN_H = 110, BTN_X = (W - BTN_W) / 2;
const Button = (name, img, label, y) => [
    O("Btn" + name, BTN_X, y, BTN_W, BTN_H, 8, img, { Click: 7 }),
    Text("Btn" + name + "Text", label, ST_BTN, BTN_X, y + 2, BTN_W, BTN_H - 14),
];

const Papers = [
    // 3D 장면 + 화면 전체 터치 (맨 아래). 누르는 순간 반응하도록 LeftDown(1)
    Paper("World3D", { Visible: true, UseKey: true }, [
        O("Touch", 0, 0, W, H, 4, 0, { Click: 1 }),
    ]),
    // 타이틀
    Paper("Title", { Direction: 5, Movement: 27 }, [
        Text("TitleText", "블록 타워", ST_TITLE, 0, 170, W, 150),
        Text("SubText", "하늘까지 쌓아 볼까요?", ST_SUB, 0, 320, W, 60),
        ...Button("Start", IMG_BTN_PINK, "시작", 930),
        Text("HintText", "화면을 눌러 블록을 멈춰요", ST_HINT, 0, 1075, W, 50),
    ]),
    // 게임 중 HUD
    Paper("HUD", { Direction: 1, Movement: 5 }, [
        Text("Score", "0", ST_SCORE, 0, 70, W, 140),
        Text("PerfectText", "PERFECT!", ST_PERF, 0, 220, W, 80, { Visible: false }),
        O("BtnPause", 600, 34, 96, 96, 0, IMG_ICONS, { Frame: 0, Click: 7 }),
    ]),
    // 일시 정지 팝업
    Paper("Pause", { Direction: 5, Movement: 27, BackColor: [0.1, 0.05, 0.2, 0.55], BlockInput: true }, [
        O("Panel", 110, 420, 500, 470, 7, IMG_PANEL),
        O("Ribbon", 100, 365, 520, 110, 0, IMG_RIBBON),
        Text("RibbonText", "일시 정지", ST_RIBBON, 100, 372, 520, 80),
        ...Button("Resume", IMG_BTN_PINK, "계속하기", 555),
        ...Button("Home", IMG_BTN_BLUE, "처음으로", 705),
    ]),
    // 결과 팝업
    Paper("Result", { Direction: 5, Movement: 27, BackColor: [0.1, 0.05, 0.2, 0.5], BlockInput: true }, [
        O("Panel", 110, 360, 500, 620, 7, IMG_PANEL),
        O("Ribbon", 100, 305, 520, 110, 0, IMG_RIBBON),
        Text("RibbonText", "게임 끝", ST_RIBBON, 100, 312, 520, 80),
        Text("ScoreLabel", "쌓은 층", ST_LABEL, 110, 440, 500, 56),
        Text("ScoreNum", "0", ST_BIGNUM, 110, 500, 500, 160),
        ...Button("Retry", IMG_BTN_PINK, "다시 하기", 705),
        ...Button("Home", IMG_BTN_BLUE, "처음으로", 840),
    ]),
];

// ---------------------------------------------------------------- 파티클 (단색 원/사각형만 사용)
const P = (o) => ({
    ResImage: [6, -1], Width: 16, Height: 16, Gravity: [0, 0],
    CreateInstanceCount: 10, IncreaseCount: 0, CreateInstanceInterval: 0.1, InstanceLifeTime: 0.6, CreateCount: 1,
    ParticleRotationType: 0, ParticleCreateType: 1, RotationDirection: 0, RotationSpeed: 0,
    StartScale: [1, 1], EndScale: [0.2, 0.2], MotionScale: 0, StartColor: [1, 1, 1, 1], EndColor: [1, 1, 1, 0],
    Speed: 1, Force: 120, SpreadStartAngle: 0, SpreadEndAngle: 360, AngleInterval: 10,
    PositionScope: [10, 10], MoveType: 17, MaxFrame: 0, FrameSpeed: 0,
    Radius: 9999, LifeTimeRandom: 0.3, ScaleRandom: 0.3, ForceRandom: 0.4, RotationSpeedRandom: 0,
    ColorMoveType: 0, AlphaMoveType: 1, FadeIn: 0, ScopeType: 1, ...o,
});
const ResParticle = [
    { Name: "PerfectStar", Particles: [
        // 하얀 빛 고리
        P({ Width: 90, Height: 90, CreateInstanceCount: 1, InstanceLifeTime: 0.5, StartScale: [0.4, 0.25], EndScale: [3.2, 2.0],
            MotionScale: 17, StartColor: [1, 1, 1, 0.9], EndColor: [1, 1, 1, 0], Force: 0, ScaleRandom: 0, LifeTimeRandom: 0 }),
        // 반짝이 별가루
        P({ Width: 18, Height: 18, CreateInstanceCount: 22, InstanceLifeTime: 0.75, Force: 190, StartColor: [1, 1, 1, 1],
            EndColor: [1, 0.95, 0.6, 0], PositionScope: [120, 50], ScopeType: 2, Gravity: [0, 2] }),
        // 길게 뻗는 빛줄기
        P({ Width: 46, Height: 8, Radius: 4, CreateInstanceCount: 12, InstanceLifeTime: 0.45, ParticleRotationType: 1, ParticleCreateType: 0,
            AngleInterval: 30, Force: 150, StartScale: [0.6, 1], EndScale: [1.6, 0.3], StartColor: [1, 1, 0.9, 1], EndColor: [1, 1, 1, 0], ScaleRandom: 0 }),
    ]},
    { Name: "PlaceDust", Particles: [
        P({ Width: 22, Height: 22, CreateInstanceCount: 10, InstanceLifeTime: 0.55, Force: 90, SpreadStartAngle: 150, SpreadEndAngle: 390,
            StartScale: [0.8, 0.8], EndScale: [1.6, 1.6], StartColor: [1, 1, 1, 0.75], EndColor: [1, 1, 1, 0], PositionScope: [90, 20], ScopeType: 2 }),
    ]},
    { Name: "Miss", Particles: [
        P({ Width: 30, Height: 30, CreateInstanceCount: 16, InstanceLifeTime: 0.8, Force: 140, StartScale: [0.6, 0.6], EndScale: [1.8, 1.8],
            StartColor: [0.95, 0.95, 1, 0.85], EndColor: [0.8, 0.8, 0.9, 0], PositionScope: [100, 40], ScopeType: 2, Gravity: [0, -2] }),
    ]},
    { Name: "Tap", Particles: [
        P({ Width: 60, Height: 60, CreateInstanceCount: 1, InstanceLifeTime: 0.35, Force: 0, StartScale: [0.4, 0.4], EndScale: [2.4, 2.4],
            StartColor: [1, 1, 1, 0.7], EndColor: [1, 1, 1, 0], ScaleRandom: 0, LifeTimeRandom: 0 }),
        P({ Width: 12, Height: 12, CreateInstanceCount: 8, InstanceLifeTime: 0.4, Force: 70, ParticleCreateType: 0, AngleInterval: 45, ScaleRandom: 0 }),
    ]},
    { Name: "Celebrate", Particles: [
        [1, 0.45, 0.7], [1, 0.85, 0.35], [0.45, 0.8, 1], [0.6, 0.9, 0.5],
    ].map(c => P({ Width: 14, Height: 24, Radius: 3, CreateInstanceCount: 9, CreateCount: 3, CreateInstanceInterval: 0.18, InstanceLifeTime: 1.7,
        ParticleRotationType: 2, RotationSpeed: 6, Speed: 1, Gravity: [0, 9], Force: 420, SpreadStartAngle: 205, SpreadEndAngle: 335,
        StartScale: [1, 1], EndScale: [0.8, 0.8], StartColor: [...c, 1], EndColor: [...c, 0], AlphaMoveType: 16, MoveType: 17,
        PositionScope: [300, 20], RotationSpeedRandom: 0.6 })) },
];

const data = {
    ScreenWidth: W, ScreenHeight: H, WhiteBoxStroke: 4,
    Paper: Papers, Group: [], ResImage, ResText, ResVideo: [], ResPack: [], ResTextStyle,
    ResInputStyle: [], ResInput: [], ResSound, ResFont, ResParticle,
};
const out = fileURLToPath(new URL("../Data/Snowha.json", import.meta.url));
writeFileSync(out, JSON.stringify(data, null, 2) + "\n");
console.log("written", out);

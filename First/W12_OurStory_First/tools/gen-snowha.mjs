// Data/Snowha.json 생성 스크립트 (처음 구성용)
// 실행 : node tools/gen-snowha.mjs   (프로젝트 폴더에서)
// ★ 에디터에서 위치·크기를 고친 뒤에는 다시 돌리지 않는다. (덮어쓰면 에디터에서 고친 내용이 사라진다)
// 그림 · 소리 원본 : ../Assets/W12_OurStory (images/*.webp, sounds/*.m4a) → Resources/Images, Resources/Sound 로 그대로 복사
//   yuri.webp 1536x1024 (3x2칸, 한 칸 512) · doyun.webp 1536x512 (3x1칸) : 화면에 512x512 로 그리므로 줄이지 않는다
//   bg_club.webp · bg_festival.webp 720x1280 : 화면 크기 그대로
import { writeFileSync } from "node:fs";

const W = 720, H = 1280;

// ---------------------------------------------------------------- 리소스
const ResImage = [
    { GroupName: "Bg", Path: "Resources/Images/", Filename: "bg_club.webp", FrameX: 1, FrameY: 1, width: 720, height: 1280 },
    { GroupName: "Bg", Path: "Resources/Images/", Filename: "bg_festival.webp", FrameX: 1, FrameY: 1, width: 720, height: 1280 },
    { GroupName: "Chars", Path: "Resources/Images/", Filename: "yuri.webp", FrameX: 3, FrameY: 2, width: 1536, height: 1024 },
    { GroupName: "Chars", Path: "Resources/Images/", Filename: "doyun.webp", FrameX: 3, FrameY: 1, width: 1536, height: 512 },
];
const IMG = { club: 0, festival: 1, yuri: 2, doyun: 3 };

const ResSound = [
    { Name: "Bgm", Path: "Resources/Sound/", Filename: "bgm.m4a" },
    { Name: "Click", Path: "Resources/Sound/", Filename: "click.m4a" },
    { Name: "Pop", Path: "Resources/Sound/", Filename: "pop.m4a" },
    { Name: "Win", Path: "Resources/Sound/", Filename: "win.m4a" },
];

const ResFont = [
    { Family: "Jua", Source: "google", Url: "https://fonts.googleapis.com/css2?family=Jua&display=swap", Path: "", Filename: "" },
    { Family: "Gowun Dodum", Source: "google", Url: "https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=swap", Path: "", Filename: "" },
];

const JUA = '"Jua", sans-serif';
const GOWUN = '"Gowun Dodum", sans-serif';

const ResTextStyle = [];
const styleIndex = {};
function Style(Name, Font, o = {}) {
    styleIndex[Name] = ResTextStyle.length;
    ResTextStyle.push({
        Name, Font,
        TextBaseline: o.baseline ?? "middle",
        TextAlign: o.align ?? "center",
        FillStyle: o.fill ?? "#ffffff",
        StrokeStyle: o.stroke ?? "#000000",
        StrokeWidth: o.strokeWidth ?? 0,
        ShadowColor: o.shadowColor ?? "rgba(0,0,0,0.35)",
        ShadowBlur: o.shadowBlur ?? 0,
        ShadowOffsetX: o.shadowX ?? 0,
        ShadowOffsetY: o.shadowY ?? 0,
        GradientType: o.gradient ? 2 : 0,
        GradientColors: o.gradient ?? [],
        GradientColorsPos: o.gradient ? o.gradient.map((_, i, a) => i / (a.length - 1)) : [],
    });
}
Style("Title", `86px ${JUA}`, { fill: "#fff6d8", stroke: "#5a2d82", strokeWidth: 9, shadowBlur: 6, shadowY: 6, gradient: ["#fffbe9", "#ffd27a"] });
Style("Sub", `36px ${JUA}`, { fill: "#ffffff", stroke: "#5a2d82", strokeWidth: 5 });
Style("Place", `28px ${JUA}`, { fill: "#fff3fb" });
Style("Name", `32px ${JUA}`, { fill: "#ffffff", stroke: "rgba(0,0,0,0.25)", strokeWidth: 2 });
Style("Body", `36px ${GOWUN}`, { baseline: "top", align: "left", fill: "#ffffff" });
Style("Arrow", `30px ${JUA}`, { fill: "#ffd6ec" });
Style("ScorePop", `40px ${JUA}`, { fill: "#ff7aa8", stroke: "#ffffff", strokeWidth: 5 });
Style("Question", `36px ${JUA}`, { fill: "#5a2d82" });
Style("Btn", `38px ${JUA}`, { fill: "#4a2a6a" });
Style("BtnLight", `38px ${JUA}`, { fill: "#ffffff" });
Style("Tag", `30px ${JUA}`, { fill: "#ffffff" });
Style("EndTitle", `58px ${JUA}`, { fill: "#4a2a6a" });
Style("EndDesc", `32px ${GOWUN}`, { baseline: "top", fill: "#6b5a7b" });
Style("Score", `42px ${JUA}`, { fill: "#e2557a" });
Style("Hint", `26px ${JUA}`, { fill: "#a08cb5" });

const ResText = [];

// ---------------------------------------------------------------- 오브젝트 도우미
const T = { Image: 0, Text: 1, Area: 4, White: 6, WhiteBox: 9 };
function Obj(Name, x, y, width, height, ObjectType, ResIdx, o = {}) {
    return {
        Name, x, y, Rotation: 0, Frame: o.frame ?? 0, width, height,
        Visible: o.visible ?? true, ResIdx, Click: o.click ?? 0, ObjectType,
        Color: o.color ?? [1, 1, 1, 1], Radius: o.radius ?? 0,
    };
}
const Img = (n, x, y, w, h, res, o) => Obj(n, x, y, w, h, T.Image, res, o);
const Box = (n, x, y, w, h, color, radius = 0, o = {}) => Obj(n, x, y, w, h, T.White, 0, { ...o, color, radius });
const Line = (n, x, y, w, h, color, o = {}) => Obj(n, x, y, w, h, T.WhiteBox, 0, { ...o, color });
const Area = (n, x, y, w, h, o = {}) => Obj(n, x, y, w, h, T.Area, 0, o);
function Txt(n, x, y, w, h, text, style, o = {}) {
    const maxLine = o.maxLine ?? 1;
    ResText.push({ Text: text, StyleIndex: styleIndex[style], LineHeight: h / maxLine, MaxLine: maxLine });
    return Obj(n, x, y, w, h, T.Text, ResText.length - 1, o);
}

function Paper(Name, Obj, o = {}) {
    return {
        Name, x: 0, y: 0, Visible: o.visible ?? false, UseKey: false, UseMouse: true,
        Direction: o.direction ?? 0, Movement: o.movement ?? 0, Parent: "",
        UseScissor: false, ClipRect: [0, 0, W, H], ScrollType: 0, ScrollBar: false,
        BackColor: o.backColor ?? [0, 0, 0, 0], BlockInput: o.blockInput ?? false, Obj,
    };
}

// 인물 그림 위치 (512x512, 아랫부분이 대사 상자 뒤로 살짝 숨는다)
const CHAR_Y = 400, YURI_X = -50, DOYUN_X = 258;

// ---------------------------------------------------------------- Title
const Title = Paper("Title", [
    Img("Bg", 0, 0, W, H, IMG.club),
    Box("Shade", 0, 0, W, H, [0.12, 0.06, 0.28, 0.35]),
    Img("Doyun", DOYUN_X, 560, 512, 512, IMG.doyun, { frame: 2 }),
    Img("Yuri", YURI_X, 560, 512, 512, IMG.yuri, { frame: 2 }),
    Box("Floor", 0, 1040, W, 240, [0.12, 0.06, 0.28, 0.55]),
    Txt("TitleText", 40, 220, 640, 130, "축제 전날 밤", "Title"),
    Txt("SubText", 40, 360, 640, 60, "게임 동아리 이야기", "Sub"),
    Box("StartBtn", 160, 1110, 400, 110, [1, 0.82, 0.42, 1], 55, { click: 7 }),
    Txt("StartText", 160, 1110, 400, 110, "이야기 시작", "Btn"),
], { visible: true });

// ---------------------------------------------------------------- Talk (대사 화면)
const Talk = Paper("Talk", [
    Img("BgClub", 0, 0, W, H, IMG.club),
    Img("BgFestival", 0, 0, W, H, IMG.festival, { visible: false }),
    Img("Doyun", DOYUN_X, CHAR_Y, 512, 512, IMG.doyun),
    Img("Yuri", YURI_X, CHAR_Y, 512, 512, IMG.yuri),
    Box("PlaceBg", 170, 56, 380, 60, [0.15, 0.1, 0.28, 0.78], 30),
    Txt("PlaceText", 170, 56, 380, 60, "밤 11시 · 동아리방", "Place"),
    Box("TalkBox", 24, 880, 672, 340, [0.14, 0.1, 0.24, 0.9], 32),
    Line("TalkLine", 36, 892, 648, 316, [1, 0.8, 0.92, 0.35]),
    Box("NameBg", 56, 846, 190, 64, [0.36, 0.74, 0.56, 1], 32),
    Txt("NameText", 56, 846, 190, 64, "유리", "Name"),
    Txt("BodyText", 64, 940, 592, 204, "", "Body", { maxLine: 3 }),
    Txt("NextMark", 616, 1150, 50, 40, "▼", "Arrow", { visible: false }),
    Txt("ScorePop", 470, 790, 220, 60, "+2 ♥", "ScorePop", { visible: false }),
    Box("Fade", 0, 0, W, H, [0.05, 0.02, 0.1, 0], 0, { visible: false }),
    Area("TapArea", 0, 0, W, H, { click: 7 }),
]);

// ---------------------------------------------------------------- Choice (보기 팝업)
const choiceObj = [
    Box("QBg", 90, 380, 540, 96, [1, 0.86, 0.93, 1], 48),
    Txt("QText", 90, 380, 540, 96, "어떻게 할까?", "Question"),
];
for (let n = 0; n < 3; n++) {
    const y = 530 + n * 150;
    choiceObj.push(Box("Btn" + n, 90, y, 540, 120, [1, 0.98, 0.94, 1], 36, { click: 7, visible: n < 2 }));
    choiceObj.push(Txt("Label" + n, 90, y, 540, 120, "보기 " + (n + 1), "Btn", { visible: n < 2 }));
}
const Choice = Paper("Choice", choiceObj, { direction: 5, movement: 27, backColor: [0.05, 0.02, 0.12, 0.55], blockInput: true });

// ---------------------------------------------------------------- Ending (결말 팝업)
const Ending = Paper("Ending", [
    Box("Card", 60, 300, 600, 640, [1, 0.97, 0.93, 1], 40),
    Box("Ribbon", 210, 266, 300, 72, [0.9, 0.42, 0.6, 1], 36),
    Txt("TagText", 210, 266, 300, 72, "결말 1", "Tag"),
    Txt("TitleText", 80, 380, 560, 90, "둘이 만든 아침", "EndTitle"),
    Txt("DescText", 100, 495, 520, 110, "", "EndDesc", { maxLine: 2 }),
    Txt("ScoreText", 80, 630, 560, 70, "마음 점수 0", "Score"),
    Txt("HintText", 80, 712, 560, 50, "다른 보기를 고르면 다른 결말이 나와요", "Hint"),
    Box("RetryBtn", 170, 800, 380, 100, [0.55, 0.36, 0.85, 1], 50, { click: 7 }),
    Txt("RetryText", 170, 800, 380, 100, "처음부터", "BtnLight"),
], { direction: 5, movement: 27, backColor: [0.05, 0.02, 0.12, 0.6], blockInput: true });

// ---------------------------------------------------------------- 파티클
// 키 36개를 모두 적는다 (빠지면 예전 방식으로 읽는다)
function P(o) {
    return {
        ResImage: [6, -1], Width: 12, Height: 12, Gravity: [0, 0],
        CreateInstanceCount: 10, IncreaseCount: 0, CreateInstanceInterval: 0.1, InstanceLifeTime: 1, CreateCount: 1,
        ParticleRotationType: 0, ParticleCreateType: 1, RotationDirection: 0, RotationSpeed: 0,
        StartScale: [1, 1], EndScale: [1, 1], MotionScale: 0, StartColor: [1, 1, 1, 1], EndColor: [1, 1, 1, 0],
        Speed: 1, Force: 100, SpreadStartAngle: 0, SpreadEndAngle: 360, AngleInterval: 10,
        PositionScope: [0, 0], MoveType: 2, MaxFrame: 0, FrameSpeed: 0,
        Radius: 0, LifeTimeRandom: 0, ScaleRandom: 0, ForceRandom: 0, RotationSpeedRandom: 0,
        ColorMoveType: 0, AlphaMoveType: 0, FadeIn: 0, ScopeType: 0,
        ...o,
    };
}
const ResParticle = [
    // 화면 전체에 천천히 떠오르는 반짝이 (반복은 코드에서 다시 재생)
    { Name: "Sparkle", Particles: [
        P({ Width: 10, Height: 10, Radius: 9999, CreateInstanceCount: 3, CreateInstanceInterval: 0.35, CreateCount: 6, InstanceLifeTime: 2.6,
            StartScale: [0.4, 0.4], EndScale: [1.3, 1.3], StartColor: [1, 0.95, 0.7, 0.9], EndColor: [1, 0.75, 0.95, 0],
            Force: 70, SpreadStartAngle: 250, SpreadEndAngle: 290, PositionScope: [W, H], MoveType: 14, ScopeType: 1,
            FadeIn: 0.3, AlphaMoveType: 1, LifeTimeRandom: 0.3, ScaleRandom: 0.4, ForceRandom: 0.4 }),
    ] },
    // 보기를 고를 때 하트처럼 퍼지는 동그라미
    { Name: "HeartBurst", Particles: [
        P({ Width: 18, Height: 18, Radius: 9999, CreateInstanceCount: 18, ParticleCreateType: 0, AngleInterval: 20, InstanceLifeTime: 0.8,
            StartScale: [1, 1], EndScale: [0.2, 0.2], StartColor: [1, 0.45, 0.65, 1], EndColor: [1, 0.75, 0.88, 0],
            Force: 170, MoveType: 5, PositionScope: [20, 20], ScopeType: 2, ForceRandom: 0.2, AlphaMoveType: 1 }),
        P({ Width: 10, Height: 10, Radius: 9999, CreateInstanceCount: 14, InstanceLifeTime: 0.9,
            StartScale: [1, 1], EndScale: [0.3, 0.3], StartColor: [1, 0.9, 0.45, 1], EndColor: [1, 1, 0.8, 0],
            Force: 230, MoveType: 5, PositionScope: [200, 40], ScopeType: 1, ForceRandom: 0.5, LifeTimeRandom: 0.3, AlphaMoveType: 1 }),
    ] },
    // 결말 꽃가루 (세 가지 색)
    { Name: "Confetti", Particles: [[1, 0.5, 0.7], [1, 0.85, 0.35], [0.45, 0.85, 0.7]].map(c => P({
        Width: 18, Height: 10, Radius: 2, Gravity: [0, 10], CreateInstanceCount: 14, CreateInstanceInterval: 0.25, CreateCount: 3,
        InstanceLifeTime: 2.2, ParticleRotationType: 2, RotationSpeed: 5, RotationSpeedRandom: 0.6,
        StartColor: [...c, 1], EndColor: [...c, 0], Force: 460, SpreadStartAngle: 220, SpreadEndAngle: 320,
        PositionScope: [300, 20], ScopeType: 1, MoveType: 5, AlphaMoveType: 7, ForceRandom: 0.4, LifeTimeRandom: 0.3, ScaleRandom: 0.3,
    })) },
    // 화면을 눌렀을 때 퍼지는 물결
    { Name: "TapRipple", Particles: [
        P({ Width: 36, Height: 36, Radius: 9999, CreateInstanceCount: 1, InstanceLifeTime: 0.4, Force: 0,
            StartScale: [0.3, 0.3], EndScale: [2.2, 2.2], MotionScale: 2, StartColor: [1, 0.9, 0.97, 0.55], EndColor: [1, 0.9, 0.97, 0],
            ScopeType: 1 }),
    ] },
];

// ---------------------------------------------------------------- 저장
const data = {
    ScreenWidth: W, ScreenHeight: H, WhiteBoxStroke: 3,
    Paper: [Title, Talk, Choice, Ending],
    Group: [],
    ResImage, ResText, ResVideo: [], ResPack: [], ResTextStyle,
    ResInputStyle: [], ResInput: [], ResSound, ResFont, ResParticle,
};
writeFileSync(new URL("../Data/Snowha.json", import.meta.url), JSON.stringify(data, null, 2));
console.log(`Snowha.json : Paper ${data.Paper.length}, Obj ${data.Paper.reduce((s, p) => s + p.Obj.length, 0)}, Text ${ResText.length}`);

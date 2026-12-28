// 화면 구성(Data/Snowha.json)과 로딩 설정(Data/Loading.json)을 만든다 : node tools/gen-snowha.mjs
// ★ 콘솔 에디터에서 Snowha.json 을 고친 뒤에는 다시 돌리지 않는다 (옮긴 위치가 사라진다). 필요한 값만 json 에서 고친다.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const GAME = join(dirname(fileURLToPath(import.meta.url)), "..");
const W = 720, H = 1280;

// ---------- 리소스 ----------
const ResImage = [];
const img = {};
function AddImage(key, group, file, fx = 1, fy = 1, w = 0, h = 0) {
    img[key] = ResImage.length;
    ResImage.push({ GroupName: group, Path: `Resources/${group}/`, Filename: file, FrameX: fx, FrameY: fy, width: w, height: h });
}
AddImage("BgTitle", "BG", "bg_title.webp", 1, 1, 720, 1280);
AddImage("BgPlay", "BG", "bg_play.webp", 1, 1, 720, 1280);
AddImage("Tiles", "Room", "tiles.webp", 2, 1, 560, 184);
AddImage("WallL", "Room", "wall_l.webp", 1, 1, 700, 810);
AddImage("WallR", "Room", "wall_r.webp", 1, 1, 700, 810);
AddImage("Counter", "Room", "counter.webp", 1, 1, 440, 480);
AddImage("Oven", "Room", "oven.webp", 1, 1, 208, 263);
AddImage("Table", "Room", "table.webp", 1, 1, 208, 205);
AddImage("Stool", "Room", "stool.webp", 1, 1, 150, 163);
AddImage("Plant", "Room", "plant.webp", 1, 1, 170, 211);
AddImage("Bunny", "Chars", "bunny.webp", 4, 1, 1120, 280);
AddImage("Guests", "Chars", "guests.webp", 4, 3, 1024, 768);
AddImage("Foods", "UI", "foods.webp", 3, 2, 600, 400);
AddImage("Tray", "UI", "tray.webp", 1, 1, 190, 190);
AddImage("Card", "UI", "card.webp", 1, 1, 216, 224);
AddImage("BtnPink", "UI", "btn_pink.webp", 1, 1, 300, 100);
AddImage("FxCoin", "Fx", "Coin.webp", 1, 1, 100, 100);
AddImage("FxHeart", "Fx", "Heart.webp", 1, 1, 100, 100);
AddImage("FxCloud", "Fx", "Cloud.webp", 1, 1, 100, 100);

const font = px => `${px}px "Jua", sans-serif`;
const ResTextStyle = [];
const sty = {};
function AddStyle(Name, px, fill, stroke, strokeW, align = "center", shadow = null) {
    sty[Name] = ResTextStyle.length;
    ResTextStyle.push({
        Name, Font: font(px), TextBaseline: "middle", TextAlign: align, FillStyle: fill, StrokeStyle: stroke, StrokeWidth: strokeW,
        ShadowColor: shadow ?? "rgba(0,0,0,0)", ShadowBlur: 0, ShadowOffsetX: 0, ShadowOffsetY: shadow ? 4 : 0,
        GradientType: 0, GradientColors: [], GradientColorsPos: [],
    });
}
const BROWN = "rgba(122,72,64,1)", WHITE = "rgba(255,255,255,1)", PINK = "rgba(236,96,140,1)";
AddStyle("Logo", 70, "rgba(255,128,168,1)", WHITE, 9, "center", "rgba(160,70,100,0.35)");
AddStyle("Sub", 32, BROWN, WHITE, 6);
AddStyle("Button", 42, WHITE, "rgba(214,84,128,1)", 5);
AddStyle("Hud", 40, BROWN, WHITE, 4, "left");
AddStyle("CardName", 28, BROWN, "rgba(0,0,0,0)", 0);
AddStyle("Small", 26, BROWN, "rgba(0,0,0,0)", 0, "left");
AddStyle("Tray", 26, BROWN, WHITE, 5);
AddStyle("Float", 40, "rgba(255,214,74,1)", "rgba(150,84,40,1)", 6);   // 떠오르는 +코인 (RenderText)
AddStyle("Tip", 28, WHITE, PINK, 6);

const ResText = [];
function AddText(text, style, lineHeight) {
    ResText.push({ Text: text, StyleIndex: sty[style], LineHeight: lineHeight, MaxLine: 1 });
    return ResText.length - 1;
}

const ResSound = [
    { Name: "Pop", Path: "Resources/Sound/", Filename: "pop.m4a" },
    { Name: "Coin", Path: "Resources/Sound/", Filename: "coin.m4a" },
    { Name: "Click", Path: "Resources/Sound/", Filename: "click.m4a" },
    { Name: "BGM", Path: "Resources/Sound/", Filename: "bgm.m4a" },
];

// ---------- 오브젝트 ----------
const C = { None: 0, LeftClick: 7 };
const T = { Image: 0, Text: 1, Area: 4, White: 6 };
const O = (Name, x, y, width, height, ObjectType, ResIdx = 0, extra = {}) => ({
    Name, x, y, Rotation: 0, Frame: 0, width, height, Visible: true, ResIdx, Click: C.None, ObjectType, Color: [1, 1, 1, 1], Radius: 0, ...extra,
});
const Img = (Name, key, x, y, w, h, extra) => O(Name, x, y, w, h, T.Image, img[key], extra);
const Txt = (Name, text, style, x, y, w, h, extra) => O(Name, x, y, w, h, T.Text, AddText(text, style, h), extra);
const Box = (Name, x, y, w, h, color, radius) => O(Name, x, y, w, h, T.White, 0, { Color: color, Radius: radius });

const Paper = (Name, Obj, extra = {}) => ({
    Name, x: 0, y: 0, Visible: false, UseKey: false, UseMouse: true, Direction: 0, Movement: 0, Parent: "",
    UseScissor: false, ClipRect: [0, 0, W, H], ScrollType: 0, ScrollBar: false, BackColor: [0, 0, 0, 0], BlockInput: false, Obj, ...extra,
});

// 시작 화면
const title = Paper("Title", [
    Img("Bg", "BgTitle", 0, 0, W, H),
    Txt("Logo", "토끼 디저트 가게", "Logo", 0, 110, W, 100),
    Txt("Sub", "딸기 향 가득한 작은 가게", "Sub", 0, 210, W, 50),
    Img("Bunny", "Bunny", 480, 920, 200, 200, { Frame: 3 }),
    Img("BtnStart", "BtnPink", 210, 1110, 300, 100, { Click: C.LeftClick }),
    Txt("BtnText", "가게 열기", "Button", 210, 1110, 300, 100),
], { Visible: true });

// 영업 화면 : 방은 Papers/Game.js 가 직접 그린다 (RoomPad = 방 클릭 영역)
const trays = [];
[150, 410].forEach((x, i) => trays.push(
    Img(`Tray${i}`, "Tray", x, 786, 160, 160, { Click: C.LeftClick }),
    Img(`TrayFood${i}`, "Foods", x + 25, 806, 110, 110, { Visible: false }),
    Box(`TrayBarBack${i}`, x + 20, 956, 120, 18, [0.48, 0.28, 0.25, 0.25], 9),
    Box(`TrayBar${i}`, x + 20, 956, 0, 18, [1, 0.48, 0.64, 1], 9),
    Txt(`TrayText${i}`, "빈 접시", "Tray", x - 20, 976, 200, 40),
));
const game = Paper("Game", [
    Img("Bg", "BgPlay", 0, 0, W, H),
    O("RoomPad", 0, 120, W, 650, T.Area, 0, { Click: C.LeftClick }),
    Box("CoinBack", 22, 28, 210, 68, [1, 1, 1, 0.82], 34),
    Img("CoinIcon", "Foods", 12, 18, 88, 88, { Frame: 3 }),
    Txt("CoinText", "0", "Hud", 104, 28, 124, 68),
    Box("StatBack", 450, 28, 248, 68, [1, 1, 1, 0.82], 34),
    Img("HeartIcon", "Foods", 456, 34, 56, 56, { Frame: 4 }),
    Txt("ServedText", "0", "Hud", 514, 28, 64, 68),
    Img("CloudIcon", "Foods", 578, 34, 56, 56, { Frame: 5 }),
    Txt("LostText", "0", "Hud", 636, 28, 60, 68),
    ...trays,
    Txt("Tip", "메뉴를 눌러 만들고, 손님을 눌러 내줘요", "Tip", 0, 724, W, 44),
]);

// 메뉴 (가로 스크롤 목록, 부모 = Game)
const cards = [];
[["하트 쿠키", "10", "1.5초"], ["딸기 우유", "20", "3초"], ["딸기 케이크", "30", "5초"]].forEach(([name, price, time], i) => {
    const x = 30 + i * 230, y = 1036;
    cards.push(
        Img(`Card${i}`, "Card", x, y, 200, 208, { Click: C.LeftClick }),
        Img(`CardFood${i}`, "Foods", x + 45, y + 12, 110, 110, { Frame: i }),
        Txt(`CardName${i}`, name, "CardName", x, y + 120, 200, 38),
        Img(`CardCoin${i}`, "Foods", x + 26, y + 160, 34, 34, { Frame: 3 }),
        Txt(`CardPrice${i}`, price, "Small", x + 62, y + 158, 50, 38),
        Txt(`CardTime${i}`, time, "Small", x + 116, y + 158, 70, 38),
    );
});
const menu = Paper("GameMenu", cards, { Parent: "Game", UseScissor: true, ClipRect: [0, 1024, W, 248], ScrollType: 2 });

// 연출 (파티클 · 떠오르는 코인 · 날아가는 디저트). 오브젝트 없음, 클릭 받지 않음
const fx = Paper("GameFx", [], { Parent: "Game", UseMouse: false });

// ---------- 파티클 ----------
const P = (o) => ({
    ResImage: [6, -1], Width: 20, Height: 20, Gravity: [0, 0],
    CreateInstanceCount: 1, IncreaseCount: 0, CreateInstanceInterval: 0.1, InstanceLifeTime: 0.6, CreateCount: 1,
    ParticleRotationType: 0, ParticleCreateType: 1, RotationDirection: 0, RotationSpeed: 0,
    StartScale: [1, 1], EndScale: [1, 1], MotionScale: 0, StartColor: [1, 1, 1, 1], EndColor: [1, 1, 1, 0],
    Speed: 1, Force: 0, SpreadStartAngle: 0, SpreadEndAngle: 360, AngleInterval: 15, PositionScope: [0, 0], MoveType: 5,
    MaxFrame: 0, FrameSpeed: 0, Radius: 0, LifeTimeRandom: 0, ScaleRandom: 0, ForceRandom: 0, RotationSpeedRandom: 0,
    ColorMoveType: 0, AlphaMoveType: 0, FadeIn: 0, ScopeType: 0, ...o,
});
const fxImg = key => [0, img[key]];
const ResParticle = [
    { Name: "Pop", Particles: [   // 디저트가 다 됐을 때 (접시 위)
        P({ Width: 120, Height: 120, Radius: 9999, InstanceLifeTime: 0.4, StartScale: [0.2, 0.2], EndScale: [1.3, 1.3], StartColor: [1, 1, 1, 0.8], EndColor: [1, 0.8, 0.9, 0] }),
        P({ Width: 14, Height: 14, Radius: 9999, CreateInstanceCount: 14, ParticleCreateType: 0, AngleInterval: 26, Force: 95, ForceRandom: 0.3, InstanceLifeTime: 0.55, StartColor: [1, 0.55, 0.72, 1], EndColor: [1, 0.8, 0.5, 0], EndScale: [0.3, 0.3] }),
        P({ ResImage: fxImg("FxHeart"), Width: 30, Height: 30, CreateInstanceCount: 4, Force: 70, ForceRandom: 0.4, SpreadStartAngle: 220, SpreadEndAngle: 320, InstanceLifeTime: 0.8, StartScale: [0.4, 0.4], EndScale: [1, 1], MotionScale: 27, AlphaMoveType: 16 }),
    ] },
    { Name: "Serve", Particles: [   // 손님에게 내줬을 때
        P({ Width: 110, Height: 110, Radius: 9999, InstanceLifeTime: 0.35, StartScale: [0.2, 0.2], EndScale: [1.2, 1.2], StartColor: [1, 0.95, 0.7, 0.8], EndColor: [1, 0.9, 0.5, 0] }),
        P({ Width: 10, Height: 10, Radius: 9999, CreateInstanceCount: 10, Force: 80, ForceRandom: 0.4, InstanceLifeTime: 0.5, StartColor: [1, 0.95, 0.6, 1], EndColor: [1, 0.7, 0.3, 0] }),
    ] },
    { Name: "Hearts", Particles: [   // 먹는 동안 하트
        P({ ResImage: fxImg("FxHeart"), Width: 28, Height: 28, CreateInstanceCount: 1, CreateCount: 6, CreateInstanceInterval: 0.25, InstanceLifeTime: 1.1, Force: 70, ForceRandom: 0.3, SpreadStartAngle: 255, SpreadEndAngle: 285, PositionScope: [50, 10], ScopeType: 2, StartScale: [0.4, 0.4], EndScale: [1, 1], MotionScale: 27, MoveType: 14, AlphaMoveType: 4 }),
    ] },
    { Name: "CoinGet", Particles: [   // 돈을 냈을 때
        P({ Width: 120, Height: 120, Radius: 9999, InstanceLifeTime: 0.35, StartScale: [0.3, 0.3], EndScale: [1.4, 1.4], StartColor: [1, 0.95, 0.6, 0.9], EndColor: [1, 0.85, 0.3, 0] }),
        P({ ResImage: fxImg("FxCoin"), Width: 34, Height: 34, CreateInstanceCount: 8, InstanceLifeTime: 0.9, Gravity: [0, 3.2], Force: 120, ForceRandom: 0.5, SpreadStartAngle: 215, SpreadEndAngle: 325, MoveType: 2, ScaleRandom: 0.2, AlphaMoveType: 16 }),
        P({ Width: 10, Height: 10, Radius: 9999, CreateInstanceCount: 12, Force: 70, ForceRandom: 0.5, InstanceLifeTime: 0.6, StartColor: [1, 1, 0.8, 1], EndColor: [1, 0.8, 0.3, 0] }),
    ] },
    { Name: "Angry", Particles: [   // 화나서 나갈 때
        P({ ResImage: fxImg("FxCloud"), Width: 60, Height: 60, CreateInstanceCount: 4, InstanceLifeTime: 1.1, Force: 30, PositionScope: [60, 20], ScopeType: 2, StartScale: [0.5, 0.5], EndScale: [1.1, 1.1], StartColor: [1, 1, 1, 0.9], EndColor: [1, 1, 1, 0], FadeIn: 0.15 }),
        P({ Width: 10, Height: 10, Radius: 9999, CreateInstanceCount: 9, Gravity: [0, 3], Force: 60, ForceRandom: 0.5, SpreadStartAngle: 200, SpreadEndAngle: 340, InstanceLifeTime: 0.9, StartColor: [0.55, 0.55, 0.7, 1], EndColor: [0.4, 0.4, 0.55, 0], AlphaMoveType: 16 }),
    ] },
    { Name: "Trash", Particles: [   // 접시를 비울 때
        P({ Width: 26, Height: 26, Radius: 9999, CreateInstanceCount: 10, ParticleCreateType: 0, AngleInterval: 36, Force: 70, ForceRandom: 0.3, InstanceLifeTime: 0.5, StartScale: [1, 1], EndScale: [0.2, 0.2], StartColor: [0.85, 0.8, 0.8, 0.9], EndColor: [0.7, 0.65, 0.65, 0] }),
    ] },
    { Name: "Tap", Particles: [   // 메뉴 누름
        P({ Width: 90, Height: 90, Radius: 9999, InstanceLifeTime: 0.4, StartScale: [0.1, 0.1], EndScale: [1.3, 1.3], StartColor: [1, 0.7, 0.82, 0.55], EndColor: [1, 0.7, 0.82, 0] }),
        P({ Width: 8, Height: 8, Radius: 9999, CreateInstanceCount: 8, ParticleCreateType: 0, AngleInterval: 45, Force: 60, InstanceLifeTime: 0.4, StartColor: [1, 1, 1, 1], EndColor: [1, 0.6, 0.8, 0] }),
    ] },
    { Name: "Sparkle", Particles: [   // 시작 화면 반짝임 (반복 재생)
        P({ Width: 12, Height: 12, Radius: 9999, CreateInstanceCount: 1, CreateCount: 4, CreateInstanceInterval: 0.3, InstanceLifeTime: 1.2, PositionScope: [460, 300], ScopeType: 2, Force: 30, SpreadStartAngle: 260, SpreadEndAngle: 280, StartScale: [0.3, 0.3], EndScale: [1, 1], MotionScale: 27, StartColor: [1, 1, 0.85, 1], EndColor: [1, 0.8, 0.9, 0], FadeIn: 0.3, AlphaMoveType: 1 }),
    ] },
];

const data = {
    ScreenWidth: W, ScreenHeight: H, WhiteBoxStroke: 4,
    Paper: [title, game, menu, fx],
    Group: [],
    ResImage, ResVideo: [], ResSound, ResPack: [], ResText, ResTextStyle, ResInputStyle: [], ResInput: [],
    ResFont: [{ Family: "Jua", Source: "google", Url: "https://fonts.googleapis.com/css2?family=Jua:wght@400&display=swap", Path: "", Filename: "" }],
    ResParticle,
};
writeFileSync(join(GAME, "Data", "Snowha.json"), JSON.stringify(data, null, 2));

const loading = {
    ScreenWidth: W, ScreenHeight: H,
    BackgroundColor: "#fbe3ea", BackgroundPattern: "", LoadingColor: "#ffe6ee", LoadingImage: "Resources/BG/bg_title.webp", LoadingMinTime: 0,
    LoadingBar: "", LoadingBarBack: "", LoadingBarColor: "#ff8fb4", LoadingBarX: 160, LoadingBarY: 1190, LoadingBarWidth: 400, LoadingBarHeight: 20,
    LoadingBarBehind: false, HighResolution: true,
};
writeFileSync(join(GAME, "Data", "Loading.json"), JSON.stringify(loading, null, 2));
console.log("Snowha.json :", data.Paper.map(p => `${p.Name}(${p.Obj.length})`).join(", "), "· images", ResImage.length, "· particles", ResParticle.length);

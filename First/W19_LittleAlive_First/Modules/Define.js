// =====================================================================
// 게임 공용 정의 : 전역 옵션, 규칙 상수, 저장 데이터 (static class)
// 게임 전용 상수·상태는 여기에 모으고 Papers/*.js 에서 import 해서 쓴다.
// =====================================================================
import { UICtrl, eDf, eObjectType } from "snowha/SnowhaEngine.js?version=1";

// ---------------------------------------------------------------------
// 화면 구성 데이터(Snowha.json) 파일 위치 (프로젝트 폴더 기준, 대소문자를 맞춘다)
// 읽는 함수는 Modules/Comm.js 의 zComm.GetGameData() : 이 파일이 있으면 이 파일, 없으면(올린 게임) 게임 API.
// ---------------------------------------------------------------------
export class zConfig {
    static DataFile = "Data/Snowha.json";
}

// ---------------------------------------------------------------------
// 마당(3D 장면) 수치. 단위는 m (three.js 1 = 1m)
// ---------------------------------------------------------------------
export class zYard {
    static RADIUS = 13;              // 둥근 잔디 마당 반지름
    static EDGE_RING = 11.6;         // 둘레 장식(나무·버섯·등불)을 놓는 반지름
    static TREE_COUNT = 10;          // 나무 수
    static MUSHROOM_COUNT = 10;      // 버섯 무리 수
    static LANTERN_COUNT = 6;        // 등불 수
    static GRASS_TUFTS = 140;        // 잔디 포기 수
    static FIREFLIES = 46;           // 반딧불 수
    static STARS = 900;              // 하늘의 별 수
    static BOB_HEIGHT = 0.15;        // 섬이 위아래로 떠다니는 높이
    static SEED = 19;                // 장식 배치 난수 씨앗 (바꾸면 배치가 달라진다)
}

// 꼬마 마법사 색
export class zWizardLook {
    static FACE = 0xffc8a2;          // 살구색 얼굴
    static EYE = 0x0b0b12;           // 까만 눈
    static HAT = 0x8a4fe0;           // 보라 모자
    static HAT_BAND = 0xffd54a;      // 모자 띠 · 별
    static ROBE = 0x33408f;          // 옷
    static CHEEK = 0xff8f9e;         // 볼
}

// ---------------------------------------------------------------------
// 소리 : 리소스가 없어도 멈추지 않게 한 곳에서 재생한다
// ---------------------------------------------------------------------
export class zSound {
    static BgmOn = false;
    static Play(name, volume = 1) {
        UICtrl.ResSound[eDf["Sound_" + name]]?.Play(false, null, volume);
    }
    static StartBgm() {
        if (zSound.BgmOn) return;
        zSound.BgmOn = true;
        UICtrl.ResSound[eDf.Sound_Bgm]?.Play(true, null, 0.55);
    }
}

// ---------------------------------------------------------------------
// 버튼 연출 : 숨쉬기 · 눌림 · 튕김 · 등장. 위에 겹친 글자도 같은 배율로 함께 움직인다
// ---------------------------------------------------------------------
const OutBack = t => { const c = 1.70158, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

// oj 를 점 (px, py) 를 중심으로 배율 sx, sy (Core.txt '7. 겹쳐 놓은 오브젝트')
export function ScaleAround(oj, px, py, sx, sy = sx) {
    let x = oj.x, y = oj.y, w = oj.width, h = oj.height;
    const t = oj.ObjectType == eObjectType.Text ? oj.res?.textureWH : null;
    if (t) { const pad = t.pad ?? 0; x -= pad; y -= pad; w = t.width; h = t.height; }
    oj.ScaleOffset = [(px - x) / w, (py - y) / h];
    oj.Scale = [sx, sy];
}

export class zButtonFx {
    constructor(btn, label) {
        this.Btn = btn; this.Label = label;
        this.T = Math.random() * 6; this.Pressed = false; this.PressK = 1; this.Kick = 0; this.Show = 1; this.Delay = 0;
    }
    Appear(delay = 0) { this.Show = 0; this.Delay = delay; this.Kick = 0; this.Pressed = false; this.PressK = 1; }
    Press(p) { this.Pressed = p; }
    Punch() { this.Kick = 1; }
    Update(dt) {
        const b = this.Btn; if (!b) return;
        this.T += dt;
        if (this.Delay > 0) this.Delay -= dt; else if (this.Show < 1) this.Show = Math.min(1, this.Show + dt * 2.6);
        this.PressK += ((this.Pressed ? 0.9 : 1) - this.PressK) * Math.min(1, dt * 18);
        this.Kick = Math.max(0, this.Kick - dt * 3);
        const s = OutBack(this.Show) * this.PressK * (1 + 0.03 * Math.sin(this.T * 3)) + 0.14 * Math.sin(this.Kick * Math.PI);
        const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
        ScaleAround(b, cx, cy, s);
        if (this.Label) ScaleAround(this.Label, cx, cy, s);
        const a = Math.min(1, this.Show * 2);
        b.Color[3] = a; if (this.Label) this.Label.Color[3] = a;
    }
}

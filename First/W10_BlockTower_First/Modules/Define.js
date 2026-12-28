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
// 게임 규칙 상수 (3D 단위 : 1 = 블록 한 칸 기준 길이)
// ---------------------------------------------------------------------
export class zRule {
    static BLOCK_SIZE = 3.0;          // 첫 상자 · 블록의 가로 · 세로 크기
    static BLOCK_HEIGHT = 0.6;        // 블록 한 층 두께
    static BASE_HEIGHT = 1.2;         // 섬 위 분홍 상자 높이
    static PERFECT = 0.2;             // 이보다 적게 벗어나면 딱 맞음 (자르지 않음)
    static MOVE_RANGE = 4.2;          // 블록이 오가는 거리 (탑 중심에서 ±)
    static SPEED_START = 3.4;         // 블록 처음 속도 (단위/초)
    static SPEED_ADD = 0.07;          // 층마다 빨라지는 양
    static SPEED_MAX = 7.5;           // 최고 속도
    static GRAVITY = 22;              // 잘린 조각이 떨어지는 가속도
    static CAM_FOLLOW = 3.0;          // 카메라가 따라 올라가는 부드러움 (클수록 빠름)
    static CAM_ABOVE_TOP = 1.4;       // 화면 가운데를 탑 꼭대기보다 이만큼 위로
    static VIEW_HEIGHT = 18;          // 화면 세로에 보이는 3D 높이 (클수록 멀리서 본다)
    static HUE_START = 0.94;          // 첫 상자 색 (분홍)
    static HUE_STEP = 0.028;          // 층마다 색상이 바뀌는 양
    static OVER_DELAY = 1.3;          // 빗나간 뒤 결과 화면까지 (초)

    // 높이(층)에 따른 하늘색. 층 수 → 색. 사이 값은 섞는다
    static SKY = [
        [0, 0x8fd8ff],    // 맑은 하늘색
        [12, 0xbfe0f2],   // 옅어지는 낮 하늘
        [22, 0xffd9a8],   // 금빛
        [32, 0xff9f7f],   // 노을 주황
        [44, 0xc77aa8],   // 분홍 보라 저녁
        [58, 0x4d4f8f],   // 어스름 남색
    ];
}

// 게임 진행 상태 (World3D 가 바꾸고 HUD · 팝업이 읽는다)
export const eGameState = { Title: 0, Play: 1, Pause: 2, Over: 3 };
export class zGame {
    static State = eGameState.Title;
    static Score = 0;
    static Combo = 0;
}

// ---------------------------------------------------------------------
// 공용 함수
// ---------------------------------------------------------------------
// 효과음 · 배경음 (리소스가 없으면 조용히 넘어간다)
export function PlaySound(name, volume = 1, loop = false) {
    const i = eDf?.["Sound_" + name];
    if (i == null) return;
    UICtrl.ResSound[i]?.Play(loop, null, volume);
}

// oj 를 점 (px, py) 를 중심으로 배율 sx, sy (겹쳐 놓은 글자를 버튼과 함께 키울 때)
export function ScaleAround(oj, px, py, sx, sy = sx) {
    if (!oj) return;
    let x = oj.x, y = oj.y, w = oj.width, h = oj.height;
    const t = oj.ObjectType == eObjectType.Text ? oj.res?.textureWH : null;
    if (t) { const pad = t.pad ?? 0; x -= pad; y -= pad; w = t.width; h = t.height; }
    oj.ScaleOffset = [(px - x) / w, (py - y) / h];
    oj.Scale = [sx, sy];
}

// 버튼 배경의 배율을 위에 얹은 글자에 옮긴다 (Update 에서 매 프레임)
export function SyncLabel(btn, label) {
    if (!btn || !label) return;
    const cx = btn.x + btn.width * btn.ScaleOffset[0], cy = btn.y + btn.height * btn.ScaleOffset[1];
    ScaleAround(label, cx, cy, btn.Scale[0], btn.Scale[1]);
}

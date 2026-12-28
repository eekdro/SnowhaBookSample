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
// 게임 규칙 상수 (숫자를 바꾸면 바로 게임에 반영된다)
// ---------------------------------------------------------------------
export class zRule {
    // 하트 · 점수 (요청대로)
    static HEARTS = 3;                  // 시작 하트
    static SMALL_SCORE = 10;            // 작은 적 점수
    static BIG_SCORE = 50;              // 큰 적 점수

    // 맞은 뒤 봐주기 (무적 시간, 초). 0 = 없음  ← 다음에 정할 값
    static HURT_INVINCIBLE = 0;

    // 배경
    static BG_SPEED = 140;              // 바다가 아래로 흐르는 속도 (px/초)

    // 내 비행기
    static PLAYER_SIZE = 120;           // 그림 크기
    static PLAYER_HIT_R = 34;           // 맞는 범위 반지름 (그림보다 작게)
    static PLAYER_MARGIN = 40;          // 화면 가장자리에서 이만큼 안쪽까지만 움직인다
    static FIRE_INTERVAL = 0.15;        // 총알 간격 (초)
    static SHOT_SPEED = 1300;           // 내 총알 속도 (px/초)
    static SHOT_W = 26;
    static SHOT_H = 54;
    static SHOOT_VOLUME = 0.35;         // 총알 소리가 자주 나서 작게

    // 적 (난이도는 다음에 정할 값. 지금은 고정)
    static SMALL_SIZE = 100;
    static SMALL_HIT_R = 40;
    static SMALL_SPEED = 260;           // 내려오는 속도 (px/초)
    static SMALL_HP = 1;                // 몇 번 맞으면 터지는지
    static SMALL_SPAWN = 0.9;           // 나오는 간격 (초)

    static BIG_SIZE = 170;
    static BIG_HIT_R = 68;
    static BIG_SPEED = 120;
    static BIG_HP = 1;
    static BIG_SPAWN = 4.0;
    static BIG_FIRE_INTERVAL = 1.6;     // 큰 적이 총알을 쏘는 간격 (초)
    static ENEMY_SHOT_SPEED = 420;      // 적 총알 속도 (내 비행기를 향해)
    static ENEMY_SHOT_SIZE = 38;
    static ENEMY_SHOT_HIT_R = 14;

    static GAMEOVER_DELAY = 1.0;        // 하트를 다 잃고 결과 창이 뜰 때까지 (초)
}

// ---------------------------------------------------------------------
// 한 판의 상태
// ---------------------------------------------------------------------
export class zGame {
    static Score = 0;
    static Hearts = zRule.HEARTS;
}

// ---------------------------------------------------------------------
// 공용 함수
// ---------------------------------------------------------------------
// 효과음 하나로 모아 재생 (eDf.Sound_Shoot / Boom / Hurt)
export function PlaySound(name, volume = 1) {
    const idx = eDf["Sound_" + name];
    if (idx !== undefined) UICtrl.ResSound[idx]?.Play(false, null, volume);
}

// oj 를 점 (px, py) (Paper 기준 좌표) 를 중심으로 배율 sx, sy (겹쳐 놓은 글자를 버튼과 함께 키울 때)
export function ScaleAround(oj, px, py, sx, sy = sx) {
    if (!oj) return;
    let x = oj.x, y = oj.y, w = oj.width, h = oj.height;
    const t = oj.ObjectType == eObjectType.Text ? oj.res?.textureWH : null;
    if (t) { const pad = t.pad ?? 0; x -= pad; y -= pad; w = t.width; h = t.height; }
    oj.ScaleOffset = [(px - x) / w, (py - y) / h];
    oj.Scale = [sx, sy];
}

// 버튼(배경)과 위의 글자를 함께 같은 배율로
export function ScaleButton(bg, label, s) {
    bg.ScaleOffset = [0.5, 0.5];
    bg.Scale = [s, s];
    ScaleAround(label, bg.x + bg.width / 2, bg.y + bg.height / 2, s);
}

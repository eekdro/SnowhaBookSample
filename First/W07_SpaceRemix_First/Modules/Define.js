// =====================================================================
// 게임 공용 정의 : 전역 옵션, 규칙 상수, 저장 데이터 (static class)
// 게임 전용 상수·상태는 여기에 모으고 Papers/*.js 에서 import 해서 쓴다.
// =====================================================================
import { UICtrl, eDf, eObjectType } from "snowha/SnowhaEngine.js?version=1";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { STAGES } from "./Stages.js";

// ---------------------------------------------------------------------
// 화면 구성 데이터(Snowha.json) 파일 위치 (프로젝트 폴더 기준, 대소문자를 맞춘다)
// 읽는 함수는 Modules/Comm.js 의 zComm.GetGameData() : 이 파일이 있으면 이 파일, 없으면(올린 게임) 게임 API.
// ---------------------------------------------------------------------
export class zConfig {
    static DataFile = "Data/Snowha.json";
}

// ---------------------------------------------------------------------
// 규칙 · 연출 수치 (임의로 정한 값. 여기서 고친다)
// ---------------------------------------------------------------------
export class zRule {
    static TileSize = { 6: 100, 7: 86, 8: 76, 9: 68 };   // 판 크기별 칸 크기(px). 판이 안내 글자(아래 끝 470)와 처음부터 버튼(위 1112) 사이에 들어가게
    static BoardCenterY = 790;          // 판 가운데 y
    static PenguinScale = 1.12;         // 로봇 크기 = 칸 x 이 값
    static SlideCellSec = 0.075;        // 미끄러질 때 한 칸 지나는 시간(초)
    static SwipeMin = 40;               // 이만큼(px) 밀면 한 번 민 것으로 본다
    static Star3Extra = 0;              // 별 3개 : 민 횟수 <= best + 이 값
    static Star2Extra = 2;              // 별 2개 : 민 횟수 <= best + 이 값 (그보다 많으면 별 1개)
    static ResultDelaySec = 1.3;        // 기지에 들어간 뒤 결과 창이 뜨기까지(초)
    static SnowEverySec = 0.5;
    static TrailLifeSec = 0.8;          // 미끄러진 자리 청록 빛이 사라지기까지(초)
    static TrailGap = 0.2;              // 빛 점 사이 거리(칸)
    static BumpStretch = 0.2;           // 벽에 부딪힐 때 몸이 늘어나는 정도 (0.2 = 20%)          // 배경 눈 내리는 간격(초)
}

// 민 횟수 → 별 수 (깨면 최소 1개)
export function StarsFor(stage, moves) {
    const best = STAGES[stage].best;
    if (moves <= best + zRule.Star3Extra) return 3;
    if (moves <= best + zRule.Star2Extra) return 2;
    return 1;
}

// ---------------------------------------------------------------------
// 진행 상태 (지금 고른 스테이지, 마지막 결과)
// ---------------------------------------------------------------------
export class zGame {
    static Stage = 0;                   // 0 부터
    static LastResult = { stage: 0, moves: 0, best: 0, stars: 0, newRecord: false };
}

// ---------------------------------------------------------------------
// 저장 : 열린 스테이지 수, 스테이지별 가장 적게 민 기록 (이 브라우저의 localStorage)
// ---------------------------------------------------------------------
export class zSave {
    static Key = "W07_SpaceRemix_Save_v1";
    static Data = null;

    static Load() {
        let d = null;
        try { d = JSON.parse(localStorage.getItem(zSave.Key)); } catch (e) { d = null; }
        if (!d || typeof d !== "object") d = zSave.Data ?? {};
        zSave.Data = {
            unlocked: Math.min(STAGES.length, Math.max(1, d.unlocked | 0)),
            records: Array.isArray(d.records) ? d.records.slice(0, STAGES.length) : [],
        };
        return zSave.Data;
    }
    static Get() { return zSave.Data ?? zSave.Load(); }
    static Write() {
        try { localStorage.setItem(zSave.Key, JSON.stringify(zSave.Data)); } catch (e) { /* 저장할 수 없는 환경 : 이번 실행 동안만 유지 */ }
    }
    static IsUnlocked(i) { return i < zSave.Get().unlocked; }
    static Record(i) { return zSave.Get().records[i] ?? null; }
    static Stars(i) { const r = zSave.Record(i); return r == null ? 0 : StarsFor(i, r); }
    static ClearedCount() { return zSave.Get().records.filter(r => r != null).length; }
    static TotalStars() { return STAGES.reduce((s, _, i) => s + zSave.Stars(i), 0); }

    // 스테이지를 깼을 때 : 다음 스테이지를 열고 기록을 남긴다. 새 기록이면 true
    static Clear(i, moves) {
        const d = zSave.Get();
        d.unlocked = Math.min(STAGES.length, Math.max(d.unlocked, i + 2));
        const old = d.records[i];
        const better = old == null || moves < old;
        if (better) d.records[i] = moves;
        zSave.Write();
        return better;
    }
}

// ---------------------------------------------------------------------
// 소리 : 효과음 · 배경음은 이 함수로만 낸다
// ---------------------------------------------------------------------
export class zSound {
    static BgmOn = false;
    static Play(name, volume = 1) {
        UICtrl.ResSound[eDf["Sound_" + name]]?.Play(false, null, volume);
    }
    static Bgm() {
        if (zSound.BgmOn) return;
        zSound.BgmOn = true;
        UICtrl.ResSound[eDf.Sound_BGM]?.Play(true, null, 0.45);
    }
}

// ---------------------------------------------------------------------
// 화면 · 버튼 공용 함수
// ---------------------------------------------------------------------
export class zUI {
    // 화면 전환 : from 을 닫고 to 를 연다 (Bg 배경 Paper 는 그대로)
    static Go(from, to) {
        UICtrl.Paper[from].Event.Close();
        UICtrl.Paper[to].Event.Open();
    }

    // oj 를 점 (px, py) 를 중심으로 배율 sx, sy (겹친 글자도 같은 점을 중심으로 키워 한 덩어리로 움직인다)
    static ScaleAround(oj, px, py, sx, sy = sx) {
        let x = oj.x, y = oj.y, w = oj.width, h = oj.height;
        const t = oj.ObjectType == eObjectType.Text ? oj.res?.textureWH : null;
        if (t) { const pad = t.pad ?? 0; x -= pad; y -= pad; w = t.width; h = t.height; }
        oj.ScaleOffset = [(px - x) / w, (py - y) / h];
        oj.Scale = [sx, sy];
    }

    // 바탕 base 와 그 위에 겹친 오브젝트들을 base 가운데를 중심으로 함께 키운다
    static ScaleGroup(base, overlays, s) {
        const cx = base.x + base.width / 2, cy = base.y + base.height / 2;
        zUI.ScaleAround(base, cx, cy, s);
        for (const oj of overlays) if (oj) zUI.ScaleAround(oj, cx, cy, s);
    }

    // 버튼 눌림 : 이름 규칙 Btn + BtnText. pp = this.Pp
    static PressButton(pp, index, pressed) {
        const base = pp.Obj[index];
        if (!base || !base.Name.startsWith("Btn")) return;
        const text = pp.Obj[eDf[pp.Name + "_" + base.Name + "Text"]];
        zUI.ScaleGroup(base, [text], pressed ? 0.92 : 1);
    }

    // 버튼을 눌렀을 때 공통 반응 : 소리 + 누른 곳 파티클
    static ClickFx(paperIndex) {
        zSound.Play("Click");
        const p = UICtrl.LastMousePos;
        const pp = UICtrl.Paper[paperIndex];
        if (p) zParticleCtrl.Play("TapRipple", paperIndex, p.x - pp.x + (pp.ScrollX ?? 0), p.y - pp.y + (pp.ScrollY ?? 0));
    }
}

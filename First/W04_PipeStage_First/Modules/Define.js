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
    static TileSize = { 3: 130, 4: 120, 5: 100 };     // 판 크기별 칸 크기(px)
    static FaucetWidth = { 3: 150, 4: 120, 5: 110 };  // 수도꼭지 폭 (높이는 그림 비율)
    static FlowerWidth = { 3: 140, 4: 115, 5: 105 };  // 꽃 폭 (높이는 그림 비율)
    static BoardCenterY = 760;          // 판 가운데 y
    static RotateSharpness = 18;        // 파이프가 돌아가는 빠르기 (클수록 빨리 따라잡는다)
    static WaterStepSec = 0.07;         // 물이 한 칸 나아가는 시간(초)
    static ResultDelaySec = 1.6;        // 꽃이 핀 뒤 결과 창이 뜨기까지(초)
    static BubbleEverySec = 1.4;        // 배경 비눗방울 간격(초)
}

// ---------------------------------------------------------------------
// 진행 상태 (지금 고른 스테이지, 마지막 결과)
// ---------------------------------------------------------------------
export class zGame {
    static Stage = 0;                   // 0 부터
    static LastResult = { stage: 0, moves: 0, best: 0 };
}

// ---------------------------------------------------------------------
// 저장 : 열린 스테이지 수, 스테이지별 가장 적게 돌린 기록 (이 브라우저의 localStorage)
// ---------------------------------------------------------------------
export class zSave {
    static Key = "W04_PipeStage_Save_v1";
    static Data = null;

    static Load() {
        let d = null;
        try { d = JSON.parse(localStorage.getItem(zSave.Key)); } catch (e) { d = null; }
        if (!d || typeof d !== "object") d = {};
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
    static ClearedCount() { return zSave.Get().records.filter(r => r != null).length; }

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
        UICtrl.ResSound[eDf.Sound_BGM]?.Play(true, null, 0.5);
    }
}

// ---------------------------------------------------------------------
// 화면 · 버튼 공용 함수
// ---------------------------------------------------------------------
export class zUI {
    // 화면 전환 : from 을 닫고 to 를 연다 (Back 배경 Paper 는 그대로)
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
        if (!base) return;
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

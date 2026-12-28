// =====================================================================
// 게임 공용 정의 : 전역 옵션, 규칙 상수, 저장 데이터 (static class)
// 게임 전용 상수·상태는 여기에 모으고 Papers/*.js 에서 import 해서 쓴다.
// =====================================================================
import { UICtrl, eDf, eObjectType } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { cWaitItem } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";

// ---------------------------------------------------------------------
// 화면 구성 데이터(Snowha.json) 파일 위치 (프로젝트 폴더 기준, 대소문자를 맞춘다)
// 읽는 함수는 Modules/Comm.js 의 zComm.GetGameData() : 이 파일이 있으면 이 파일, 없으면(올린 게임) 게임 API.
// ---------------------------------------------------------------------
export class zConfig {
    static DataFile = "Data/Snowha.json";
}

// ---------------------------------------------------------------------
// 고치기 쉬운 규칙 값
// ---------------------------------------------------------------------
export class zRule {
    static StoryFile = "Data/Story.json";   // 이야기 파일 (대사 · 보기 · 결말 · 점수)
    static LetterSec = 0.045;               // 대사 한 글자가 나오는 시간(초)
    static YuriOutfit = 0;                  // 유리 옷 : 0 후드티(칸 0~2), 3 별 재킷(칸 3~5, 나중에 쓸 것)
    static DimColor = [0.55, 0.55, 0.68, 1];   // 말하지 않는 인물의 색
    static NarrColor = [0.82, 0.82, 0.9, 1];   // 해설일 때 인물 색
    static BgmVolume = 0.45;
    static ClickVolume = 0.5;
    static SparkleEvery = 2.2;              // 반짝이 파티클을 다시 재생하는 간격(초)
}

// ---------------------------------------------------------------------
// 이야기 데이터와 점수. 이야기 내용은 모두 Data/Story.json 에 있다.
// ---------------------------------------------------------------------
export class zStory {
    static Data = null;
    static Score = 0;

    static Load() {
        const root = UICtrl.RootUrl || new URL("../", import.meta.url).href;
        return fetch(root + zRule.StoryFile, { cache: "no-cache" })
            .then(r => { if (!r.ok) throw new Error(zRule.StoryFile + " " + r.status); return r.json(); })
            .then(d => (zStory.Data = d));
    }

    static Scene(id) { return zStory.Data.scenes[id]; }

    // 점수가 min 이상인 첫 결말 (Story.json 의 endings 순서대로 본다)
    static PickEnding() {
        const list = zStory.Data.endings;
        const n = list.findIndex(e => zStory.Score >= e.min);
        const index = n >= 0 ? n : list.length - 1;
        return { ending: list[index], index };
    }
}

// ---------------------------------------------------------------------
// 소리 : 이름으로 재생 (Bgm, Click, Pop, Win). 리소스가 없으면 조용히 넘어간다.
// ---------------------------------------------------------------------
export class zSound {
    static Play(name, volume = 1) {
        const i = eDf?.["Sound_" + name];
        if (i != null) UICtrl.ResSound[i]?.Play(false, null, volume);
    }
    static Bgm(name = "Bgm") {
        const i = eDf?.["Sound_" + name];
        const bgm = i != null ? UICtrl.ResSound[i] : null;
        if (!bgm || (UICtrl.PlayingBGM === bgm && bgm.activeSources?.size > 0)) return;   // 이미 나오고 있으면 그대로
        bgm.Play(true, null, zRule.BgmVolume);
    }
}

// ---------------------------------------------------------------------
// 연출 도우미
// ---------------------------------------------------------------------
// oj 를 점 (px, py) 를 중심으로 배율 sx, sy (겹친 글자·버튼을 한 덩어리로 키울 때)
export function ScaleAround(oj, px, py, sx, sy = sx) {
    let x = oj.x, y = oj.y, w = oj.width, h = oj.height;
    const t = oj.ObjectType == eObjectType.Text ? oj.res?.textureWH : null;
    if (t) { const pad = t.pad ?? 0; x -= pad; y -= pad; w = t.width; h = t.height; }
    oj.ScaleOffset = [(px - x) / w, (py - y) / h];
    oj.Scale = [sx, sy];
}

// 버튼(bg)과 그 위 글자들을 bg 가운데를 기준으로 같은 배율로
export function ScaleGroup(bg, others, s) {
    const cx = bg.x + bg.width / 2, cy = bg.y + bg.height / 2;
    ScaleAround(bg, cx, cy, s);
    for (const o of others) if (o) ScaleAround(o, cx, cy, s);
}

export class zFx {
    // sec 초 뒤에 fn. (zUpdateUtil.OnceTimer 대신 쓴다)
    // OnceTimer 는 콜백을 아이템 시작(onStart) 때 불러, 콜백 안에서 zUpdateCtrl.Remove 를 하면
    // 엔진 목록 순서가 틀어져 다른 아이템이 대신 시작되고 같은 콜백이 두 번 불린다. 끝날 때(onFinish) 부르면 안전하다.
    static After(sec, fn) {
        zUpdateCtrl.Add(new cWaitItem(sec), 0, null, null, null, fn);
    }

    // 한 번 재생하고 끝나는 파티클을 alive() 가 true 인 동안 every 초마다 다시 재생한다
    static Loop(name, paper, x, y, every, alive) {
        if (!alive()) return;
        zParticleCtrl.Play(name, paper, x, y);
        zFx.After(every, () => zFx.Loop(name, paper, x, y, every, alive));
    }
}

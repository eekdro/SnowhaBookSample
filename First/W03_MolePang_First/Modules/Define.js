// =====================================================================
// 게임 공용 정의 : 전역 옵션, 규칙 상수, 저장 데이터 (static class)
// 게임 전용 상수·상태는 여기에 모으고 Papers/*.js 에서 import 해서 쓴다.
// =====================================================================
import { UICtrl, eDf } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { cPunchItem } from "snowha/zUpdateItems.js";

// ---------------------------------------------------------------------
// 화면 구성 데이터(Snowha.json) 파일 위치 (프로젝트 폴더 기준, 대소문자를 맞춘다)
// 읽는 함수는 Modules/Comm.js 의 zComm.GetGameData() : 이 파일이 있으면 이 파일, 없으면(올린 게임) 게임 API.
// ---------------------------------------------------------------------
export class zConfig {
    static DataFile = "Data/Snowha.json";
}

// ---------------------------------------------------------------------
// 게임 규칙 (여기 숫자만 바꾸면 난이도가 바뀐다)
// ---------------------------------------------------------------------
export class zRule {
    static PlayTime = 30;        // 한 판 시간(초)
    static WarnTime = 5;         // 남은 시간이 이 값 이하면 빨갛게 + 째깍 소리
    static ScoreBrown = 10;      // 갈색 두더지 점수
    static ScoreGold = 30;       // 황금 두더지 점수
    static GoldChance = 0.15;    // 황금 두더지가 나올 확률 (0~1)
    static SpawnInterval = 0.6;  // 두더지가 새로 나오는 간격(초)
    static MaxMoles = 3;         // 동시에 나와 있을 수 있는 최대 수
    static RiseTime = 0.15;      // 올라오는 시간(초)
    static StayTime = 0.9;       // 올라와서 머무는 시간(초)
    static SinkTime = 0.2;       // 들어가는 시간(초)
    static HitStay = 0.35;       // 맞은 뒤 들어가기 전까지 시간(초)
    static ComboShow = 2;        // 이 콤보 이상부터 콤보 글자를 보여 준다
    static ResultDelay = 0.9;    // 시간 종료 후 결과 화면이 뜨기까지(초)
}

// 판 배치 (tools/gen-snowha.mjs 와 같은 값)
export class zBoard {
    static MoleRise = 165;       // 두더지가 올라오는 높이(px)
}

// ---------------------------------------------------------------------
// 한 판 결과 + 최고 기록 저장 (이 기기의 브라우저에 저장)
// ---------------------------------------------------------------------
export class zGame {
    static Score = 0;
    static MaxCombo = 0;
    static NewRecord = false;

    static SaveKey = "W03_MolePang.Best";
    static Best = zGame.LoadBest();

    static LoadBest() {
        try { return parseInt(localStorage.getItem(zGame.SaveKey) ?? "0", 10) || 0; } catch { return 0; }
    }
    // 점수가 최고 기록보다 높으면 저장하고 true
    static SubmitScore(score) {
        if (score <= zGame.Best) return false;
        zGame.Best = score;
        try { localStorage.setItem(zGame.SaveKey, String(score)); } catch { }
        return true;
    }
}

// ---------------------------------------------------------------------
// 소리 : 이름은 Snowha.json ResSound 의 Name (BGM, Click, Miss, Pop, Star, Tick, Win)
// ---------------------------------------------------------------------
export function PlaySound(name, loop = false, volume = 1) {
    UICtrl.ResSound[eDf["Sound_" + name]]?.Play(loop, null, volume);
}
export function StopSound(name) {
    UICtrl.ResSound[eDf["Sound_" + name]]?.Stop();
}

// ---------------------------------------------------------------------
// 모션 도우미
// ---------------------------------------------------------------------
// 툭 치면 출렁이는 펀치. 같은 오브젝트에 겹쳐 걸면 이전 펀치를 지우고 원래 값으로 돌린 뒤 건다.
export function Punch(oj, attrib, amount, speed = 3) {
    if (!oj) return;
    oj.Temp ??= {};
    const prev = oj.Temp["Punch" + attrib];
    if (prev) {
        zUpdateCtrl.Remove(prev.item);
        oj.Scale = prev.scale; oj.Rotation = prev.rot; oj.x = prev.x; oj.y = prev.y;
    }
    const item = new cPunchItem(oj, speed, attrib, amount);
    oj.Temp["Punch" + attrib] = { item, scale: [...oj.Scale], rot: oj.Rotation, x: oj.x, y: oj.y };
    zUpdateCtrl.Add(item, 0, null, null, null, () => { if (oj.Temp["Punch" + attrib]?.item === item) oj.Temp["Punch" + attrib] = null; });
}

// 버튼 눌림 : 배경과 위의 글자를 같은 배율로 (둘 다 같은 사각형이라 가운데 기준이 같다)
export function PressButton(objs, pressed) {
    for (const oj of objs) if (oj) oj.Scale = pressed ? [0.93, 0.93] : [1, 1];
}

// 반복 애니메이션 묶음 : 화면을 닫을 때 한 번에 지운다
export class zLoopSet {
    constructor() { this.Items = []; }
    Add(item, StartSec = 0) {
        zUpdateCtrl.Add(item, StartSec, null, null, null, null, 1e9);
        this.Items.push(item);
        return item;
    }
    // 한 번만 재생 (닫을 때 아직 진행 중이면 함께 지운다)
    AddOnce(item, StartSec = 0) {
        zUpdateCtrl.Add(item, StartSec);
        this.Items.push(item);
        return item;
    }
    Clear() {
        for (const it of this.Items) zUpdateCtrl.Remove(it);
        this.Items = [];
    }
}

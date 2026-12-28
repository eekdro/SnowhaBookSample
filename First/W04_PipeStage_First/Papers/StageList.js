// 스테이지 카드 목록 (Stage 의 자식, 세로 스크롤)
// 깨면 다음 스테이지가 하나씩 열린다. 잠긴 카드는 자물쇠, 깬 카드는 기록, 지금 할 차례인 카드는 통통 뛴다.
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { cShakeItem } from "snowha/zUpdateItems.js";
import { zUI, zSave, zSound, zGame } from "../Modules/Define.js";
import { STAGES } from "../Modules/Stages.js";

const LOCKED = [0.84, 0.78, 0.7, 1], OPEN = [1, 1, 1, 1], CLEARED = [0.88, 0.97, 0.85, 1];

class zStageListEvent extends zPaperEventBase {
    Init() {
        this.Time = 0;
        this.Next = -1;
        this.Pressed = -1;
        this.Shake = null;
    }

    Card(i, name) { return this.Pp.Obj[eDf["StageList_" + name + i]]; }
    Overlays(i) { return ["StageNum", "StageSize", "StageRec", "StageLock"].map(n => this.Card(i, n)); }

    Open() {
        super.Open();
        this.Pp.ScrollTo(0, 0);
        this.Refresh();
    }

    Refresh() {
        zSave.Load();
        this.Next = -1;
        for (let i = 0; i < 6; i++) {
            const card = this.Card(i, "StageCard");
            if (!card) continue;
            const st = STAGES[i];
            const show = st != null;
            for (const oj of [card, ...this.Overlays(i)]) if (oj) { oj.Visible = show; oj.Scale = [1, 1]; }
            if (!show) continue;
            const open = zSave.IsUnlocked(i), rec = zSave.Record(i);
            card.Color = !open ? LOCKED : rec != null ? CLEARED : OPEN;
            this.Card(i, "StageNum").Visible = open;
            this.Card(i, "StageLock").Visible = !open;
            this.Card(i, "StageSize").res.SetText(`${st.size}×${st.size}`);
            this.Card(i, "StageRec").res.SetText(rec != null ? `기록 ${rec}회` : open ? "도전!" : "");
            if (open && rec == null && this.Next < 0) this.Next = i;
        }
    }

    Update(DeltaTime) {
        this.Time += DeltaTime;
        // 지금 할 차례인 카드 : 통통 (위의 글자도 함께)
        const i = this.Next;
        if (i >= 0 && i !== this.Pressed) {
            const s = 1 + Math.max(0, Math.sin(this.Time * 5)) * 0.05;
            zUI.ScaleGroup(this.Card(i, "StageCard"), this.Overlays(i), s);
        }
    }

    OnPress(oj, index, pressed) {
        const i = this.IndexOf(index);
        if (i < 0) return;
        this.Pressed = pressed ? i : -1;
        zUI.ScaleGroup(this.Card(i, "StageCard"), this.Overlays(i), pressed ? 0.93 : 1);
    }

    IndexOf(index) {
        for (let i = 0; i < 6; i++) if (index == eDf["StageList_StageCard" + i]) return i;
        return -1;
    }

    OnClick(oj, index, button) {
        const i = this.IndexOf(index);
        if (i < 0 || !STAGES[i]) return;
        if (!zSave.IsUnlocked(i)) {
            // 잠김 : 자물쇠만 덜컹
            zSound.Play("Click", 0.6);
            const lock = this.Card(i, "StageLock");
            // 이전 흔들기는 빼고 제자리로 (시작 전일 수 있어 Finish/Update 를 부르지 않는다)
            if (this.Shake) { zUpdateCtrl.Remove(this.Shake); this.Shake.Obj.x = this.Shake.HomeX; this.Shake.Obj.y = this.Shake.HomeY; }
            this.Shake = new cShakeItem(lock, 4, 8);
            this.Shake.HomeX = lock.x; this.Shake.HomeY = lock.y;
            zUpdateCtrl.Add(this.Shake);
            return;
        }
        zUI.ClickFx(eDf.StageList);
        zGame.Stage = i;
        zUI.Go(eDf.Stage, eDf.Play);
    }
}
export { zStageListEvent };

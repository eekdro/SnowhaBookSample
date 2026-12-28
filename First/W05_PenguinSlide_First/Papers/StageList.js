// 스테이지 카드 목록 (Stage 의 자식, 세로 스크롤)
// 깨면 다음 스테이지가 하나씩 열린다. 잠긴 카드는 자물쇠, 깬 카드는 별 + 기록, 지금 할 차례인 카드는 통통 뛴다.
import { UICtrl, eDf, eObjectType, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { cShakeItem } from "snowha/zUpdateItems.js";
import { zUI, zSave, zSound, zGame } from "../Modules/Define.js";
import { STAGES } from "../Modules/Stages.js";

const LOCKED = [0.8, 0.85, 0.92, 1], OPEN = [1, 1, 1, 1], CLEARED = [0.87, 0.95, 1, 1];
const CARDS = 6;

class zStageListEvent extends zPaperEventBase {
    Init() {
        this.Time = 0;
        this.Next = -1;
        this.Pressed = -1;
        this.Shake = null;
        // 얻은 별 / 못 얻은 별 그림 (ResImage 번호)
        this.StarOn = UICtrl.ResImage.findIndex(r => r.Filename == "star.webp");
        this.StarOff = UICtrl.ResImage.findIndex(r => r.Filename == "star_off.webp");
    }

    Card(i, name) { return this.Pp.Obj[eDf["StageList_" + name + i]]; }
    Star(i, k) { return this.Pp.Obj[eDf[`StageList_StageStar${i}_${k}`]]; }
    Overlays(i) { return [...["StageShade", "StageNum", "StageSize", "StageRec", "StageLock"].map(n => this.Card(i, n)), this.Star(i, 0), this.Star(i, 1), this.Star(i, 2)]; }

    Open() {
        super.Open();
        this.Pp.ScrollTo(0, 0);
        this.Refresh();
    }

    Refresh() {
        zSave.Load();
        this.Next = -1;
        for (let i = 0; i < CARDS; i++) {
            const card = this.Card(i, "StageCard");
            if (!card) continue;
            const st = STAGES[i];
            const show = st != null;
            for (const oj of [card, ...this.Overlays(i)]) if (oj) { oj.Visible = show; oj.Scale = [1, 1]; }
            if (!show) continue;
            const open = zSave.IsUnlocked(i), rec = zSave.Record(i), stars = zSave.Stars(i);
            card.Color = !open ? LOCKED : rec != null ? CLEARED : OPEN;
            this.Card(i, "StageNum").Visible = open;
            this.Card(i, "StageLock").Visible = !open;
            this.Card(i, "StageSize").res.SetText(`${st.size}×${st.size}`);
            this.Card(i, "StageRec").res.SetText(rec != null ? `기록 ${rec}회` : open ? "도전!" : "");
            for (let k = 0; k < 3; k++) {
                const s = this.Star(i, k);
                if (!s) continue;
                s.Visible = open;
                const want = k < stars ? this.StarOn : this.StarOff;
                if (want >= 0 && s.ResIdx !== want) s.ChangeRes(eObjectType.Image, want);
            }
            if (open && rec == null && this.Next < 0) this.Next = i;
        }
    }

    Update(DeltaTime) {
        this.Time += DeltaTime;
        // 지금 할 차례인 카드 : 통통 (위의 글자 · 별도 함께)
        const i = this.Next;
        if (i >= 0 && i !== this.Pressed) {
            const s = 1 + Math.max(0, Math.sin(this.Time * 5)) * 0.05;
            zUI.ScaleGroup(this.Card(i, "StageCard"), this.Overlays(i), s);
        }
        // 얻은 별은 차례로 반짝 (살짝 커졌다 작아짐)
        for (let c = 0; c < CARDS; c++) {
            if (c === this.Next || c === this.Pressed) continue;
            const stars = zSave.Stars(c);
            for (let k = 0; k < stars; k++) {
                const s = this.Star(c, k);
                if (!s) continue;
                const w = Math.max(0, Math.sin(this.Time * 2.2 - c * 0.7 - k * 0.35));
                const sc = 1 + Math.pow(w, 8) * 0.18;
                s.ScaleOffset = [0.5, 0.5];
                s.Scale = [sc, sc];
            }
        }
    }

    OnPress(oj, index, pressed) {
        const i = this.IndexOf(index);
        if (i < 0) return;
        this.Pressed = pressed ? i : -1;
        zUI.ScaleGroup(this.Card(i, "StageCard"), this.Overlays(i), pressed ? 0.93 : 1);
    }

    IndexOf(index) {
        for (let i = 0; i < CARDS; i++) if (index == eDf["StageList_StageCard" + i]) return i;
        return -1;
    }

    OnClick(oj, index, button) {
        const i = this.IndexOf(index);
        if (i < 0 || !STAGES[i]) return;
        if (!zSave.IsUnlocked(i)) {
            // 잠김 : 자물쇠만 덜컹
            zSound.Play("Bump", 0.6);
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

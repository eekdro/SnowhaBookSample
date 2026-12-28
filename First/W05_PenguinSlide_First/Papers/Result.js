// 결과 팝업 : 별(차례로 켜짐), 민 횟수(카운트업), 최소 횟수, 다음 / 다시 하기 / 목록
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, cPunchItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zUI, zGame, zSound, zRule } from "../Modules/Define.js";
import { STAGES } from "../Modules/Stages.js";

class zResultEvent extends zPaperEventBase {
    Init() {
        this.Time = 0;
        this.StarsLit = 0;     // 켜진 별 수
        this.Token = 0;     // 열 때마다 바뀜 : 이전에 열었을 때 예약한 연출은 무시
    }

    Obj(name) { return this.Pp.Obj[eDf["Result_" + name]]; }

    Open() {
        super.Open();
        this.Time = 0;
        this.StarsLit = 0;
        const token = ++this.Token;
        const r = zGame.LastResult;
        const last = r.stage >= STAGES.length - 1;

        this.Obj("StageName")?.res.SetText(`STAGE ${r.stage + 1}`);
        this.Obj("Best")?.res.SetText(`최소 ${r.best}회`);
        this.Obj("BtnNextText")?.res.SetText(last ? "스테이지 목록" : "다음 스테이지");

        // 별 : 모두 끈 뒤 하나씩 쾅
        for (let k = 0; k < 3; k++) {
            const s = this.Obj("Star" + k);
            if (s) { s.Visible = false; s.Scale = [1, 1]; s.Rotation = 0; }
        }
        for (let k = 0; k < r.stars; k++) {
            zUpdateUtil.OnceTimer(0.45 + k * 0.38, () => {
                if (!this.Pp.Visible || this.Token !== token) return;
                const s = this.Obj("Star" + k);
                if (!s) return;
                s.ScaleOffset = [0.5, 0.5];
                zUpdateCtrl.Add(new cAttribItem(s, eMotionAttrib.Scale, eMoveType.OutBack, 3.2, 2.2, 1));
                zSound.Play("Star");
                zParticleCtrl.Play("StarGet", eDf.Result, s.x + s.width / 2, s.y + s.height / 2);
                this.StarsLit = k + 1;
            });
        }

        // 민 횟수 0 → moves 카운트업, 끝나면 톡
        const moves = this.Obj("Moves");
        if (moves) {
            moves.res.SetText("0");
            zUpdateUtil.TextCount(moves, 0, r.moves, Math.max(1.5, 4 - r.moves * 0.15), 0.35, () => {
                moves.res.SetText(String(r.moves));
                zUpdateCtrl.Add(new cPunchItem(moves, 3, eMotionAttrib.Scale, 0.3));
            });
        }

        // 최소 횟수로 깼거나 새 기록이면 문구 + 톡
        const perfect = this.Obj("Perfect");
        if (perfect) {
            const isPerfect = r.moves <= r.best;
            perfect.Visible = isPerfect || r.newRecord;
            perfect.res.SetText(isPerfect ? "최소 횟수로 성공!" : "새 기록!");
            if (perfect.Visible) {
                zUpdateUtil.OnceTimer(0.45 + r.stars * 0.38 + 0.2, () => {
                    if (!this.Pp.Visible || this.Token !== token) return;
                    zUpdateCtrl.Add(new cPunchItem(perfect, 2.5, eMotionAttrib.Scale, 0.35));
                });
            }
        }
    }

    Update(DeltaTime) {
        this.Time += DeltaTime;
        // 켜진 별은 살랑살랑
        for (let k = 0; k < this.StarsLit; k++) {
            const s = this.Obj("Star" + k);
            if (s) { s.RotationOffset = [0.5, 0.5]; s.Rotation = Math.sin(this.Time * 2.4 + k * 1.1) * 0.08; }
        }
    }

    OnPress(oj, index, pressed) {
        zUI.PressButton(this.Pp, index, pressed);
    }

    OnClick(oj, index, button) {
        const play = UICtrl.Paper[eDf.Play].Event;
        const r = zGame.LastResult;
        switch (index) {
            case eDf.Result_BtnNext:
                zUI.ClickFx(eDf.Result);
                this.Close();
                if (r.stage >= STAGES.length - 1) zUI.Go(eDf.Play, eDf.Stage);
                else play.StartStage(r.stage + 1);
                break;
            case eDf.Result_BtnRetry:
                zUI.ClickFx(eDf.Result);
                this.Close();
                play.StartStage(r.stage);
                break;
            case eDf.Result_BtnList:
                zUI.ClickFx(eDf.Result);
                this.Close();
                zUI.Go(eDf.Play, eDf.Stage);
                break;
        }
    }
}
export { zResultEvent };

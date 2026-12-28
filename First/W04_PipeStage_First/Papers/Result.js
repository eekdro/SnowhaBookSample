// 결과 팝업 : 돌린 횟수(카운트업), 최소 횟수, 다음 / 다시 하기 / 목록
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { cPunchItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zUI, zGame } from "../Modules/Define.js";
import { STAGES } from "../Modules/Stages.js";

class zResultEvent extends zPaperEventBase {
    Init() {
        this.Time = 0;
    }

    Obj(name) { return this.Pp.Obj[eDf["Result_" + name]]; }

    Open() {
        super.Open();
        this.Time = 0;
        const r = zGame.LastResult;
        const last = r.stage >= STAGES.length - 1;

        this.Obj("StageName")?.res.SetText(`STAGE ${r.stage + 1}`);
        this.Obj("Best")?.res.SetText(`최소 ${r.best}회`);
        this.Obj("BtnNextText")?.res.SetText(last ? "스테이지 목록" : "다음 스테이지");

        // 돌린 횟수 0 → moves 카운트업, 끝나면 톡
        const moves = this.Obj("Moves");
        if (moves) {
            moves.res.SetText("0");
            zUpdateUtil.TextCount(moves, 0, r.moves, Math.max(1.2, 3 - r.moves * 0.1), 0.35, () => {
                moves.res.SetText(String(r.moves));
                zUpdateCtrl.Add(new cPunchItem(moves, 3, eMotionAttrib.Scale, 0.3));
            });
        }

        // 최소 횟수로 깼으면 문구 + 반짝
        const perfect = this.Obj("Perfect");
        if (perfect) {
            const isPerfect = r.moves <= r.best;
            perfect.Visible = isPerfect || r.newRecord;
            perfect.res.SetText(isPerfect ? "최소 횟수로 성공!" : "새 기록!");
            if (perfect.Visible) {
                zUpdateUtil.OnceTimer(0.9, () => {
                    if (!this.Pp.Visible) return;
                    zUpdateCtrl.Add(new cPunchItem(perfect, 2.5, eMotionAttrib.Scale, 0.35));
                    zParticleCtrl.Play("Bloom", eDf.Result, perfect.x + perfect.width / 2, perfect.y + perfect.height / 2);
                });
            }
        }
    }

    Update(DeltaTime) {
        this.Time += DeltaTime;
        // 작은 꽃이 살랑살랑
        const f = this.Obj("Flower");
        if (f) { f.RotationOffset = [0.5, 1]; f.Rotation = Math.sin(this.Time * 2.2) * 0.08; }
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

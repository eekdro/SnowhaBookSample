// 결과 팝업 : 점수 카운트업, 다시 하기 / 처음으로
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { cPunchItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zGame, ScaleButton } from "../Modules/Define.js";

class zResultEvent extends zPaperEventBase {
    Open() {
        super.Open();
        this.T = 0;
        this.Pressed = -1;
        this.Busy = false;
        const score = this.Pp.Obj[eDf.Result_ResultScore];
        if (score) {
            score.res.SetText("0");
            if (zGame.Score > 0) zUpdateUtil.TextCount(score, 0, zGame.Score, 1.2, 0.35, () => {
                zUpdateCtrl.Add(new cPunchItem(score, 4, eMotionAttrib.Scale, 0.3), 0, null, null, null, null, 1, true);
                zParticleCtrl.Play("Score", eDf.Result, score.x + score.width / 2, score.y + score.height / 2);
            });
        }
        const title = this.Pp.Obj[eDf.Result_ResultTitle];
        if (title) zUpdateCtrl.Add(new cPunchItem(title, 3, eMotionAttrib.Rotation, 0.12), 0.25, null, null, null, null, 1, true);
    }

    Close() {
        super.Close();
        zParticleCtrl.StopPaper(eDf.Result);
    }

    Update(DeltaTime) {
        this.T += DeltaTime;
        const breathe = 1 + Math.sin(this.T * 4) * 0.04;
        ScaleButton(this.Pp.Obj[eDf.Result_BtnRetry], this.Pp.Obj[eDf.Result_BtnRetryText],
            this.Pressed == eDf.Result_BtnRetry ? 0.92 : breathe);
        ScaleButton(this.Pp.Obj[eDf.Result_BtnHome], this.Pp.Obj[eDf.Result_BtnHomeText],
            this.Pressed == eDf.Result_BtnHome ? 0.92 : 1);
    }

    OnPress(oj, index, pressed) {
        this.Pressed = pressed ? index : -1;
    }

    OnClick(oj, index, button) {
        if (this.Busy) return;
        if (index != eDf.Result_BtnRetry && index != eDf.Result_BtnHome) return;
        this.Busy = true;
        zParticleCtrl.Play("Tap", eDf.Result, oj.x + oj.width / 2, oj.y + oj.height / 2);
        const retry = index == eDf.Result_BtnRetry;
        zUpdateUtil.OnceTimer(0.2, () => {
            this.Close();
            const game = UICtrl.Paper[eDf.Game].Event;
            if (retry) game.Restart();
            else {
                game.Close();
                UICtrl.Paper[eDf.Title].Event.Open();
            }
        });
    }
}
export { zResultEvent };

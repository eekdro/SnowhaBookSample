// 결과 팝업 : 쌓은 층 수, 다시 하기 / 처음으로
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, eMotionAttrib, zUpdateUtil, cPunchItem } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zGame, PlaySound, SyncLabel } from "../Modules/Define.js";

class zResultEvent extends zPaperEventBase {
    Open() {
        super.Open();
        const o = this.Pp.Obj, score = zGame.Score;
        this.Busy = false;
        o[eDf.Result_BtnRetry].Scale = [1, 1];
        o[eDf.Result_BtnHome].Scale = [1, 1];
        o[eDf.Result_RibbonText].res.SetText(score >= 30 ? "구름 위까지!" : score >= 15 ? "멋진 탑!" : "게임 끝");
        const num = o[eDf.Result_ScoreNum];
        num.res.SetText("0");
        num.Scale = [1, 1];
        PlaySound("Win");
        // 숫자 올라가기 → 펀치
        const sec = Math.min(1.2, 0.3 + score * 0.03);
        zUpdateUtil.TextCount(num, 0, score, 1 / sec, 0.35, () => {
            num.res.SetText(String(score));
            zUpdateCtrl.Add(new cPunchItem(num, 2, eMotionAttrib.Scale, 0.4));
        });
        // 리본 통통
        zUpdateCtrl.Add(new cAttribItem(o[eDf.Result_Ribbon], eMotionAttrib.Scale, eMoveType.OutElastic, 1.2, 0.6, 1), 0.15);
        zUpdateCtrl.Add(new cAttribItem(o[eDf.Result_RibbonText], eMotionAttrib.Scale, eMoveType.OutElastic, 1.2, 0.6, 1), 0.15);
        zUpdateUtil.OnceTimer(0.3, () => {
            if (!this.Pp.Visible) return;
            zParticleCtrl.Play("Celebrate", eDf.Result, 210, 420);
            zParticleCtrl.Play("Celebrate", eDf.Result, 510, 420);
        });
    }

    Close() {
        zParticleCtrl.StopPaper(eDf.Result);
        super.Close();
    }

    Update(DeltaTime) {
        const o = this.Pp.Obj;
        SyncLabel(o[eDf.Result_BtnRetry], o[eDf.Result_BtnRetryText]);
        SyncLabel(o[eDf.Result_BtnHome], o[eDf.Result_BtnHomeText]);
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.Result_BtnRetry || index == eDf.Result_BtnHome) oj.Scale = pressed ? [0.93, 0.93] : [1, 1];
    }

    OnClick(oj, index, button) {
        if (this.Busy) return;
        const world = UICtrl.Paper[eDf.World3D].Event;
        if (index == eDf.Result_BtnRetry) {
            this.Press(oj);
            this.Close();
            UICtrl.Paper[eDf.HUD].Event.ResetScore();   // 점수 0 부터 다시
            world.StartGame();
        } else if (index == eDf.Result_BtnHome) {
            this.Press(oj);
            this.Close();
            world.GoTitle();
        }
    }

    Press(oj) {
        this.Busy = true;
        PlaySound("Click");
        zUpdateUtil.BubbleEffect(oj);
        zParticleCtrl.Play("Tap", eDf.Result, oj.x + oj.width / 2, oj.y + oj.height / 2);
    }
}
export { zResultEvent };

// Result : 부딪히면 뜨는 결과 팝업. 달린 거리 · 모은 별 · 다시 하기
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { cValueItem, cPunchItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { eMoveType } from "snowha/zCurves.js";
import { zGame } from "../Modules/Game.js";

class zResultEvent extends zPaperEventBase {
    Init() { this.T = 0; }
    Show(dist, stars) {
        this.Dist = dist; this.Stars = stars;
        this.Open();
    }
    Open() {
        super.Open();
        this.Busy = false;
        const O = this.Pp.Obj;
        O[eDf.Result_DistValue].res.SetText("0 m");
        O[eDf.Result_StarValue].res.SetText("★ 0");
        zGame.Sound("Win", 0.8);
        // 숫자가 차오르고, 다 차면 툭 튄다
        const Count = (obj, delay, speed, end, fmt) => zUpdateCtrl.Add(
            new cValueItem(eMoveType.OutQuad, speed, 0, end, v => obj.res.SetText(fmt(Math.round(v)))), delay, null, null, null,
            () => { obj.res.SetText(fmt(end)); zUpdateCtrl.Add(new cPunchItem(obj, 3, eMotionAttrib.Scale, 0.25)); });   // 끝 값은 정확히
        Count(O[eDf.Result_DistValue], 0.35, 1.1, this.Dist, v => v + " m");
        Count(O[eDf.Result_StarValue], 0.75, 1.4, this.Stars, v => "★ " + v);
        zUpdateUtil.OnceTimer(0.3, () => zParticleCtrl.Play("Celebrate", eDf.Result, 360, 330));    }
    Close() {
        super.Close();
        zParticleCtrl.StopPaper(eDf.Result);
    }
    Update(dt) {
        this.T += dt;
        if (!this.Busy && !UICtrl.PressedObj) {
            const s = 1 + Math.sin(this.T * 3.2) * 0.04;
            zGame.SetBtnScale(this.Pp, eDf.Result_BtnRetry, eDf.Result_BtnRetryText, s);
        }
    }
    OnPress(oj, index, pressed) {
        if (index == eDf.Result_BtnRetry) zGame.SetBtnScale(this.Pp, eDf.Result_BtnRetry, eDf.Result_BtnRetryText, pressed ? 0.92 : 1);
    }
    OnClick(oj, index, button) {
        if (index == eDf.Result_BtnRetry) this.Retry();
    }
    Retry() {
        if (this.Busy || !this.Pp.Visible) return;
        this.Busy = true;
        zGame.Sound("Click");
        const O = this.Pp.Obj;
        zUpdateUtil.BubbleEffect(O[eDf.Result_BtnRetryText]);
        zUpdateUtil.BubbleEffect(O[eDf.Result_BtnRetry], () => {
            this.Close();
            UICtrl.Paper[eDf.HUD].Event.Open();
            zGame.World.StartRun();
            zGame.Bgm(true);
        });
    }
}
export { zResultEvent };

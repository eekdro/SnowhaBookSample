// Title : 첫 화면. 여우가 제자리에서 달리는 밤길 위에 제목과 시작 버튼
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { cAttribItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { eMoveType } from "snowha/zCurves.js";
import { zGame } from "../Modules/Game.js";

class zTitleEvent extends zPaperEventBase {
    Init() {
        this.LogoY = this.Pp.Obj[eDf.Title_Logo].y;
        this.T = 0; this.TwinkleT = 0;
    }
    Open() {
        super.Open();
        this.Starting = false;
        const O = this.Pp.Obj;
        // 제목이 위에서 툭 떨어지고, 글 · 버튼이 차례로 나타난다
        zUpdateCtrl.Add(new cAttribItem(O[eDf.Title_Logo], eMotionAttrib.Scale, eMoveType.OutBack, 2.2, 0.3, 1));
        zUpdateCtrl.Add(new cAttribItem(O[eDf.Title_Logo], eMotionAttrib.Alpha, eMoveType.linear, 4, 0, 1));
        for (const [n, d] of [["Sub", 0.2], ["BtnStart", 0.35], ["BtnStartText", 0.35], ["Help", 0.5]])
            zUpdateCtrl.Add(new cAttribItem(O[eDf["Title_" + n]], eMotionAttrib.Alpha, eMoveType.linear, 3, 0, 1), d);
    }
    Close() {
        super.Close();
        zParticleCtrl.StopPaper(eDf.Title);
    }
    Update(dt) {
        this.T += dt;
        const O = this.Pp.Obj;
        O[eDf.Title_Logo].y = this.LogoY + Math.sin(this.T * 2) * 8;                 // 둥실둥실
        if (!this.Starting && !UICtrl.PressedObj) {                                   // 버튼 숨쉬기 (글자도 함께)
            const s = 1 + Math.sin(this.T * 3.2) * 0.04;
            zGame.SetBtnScale(this.Pp, eDf.Title_BtnStart, eDf.Title_BtnStartText, s);
        }
        this.TwinkleT -= dt;
        if (this.TwinkleT <= 0) {                                                     // 제목 둘레 반짝임
            this.TwinkleT = 0.35;
            zParticleCtrl.Play("Twinkle", eDf.Title, 360, this.LogoY + 70);
        }
    }
    OnPress(oj, index, pressed) {
        if (index == eDf.Title_BtnStart) zGame.SetBtnScale(this.Pp, eDf.Title_BtnStart, eDf.Title_BtnStartText, pressed ? 0.92 : 1);
    }
    OnClick(oj, index, button) {
        if (index == eDf.Title_BtnStart) this.Start();
    }
    Start() {
        if (this.Starting || !this.Pp.Visible) return;
        this.Starting = true;
        zGame.Sound("Click");
        const O = this.Pp.Obj;
        zUpdateUtil.BubbleEffect(O[eDf.Title_BtnStartText]);
        zUpdateUtil.BubbleEffect(O[eDf.Title_BtnStart], () => {
            this.Close();
            UICtrl.Paper[eDf.HUD].Event.Open();
            zGame.World.StartRun();
            zGame.Bgm(true);
        });
    }
}
export { zTitleEvent };

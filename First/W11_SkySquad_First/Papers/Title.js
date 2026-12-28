// 타이틀 화면 : 떠다니는 비행기, 숨쉬는 시작 버튼
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { ScaleButton } from "../Modules/Define.js";

class zTitleEvent extends zPaperEventBase {
    Init() {
        const plane = this.Pp.Obj[eDf.Title_Plane];
        this.PlaneY = plane?.y ?? 560;
        this.LogoY = this.Pp.Obj[eDf.Title_Logo]?.y ?? 250;
    }

    Open() {
        super.Open();
        this.T = 0;
        this.Pressed = false;
        this.Starting = false;
    }

    Update(DeltaTime) {
        this.T += DeltaTime;
        const t = this.T;
        // 비행기 떠다니기 + 살짝 기울기
        const plane = this.Pp.Obj[eDf.Title_Plane];
        if (plane) {
            plane.y = this.PlaneY + Math.sin(t * 2.2) * 16;
            plane.Rotation = Math.sin(t * 1.3) * 0.08;
        }
        // 로고 살짝 위아래
        const logo = this.Pp.Obj[eDf.Title_Logo];
        if (logo) logo.y = this.LogoY + Math.sin(t * 1.6) * 6;
        // 시작 버튼 숨쉬기 (누르면 작게). 글자도 같은 배율로 함께
        const s = this.Pressed ? 0.92 : 1 + Math.sin(t * 4) * 0.04;
        ScaleButton(this.Pp.Obj[eDf.Title_BtnStart], this.Pp.Obj[eDf.Title_BtnStartText], s);
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.Title_BtnStart) this.Pressed = pressed;
    }

    OnClick(oj, index, button) {
        if (index != eDf.Title_BtnStart || this.Starting) return;
        this.Starting = true;
        zParticleCtrl.Play("Tap", eDf.Title, oj.x + oj.width / 2, oj.y + oj.height / 2);
        zUpdateUtil.OnceTimer(0.25, () => {
            this.Close();
            UICtrl.Paper[eDf.Game].Event.Open();
        });
    }

    Close() {
        super.Close();
        zParticleCtrl.StopPaper(eDf.Title);
    }
}
export { zTitleEvent };

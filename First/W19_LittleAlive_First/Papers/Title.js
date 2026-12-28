// =====================================================================
// 타이틀 : 섬 둘레를 천천히 도는 카메라 위에 제목과 시작 버튼
// =====================================================================
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zSound, zButtonFx } from "../Modules/Define.js";

class zTitleEvent extends zPaperEventBase {
    Init() {
        const O = this.Pp.Obj;
        this.Logo = O[eDf.Title_Logo]; this.Sub = O[eDf.Title_Sub];
        this.LogoY = this.Logo?.y ?? 0; this.SubY = this.Sub?.y ?? 0;
        this.Start = new zButtonFx(O[eDf.Title_BtnStart], O[eDf.Title_BtnStartText]);
        this.T = 0; this.Sparkle = 0; this.Leaving = false;
    }

    Open() {
        super.Open();
        UICtrl.Paper[eDf.World3D]?.Event.SetView?.("Title");
        this.Leaving = false; this.T = 0;
        // 제목이 톡 튀어나오고, 부제가 스르르, 버튼이 뒤이어 등장
        if (this.Logo) zUpdateCtrl.Add(new cAttribItem(this.Logo, eMotionAttrib.Scale, eMoveType.OutBack, 2.2, 0.2, 1));
        if (this.Sub) { this.Sub.Color[3] = 0; zUpdateCtrl.Add(new cAttribItem(this.Sub, eMotionAttrib.Alpha, eMoveType.OutQuad, 2, 0, 1), 0.35); }
        this.Start.Appear(0.55);
    }

    Close() { super.Close(); zParticleCtrl.StopPaper(eDf.Title); }

    Update(DeltaTime) {
        this.T += DeltaTime;
        if (this.Logo) this.Logo.y = this.LogoY + Math.sin(this.T * 1.6) * 7;
        if (this.Sub) this.Sub.y = this.SubY + Math.sin(this.T * 1.6 - 0.6) * 5;
        this.Start.Update(DeltaTime);

        // 제목 둘레의 반짝이 별
        this.Sparkle -= DeltaTime;
        if (this.Sparkle <= 0 && this.Logo) {
            this.Sparkle = 0.35 + Math.random() * 0.35;
            const l = this.Logo;
            zParticleCtrl.Play("Twinkle", eDf.Title, l.x + Math.random() * l.width, l.y + Math.random() * l.height);
        }
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.Title_BtnStart) this.Start.Press(pressed);
    }

    OnClick(oj, index, button) {
        if (index != eDf.Title_BtnStart || this.Leaving) return;
        this.Leaving = true;
        zSound.Play("Click");
        zSound.StartBgm();                                      // 첫 클릭 = 오디오가 켜지는 때
        this.Start.Punch();
        zParticleCtrl.Play("TapBurst", eDf.Title, oj.x + oj.width / 2, oj.y + oj.height / 2);
        zUpdateUtil.OnceTimer(0.3, () => {
            this.Close();
            UICtrl.Paper[eDf.Play].Event.Open();
        });
    }
}

export { zTitleEvent };

// =====================================================================
// 시작 화면 : 가게 이름, 만세 토끼, [가게 열기]
// =====================================================================
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zSound } from "../Modules/Define.js";

class zTitleEvent extends zPaperEventBase {
    Init() {
        this.BunnyY = this.Obj("Bunny").y;
    }

    Obj(name) { return this.Pp.Obj[eDf["Title_" + name]]; }

    Open() {
        super.Open();
        this.T = 0;
        this.Starting = false;
        this.Pressed = false;
        // 가게 이름이 톡 튀어나온다
        const logo = this.Obj("Logo");
        this.Items = [new cAttribItem(logo, eMotionAttrib.Scale, eMoveType.OutBack, 2.5, 0.3, 1)];
        zUpdateCtrl.Add(this.Items[0], 0.1);
        this.Sparkle();
    }

    Close() {
        for (const it of this.Items) zUpdateCtrl.Remove(it);
        this.Items = [];
        zParticleCtrl.StopPaper(eDf.Title);
        super.Close();
    }

    // 반짝임을 계속 이어서 재생한다 (화면이 닫히면 멈춘다)
    Sparkle() {
        if (!this.Pp.Visible || this.Starting) return;
        zParticleCtrl.Play("Sparkle", eDf.Title, 360, 600);
        zUpdateUtil.OnceTimer(1.2, () => this.Sparkle());
    }

    Update(dt) {
        this.T += dt;
        // 토끼 통통, 버튼 숨쉬기 (글자도 같은 배율)
        const bunny = this.Obj("Bunny");
        bunny.y = this.BunnyY - Math.abs(Math.sin(this.T * 3)) * 18;
        const s = (this.Pressed ? 0.92 : 1) * (1 + Math.sin(this.T * 4) * 0.03);
        for (const n of ["BtnStart", "BtnText"]) { const o = this.Obj(n); o.Scale[0] = o.Scale[1] = s; }
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.Title_BtnStart) this.Pressed = pressed;
    }

    OnClick(oj, index, button) {
        if (index != eDf.Title_BtnStart || this.Starting) return;
        this.Starting = true;
        zSound.Play("Click");
        zSound.Play("BGM", true, 0.45);
        zParticleCtrl.Play("Tap", eDf.Title, oj.x + oj.width / 2, oj.y + oj.height / 2);
        zUpdateUtil.OnceTimer(0.25, () => {
            this.Close();
            UICtrl.Paper[eDf.Game].Event.Open();
        });
    }
}

export { zTitleEvent };

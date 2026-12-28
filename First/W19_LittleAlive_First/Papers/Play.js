// =====================================================================
// 인게임 : 카메라가 마당 가운데의 꼬마 마법사 앞으로 내려온다 (아직 움직이지 않는다)
// =====================================================================
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zSound, zButtonFx } from "../Modules/Define.js";

class zPlayEvent extends zPaperEventBase {
    Init() {
        const O = this.Pp.Obj;
        this.Hint = O[eDf.Play_Hint];
        this.HintY = this.Hint?.y ?? 0;
        this.Home = new zButtonFx(O[eDf.Play_BtnHome], O[eDf.Play_BtnHomeText]);
        this.T = 0; this.Leaving = false; this.Pos = [0, 0];
    }

    Open() {
        super.Open();
        const world = UICtrl.Paper[eDf.World3D]?.Event;
        world?.SetView?.("Play");
        this.Leaving = false; this.T = 0;
        // 안내 글이 위에서 내려온다
        if (this.Hint) zUpdateCtrl.Add(new cAttribItem(this.Hint, eMotionAttrib.PosY, eMoveType.OutBack, 1.6, this.HintY - 160, this.HintY), 0.4);
        this.Home.Appear(0.8);
        // 카메라가 내려온 뒤 마법사가 톡 튀어 오른다
        zUpdateUtil.OnceTimer(0.75, () => {
            if (!this.Pp.Visible) return;
            world?.PopWizard?.();
            zSound.Play("Pop");
            const p = world?.WizardHeadScreen?.(this.Pos);
            if (p) zParticleCtrl.Play("WizardPop", eDf.Play, p[0], p[1] + 60);
        });
    }

    Close() { super.Close(); zParticleCtrl.StopPaper(eDf.Play); }

    Update(DeltaTime) {
        this.T += DeltaTime;
        if (this.Hint && this.T > 1.2) this.Hint.y = this.HintY + Math.sin(this.T * 1.8) * 5;
        this.Home.Update(DeltaTime);
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.Play_BtnHome) this.Home.Press(pressed);
    }

    OnClick(oj, index, button) {
        if (index != eDf.Play_BtnHome || this.Leaving) return;
        this.Leaving = true;
        zSound.Play("Click");
        this.Home.Punch();
        zParticleCtrl.Play("TapBurst", eDf.Play, oj.x + oj.width / 2, oj.y + oj.height / 2);
        zUpdateUtil.OnceTimer(0.3, () => {
            this.Close();
            UICtrl.Paper[eDf.Title].Event.Open();
        });
    }
}
export { zPlayEvent };

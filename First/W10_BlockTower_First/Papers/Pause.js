// 일시 정지 팝업 : 계속하기 / 처음으로
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { PlaySound, SyncLabel } from "../Modules/Define.js";

class zPauseEvent extends zPaperEventBase {
    Open() {
        super.Open();
        const o = this.Pp.Obj;
        o[eDf.Pause_BtnResume].Scale = [1, 1];
        o[eDf.Pause_BtnHome].Scale = [1, 1];
        this.Busy = false;
    }

    Update(DeltaTime) {
        const o = this.Pp.Obj;
        SyncLabel(o[eDf.Pause_BtnResume], o[eDf.Pause_BtnResumeText]);
        SyncLabel(o[eDf.Pause_BtnHome], o[eDf.Pause_BtnHomeText]);
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.Pause_BtnResume || index == eDf.Pause_BtnHome) oj.Scale = pressed ? [0.93, 0.93] : [1, 1];
    }

    OnClick(oj, index, button) {
        if (this.Busy) return;
        const world = UICtrl.Paper[eDf.World3D].Event;
        if (index == eDf.Pause_BtnResume) {
            this.Press(oj);
            this.Close();
            world.Resume();
        } else if (index == eDf.Pause_BtnHome) {
            this.Press(oj);
            this.Close();
            world.GoTitle();
        }
    }

    Press(oj) {
        this.Busy = true;
        PlaySound("Click");
        zUpdateUtil.BubbleEffect(oj);
        zParticleCtrl.Play("Tap", eDf.Pause, oj.x + oj.width / 2, oj.y + oj.height / 2);
    }
}
export { zPauseEvent };

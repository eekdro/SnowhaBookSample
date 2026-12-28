// 두더지 한 줄 Paper (PlayRow0~2) 공용 이벤트 : 두더지를 누르면 Play 에 알린다
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";

export class zMoleRowEvent extends zPaperEventBase {
    Init() {
        this.Row = parseInt(this.Pp.Name.replace("PlayRow", ""), 10);
    }
    OnClick(oj, index, button) {
        const c = index - eDf[this.Pp.Name + "_Mole0"];
        if (c >= 0 && c < 3) UICtrl.Paper[eDf.Play].Event.HitMole(this.Row * 3 + c);
    }
}

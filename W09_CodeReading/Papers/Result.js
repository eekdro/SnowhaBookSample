import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { STAGES, zGame } from "../Modules/Define.js";
export class zResultEvent extends zPaperEventBase {
    Open() {
        super.Open(); const O = n => this.Pp.Obj[eDf["Result_" + n]];
        for (let k = 0; k < 3; k++) O("Star" + k).Color = k < zGame.Star ? [1, 1, 1, 1] : [0.1, 0.1, 0.1, 0.25];
        O("Turns").res.SetText(`${zGame.Turns}번 움직였어요`); O("Best").res.SetText(`별 3개: ${STAGES[zGame.N].best}번 이하`);
        const more = zGame.N < STAGES.length - 1; O("BtnNext").Visible = more; O("BtnNextText").Visible = more;
    }
    OnClick(o, i) {
        if (i == eDf.Result_BtnNext) { zGame.N++; this.Close(); UICtrl.Paper[eDf.Play].Event.Open(); }
        if (i == eDf.Result_BtnList) { this.Close(); UICtrl.Paper[eDf.Play].Event.Close(); UICtrl.Paper[eDf.Stage].Event.Open(); }
    }
}

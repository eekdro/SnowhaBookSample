import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { STAGES, zGame } from "../Modules/Define.js";
export class zStageEvent extends zPaperEventBase {
    Open() {
        super.Open(); const O = n => this.Pp.Obj[eDf["Stage_" + n]];
        STAGES.forEach((_, n) => {
            const open = zGame.IsOpen(n), s = zGame.Stars[n] || 0;
            O("Btn" + n).Color = open ? [0.2, 0.62, 0.9, 1] : [0.6, 0.55, 0.5, 1]; O("Num" + n).Visible = open; O("Lock" + n).Visible = !open;
            for (let k = 0; k < 3; k++) { const o = O(`Star${n}_${k}`); o.Visible = open; o.Color = k < s ? [1, 1, 1, 1] : [0.1, 0.15, 0.3, 0.35]; }
        });
    }
    OnClick(o, i) { const n = STAGES.findIndex((_, n) => i == eDf["Stage_Btn" + n]); if (n >= 0 && zGame.IsOpen(n)) { zGame.N = n; this.Close(); UICtrl.Paper[eDf.Play].Event.Open(); } }
}

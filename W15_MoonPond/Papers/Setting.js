import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zOption } from "../Modules/Option.js";
import { zComm } from "../Modules/Comm.js";
const ON = [1, 0.55, 0.25, 1], OFF = [0.62, 0.67, 0.78, 1], LANG = ["kr", "en", "jp"];
export class zSettingEvent extends zPaperEventBase {
    O(n) { return this.Pp.Obj[eDf["Setting_" + n]]; }
    Open() { super.Open(); this.Draw(); }
    Draw() {
        for (const [btn, on] of [["BtnBgm", zOption.Data.bgm], ["BtnEff", zOption.Data.eff]]) {
            this.O(btn).Color = on ? ON : OFF; this.O(btn + "Text").res.SetText(on ? "켜짐" : "꺼짐");
        }
        for (const code of LANG) this.O("Lang_" + code).Color = UICtrl.Lang.Language == code ? ON : OFF;
    }
    OnClick(o, i) {
        if (i == eDf.Setting_BtnBgm) zOption.Toggle("bgm");
        if (i == eDf.Setting_BtnEff) zOption.Toggle("eff");
        const code = LANG.find(c => i == eDf["Setting_Lang_" + c]);
        if (code) { UICtrl.Lang.SetLanguage(code); zComm.SetLanguage?.(code); }
        if (i == eDf.Setting_BtnClose) this.Close();
        UICtrl.ResSound[eDf.Sound_click]?.Play();                 // 효과음을 켜면 바로 들린다
        this.Draw();
    }
}

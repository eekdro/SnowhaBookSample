import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zGame, PlaySound } from "../Modules/Define.js";

// 결과 화면 : 누른 횟수 표시, 다시 하기 / 타이틀로
class zResultEvent extends zPaperEventBase {
    Open() {
        super.Open();
        this.Pp.Obj[eDf.Result_CountText].res.SetText("Count : " + zGame.Count);
    }

    OnClick(oj, index, button) {
        switch (index) {
            case eDf.Result_BtnRetry:
                PlaySound("Click");
                UICtrl.SwitchPaper(eDf.Result, eDf.Play);
                break;
            case eDf.Result_BtnTitle:
                PlaySound("Click");
                UICtrl.SwitchPaper(eDf.Result, eDf.Title);
                break;
        }
    }
}
export { zResultEvent };

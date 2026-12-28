import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { PlaySound } from "../Modules/Define.js";

// 타이틀 화면 : 시작 버튼 → Play
class zTitleEvent extends zPaperEventBase {
    OnClick(oj, index, button) {
        switch (index) {
            case eDf.Title_BtnStart:
                PlaySound("Click");
                UICtrl.SwitchPaper(eDf.Title, eDf.Play);
                break;
        }
    }
}
export { zTitleEvent };

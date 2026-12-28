import { zDebug } from "snowha/SnowhaDebug.js";
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";

// 보상 화면
class zMainUIEvent extends zPaperEventBase {
    // 버튼을 누르는 동안 버튼과 위의 글자를 함께 살짝 줄인다
    OnPress(oj, index, pressed) {
        if (index != eDf.MainUI_BtnGet) return;
        const s = pressed ? 0.92 : 1;
        for (const o of [oj, this.Pp.Obj[eDf.MainUI_BtnGetText]]) if (o) o.Scale = [s, s];
    }

    OnClick(oj, index, button) {
        switch (index) {
            case eDf.MainUI_BtnGet:
                zDebug.write("보상 받기");
                break;
        }
    }
}
export { zMainUIEvent };

// 스테이지 선택 : 머리 + 뒤로 버튼. 카드 목록은 자식 Paper StageList (스크롤)
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUI, zSave } from "../Modules/Define.js";
import { STAGES } from "../Modules/Stages.js";

class zStageEvent extends zPaperEventBase {
    Open() {
        super.Open();   // StageList 도 함께 열린다
        zSave.Load();
        this.Pp.Obj[eDf.Stage_Progress]?.res.SetText(`깬 스테이지 ${zSave.ClearedCount()} / ${STAGES.length}   ★ ${zSave.TotalStars()} / ${STAGES.length * 3}`);
    }

    OnPress(oj, index, pressed) {
        zUI.PressButton(this.Pp, index, pressed);
    }

    OnClick(oj, index, button) {
        if (index == eDf.Stage_BtnBack) {
            zUI.ClickFx(eDf.Stage);
            zUI.Go(eDf.Stage, eDf.Title);
        }
    }
}
export { zStageEvent };

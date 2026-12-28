import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zGame, PlaySound } from "../Modules/Define.js";

// 플레이 화면 : 고양이 Hero 를 누를 때마다 Count +1, 목표 횟수가 되면 Result
class zPlayEvent extends zPaperEventBase {
    Open() {
        super.Open();
        zGame.Reset();
        this.Finished = false;
        this.RefreshCount();
    }

    RefreshCount() {
        this.Pp.Obj[eDf.Play_CountText].res.SetText(zGame.CountLabel());
    }

    OnClick(oj, index, button) {
        if (index != eDf.Play_Hero || this.Finished) return;

        zGame.Count++;
        PlaySound("Tap");
        this.RefreshCount();

        if (zGame.Count >= zGame.TargetCount) {
            this.Finished = true;   // 전환 중 추가 입력 무시
            UICtrl.SwitchPaper(eDf.Play, eDf.Result);
        }
    }
}
export { zPlayEvent };

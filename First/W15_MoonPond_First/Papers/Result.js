import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateUtil } from "snowha/zUpdateItems.js";
import { zTune } from "../Modules/Define.js";

// =====================================================================
// Result : 점수를 보여 주고 '다시 하기'(또는 Space · Enter)로 바로 다음 판
// =====================================================================
class zResultEvent extends zPaperEventBase {
    Show(score, counts) {
        this.Open();
        const O = this.Pp.Obj;
        O[eDf.Result_ScoreText].res.SetText("0");
        zUpdateUtil.TextCount(O[eDf.Result_ScoreText], 0, score, 1.5, 0.25);
        O[eDf.Result_CountText].res.SetText(zTune.FishTypes.map((t, i) => `${t.Score}점 ${counts[i]}`).join(" · "));
        this.Ready = false;
        zUpdateUtil.OnceTimer(0.4, () => { this.Ready = true; });   // 끝나는 순간 누르던 손에 바로 넘어가지 않게
    }

    OnPress(oj, index, pressed) {
        if (index != eDf.Result_BtnRetry) return;
        const s = pressed ? 0.94 : 1;
        oj.Scale = [s, s];
        this.Pp.Obj[eDf.Result_BtnRetryText].Scale = [s, s];
    }
    OnClick(oj, index, button) {
        if (index == eDf.Result_BtnRetry) this.Retry();
    }
    OnKey(e) {
        if (e.type === "keydown" && !e.repeat && (e.code == "Space" || e.code == "Enter")) this.Retry();
    }

    Retry() {
        if (!this.Ready || !this.Pp.Visible) return;
        this.Ready = false;
        this.Close();
        UICtrl.Paper[eDf.Play].Event.Open();
    }
}
export { zResultEvent };

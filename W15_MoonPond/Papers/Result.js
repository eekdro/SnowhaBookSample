import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zComm } from "../Modules/Comm.js";
export class zResultEvent extends zPaperEventBase {
    async Open(p) {
        super.Open(); this.Busy = true;
        const T = (n, t) => this.Pp.Obj[eDf["Result_" + n]].res.SetText(t);
        T("Score", String(p.Score)); T("Info", UICtrl.Lang.Format("작은 {0} · 중간 {1} · 큰 {2} · 빈손 {3}", ...p.Catch, p.Miss)); T("Rank", "기록을 보내는 중...");
        const r = await zComm.EndPond(); this.Busy = false;
        if (r) T("Score", String(r.score));                      // 서버가 센 점수로 바꾼다
        T("Rank", r ? UICtrl.Lang.Format("이번 주 {0}위", r.rank) : "기록을 보내지 못했어요");
    }
    OnClick(o, i) {
        if (this.Busy || i != eDf.Result_BtnAgain && i != eDf.Result_BtnHome) return;
        this.Close(); const play = UICtrl.Paper[eDf.Play].Event;
        if (i == eDf.Result_BtnAgain) return play.Open();
        play.Close(); UICtrl.Paper[eDf.Title].Event.Open();
    }
}

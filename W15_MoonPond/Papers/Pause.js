import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
export class zPauseEvent extends zPaperEventBase {
    Info(t) { this.Pp.Obj[eDf.Pause_Info].res.SetText(t); }
    Open(why) { super.Open(); this.Info(why); }
    OnClick(o, i) {
        const play = UICtrl.Paper[eDf.Play].Event;
        if (i == eDf.Pause_BtnHome) { this.Close(); play.Quit(); }
        if (i != eDf.Pause_BtnResume) return;
        if (!navigator.onLine) return this.Info("아직 연결되지 않았어요");      // 온라인 게임 : 연결되어야 이어 한다
        this.Close(); play.Resume();
    }
}

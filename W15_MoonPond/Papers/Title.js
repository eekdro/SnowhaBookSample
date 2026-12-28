import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zComm } from "../Modules/Comm.js";
export class zTitleEvent extends zPaperEventBase {
    O(n) { return this.Pp.Obj[eDf["Title_" + n]]; }
    async Open() {
        super.Open(); const T = this.O("Name").res; this.State = "wait"; T.SetText("서버에 연결하는 중...");
        this.State = await zComm.Start() ? "ready" : "fail";      // 온라인 게임 : 접속이 끝나야 시작할 수 있다
        T.SetText(this.State == "ready" ? UICtrl.Lang.Format("{0} 님, 어서 오세요", zComm.Nickname()) : "연결하지 못했어요 · 눌러서 다시 연결"); this.Refresh();
    }
    async Refresh() {
        this.O("Coin").res.SetText(String(zComm.Coin()));
        const q = await zComm.Quest(), L = UICtrl.Lang; this.Can = !!q?.can;      // 오늘의 낚시 한 줄
        this.O("Quest").res.SetText(!q ? "오늘의 낚시를 불러오지 못했어요" : q.done ? L.Format("{0} 완료! 내일 또 만나요", L.Get(q.name)) : q.can ? L.Format("{0} 완료! 눌러서 {1} 받기", L.Get(q.name), q.reward) : L.Format("{0} {1}/{2} · 보상 {3}", L.Get(q.name), q.now, q.goal, q.reward));
        this.O("QuestBox").Color = this.Can ? [1, 0.8, 0.3, 1] : [1, 1, 1, 0.9];
    }
    // 언어가 바뀌면 숫자나 이름이 든 문장을 다시 쓴다. 나머지 글자는 엔진이 바꾼다
    OnLanguage() { if (this.State == "ready") { this.O("Name").res.SetText(UICtrl.Lang.Format("{0} 님, 어서 오세요", zComm.Nickname())); this.Refresh(); } }
    async OnClick(o, i) {
        if (this.State != "ready") { if (this.State == "fail") this.Open(); return; }
        if (i == eDf.Title_BtnRank) UICtrl.Paper[eDf.Ranking].Event.Open();
        if (i == eDf.Title_BtnShop) UICtrl.Paper[eDf.Shop].Event.Open();
        if (i == eDf.Title_BtnSetting) UICtrl.Paper[eDf.Setting].Event.Open();
        if (i == eDf.Title_BtnAccount) zComm.OpenAccount();
        if (i == eDf.Title_BtnPlay) { this.Close(); UICtrl.Paper[eDf.Play].Event.Open(); }
        if (i == eDf.Title_QuestBox && this.Can) { this.Can = false; if (await zComm.ClaimQuest()) UICtrl.ResSound[eDf.Sound_win]?.Play(); this.Refresh(); }
    }
}

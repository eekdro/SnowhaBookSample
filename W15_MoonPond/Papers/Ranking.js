import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zComm } from "../Modules/Comm.js";
const ROWS = 8;
export class zRankingEvent extends zPaperEventBase {
    async Open() {
        super.Open(); this.Draw([], "불러오는 중...");
        const r = await zComm.Ranking(ROWS);
        this.Draw(r?.entries ?? [], !r ? "순위를 불러오지 못했어요" : !r.entries.length ? "아직 기록이 없어요" : r.me?.rank ? UICtrl.Lang.Format("내 순위 {0}위 · {1}점", r.me.rank, r.me.score) : "아직 내 기록이 없어요");
    }
    Draw(list, me) {
        const O = n => this.Pp.Obj[eDf["Ranking_" + n]];
        O("Me").res.SetText(me);
        for (let k = 0; k < ROWS; k++) {
            const e = list[k];
            O("Row" + k).Visible = !!e; O("Row" + k).Color = e?.isMe ? [1, 0.86, 0.4, 1] : [0.88, 0.93, 1, 1];
            O("No" + k).res.SetText(e ? String(e.rank) : ""); O("Who" + k).res.SetText(e?.nickname ?? ""); O("Pt" + k).res.SetText(e ? String(e.score) : "");
        }
    }
    OnClick(o, i) { if (i == eDf.Ranking_BtnClose) this.Close(); }
}

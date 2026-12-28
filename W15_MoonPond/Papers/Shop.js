import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zComm } from "../Modules/Comm.js";
export class zShopEvent extends zPaperEventBase {
    Open() { super.Open(); this.Draw(); }
    O(n) { return this.Pp.Obj[eDf["Shop_" + n]]; }
    Draw() {
        const p = this.Item = zComm.Line();
        this.O("Coin").res.SetText(UICtrl.Lang.Format("가진 코인 {0}개", zComm.Coin()));
        this.O("Name").res.SetText(p ? p.name : "상품을 불러오지 못했어요"); this.O("Info").res.SetText(p ? "줄을 더 빨리 감아요" : "");
        this.O("BtnBuyText").res.SetText(!p ? "사기" : p.owned ? "가지고 있어요" : p.can ? UICtrl.Lang.Format("코인 {0}개", p.price) : UICtrl.Lang.Format("코인 {0}개 필요", p.price));
        this.O("BtnBuy").Color[3] = p?.can ? 1 : 0.4;
    }
    async OnClick(o, i) {
        if (i == eDf.Shop_BtnClose) this.Close();
        if (i != eDf.Shop_BtnBuy || this.Busy || !this.Item?.can) return;
        this.Busy = true; if (await zComm.Buy(this.Item.id)) UICtrl.ResSound[eDf.Sound_win]?.Play(); this.Busy = false;
        this.Draw(); UICtrl.Paper[eDf.Title].Event.Refresh();
    }
}

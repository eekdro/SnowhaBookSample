// =====================================================================
// 아래 메뉴 (가로 스크롤 목록, 부모 = Game) : 카드를 누르면 빈 접시에서 디저트를 만든다
// =====================================================================
import { UICtrl, eDf, zPaperEventBase, eObjectType } from "snowha/SnowhaEngine.js?version=1";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { MENU } from "../Modules/Shop.js";

const PARTS = ["Card", "CardFood", "CardName", "CardCoin", "CardPrice", "CardTime"];   // 카드 위에 겹친 오브젝트

// oj 를 점 (px, py) 를 중심으로 배율 s (겹친 오브젝트가 한 덩어리로 커지게)
function ScaleAround(oj, px, py, s) {
    let x = oj.x, y = oj.y, w = oj.width, h = oj.height;
    const t = oj.ObjectType == eObjectType.Text ? oj.res?.textureWH : null;
    if (t) { const pad = t.pad ?? 0; x -= pad; y -= pad; w = t.width; h = t.height; }
    oj.ScaleOffset = [(px - x) / w, (py - y) / h];
    oj.Scale = [s, s];
}

class zGameMenuEvent extends zPaperEventBase {
    Init() {
        this.Count = MENU.length;
        this.FoodY = [];
        for (let i = 0; i < this.Count; i++) this.FoodY.push(this.Obj("CardFood", i).y);
    }

    Obj(name, i) { return this.Pp.Obj[eDf["GameMenu_" + name + i]]; }

    Open() {
        super.Open();
        this.T = 0;
        this.Pressed = -1;
        this.Punch = new Array(this.Count).fill(0);
        this.Pp.ScrollTo(0, 0);
    }

    OnPress(oj, index, pressed) {
        const i = this.CardIndex(index);
        if (i >= 0) this.Pressed = pressed ? i : -1;
    }

    OnClick(oj, index, button) {
        const i = this.CardIndex(index);
        if (i < 0) return;
        const game = UICtrl.Paper[eDf.Game].Event;
        if (game.Make(i)) {
            this.Punch[i] = 0.3;
            zParticleCtrl.Play("Tap", eDf.GameFx, oj.x + oj.width / 2 - this.Pp.ScrollX, oj.y + oj.height / 2 - this.Pp.ScrollY);
        }
    }

    CardIndex(index) {
        for (let i = 0; i < this.Count; i++) if (index == eDf["GameMenu_Card" + i]) return i;
        return -1;
    }

    Update(dt) {
        this.T += dt;
        const game = UICtrl.Paper[eDf.Game].Event;
        const full = game.Shop ? game.Shop.Tray.every(f => f) : false;   // 빈 접시가 없으면 카드를 흐리게
        for (let i = 0; i < this.Count; i++) {
            this.Punch[i] = Math.max(0, this.Punch[i] - dt);
            const card = this.Obj("Card", i), food = this.Obj("CardFood", i);
            food.y = this.FoodY[i] + Math.sin(this.T * 2.2 + i * 1.3) * 4;                     // 둥실둥실
            const s = (this.Pressed == i ? 0.93 : 1) + Math.sin(this.Punch[i] / 0.3 * Math.PI) * 0.08;
            const cx = card.x + card.width / 2, cy = card.y + card.height / 2;
            const shade = full ? 0.82 : 1;
            for (const n of PARTS) {
                const o = this.Obj(n, i);
                ScaleAround(o, cx, cy, s);
                if (n == "Card" || n == "CardFood") { o.Color[0] = o.Color[1] = o.Color[2] = shade; }
            }
        }
    }
}

export { zGameMenuEvent };

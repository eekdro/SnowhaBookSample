// HUD : 달리는 동안 위에 보이는 거리와 별 수
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { cAttribItem, cPunchItem, eMotionAttrib } from "snowha/zUpdateItems.js";
import { eMoveType } from "snowha/zCurves.js";
import { zGame } from "../Modules/Game.js";

class zHUDEvent extends zPaperEventBase {
    Init() { this.Punches = []; }
    Open() {
        super.Open();
        const O = this.Pp.Obj;
        O[eDf.HUD_DistText].res.SetText("0 m");
        O[eDf.HUD_StarText].res.SetText("0");
        this.Last = -1;
        // 위에서 내려오는 상자들
        for (const n of ["DistBox", "DistText", "StarBox", "StarIcon", "StarText"]) {
            const oj = O[eDf["HUD_" + n]];
            zUpdateCtrl.Add(new cAttribItem(oj, eMotionAttrib.PosY, eMoveType.OutBack, 3, -100, 34));
        }
        // 안내 글 : 잠깐 보였다가 사라진다
        const hint = O[eDf.HUD_Hint];
        hint.Visible = true; hint.Color = [1, 1, 1, 1];
        zUpdateCtrl.Add(new cAttribItem(hint, eMotionAttrib.Scale, eMoveType.OutBack, 3, 0.6, 1));
        zUpdateCtrl.Add(new cAttribItem(hint, eMotionAttrib.Alpha, eMoveType.InQuad, 1.5, 1, 0, false), 2.2);
    }
    Update(dt) {
        const d = Math.floor(zGame.World.Dist);
        if (d != this.Last) { this.Last = d; this.Pp.Obj[eDf.HUD_DistText].res.SetText(d + " m"); }
        const sx = this.Pp.Obj[eDf.HUD_StarIcon].Scale;                                // 별 글자가 아이콘 펀치를 따라간다
        this.Pp.Obj[eDf.HUD_StarText].Scale = [sx[0], sx[1]];
    }
    OnStar(n) {
        const O = this.Pp.Obj;
        O[eDf.HUD_StarText].res.SetText(String(n));
        for (const p of this.Punches) { p.Finish?.(); p.Update?.(0); zUpdateCtrl.Remove(p); }   // 겹쳐 걸지 않는다
        O[eDf.HUD_StarIcon].Scale = [1, 1];
        this.Punches = [new cPunchItem(O[eDf.HUD_StarIcon], 3, eMotionAttrib.Scale, 0.45)];
        this.Punches.forEach(p => zUpdateCtrl.Add(p));
    }
}
export { zHUDEvent };

import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zPond, POINT, HOOK_X, TOP } from "../Modules/Pond.js";
import { zComm } from "../Modules/Comm.js";
const LINE = [0.95, 0.96, 1, 1], WHITE = [1, 1, 1, 1], RIGHT = [1, 1], LEFT = [-1, 1];
export class zPlayEvent extends zPaperEventBase {
    Init() { this.FishRes = UICtrl.ResImage.find(r => r.Filename == "fish.webp"); }
    O(n) { return this.Pp.Obj[eDf["Play_" + n]]; }
    Open() { super.Open(); this.Pond = new zPond(zComm.HasLine()); this.Time = 0; this.Joy = 0; this.Pops = []; this.Hold = false; this.Ready = 0; this.O("Count").res.SetText(""); zComm.StartPond(); }
    // 멈추기 : 판이 있을 때만. 이어 하면 3, 2, 1 을 센 뒤 움직인다
    Pause(why) { if (!this.Pond || this.Hold) return; this.Hold = true; UICtrl.Paper[eDf.Pause].Event.Open(why); }
    Resume() { this.Hold = false; this.Ready = 3; }
    Quit() { this.Pond = null; this.Close(); UICtrl.Paper[eDf.Title].Event.Open(); }
    Update(dt) {
        const p = this.Pond; if (!p || this.Hold) return;       // 멈춘 동안에는 아무것도 움직이지 않는다
        if (this.Ready > 0) { this.Ready -= dt; this.O("Count").res.SetText(this.Ready > 0 ? String(Math.ceil(this.Ready)) : ""); return; }
        this.Time += dt; this.Joy = Math.max(0, this.Joy - dt);
        const got = p.Got?.k, what = p.Step(Math.min(dt, 0.1));
        if (what == "hit") UICtrl.ResSound[eDf.Sound_pop]?.Play();
        if (what == "land") { zComm.Caught(got); this.Joy = 0.6; this.Pops.push({ t: 0, k: got }); UICtrl.ResSound[eDf.Sound_click]?.Play(); }
        for (const x of this.Pops) x.t += dt; this.Pops = this.Pops.filter(x => x.t < 0.8);
        this.O("Raccoon").Frame = this.Joy > 0 ? 1 : 0; this.O("Raccoon").y = 96 + Math.sin(this.Time * 2) * 4;
        this.O("Score").res.SetText(String(p.Score)); this.O("Left").res.SetText(UICtrl.Lang.Format("{0}초", Math.ceil(p.Left)));
        this.O("Help").res.SetText(this.Time < 4 ? "물고기가 가운데로 올 때 누르세요" : "");
        if (p.Over) { this.Pond = null; UICtrl.Paper[eDf.Result].Event.Open(p); }
    }
    OnRenderAfter() {
        const p = this.Pond, ox = this.Pp.DrawX ?? this.Pp.x, oy = this.Pp.DrawY ?? this.Pp.y;
        const R = (x, y, w, h, c, r = 0) => UICtrl.RenderTexture(UICtrl.RectTexture, ox + x, oy + y, w, h, c, undefined, undefined, 0, undefined, undefined, r);
        if (p) {
            if (p.State != "wait") { R(HOOK_X - 2, TOP, 4, p.Y - TOP, LINE); R(HOOK_X - 9, p.Y - 9, 18, 18, LINE, 9); }
            for (const f of p.Fish) {
                const x = f == p.Got ? HOOK_X : f.x, y = f == p.Got ? p.Y : f.y;
                UICtrl.RenderRes(this.FishRes, ox + x - f.w / 2, oy + y - f.w * 0.36, f.k, f.w, f.w * 0.72, WHITE, f.v > 0 ? RIGHT : LEFT);
            }
            for (const x of this.Pops) UICtrl.RenderNumber("+" + POINT[x.k], ox + HOOK_X + 120, oy + 250 - x.t * 90, "Num", { align: "center", valign: "middle" });
        }
        super.OnRenderAfter();
    }
    Drop() { if (!this.Hold && this.Ready <= 0) this.Pond?.Drop(); }
    OnClick(o, i) { if (i == eDf.Play_Pad) this.Drop(); if (i == eDf.Play_BtnPause) this.Pause("준비되면 이어서 하세요"); }
    OnKey(e) { if (e.type != "keyup" && !e.repeat && e.key == " ") this.Drop(); }
}

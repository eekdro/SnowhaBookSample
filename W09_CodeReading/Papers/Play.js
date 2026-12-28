import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { STAGES, STAR2_EXTRA, zGame } from "../Modules/Define.js";
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], X = 40, Y = 390, SIZE = 640, SPEED = 14;   // 1초에 14칸
const LOOK = [2, 0, 2, 1];                          // 방향별 펭귄 칸 번호 (왼쪽은 옆모습을 뒤집는다)
export class zPlayEvent extends zPaperEventBase {
    O(n) { return this.Pp.Obj[eDf["Play_" + n]]; }
    Init() { this.Res = UICtrl.ResImage.find(r => r.Filename == "tiles.webp"); }
    Open() { super.Open(); this.Load(); }
    Load() {
        const st = this.St = STAGES[zGame.N];
        this.Map = st.map.map(l => [...l]); this.S = SIZE / this.Map.length;
        this.Fish = 0; this.Move = null; this.Done = false; this.Wait = 0; zGame.Turns = 0;
        this.Map.forEach((l, y) => l.forEach((c, x) => {
            if (c == "F") this.Fish++;
            if (c == "P") { this.Px = x; this.Py = y; l[x] = "."; }
        }));
        const p = this.O("Penguin"); p.width = p.height = this.S * 1.05; p.Frame = 0; p.Scale = [1, 1];
        this.Put(this.Px, this.Py); this.Show();
    }
    Put(x, y) { const p = this.O("Penguin"); p.x = X + (x + 0.5) * this.S - p.width / 2; p.y = Y + (y + 0.42) * this.S - p.height / 2; }
    Show() { this.O("StageNo").res.SetText("스테이지 " + (zGame.N + 1)); this.O("Turns").res.SetText(zGame.Turns + "번"); }
    Block(x, y) { const c = this.Map[y]?.[x] ?? "#"; return c == "#" || (c == "H" && this.Fish > 0); }
    // d : 0 오른쪽, 1 아래, 2 왼쪽, 3 위
    Slide(d) {
        if (this.Move || this.Done) return;
        let x = this.Px, y = this.Py, n = 0, left = this.Fish;
        const stop = (x, y) => { const c = this.Map[y]?.[x] ?? "#"; return c == "#" || (c == "H" && left > 0); };
        while (!stop(x + DX[d], y + DY[d])) { x += DX[d]; y += DY[d]; n++; if (this.Map[y][x] == "F") left--; if (this.Map[y][x] == "H") break; }
        const p = this.O("Penguin"); p.Frame = LOOK[d]; p.Scale = [d == 2 ? -1 : 1, 1];
        if (!n) return;                             // 못 움직이면 횟수를 세지 않는다
        zGame.Turns++; this.Show(); UICtrl.ResSound[eDf.Sound_click]?.Play();
        this.Move = { d, n, t: 0, k: 0 };
    }
    Update(dt) {
        if (this.Wait > 0 && (this.Wait -= dt) <= 0) UICtrl.Paper[eDf.Result].Event.Open();
        const m = this.Move; if (!m) return;
        m.t = Math.min(m.n, m.t + dt * SPEED);
        while (m.k < Math.floor(m.t)) { m.k++; this.Enter(this.Px + DX[m.d] * m.k, this.Py + DY[m.d] * m.k); }
        this.Put(this.Px + DX[m.d] * m.t, this.Py + DY[m.d] * m.t);
        if (m.t == m.n) { this.Px += DX[m.d] * m.n; this.Py += DY[m.d] * m.n; this.Move = null; }
    }
    Enter(x, y) {
        const c = this.Map[y][x];
        if (c == "F") { this.Map[y][x] = "."; this.Fish--; UICtrl.ResSound[eDf.Sound_pop]?.Play(); }
        if (c == "H") {
            this.Done = true; this.Wait = 0.8; const p = this.O("Penguin"); p.Frame = 3; p.Scale = [1, 1];
            zGame.Star = zGame.Turns <= this.St.best ? 3 : zGame.Turns <= this.St.best + STAR2_EXTRA ? 2 : 1;
            zGame.Save(); UICtrl.ResSound[eDf.Sound_win]?.Play();
        }
    }
    OnRenderBefore() {
        super.OnRenderBefore();
        const s = this.S, ox = (this.Pp.DrawX ?? this.Pp.x) + X, oy = (this.Pp.DrawY ?? this.Pp.y) + Y;
        this.Map.forEach((l, y) => l.forEach((c, x) => {
            const px = Math.round(ox + x * s), py = Math.round(oy + y * s), w = Math.round(ox + (x + 1) * s) - px, h = Math.round(oy + (y + 1) * s) - py;
            UICtrl.RenderRes(this.Res, px, py, (x + y) % 2 ? 5 : 0, w, h);
            const f = c == "#" ? 1 : c == "F" ? 2 : c == "H" ? (this.Fish ? 3 : 4) : -1;
            if (f >= 0) UICtrl.RenderRes(this.Res, px, py, f, w, h);
        }));
    }
    OnDragEnd(x, y) {
        const s = UICtrl.PointerDownPos; if (!s) return;
        const dx = x - s.x, dy = y - s.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
        this.Slide(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3));
    }
    OnClick(o, i) {
        if (i == eDf.Play_BtnReset && !this.Done) this.Load();
        if (i == eDf.Play_BtnList) { this.Close(); UICtrl.Paper[eDf.Stage].Event.Open(); }
    }
}

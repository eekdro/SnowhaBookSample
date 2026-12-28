import { UICtrl, eDf, zPaperEventBase, eMouseClick } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cMoveItem, cAttribItem, cPunchItem, cSeqItem, eMotionAttrib } from "snowha/zUpdateItems.js";
import { zTune, zSound } from "../Modules/Define.js";

// 줄 상태
const eLine = { Idle: 0, Drop: 1, Reel: 2 };

// =====================================================================
// Play : 지나가는 물고기를 본다 → 걸릴 때를 노려 누른다 → 줄이 올라오는 동안 다음을 고른다
// =====================================================================
class zPlayEvent extends zPaperEventBase {
    Init() {
        const O = this.Pp.Obj;
        this.Line = O[eDf.Play_Line];
        this.Hook = O[eDf.Play_Hook];
        // 줄 시작점 · 바늘 쉬는 자리는 에디터에 놓인 위치를 그대로 쓴다
        this.LineTopY = this.Line.y;
        this.HookRestY = this.Hook.y;
        this.LineCX = this.Line.x + this.Line.width / 2;

        this.Fish = [];
        for (let i = 0; i < zTune.FishMax; i++) {
            const oj = O[eDf["Play_Fish" + i]];
            const label = O[eDf["Play_FishLabel" + i]];
            if (oj) this.Fish.push({ oj, label, Active: false, Type: null, Vx: 0 });
        }
        this.Playing = false;
        this.PopItems = [];
        this.ScorePunch = null;
    }

    Open() {
        super.Open();
        this.Time = zTune.GameTime;
        this.Score = 0;
        this.Counts = zTune.FishTypes.map(() => 0);
        this.State = eLine.Idle;
        this.HookY = this.HookRestY;
        this.Caught = null;
        this.SpawnTimer = this.RandGap();

        this.Hook.width = this.Hook.height = zTune.HookSize;
        this.Hook.x = this.LineCX - zTune.HookSize / 2;
        this.Line.width = zTune.LineWidth;
        this.Line.x = this.LineCX - zTune.LineWidth / 2;

        for (const f of this.Fish) this.Despawn(f);
        for (let i = 0; i < zTune.StartFish; i++) this.Spawn(true);

        this.SetHappy(0);
        this.Pp.Obj[eDf.Play_PopText].Visible = false;
        this.SetText(eDf.Play_ScoreText, "0");
        this.SetText(eDf.Play_TimeText, String(zTune.GameTime));
        this.ApplyLine();
        this.Playing = true;
    }

    Update(dt) {
        if (!this.Playing) return;

        // 시간
        this.Time -= dt;
        if (this.Time <= 0) { this.Time = 0; this.SetText(eDf.Play_TimeText, "0"); this.End(); return; }
        this.SetText(eDf.Play_TimeText, String(Math.ceil(this.Time)));

        // 물고기 나오기 · 헤엄
        this.SpawnTimer -= dt;
        if (this.SpawnTimer <= 0) { this.Spawn(false); this.SpawnTimer = this.RandGap(); }
        for (const f of this.Fish) {
            if (!f.Active || f === this.Caught) continue;
            f.oj.x += f.Vx * dt;
            if ((f.Vx > 0 && f.oj.x > UICtrl.ScreenWidth + 20) || (f.Vx < 0 && f.oj.x + f.oj.width < -20)) this.Despawn(f);
        }

        // 줄
        if (this.State == eLine.Drop) {
            this.HookY += zTune.DropSpeed * dt;
            const hit = this.FindHit();
            if (hit) {
                this.Caught = hit;
                this.State = eLine.Reel;
                this.Punch(this.Hook, eMotionAttrib.Scale, 0.5);
            }
            else if (this.HookY >= zTune.LineBottom) { this.HookY = zTune.LineBottom; this.State = eLine.Reel; }
        }
        else if (this.State == eLine.Reel) {
            this.HookY -= (this.Caught ? zTune.ReelSpeedLoaded : zTune.ReelSpeed) * dt;
            if (this.HookY <= this.HookRestY) {
                this.HookY = this.HookRestY;
                this.State = eLine.Idle;
                if (this.Caught) this.Land(this.Caught);
            }
        }
        this.ApplyLine();

        // 매단 물고기는 바늘 아래에 붙어 올라온다
        if (this.Caught) {
            const o = this.Caught.oj;
            o.x = this.LineCX - o.width / 2;
            o.y = this.HookY + zTune.HookSize * 0.5;
        }
        for (const f of this.Fish) if (f.Active) { f.label.x = f.oj.x; f.label.y = f.oj.y; }

        this.Pp.Obj[eDf.Play_HintText].Color[3] = this.State == eLine.Idle ? 1 : 0.3;

        // 너구리 기뻐함 → 시간이 지나면 다시 물속을 봄
        if (this.HappyLeft > 0) { this.HappyLeft -= dt; if (this.HappyLeft <= 0) this.SetHappy(0); }
    }

    // 너구리 그림 칸 : 0 물속을 봄, 1 기뻐함 (sec 동안)
    SetHappy(sec) {
        this.HappyLeft = sec;
        const r = this.Pp.Obj[eDf.Play_Raccoon];
        if (r) r.Frame = sec > 0 ? 1 : 0;
    }

    OnClick(oj, index, button) {
        if (index == eDf.Play_TapArea) this.Press();
    }
    OnKey(e) {
        if (e.type !== "keydown" || e.repeat) return;
        if (e.code == "Space" || e.code == "Enter" || e.code == "ArrowDown") this.Press();
    }

    // 누르기 : 줄이 쉬고 있을 때만 내려간다 (올라오는 동안은 다음 물고기를 고른다)
    Press() {
        if (!this.Playing || this.State != eLine.Idle) return;
        this.State = eLine.Drop;
        zSound.Play("Drop", UICtrl, eDf);
    }

    FindHit() {
        const s = zTune.HookSize, hx = this.LineCX - s / 2, hy = this.HookY;
        for (const f of this.Fish) {
            if (!f.Active) continue;
            const o = f.oj;
            if (hx < o.x + o.width && hx + s > o.x && hy < o.y + o.height && hy + s > o.y) return f;
        }
        return null;
    }

    // 물고기가 배까지 올라옴 → 점수
    Land(f) {
        const t = f.Type;
        this.Score += t.Score;
        this.Counts[zTune.FishTypes.indexOf(t)]++;
        this.SetText(eDf.Play_ScoreText, String(this.Score));
        this.Punch(this.Pp.Obj[eDf.Play_ScoreText], eMotionAttrib.Scale, 0.4);
        this.Punch(this.Pp.Obj[eDf.Play_Raccoon], eMotionAttrib.Scale, 0.25);
        this.SetHappy(zTune.HappyTime);
        this.ShowPop("+" + t.Score);
        zSound.Play("Catch", UICtrl, eDf);
        this.Caught = null;
        this.Despawn(f);
    }

    End() {
        this.Playing = false;
        if (this.Caught) this.Caught = null;   // 끝날 때 올라오던 물고기는 점수에 넣지 않는다
        zSound.Play("End", UICtrl, eDf);
        UICtrl.Paper[eDf.Result].Event.Show(this.Score, this.Counts);
    }

    // ---------- 물고기 ----------
    Spawn(anywhere) {
        const f = this.Fish.find(v => !v.Active);
        if (!f) return;
        const t = this.PickType();
        const o = f.oj;
        const dir = Math.random() < 0.5 ? 1 : -1;
        o.width = t.W; o.height = t.H;
        o.y = this.Rand(Math.max(t.MinY, zTune.WaterTop), t.MaxY - t.H);
        o.x = anywhere ? this.Rand(0, UICtrl.ScreenWidth - t.W) : (dir > 0 ? -t.W : UICtrl.ScreenWidth);
        o.Frame = t.Frame + (dir < 0 ? 3 : 0);   // 아랫줄 = 왼쪽을 보는 칸
        o.Color = [1, 1, 1, 1];
        o.Visible = true;
        f.label.width = t.W; f.label.height = t.H;
        f.label.res.SetText(String(t.Score), t.W, t.H);
        f.label.x = o.x; f.label.y = o.y;
        f.label.Visible = true;
        f.Type = t; f.Vx = dir * this.Rand(t.Speed[0], t.Speed[1]); f.Active = true;
    }
    Despawn(f) {
        f.Active = false;
        f.oj.Visible = false;
        f.label.Visible = false;
    }
    PickType() {
        const types = zTune.FishTypes;
        let r = Math.random() * types.reduce((a, t) => a + t.Weight, 0);
        for (const t of types) { r -= t.Weight; if (r < 0) return t; }
        return types[0];
    }

    // ---------- 보조 ----------
    ApplyLine() {
        this.Hook.y = this.HookY;
        this.Line.height = Math.max(1, this.HookY - this.LineTopY + 2);
    }
    SetText(idx, s) { this.Pp.Obj[idx]?.res.SetText(s); }
    Rand(a, b) { return a + Math.random() * (b - a); }
    RandGap() { return this.Rand(zTune.SpawnGap[0], zTune.SpawnGap[1]); }

    Punch(oj, attr, amount) {
        if (!oj) return;
        const prev = oj._punch;
        if (prev) { prev.Finish?.(); prev.Update?.(0); zUpdateCtrl.Remove(prev); }
        oj.Scale = [1, 1];
        oj._punch = new cPunchItem(oj, 3, attr, amount);
        zUpdateCtrl.Add(oj._punch, 0, null, null, null, () => { oj._punch = null; });
    }
    ShowPop(text) {
        const p = this.Pp.Obj[eDf.Play_PopText];
        for (const it of this.PopItems) zUpdateCtrl.Remove(it);
        p.res.SetText(text);
        p.Color = [1, 1, 1, 1];
        const x = this.LineCX - p.width / 2, y = 200;
        const move = new cMoveItem(p, eMoveType.OutQuad, 1.4, [x, y], [x, y - 90]);
        const fade = new cSeqItem([0.35, new cAttribItem(p, eMotionAttrib.Alpha, eMoveType.linear, 2.5, 1, 0, false)]);
        this.PopItems = [move, fade];
        zUpdateCtrl.Add(move);
        zUpdateCtrl.Add(fade);
    }
}
export { zPlayEvent };

// 게임 위 효과 · HUD (자식 Paper, Parent = Game) : 폭발 그림, 떠오르는 점수, 점수 글자, 하트
//   Game 의 총알보다 위에 그려진다. 파티클도 이 Paper 에서 재생한다.
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { cAttribItem, cPunchItem, cParallelItem, eMotionAttrib } from "snowha/zUpdateItems.js";
import { eMoveType } from "snowha/zCurves.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zRule } from "../Modules/Define.js";

const FRAME_BOOM = 2;   // items.webp 칸 : 폭발

class zGameFxEvent extends zPaperEventBase {
    Init() {
        this.ItemRes = UICtrl.ResImage.find(r => r.Filename == "items.webp");
        this.Booms = [];    // { used, x, y, size, t, dur, rot, tint, scale }
        this.Floats = [];   // { used, x, y, t, text, big }
        this.HeartItems = [];
        this.ScoreItem = null;
    }

    Close() {
        super.Close();
        zParticleCtrl.StopPaper(eDf.GameFx);
    }

    // 새 판 : 점수 0, 하트 다시 채우기
    Reset() {
        for (const b of this.Booms) b.used = false;
        for (const f of this.Floats) f.used = false;
        zParticleCtrl.StopPaper(eDf.GameFx);
        for (const it of this.HeartItems) zUpdateCtrl.Remove(it);
        this.HeartItems = [];
        for (let i = 0; i < zRule.HEARTS && i < 3; i++) {
            const h = this.Pp.Obj[eDf.GameFx_Heart0 + i];
            if (!h) continue;
            h.Visible = true; h.Color = [1, 1, 1, 1]; h.Scale = [1, 1]; h.Rotation = 0;
        }
        this.SetScore(0, false);
    }

    SetScore(score, punch) {
        const oj = this.Pp.Obj[eDf.GameFx_Score];
        if (!oj) return;
        oj.res.SetText(String(score));
        if (!punch) { oj.Scale = [1, 1]; return; }
        if (this.ScoreItem) { this.ScoreItem.Finish?.(); this.ScoreItem.Update?.(0); zUpdateCtrl.Remove(this.ScoreItem); }
        oj.ScaleOffset = [0.08, 0.5];
        this.ScoreItem = new cPunchItem(oj, 5, eMotionAttrib.Scale, 0.25);
        zUpdateCtrl.Add(this.ScoreItem, 0, null, null, null, () => { this.ScoreItem = null; });
    }

    // 하트 하나 잃기 : 남은 수(hearts) 다음 칸이 커지며 사라진다
    LoseHeart(hearts) {
        const h = this.Pp.Obj[eDf.GameFx_Heart0 + hearts];
        if (!h) return;
        zParticleCtrl.Play("Hurt", eDf.GameFx, h.x + h.width / 2, h.y + h.height / 2);
        const item = new cParallelItem([
            new cAttribItem(h, eMotionAttrib.Scale, eMoveType.OutBack, 3, 1, 1.7, false),
            new cAttribItem(h, eMotionAttrib.Alpha, eMoveType.InQuad, 3, 1, 0, false),
            new cAttribItem(h, eMotionAttrib.Rotation, eMoveType.OutQuad, 3, 0, 0.6, false),
        ]);
        this.HeartItems.push(item);
        zUpdateCtrl.Add(item);
        // 남은 하트는 쿵 하고 튄다
        for (let i = 0; i < hearts; i++) {
            const o = this.Pp.Obj[eDf.GameFx_Heart0 + i];
            if (!o) continue;
            const p = new cPunchItem(o, 4, eMotionAttrib.Scale, 0.3);
            this.HeartItems.push(p);
            zUpdateCtrl.Add(p, 0, null, null, null, null, 1, true);
        }
    }

    // 폭발 : 별 모양이 커지며 돌고 사라진다 + 파티클
    Explode(x, y, size, big) {
        let b = this.Booms.find(b => !b.used);
        if (!b) { b = { tint: [1, 1, 1, 1], scale: [1, 1] }; this.Booms.push(b); }
        Object.assign(b, { used: true, x, y, size, t: 0, dur: big ? 0.5 : 0.35, rot: Math.random() * Math.PI });
        zParticleCtrl.Play(big ? "BigBoom" : "Boom", eDf.GameFx, x, y);
    }

    FloatScore(x, y, add, big) {
        let f = this.Floats.find(f => !f.used);
        if (!f) { f = { tint: [1, 1, 1, 1] }; this.Floats.push(f); }
        Object.assign(f, { used: true, x, y, t: 0, text: "+" + add, big });
        zParticleCtrl.Play("Score", eDf.GameFx, x, y);
    }

    Update(DeltaTime) {
        for (const b of this.Booms) if (b.used) {
            b.t += DeltaTime;
            if (b.t >= b.dur) b.used = false;
        }
        for (const f of this.Floats) if (f.used) {
            f.t += DeltaTime;
            f.y -= 90 * DeltaTime;
            if (f.t >= 0.8) f.used = false;
        }
    }

    OnRenderAfter() {
        const ox = this.Pp.DrawX ?? this.Pp.x, oy = this.Pp.DrawY ?? this.Pp.y;
        for (const b of this.Booms) if (b.used) {
            const p = b.t / b.dur;
            const s = 0.35 + 0.9 * (1 - Math.pow(1 - Math.min(1, p * 1.6), 3));    // 빨리 커지고
            b.tint[3] = p < 0.5 ? 1 : 1 - (p - 0.5) / 0.5;                          // 뒤 절반 동안 사라짐
            b.scale[0] = s; b.scale[1] = s;
            UICtrl.RenderRes(this.ItemRes, ox + b.x - b.size / 2, oy + b.y - b.size / 2, FRAME_BOOM, b.size, b.size, b.tint, b.scale, b.rot + p * 1.5);
        }
        for (const f of this.Floats) if (f.used) {
            const p = f.t / 0.8;
            f.tint[3] = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
            const pop = p < 0.15 ? 0.6 + p / 0.15 * 0.6 : 1.2 - Math.min(0.2, (p - 0.15) * 0.6);
            UICtrl.RenderNumber(f.text, ox + f.x, oy + f.y, "Float", { align: "center", valign: "middle", tint: f.tint, scale: pop * (f.big ? 1.4 : 1) });
        }
        super.OnRenderAfter();
    }
}
export { zGameFxEvent };

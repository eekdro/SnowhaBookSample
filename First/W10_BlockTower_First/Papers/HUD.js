// 게임 중 화면 : 층 수, 딱 맞음 표시, 멈춤 버튼
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, eMotionAttrib, zUpdateUtil, cSeqItem, cPunchItem } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { PlaySound } from "../Modules/Define.js";

class zHUDEvent extends zPaperEventBase {
    Init() {
        this.PerfectAnim = null;
        this.ScoreAnim = null;
        this.PauseLoop = null;
    }

    Open() {
        super.Open();
        this.ResetScore();
        const o = this.Pp.Obj;
        o[eDf.HUD_BtnPause].Scale = [1, 1];
        // 멈춤 버튼 살짝 흔들흔들
        if (this.PauseLoop) zUpdateCtrl.Remove(this.PauseLoop);
        this.PauseLoop = new cSeqItem([
            3,
            new cPunchItem(o[eDf.HUD_BtnPause], 1.5, eMotionAttrib.Rotation, 0.12),
        ]);
        zUpdateCtrl.Add(this.PauseLoop, 0, null, null, null, null, 1e9);
    }

    Close() {
        if (this.PauseLoop) { zUpdateCtrl.Remove(this.PauseLoop); this.PauseLoop = null; }
        this.Pp.Obj[eDf.HUD_BtnPause].Rotation = 0;
        this.StopPerfect();
        zParticleCtrl.StopPaper(eDf.HUD);
        super.Close();
    }

    // 점수 0 으로 (다시 하기)
    ResetScore() {
        const o = this.Pp.Obj;
        o[eDf.HUD_Score].res.SetText("0");
        o[eDf.HUD_Score].Scale = [1, 1];
        this.StopPerfect();
        o[eDf.HUD_PerfectText].Visible = false;
    }

    StopPerfect() {
        if (this.PerfectAnim) { zUpdateCtrl.Remove(this.PerfectAnim); this.PerfectAnim = null; }
    }

    // World3D 가 블록을 놓을 때마다 부른다
    OnPlaced(score, perfect, combo) {
        const o = this.Pp.Obj, s = o[eDf.HUD_Score];
        s.res.SetText(String(score));
        if (this.ScoreAnim) { zUpdateCtrl.Remove(this.ScoreAnim); }
        s.Scale = [1, 1];
        this.ScoreAnim = new cPunchItem(s, 2.5, eMotionAttrib.Scale, perfect ? 0.35 : 0.18);
        zUpdateCtrl.Add(this.ScoreAnim);

        if (perfect) {
            const t = o[eDf.HUD_PerfectText];
            t.res.SetText(combo > 1 ? `PERFECT x${combo}` : "PERFECT!");
            this.StopPerfect();
            t.Color = [1, 1, 1, 1];
            this.PerfectAnim = new cSeqItem([
                new cAttribItem(t, eMotionAttrib.Scale, eMoveType.OutBack, 5, 0.4, 1),
                0.45,
                new cAttribItem(t, eMotionAttrib.Alpha, eMoveType.InQuad, 3, 1, 0, false),
            ]);
            zUpdateCtrl.Add(this.PerfectAnim);
        }
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.HUD_BtnPause && pressed) oj.Scale = [0.9, 0.9];
    }

    OnClick(oj, index, button) {
        if (index != eDf.HUD_BtnPause) return;
        PlaySound("Click");
        zUpdateUtil.BubbleEffect(oj);
        zParticleCtrl.Play("Tap", eDf.HUD, oj.x + oj.width / 2, oj.y + oj.height / 2);
        UICtrl.Paper[eDf.World3D].Event.Pause();
    }
}
export { zHUDEvent };

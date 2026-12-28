// 결과 팝업 : 점수, 최고 콤보, 최고 기록, 다시 하기 / 처음으로
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, eMotionAttrib, cSeqItem, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zGame, PlaySound, PressButton, zLoopSet } from "../Modules/Define.js";

class zResultEvent extends zPaperEventBase {
    Init() {
        this.Loops = new zLoopSet();
    }

    O(name) { return this.Pp.Obj[eDf["Result_" + name]]; }

    Open() {
        super.Open();
        PlaySound("Win");

        // 숫자는 0 에서 카운트업
        const count = (name, value, delay) => {
            const oj = this.O(name);
            if (!oj) return;
            oj.res.SetText("0");
            if (value > 0) this.Loops.AddOnce(new cAttribItem(oj, eMotionAttrib.TextCount, eMoveType.OutCubic, 1.2, 0, value), delay);
        };
        count("ScoreValue", zGame.Score, 0.35);
        count("ComboValue", zGame.MaxCombo, 0.55);
        this.O("BestValue")?.res.SetText(String(zGame.Best));

        // 별 세 개가 차례로 톡톡 + 반짝임 반복
        ["Star0", "Star1", "Star2"].forEach((n, i) => {
            const oj = this.O(n);
            if (!oj) return;
            oj.Rotation = 0;
            this.Loops.AddOnce(new cAttribItem(oj, eMotionAttrib.Scale, eMoveType.OutBack, 3, 0, 1), 0.3 + i * 0.15);
            this.Loops.Add(new cSeqItem([
                new cAttribItem(oj, eMotionAttrib.Rotation, eMoveType.InOutSine, 1.2, -0.15, 0.15),
                new cAttribItem(oj, eMotionAttrib.Rotation, eMoveType.InOutSine, 1.2, 0.15, -0.15),
            ]), 0.8 + i * 0.2);
        });

        // 신기록
        const rec = this.O("NewRecord");
        if (rec) {
            rec.Visible = false;
            if (zGame.NewRecord) {
                rec.Scale = [1, 1];
                this.Loops.AddOnce(new cAttribItem(rec, eMotionAttrib.Scale, eMoveType.OutElastic, 1.2, 0, 1), 1.2);
                this.Loops.Add(new cSeqItem([
                    new cAttribItem(rec, eMotionAttrib.Scale, eMoveType.InOutSine, 2, 1, 1.12),
                    new cAttribItem(rec, eMotionAttrib.Scale, eMoveType.InOutSine, 2, 1.12, 1),
                ]), 2.1);
                zUpdateUtil.OnceTimer(1.2, () => {
                    if (!this.Pp.Visible) return;
                    PlaySound("Star");
                    zParticleCtrl.Play("GoldBurst", eDf.Result, 360, rec.y + rec.height / 2);
                });
            }
        }

        // 축하 종이 꽃가루
        zUpdateUtil.OnceTimer(0.3, () => { if (this.Pp.Visible) zParticleCtrl.Play("Confetti", eDf.Result, 360, 330); });

        // 다시 하기 버튼 숨쉬기 (배경과 글자를 함께)
        for (const n of ["BtnRetry", "BtnRetryText"]) {
            const oj = this.O(n);
            if (oj) this.Loops.Add(new cSeqItem([
                new cAttribItem(oj, eMotionAttrib.Scale, eMoveType.InOutSine, 1.5, 1, 1.05),
                new cAttribItem(oj, eMotionAttrib.Scale, eMoveType.InOutSine, 1.5, 1.05, 1),
            ]), 1);
        }
    }

    Close() {
        this.Loops.Clear();
        for (const n of ["Star0", "Star1", "Star2", "NewRecord", "BtnRetry", "BtnRetryText"]) {
            const oj = this.O(n);
            if (oj) { oj.Scale = [1, 1]; oj.Rotation = 0; }
        }
        zParticleCtrl.StopPaper(eDf.Result);
        super.Close();
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.Result_BtnRetry) PressButton([oj, this.O("BtnRetryText")], pressed);
        else if (index == eDf.Result_BtnHome) PressButton([oj, this.O("BtnHomeText")], pressed);
    }

    OnClick(oj, index, button) {
        if (index == eDf.Result_BtnRetry) {
            PlaySound("Click");
            this.Close();
            UICtrl.Paper[eDf.Play].Event.Open();
        } else if (index == eDf.Result_BtnHome) {
            PlaySound("Click");
            this.Close();
            UICtrl.Paper[eDf.Play].Event.Close();
            UICtrl.Paper[eDf.Title].Event.Open();
        }
    }
}

export { zResultEvent };

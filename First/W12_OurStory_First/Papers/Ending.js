// 결말 팝업 : 결말 번호 · 제목 · 한 줄 요약 · 마음 점수. win 소리와 꽃가루. [처음부터] → 타이틀
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, cPunchItem, cValueItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zStory, zSound, zRule, zFx, ScaleGroup } from "../Modules/Define.js";

class zEndingEvent extends zPaperEventBase {
    Init() {
        const O = this.Pp.Obj;
        this.Btn = O[eDf.Ending_RetryBtn];
        this.BtnText = O[eDf.Ending_RetryText];
        this.Time = 0;
        this.Leaving = false;
    }

    Show(ending, index, score) {
        const O = this.Pp.Obj;
        const scoreName = zStory.Data.scoreName ?? "점수";
        O[eDf.Ending_TagText].res.SetText(`결말 ${index + 1}`);
        O[eDf.Ending_TitleText].res.SetText(ending.title);
        O[eDf.Ending_DescText].res.SetText(ending.summary ?? "");
        const scoreText = O[eDf.Ending_ScoreText];
        scoreText.res.SetText(`${scoreName} 0`);
        this.Leaving = false;
        this.Time = 0;
        this.Open();

        zSound.Play("Win");

        // 제목 툭, 점수는 세어 올라간다
        const title = O[eDf.Ending_TitleText];
        title.Scale = [0, 0];
        zUpdateCtrl.Add(new cAttribItem(title, eMotionAttrib.Scale, eMoveType.OutBack, 2.5, 0, 1), 0.35);
        zUpdateCtrl.Add(new cValueItem(eMoveType.OutQuad, 1.2, 0, Math.max(0, score), v => scoreText.res.SetText(`${scoreName} ${Math.round(v)}`)), 0.6,
            null, null, null, () => zUpdateCtrl.Add(new cPunchItem(scoreText, 2.5, eMotionAttrib.Scale, 0.3)));

        // 꽃가루 두 번
        zParticleCtrl.Play("Confetti", eDf.Ending, 200, 360);
        zParticleCtrl.Play("Confetti", eDf.Ending, 520, 360);
        zFx.After(0.9, () => { if (this.Pp.Visible) zParticleCtrl.Play("Confetti", eDf.Ending, 360, 300); });
    }

    Update(DeltaTime) {
        this.Time += DeltaTime;
        // 리본이 살랑, 버튼은 두근
        const O = this.Pp.Obj;
        const r = Math.sin(this.Time * 2.4) * 0.04;
        O[eDf.Ending_Ribbon].Rotation = O[eDf.Ending_TagText].Rotation = r;
        if (!this.Leaving && UICtrl.PressedObj !== this.Btn)
            ScaleGroup(this.Btn, [this.BtnText], 1 + Math.sin(this.Time * 4) * 0.03);
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.Ending_RetryBtn && !this.Leaving) ScaleGroup(this.Btn, [this.BtnText], pressed ? 0.92 : 1);
    }

    OnClick(oj, index, button) {
        if (index != eDf.Ending_RetryBtn || this.Leaving) return;
        this.Leaving = true;
        zSound.Play("Click", zRule.ClickVolume);
        zFx.After(0.2, () => {
            zParticleCtrl.StopPaper(eDf.Ending);
            UICtrl.AllPaperVisibleFalse();
            UICtrl.Paper[eDf.Title].Event.Open();
        });
    }
}
export { zEndingEvent };

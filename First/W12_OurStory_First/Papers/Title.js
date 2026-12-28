// 타이틀 화면 : 제목, 두 사람, [이야기 시작]
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, cMoveItem, cPunchItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zRule, zSound, zFx, ScaleGroup } from "../Modules/Define.js";

class zTitleEvent extends zPaperEventBase {
    Init() {
        const O = this.Pp.Obj;
        this.Btn = O[eDf.Title_StartBtn];
        this.BtnText = O[eDf.Title_StartText];
        this.Chars = [O[eDf.Title_Yuri], O[eDf.Title_Doyun]];
        this.CharY = this.Chars.map(c => c.y);
        this.TitleY = O[eDf.Title_TitleText].y;
        this.Time = 0;
        this.Starting = false;
    }

    Open() {
        super.Open();
        const O = this.Pp.Obj;
        this.Time = 0;
        this.Starting = false;
        zSound.Bgm();   // 오디오는 첫 터치 때 켜진다

        // 제목이 위에서 떨어지고, 부제는 살짝 늦게 나타난다
        const title = O[eDf.Title_TitleText], sub = O[eDf.Title_SubText];
        zUpdateCtrl.Add(new cAttribItem(title, eMotionAttrib.PosY, eMoveType.OutBounce, 1.2, this.TitleY - 300, this.TitleY));
        sub.Color = [1, 1, 1, 0];
        zUpdateCtrl.Add(new cAttribItem(sub, eMotionAttrib.Alpha, eMoveType.linear, 2, 0, 1), 0.6);

        // 두 사람이 아래에서 올라온다
        this.Chars.forEach((c, i) => {
            c.ScaleOffset = [0.5, 1];
            zUpdateCtrl.Add(new cMoveItem(c, eMoveType.OutBack, 1.8, [c.x, this.CharY[i] + 500], [c.x, this.CharY[i]]), 0.15 + i * 0.15);
        });
        this.Entering = 1.2;

        // 버튼 등장
        this.Btn.Scale = [0, 0]; this.BtnText.Scale = [0, 0];
        zUpdateCtrl.Add(new cAttribItem(this.Btn, eMotionAttrib.Scale, eMoveType.OutBack, 2.5, 0, 1), 0.8, null, null,
            it => ScaleGroup(this.Btn, [this.BtnText], this.Btn.Scale[0]));

        zFx.Loop("Sparkle", eDf.Title, 360, 640, zRule.SparkleEvery, () => this.Pp.Visible && !this.Starting);
    }

    Update(DeltaTime) {
        this.Time += DeltaTime;
        if (this.Entering > 0) { this.Entering -= DeltaTime; return; }
        // 숨쉬기 : 두 사람이 번갈아 살짝 들썩이고, 버튼은 두근거린다
        this.Chars.forEach((c, i) => {
            c.y = this.CharY[i] + Math.sin(this.Time * 2.2 + i * 1.7) * 5;
            const s = 1 + Math.sin(this.Time * 2.2 + i * 1.7 + 0.5) * 0.008;
            c.Scale = [s, s];
        });
        if (!this.Starting && UICtrl.PressedObj !== this.Btn)
            ScaleGroup(this.Btn, [this.BtnText], 1 + Math.sin(this.Time * 4) * 0.035);
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.Title_StartBtn && !this.Starting) ScaleGroup(this.Btn, [this.BtnText], pressed ? 0.92 : 1);
    }

    OnClick(oj, index, button) {
        if (index != eDf.Title_StartBtn || this.Starting) return;
        this.Starting = true;
        zSound.Play("Click", zRule.ClickVolume);
        zUpdateCtrl.Add(new cPunchItem(this.Btn, 3, eMotionAttrib.Scale, 0.25), 0, null, null,
            () => ScaleGroup(this.Btn, [this.BtnText], this.Btn.Scale[0]));
        zFx.After(0.35, () => {
            this.Close();
            UICtrl.Paper[eDf.Talk].Event.Open();
        });
    }
}
export { zTitleEvent };

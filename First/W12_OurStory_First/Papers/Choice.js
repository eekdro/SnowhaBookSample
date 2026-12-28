// 보기 팝업 : 질문 + 버튼(최대 3개). 고르면 pop 소리와 파티클, 잠시 뒤 닫고 onPick(보기)
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, cColorItem, cPunchItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zSound, zFx, ScaleGroup } from "../Modules/Define.js";

const MAX = 3;
const BTN_COLOR = [1, 0.98, 0.94, 1];
const PICK_COLOR = [1, 0.84, 0.92, 1];

class zChoiceEvent extends zPaperEventBase {
    Init() {
        const O = this.Pp.Obj;
        this.Btn = [], this.Label = [], this.BaseX = [];
        for (let n = 0; n < MAX; n++) {
            this.Btn.push(O[eDf["Choice_Btn" + n]]);
            this.Label.push(O[eDf["Choice_Label" + n]]);
            this.BaseX.push(this.Btn[n].x);
        }
        this.Time = 0;
        this.Options = [];
        this.Picked = -1;
    }

    // choice = Story.json 의 { question, options:[{ text, score, next }] }
    Show(choice, onPick) {
        const O = this.Pp.Obj;
        this.Options = choice.options.slice(0, MAX);
        this.OnPickCb = onPick;
        this.Picked = -1;
        O[eDf.Choice_QText].res.SetText(choice.question ?? "");
        for (let n = 0; n < MAX; n++) {
            const on = n < this.Options.length;
            const b = this.Btn[n], l = this.Label[n];
            b.Visible = l.Visible = on;
            b.Color = [...BTN_COLOR];
            ScaleGroup(b, [l], 1);
            if (!on) continue;
            l.res.SetText(this.Options[n].text);
            // 버튼이 오른쪽에서 차례로 미끄러져 들어온다 (글자도 함께)
            b.x = l.x = this.BaseX[n] + 600;
            zUpdateCtrl.Add(new cAttribItem(b, eMotionAttrib.PosX, eMoveType.OutBack, 2.6, this.BaseX[n] + 600, this.BaseX[n]), 0.15 + n * 0.1,
                null, null, it => { l.x = b.x; }, () => { l.x = b.x; });
        }
        this.Open();
    }

    Update(DeltaTime) {
        this.Time += DeltaTime;
        // 질문 말풍선이 살짝 떠다닌다
        const q = this.Pp.Obj[eDf.Choice_QBg], qt = this.Pp.Obj[eDf.Choice_QText];
        q.y = qt.y = 380 + Math.sin(this.Time * 2.5) * 5;
    }

    OnPress(oj, index, pressed) {
        const n = this.Btn.indexOf(oj);
        if (n < 0 || this.Picked >= 0) return;
        ScaleGroup(this.Btn[n], [this.Label[n]], pressed ? 0.94 : 1);
    }

    OnClick(oj, index, button) {
        const n = this.Btn.indexOf(oj);
        if (n < 0 || n >= this.Options.length || this.Picked >= 0) return;
        this.Picked = n;
        const b = this.Btn[n], l = this.Label[n];
        zSound.Play("Pop");
        zParticleCtrl.Play("HeartBurst", null, b.x + b.width / 2, b.y + b.height / 2);   // 팝업이 닫혀도 남도록 화면 맨 위에
        zUpdateCtrl.Add(new cColorItem(b, eMoveType.OutQuad, 5, [...BTN_COLOR], [...PICK_COLOR]));
        zUpdateCtrl.Add(new cPunchItem(b, 2.5, eMotionAttrib.Scale, 0.18), 0, null, null,
            () => ScaleGroup(b, [l], b.Scale[0]), () => ScaleGroup(b, [l], 1));
        // 고르지 않은 보기는 흐려진다
        for (let k = 0; k < this.Options.length; k++) if (k != n) {
            zUpdateCtrl.Add(new cAttribItem(this.Btn[k], eMotionAttrib.Alpha, eMoveType.linear, 4, 1, 0.35));
            zUpdateCtrl.Add(new cAttribItem(this.Label[k], eMotionAttrib.Alpha, eMoveType.linear, 4, 1, 0.35));
        }
        const option = this.Options[n];
        zFx.After(0.55, () => {
            this.Close();
            for (let k = 0; k < MAX; k++) this.Label[k].Color = [1, 1, 1, 1];
            this.OnPickCb?.(option);
        });
    }
}
export { zChoiceEvent };

// 타이틀 화면 : 제목, 들썩이는 두더지, 최고 기록, 시작 버튼
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, eMotionAttrib, cSeqItem, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zGame, PlaySound, PressButton, zLoopSet } from "../Modules/Define.js";

const ANIM_OBJS = ["TitleText", "SubText", "MoleL", "MoleR", "Hammer", "BtnStart", "BtnStartText", "BestStar"];

class zTitleEvent extends zPaperEventBase {
    Init() {
        this.Loops = new zLoopSet();
        // 반복 모션을 지운 뒤 원래 자리로 돌리기 위해 처음 값을 저장
        this.Saved = ANIM_OBJS.map(n => this.O(n)).filter(Boolean).map(oj => ({ oj, x: oj.x, y: oj.y, r: oj.Rotation }));
        const hammer = this.O("Hammer");
        if (hammer) hammer.RotationOffset = [0.2, 0.92];   // 손잡이 끝을 축으로 흔든다
    }

    O(name) { return this.Pp.Obj[eDf["Title_" + name]]; }

    Open() {
        super.Open();
        this.Restore();
        this.O("BestText")?.res.SetText("최고 기록 " + zGame.Best);
        PlaySound("BGM", true, 0.45);
        this.StartLoops();
    }

    Close() {
        this.Loops.Clear();
        this.Restore();
        zParticleCtrl.StopPaper(eDf.Title);
        super.Close();
    }

    Restore() {
        for (const s of this.Saved) { s.oj.x = s.x; s.oj.y = s.y; s.oj.Rotation = s.r; s.oj.Scale = [1, 1]; }
    }

    StartLoops() {
        const L = this.Loops;
        // 제목 : 위에서 떨어져 통통 + 천천히 떠다니기
        const title = this.O("TitleText");
        if (title) {
            const y = title.y;
            L.AddOnce(new cAttribItem(title, eMotionAttrib.PosY, eMoveType.OutBounce, 1.4, y - 260, y));
            L.Add(new cSeqItem([
                new cAttribItem(title, eMotionAttrib.PosY, eMoveType.InOutSine, 0.7, y, y - 14),
                new cAttribItem(title, eMotionAttrib.PosY, eMoveType.InOutSine, 0.7, y - 14, y),
            ]), 0.8);
        }
        const sub = this.O("SubText");
        if (sub) zUpdateUtil.AlphaScaleEffect(sub, true, 1.4, null, 2, 0.5, eMoveType.OutBack);

        // 두더지 : 구멍에서 쏙쏙 (구멍 그림 뒤에 있어 아랫부분이 가려진다)
        const bob = (oj, delay, up) => {
            if (!oj) return;
            const y = oj.y;
            L.Add(new cSeqItem([
                new cAttribItem(oj, eMotionAttrib.PosY, eMoveType.OutBack, 4, y, y - up),
                0.6,
                new cAttribItem(oj, eMotionAttrib.PosY, eMoveType.InQuad, 5, y - up, y),
                0.5,
            ]), delay);
        };
        bob(this.O("MoleL"), 0.2, 40);
        bob(this.O("MoleR"), 0.9, 40);

        // 망치 : 까딱까딱
        const hammer = this.O("Hammer");
        if (hammer) L.Add(new cSeqItem([
            new cAttribItem(hammer, eMotionAttrib.Rotation, eMoveType.InOutSine, 1.6, -0.25, 0.2),
            new cAttribItem(hammer, eMotionAttrib.Rotation, eMoveType.InOutSine, 1.6, 0.2, -0.25),
        ]));

        // 시작 버튼 : 숨쉬기 (배경과 글자를 함께)
        for (const n of ["BtnStart", "BtnStartText"]) {
            const oj = this.O(n);
            if (oj) L.Add(new cSeqItem([
                new cAttribItem(oj, eMotionAttrib.Scale, eMoveType.InOutSine, 1.5, 1, 1.06),
                new cAttribItem(oj, eMotionAttrib.Scale, eMoveType.InOutSine, 1.5, 1.06, 1),
            ]));
        }
        // 최고 기록 별 : 반짝 회전
        const star = this.O("BestStar");
        if (star) L.Add(new cSeqItem([
            new cAttribItem(star, eMotionAttrib.Rotation, eMoveType.InOutBack, 1.2, 0, Math.PI * 2),
            1.5,
        ]));
        // 하늘에 반짝이
        L.Add(new cSeqItem([() => { zParticleCtrl.Play("Sparkle", eDf.Title, 360, 220); }, 0.7]));
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.Title_BtnStart) PressButton([oj, this.O("BtnStartText")], pressed);
    }

    OnClick(oj, index, button) {
        if (index == eDf.Title_BtnStart) {
            PlaySound("Click");
            zParticleCtrl.Play("StarBurst", eDf.Title, oj.x + oj.width / 2, oj.y + oj.height / 2);
            this.Close();
            UICtrl.Paper[eDf.Play].Event.Open();
        }
    }
}

export { zTitleEvent };

// 타이틀 화면 : 제목 + 시작 버튼. 뒤에서는 3D 섬이 천천히 돈다.
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, eMotionAttrib, zUpdateUtil, cSeqItem } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { PlaySound, SyncLabel } from "../Modules/Define.js";

class zTitleEvent extends zPaperEventBase {
    Init() {
        const o = this.Pp.Obj;
        this.TitleY = o[eDf.Title_TitleText].y;
        this.Loops = [];
        this.Starting = false;
    }

    Open() {
        super.Open();
        const o = this.Pp.Obj;
        this.Starting = false;
        o[eDf.Title_TitleText].y = this.TitleY;
        o[eDf.Title_BtnStart].Scale = [1, 1];
        o[eDf.Title_HintText].Color = [1, 1, 1, 1];
        this.StopLoops();
        // 제목 둥실둥실
        this.Loop(new cSeqItem([
            new cAttribItem(o[eDf.Title_TitleText], eMotionAttrib.PosY, eMoveType.InOutSine, 0.7, this.TitleY, this.TitleY + 14),
            new cAttribItem(o[eDf.Title_TitleText], eMotionAttrib.PosY, eMoveType.InOutSine, 0.7, this.TitleY + 14, this.TitleY),
        ]));
        // 시작 버튼 숨쉬기
        this.Loop(new cSeqItem([
            new cAttribItem(o[eDf.Title_BtnStart], eMotionAttrib.Scale, eMoveType.InOutSine, 1.4, 1, 1.07),
            new cAttribItem(o[eDf.Title_BtnStart], eMotionAttrib.Scale, eMoveType.InOutSine, 1.4, 1.07, 1),
        ]));
        // 안내 글자 깜빡임
        this.Loop(new cSeqItem([
            new cAttribItem(o[eDf.Title_HintText], eMotionAttrib.Alpha, eMoveType.InOutSine, 1.2, 1, 0.35),
            new cAttribItem(o[eDf.Title_HintText], eMotionAttrib.Alpha, eMoveType.InOutSine, 1.2, 0.35, 1),
        ]));
    }

    Close() {
        this.StopLoops();
        super.Close();
    }

    Loop(item) {
        zUpdateCtrl.Add(item, 0, null, null, null, null, 1e9);
        this.Loops.push(item);
    }

    StopLoops() {
        for (const item of this.Loops) zUpdateCtrl.Remove(item);
        this.Loops = [];
    }

    Update(DeltaTime) {
        const o = this.Pp.Obj;
        SyncLabel(o[eDf.Title_BtnStart], o[eDf.Title_BtnStartText]);
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.Title_BtnStart && pressed) oj.Scale = [0.92, 0.92];
    }

    OnClick(oj, index, button) {
        if (index != eDf.Title_BtnStart || this.Starting) return;
        this.Starting = true;
        PlaySound("Click");
        this.StopLoops();
        zUpdateUtil.BubbleEffect(oj);
        zParticleCtrl.Play("Tap", eDf.Title, oj.x + oj.width / 2, oj.y + oj.height / 2);
        zUpdateUtil.OnceTimer(0.15, () => {
            this.Close();
            UICtrl.Paper[eDf.World3D].Event.StartGame();
            UICtrl.Paper[eDf.HUD].Event.Open();
        });
    }
}
export { zTitleEvent };

// 타이틀 : 제목, 장식(수도꼭지 → 파이프 → 꽃), 시작 버튼
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, eMotionAttrib, cSeqItem } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zUI, zSound } from "../Modules/Define.js";

class zTitleEvent extends zPaperEventBase {
    Init() {
        this.Time = 0;
        this.DripTime = 0;
        const logo = this.Pp.Obj[eDf.Title_Logo];
        this.LogoY = logo?.y ?? 0;

        // 꽃 : 아래(화분)를 중심으로 숨쉬듯 커졌다 작아졌다
        const flower = this.Pp.Obj[eDf.Title_Flower];
        if (flower) {
            flower.ScaleOffset = [0.5, 1];
            zUpdateCtrl.Add(new cSeqItem([
                new cAttribItem(flower, eMotionAttrib.Scale, eMoveType.InOutSine, 1.2, 1, 1.05),
                new cAttribItem(flower, eMotionAttrib.Scale, eMoveType.InOutSine, 1.2, 1.05, 1),
            ]), 0, null, null, null, null, 1e9);
        }
    }

    Open() {
        super.Open();
        zSound.Bgm();
    }

    Update(DeltaTime) {
        this.Time += DeltaTime;
        // 제목이 둥실둥실
        const logo = this.Pp.Obj[eDf.Title_Logo];
        if (logo) logo.y = this.LogoY + Math.sin(this.Time * 2) * 8;
        // 시작 버튼이 살짝 숨쉬기 (누르고 있을 때는 눌림 모양이 우선)
        const btn = this.Pp.Obj[eDf.Title_BtnStart];
        if (btn && UICtrl.PressedObj !== btn) zUI.ScaleGroup(btn, [this.Pp.Obj[eDf.Title_BtnStartText]], 1 + Math.sin(this.Time * 3.2) * 0.03);
        // 수도꼭지 물방울
        this.DripTime -= DeltaTime;
        const f = this.Pp.Obj[eDf.Title_Faucet];
        if (f && this.DripTime <= 0) {
            this.DripTime = 0.9;
            zParticleCtrl.Play("Drip", eDf.Title, f.x + f.width * 0.86, f.y + f.height * 0.98);
        }
    }

    OnPress(oj, index, pressed) {
        zUI.PressButton(this.Pp, index, pressed);
    }

    OnClick(oj, index, button) {
        if (index == eDf.Title_BtnStart) {
            zUI.ClickFx(eDf.Title);
            zSound.Bgm();
            zUI.Go(eDf.Title, eDf.Stage);
        }
    }
}
export { zTitleEvent };

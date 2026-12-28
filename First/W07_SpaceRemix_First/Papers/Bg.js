// 모든 화면 뒤에 늘 깔리는 배경. 눈이 천천히 내려 살아 있게 한다.
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zRule } from "../Modules/Define.js";

class zBgEvent extends zPaperEventBase {
    Init() {
        this.SnowTime = 0;
    }

    Update(DeltaTime) {
        this.SnowTime -= DeltaTime;
        if (this.SnowTime <= 0) {
            this.SnowTime = zRule.SnowEverySec * (0.7 + Math.random() * 0.6);
            zParticleCtrl.Play("SnowFall", eDf.Bg, UICtrl.ScreenWidth / 2, -20);
        }
    }
}
export { zBgEvent };

// 모든 화면 뒤에 늘 깔리는 배경. 천천히 떠오르는 비눗방울로 살아 있게 한다.
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zRule } from "../Modules/Define.js";

class zBackEvent extends zPaperEventBase {
    Init() {
        this.BubbleTime = 0;
    }

    Update(DeltaTime) {
        this.BubbleTime -= DeltaTime;
        if (this.BubbleTime <= 0) {
            this.BubbleTime = zRule.BubbleEverySec * (0.7 + Math.random() * 0.6);
            zParticleCtrl.Play("Bubble", eDf.Back, UICtrl.ScreenWidth / 2, UICtrl.ScreenHeight + 20);
        }
    }
}
export { zBackEvent };

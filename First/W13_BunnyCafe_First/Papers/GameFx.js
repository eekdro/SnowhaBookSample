// =====================================================================
// 연출 층 (부모 = Game) : 파티클과 날아가는 디저트 · 코인, 떠오르는 글자를 방 위에 그린다
// 오브젝트가 없고 클릭을 받지 않는다. 그릴 내용은 Game 이 가지고 있다.
// =====================================================================
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";

class zGameFxEvent extends zPaperEventBase {
    OnRenderAfter() {
        UICtrl.Paper[eDf.Game].Event.DrawFx?.(this.Pp);
        super.OnRenderAfter();
    }
}

export { zGameFxEvent };

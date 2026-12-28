// =====================================================================
// 게임 공용 함수 (엔진을 쓰는 것들) : 소리, 버튼 눌림, 화면 사이 연결
// =====================================================================
import { UICtrl, eDf } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateUtil } from "snowha/zUpdateItems.js";

export class zGame {
    // 소리 하나 재생 (이름 = Snowha.json ResSound 의 Name : Bgm, Click, Crash, Jump, Lane, Star, Win)
    static Sound(name, volume = 1) {
        UICtrl.ResSound[eDf["Sound_" + name]]?.Play(false, null, volume);
    }
    static Bgm(on) {
        const s = UICtrl.ResSound[eDf.Sound_Bgm];
        if (!s) return;
        if (on) s.Play(true, null, 0.45); else s.Stop();
    }
    static get World() { return UICtrl.Paper[eDf.World3D].Event; }

    // 버튼 배경 + 위 글자를 같은 배율로 (둘 다 같은 사각형이라 가운데 기준이 같다)
    static SetBtnScale(Pp, bg, text, s) {
        Pp.Obj[bg].Scale = [s, s];
        if (Pp.Obj[text]) Pp.Obj[text].Scale = [s, s];
    }
    // 누르면 쏙 들어갔다 나오는 효과 : 배경에 BubbleEffect, 글자는 Update 에서 배경 배율을 따라간다
    static Bubble(Pp, bg) { zUpdateUtil.BubbleEffect(Pp.Obj[bg]); }
}

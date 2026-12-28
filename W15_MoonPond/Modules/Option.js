import { UICtrl, eDf } from "snowha/SnowhaEngine.js?version=1";
// 손님이 고른 설정 : 배경음과 효과음. 이 기기에 적어 두고 다음에 켤 때 다시 읽는다
// 언어는 엔진이 스스로 기억한다 (UICtrl.Lang.SetLanguage)
const KEY = "MoonPond.Option";
export class zOption {
    static Data = { bgm: true, eff: true };                       // 처음 온 손님은 둘 다 켜짐
    static Load() {
        try { Object.assign(zOption.Data, JSON.parse(localStorage.getItem(KEY))); } catch (e) { }
        zOption.Apply();
    }
    static Toggle(name) {
        zOption.Data[name] = !zOption.Data[name];
        try { localStorage.setItem(KEY, JSON.stringify(zOption.Data)); } catch (e) { }
        zOption.Apply();
    }
    static Apply() {
        const bgm = UICtrl.ResSound[eDf.Sound_bgm], d = zOption.Data;
        UICtrl.EffSoundOn = d.eff;
        if (UICtrl.BGMSoundOn == d.bgm && UICtrl.PlayingBGM) return;   // 배경음은 그대로면 처음부터 다시 틀지 않는다
        UICtrl.BGMSoundOn = d.bgm;
        if (d.bgm) bgm.Play(true, null, 0.5); else bgm.Stop();
    }
}

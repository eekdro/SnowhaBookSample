import { UICtrl, eDf, zPaperEventBase, eObjectType } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cColorItem } from "snowha/zUpdateItems.js";
import { zRule, RandomColor } from "../Modules/Define.js";

// oj 를 점 (px, py) 를 중심으로 배율 sx, sy 로 키운다 (버튼 위 글자를 버튼과 함께 키울 때)
function ScaleAround(oj, px, py, sx, sy = sx) {
    let x = oj.x, y = oj.y, w = oj.width, h = oj.height;
    const t = oj.ObjectType == eObjectType.Text ? oj.res?.textureWH : null;
    if (t) { const pad = t.pad ?? 0; x -= pad; y -= pad; w = t.width; h = t.height; }
    oj.ScaleOffset = [(px - x) / w, (py - y) / h];
    oj.Scale = [sx, sy];
}

// 첫 화면 : 제목 + '눌러 보세요' 버튼. 누르면 배경색이 무작위로 바뀐다.
class zMainUIEvent extends zPaperEventBase {
    Init() {
        this.Time = 0;          // 떠다니기 · 숨쉬기용 누적 시간(초)
        this.Pressed = false;   // 버튼을 누르고 있는지
        this.Punch = 0;         // 클릭했을 때 튀어 오르는 배율 (점점 0 으로)
        this.ColorItem = null;  // 진행 중인 배경색 애니메이션
        const title = this.Pp.Obj[eDf.MainUI_TxtTitle];
        this.TitleY = title ? title.y : 0;
    }

    Update(DeltaTime) {
        this.Time += DeltaTime;

        // 제목 : 위아래로 천천히 떠다니기
        const title = this.Pp.Obj[eDf.MainUI_TxtTitle];
        if (title) title.y = this.TitleY + Math.sin(this.Time * 2) * zRule.TitleFloatPx;

        // 버튼 : 숨쉬기 + 눌림 + 클릭 튀어 오르기
        this.Punch = Math.max(0, this.Punch - DeltaTime * 1.5);
        const breath = 1 + (zRule.BtnBreathScale - 1) * (0.5 + 0.5 * Math.sin(this.Time * 3));
        const punch = Math.sin(this.Punch * Math.PI * 4) * this.Punch * 0.6;
        const s = (this.Pressed ? 0.9 : breath) + punch;

        const btn = this.Pp.Obj[eDf.MainUI_BtnTap];
        btn.ScaleOffset = [0.5, 0.5];
        btn.Scale = [s, s];
        // 버튼 위 글자도 버튼 가운데를 중심으로 함께 커진다
        const label = this.Pp.Obj[eDf.MainUI_TxtTap];
        if (label) ScaleAround(label, btn.x + btn.width / 2, btn.y + btn.height / 2, s, s);
    }

    OnPress(oj, index, pressed) {
        if (index == eDf.MainUI_BtnTap) this.Pressed = pressed;
    }

    OnClick(oj, index, button) {
        switch (index) {
            case eDf.MainUI_BtnTap:
                this.Punch = 0.5;
                this.ChangeBgColor();
                break;
        }
    }

    // 배경색을 무작위 색으로 부드럽게 바꾼다
    ChangeBgColor() {
        const bg = this.Pp.Obj[eDf.MainUI_Bg];
        if (this.ColorItem) zUpdateCtrl.Remove(this.ColorItem);
        this.ColorItem = new cColorItem(bg, eMoveType.OutQuad, 1 / zRule.BgColorChangeSec, [...bg.Color], RandomColor());
        zUpdateCtrl.Add(this.ColorItem, 0, null, null, null, () => { this.ColorItem = null; });
    }
}
export { zMainUIEvent };

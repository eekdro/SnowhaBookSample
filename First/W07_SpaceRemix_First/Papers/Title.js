// 타이틀 : 제목, 장식(로봇 → 배터리 → 기지), 시작 버튼
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUI, zSound } from "../Modules/Define.js";

class zTitleEvent extends zPaperEventBase {
    Init() {
        this.Time = 0;
        this.Home = {};
        for (const n of ["Logo", "Penguin", "Fish"]) {
            const oj = this.Obj(n);
            if (oj) this.Home[n] = [oj.x, oj.y];
        }
    }

    Obj(name) { return this.Pp.Obj[eDf["Title_" + name]]; }

    Open() {
        super.Open();
        zSound.Bgm();
    }

    Update(DeltaTime) {
        this.Time += DeltaTime;
        const t = this.Time;
        // 제목이 둥실둥실
        const logo = this.Obj("Logo");
        if (logo && this.Home.Logo) logo.y = this.Home.Logo[1] + Math.sin(t * 2) * 8;
        // 로봇 : 통통 뛰며 좌우로 살짝 기울기 (발 아래 기준)
        const pg = this.Obj("Penguin");
        if (pg && this.Home.Penguin) {
            const hop = Math.abs(Math.sin(t * 3.2));
            pg.y = this.Home.Penguin[1] - hop * 22;
            pg.RotationOffset = [0.5, 1];
            pg.Rotation = Math.sin(t * 1.6) * 0.07;
            pg.ScaleOffset = [0.5, 1];
            const squash = hop < 0.15 ? 1 - (0.15 - hop) * 0.6 : 1;
            pg.Scale = [2 - squash, squash];
        }
        // 배터리 : 위아래로 출렁
        const fish = this.Obj("Fish");
        if (fish && this.Home.Fish) {
            fish.y = this.Home.Fish[1] + Math.sin(t * 2.6 + 1) * 10;
            fish.Rotation = Math.sin(t * 2.6) * 0.12;
        }
        // 기지 : 숨쉬기
        const house = this.Obj("House");
        if (house) { house.ScaleOffset = [0.5, 1]; const s = 1 + Math.sin(t * 1.8) * 0.025; house.Scale = [s, s]; }
        // 시작 버튼이 살짝 숨쉬기 (누르고 있을 때는 눌림 모양이 우선)
        const btn = this.Obj("BtnStart");
        if (btn && UICtrl.PressedObj !== btn) zUI.ScaleGroup(btn, [this.Obj("BtnStartText")], 1 + Math.sin(t * 3.2) * 0.03);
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

// 게임 화면 : 30초 동안 구멍 9개에서 나오는 두더지를 망치로 잡는다
// 두더지는 줄마다 자식 Paper(PlayRow0~2)에 있고, 그 Paper 의 보이는 영역이 구멍 입구에서 잘라 구멍에서 나오는 것처럼 보인다.
// 망치·점수 글자·파티클은 맨 위 자식 Paper(PlayFx)에 그린다.
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, cMoveItem, eMotionAttrib, cSeqItem, cShakeItem, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zRule, zBoard, zGame, PlaySound, StopSound, Punch } from "../Modules/Define.js";

const eMole = { Hidden: 0, Rising: 1, Up: 2, Hit: 3, Sinking: 4 };
const MOLE_FRAME = { Brown: 0, BrownHit: 1, Gold: 2, GoldHit: 3 };
const TIME_NORMAL = [1, 1, 1, 1], TIME_WARN = [1, 0.25, 0.2, 1];

class zPlayEvent extends zPaperEventBase {
    Init() {
        // 구멍 9개 = 두더지 9마리 (0~2 윗줄, 3~5 가운데, 6~8 아랫줄)
        this.Moles = [];
        for (let i = 0; i < 9; i++) {
            const r = Math.floor(i / 3), c = i % 3;
            const oj = UICtrl.Paper[eDf["PlayRow" + r]].Obj[eDf["PlayRow" + r + "_Mole" + c]];
            const downY = oj.y;   // json 위치 = 구멍 속에 숨은 위치
            this.Moles.push({ oj, downY, upY: downY - zBoard.MoleRise, state: eMole.Hidden, t: 0, gold: false });
        }
        this.Fx = UICtrl.Paper[eDf.PlayFx];
        this.Hammer = this.Fx.Obj[eDf.PlayFx_Hammer];
        this.Hammer.RotationOffset = [0.2, 0.92];   // 손잡이 끝을 축으로 휘두른다
        this.HammerItem = null;
        this.FloatIdx = 0;
        this.Playing = false;
    }

    O(name) { return this.Pp.Obj[eDf["Play_" + name]]; }

    Open() {
        super.Open();
        this.Score = 0;
        this.Combo = 0;
        this.MaxCombo = 0;
        this.Time = zRule.PlayTime;
        this.ShownSec = -1;
        this.SpawnTimer = 0.4;
        this.Playing = true;

        for (const m of this.Moles) {
            m.state = eMole.Hidden; m.t = 0;
            m.oj.y = m.downY; m.oj.Frame = MOLE_FRAME.Brown; m.oj.Scale = [1, 1];
        }
        this.Hammer.Visible = false;
        for (let i = 0; i < 6; i++) { const f = this.Fx.Obj[eDf["PlayFx_Float" + i]]; if (f) f.Visible = false; }
        this.O("ScoreText")?.res.SetText("0");
        const time = this.O("TimeText");
        if (time) time.Color = [...TIME_NORMAL];
        const combo = this.O("ComboText");
        if (combo) combo.Visible = false;
        this.UpdateTime();

        // 등장 : HUD 가 위에서 내려온다
        for (const n of ["HudBack", "StarIcon", "ScoreText", "ClockIcon", "TimeText"]) {
            const oj = this.O(n);
            if (oj) zUpdateCtrl.Add(new cAttribItem(oj, eMotionAttrib.PosY, eMoveType.OutBack, 2.5, oj.y - 160, oj.y));
        }
        PlaySound("BGM", true, 0.45);
    }

    Close() {
        this.Playing = false;
        zParticleCtrl.StopPaper(eDf.PlayFx);
        super.Close();
    }

    Update(DeltaTime) {
        // 두더지 움직임 (시간이 끝난 뒤에도 들어가는 모습은 이어서)
        for (let i = 0; i < 9; i++) this.UpdateMole(i, DeltaTime);
        if (!this.Playing) return;

        this.Time -= DeltaTime;
        this.UpdateTime();

        this.SpawnTimer -= DeltaTime;
        if (this.SpawnTimer <= 0) {
            this.SpawnTimer += zRule.SpawnInterval;
            this.Spawn();
        }
        if (this.Time <= 0) this.End();
    }

    // ------------------------------------------------------------------
    // 시간
    UpdateTime() {
        const sec = Math.max(0, Math.ceil(this.Time));
        if (sec == this.ShownSec) return;
        this.ShownSec = sec;
        const time = this.O("TimeText");
        time?.res.SetText(String(sec));
        if (sec <= zRule.WarnTime && this.Playing) {
            if (time) time.Color = [...TIME_WARN];
            if (sec > 0 && this.Time < zRule.PlayTime) {
                PlaySound("Tick");
                Punch(time, eMotionAttrib.Scale, 0.35, 3);
                Punch(this.O("ClockIcon"), eMotionAttrib.Rotation, 0.4, 3);
            }
        }
    }

    // ------------------------------------------------------------------
    // 두더지
    Spawn() {
        const active = this.Moles.filter(m => m.state != eMole.Hidden).length;
        if (active >= zRule.MaxMoles) return;
        const empty = [];
        this.Moles.forEach((m, i) => { if (m.state == eMole.Hidden) empty.push(i); });
        if (empty.length == 0) return;
        const m = this.Moles[empty[Math.floor(Math.random() * empty.length)]];
        m.gold = Math.random() < zRule.GoldChance;
        m.state = eMole.Rising; m.t = 0;
        m.oj.Frame = m.gold ? MOLE_FRAME.Gold : MOLE_FRAME.Brown;
        m.oj.Scale = [1, 1];
        m.oj.y = m.downY;
    }

    UpdateMole(i, dt) {
        const m = this.Moles[i];
        if (m.state == eMole.Hidden) return;
        m.t += dt;
        const rise = m.downY - m.upY;
        switch (m.state) {
            case eMole.Rising: {
                const p = Math.min(1, m.t / zRule.RiseTime);
                m.oj.y = m.downY - rise * OutBack(p);
                if (p >= 1) { m.state = eMole.Up; m.t = 0; }
                break;
            }
            case eMole.Up:
                m.oj.y = m.upY + Math.sin(m.t * 10) * 2;   // 살짝 숨쉬기
                if (m.t >= zRule.StayTime) this.StartSink(m, false);
                break;
            case eMole.Hit:
                if (m.t >= zRule.HitStay) this.StartSink(m, true);
                break;
            case eMole.Sinking: {
                const p = Math.min(1, m.t / zRule.SinkTime);
                m.oj.y = m.sinkFrom + (m.downY - m.sinkFrom) * p * p;
                if (p >= 1) {
                    m.state = eMole.Hidden;
                    m.oj.y = m.downY;
                    if (!m.wasHit && this.Playing) this.Escape(i);
                }
                break;
            }
        }
    }

    StartSink(m, wasHit) {
        m.state = eMole.Sinking; m.t = 0; m.wasHit = wasHit; m.sinkFrom = m.oj.y;
    }

    // 두더지를 누름 (PlayRow 에서 부른다)
    HitMole(i) {
        if (!this.Playing) return;
        const m = this.Moles[i];
        if (!m || m.state == eMole.Hidden || m.state == eMole.Hit) return;
        if (m.state == eMole.Sinking && m.wasHit) return;

        m.state = eMole.Hit; m.t = 0; m.wasHit = true;
        m.oj.Frame = m.gold ? MOLE_FRAME.GoldHit : MOLE_FRAME.BrownHit;
        m.oj.ScaleOffset = [0.5, 1];
        Punch(m.oj, eMotionAttrib.Scale, -0.2, 4);   // 맞아서 찌그러짐

        const cx = m.oj.x + m.oj.width / 2;
        const cy = m.oj.y + 70;
        const add = m.gold ? zRule.ScoreGold : zRule.ScoreBrown;
        this.Score += add;
        this.Combo++;
        if (this.Combo > this.MaxCombo) this.MaxCombo = this.Combo;

        this.SwingHammer(cx, cy - 10);
        zParticleCtrl.Play(m.gold ? "GoldBurst" : "StarBurst", eDf.PlayFx, cx, cy);
        PlaySound(m.gold ? "Star" : "Pop");
        if (m.gold) zUpdateCtrl.Add(new cShakeItem(this.Pp, 5, 8));
        this.ShowFloat(cx, cy - 60, "+" + add, m.gold);

        const score = this.O("ScoreText");
        score?.res.SetText(String(this.Score));
        Punch(score, eMotionAttrib.Scale, 0.4, 3);
        Punch(this.O("StarIcon"), eMotionAttrib.Rotation, 0.5, 3);
        this.ShowCombo();
    }

    // 두더지가 잡히지 않고 들어감 → 콤보 0
    Escape(i) {
        const m = this.Moles[i];
        zParticleCtrl.Play("Escape", eDf.PlayFx, m.oj.x + m.oj.width / 2, m.downY);
        if (this.Combo > 0) {
            PlaySound("Miss", false, 0.7);
            const combo = this.O("ComboText");
            if (combo?.Visible) {
                combo.res.SetText("콤보 끊김");
                zUpdateCtrl.Add(new cShakeItem(combo, 4, 10));
                this.ComboFade = new cAttribItem(combo, eMotionAttrib.Alpha, eMoveType.InQuad, 2, 1, 0, false);
                zUpdateCtrl.Add(this.ComboFade, 0.3);
            }
        }
        this.Combo = 0;
    }

    ShowCombo() {
        const combo = this.O("ComboText");
        if (!combo || this.Combo < zRule.ComboShow) return;
        if (this.ComboFade) { zUpdateCtrl.Remove(this.ComboFade); this.ComboFade = null; }
        combo.res.SetText(this.Combo + " 콤보!");
        combo.Visible = true;
        combo.Color = [1, 1, 1, 1];
        Punch(combo, eMotionAttrib.Scale, 0.45, 3);
        if (this.Combo % 5 == 0) zParticleCtrl.Play("StarBurst", eDf.PlayFx, combo.x + combo.width / 2, combo.y + combo.height / 2);
    }

    // ------------------------------------------------------------------
    // 연출
    SwingHammer(x, y) {
        const h = this.Hammer;
        if (this.HammerItem) zUpdateCtrl.Remove(this.HammerItem);
        h.x = x - 95; h.y = y - 45;   // 망치 머리 가운데가 (x, y) 에 오게
        h.Color = [1, 1, 1, 1];
        h.Rotation = -0.9;
        h.Visible = true;
        this.HammerItem = new cSeqItem([
            new cAttribItem(h, eMotionAttrib.Rotation, eMoveType.InQuad, 14, -0.9, 0.12),
            0.12,
            new cAttribItem(h, eMotionAttrib.Alpha, eMoveType.linear, 7, 1, 0, false),
        ]);
        zUpdateCtrl.Add(this.HammerItem, 0, null, null, null, () => { h.Visible = false; });
    }

    ShowFloat(x, y, text, gold) {
        const f = this.Fx.Obj[eDf["PlayFx_Float" + this.FloatIdx]];
        this.FloatIdx = (this.FloatIdx + 1) % 6;
        if (!f) return;
        f.res.SetText(text);
        f.Color = [1, 1, 1, 1];
        f.Scale = [1, 1];
        const sx = x - f.width / 2, sy = y - f.height / 2;
        f.x = sx; f.y = sy;
        zUpdateCtrl.Add(new cAttribItem(f, eMotionAttrib.Scale, eMoveType.OutBack, 5, gold ? 2 : 1.5, gold ? 1.3 : 1));
        zUpdateCtrl.Add(new cMoveItem(f, eMoveType.OutCubic, 1.4, [sx, sy], [sx, sy - 90], false));
        zUpdateCtrl.Add(new cAttribItem(f, eMotionAttrib.Alpha, eMoveType.InQuad, 1.4, 1, 0, false));
    }

    // 빈 땅을 눌러도 망치는 휘두른다 (점수 · 콤보 변화 없음)
    OnClick(oj, index, button) {
        if (index == eDf.Play_Field && this.Playing) {
            const p = UICtrl.LastMousePos;
            this.SwingHammer(p.x, p.y);
            zParticleCtrl.Play("TapRing", eDf.PlayFx, p.x, p.y);
        }
    }

    // ------------------------------------------------------------------
    End() {
        this.Playing = false;
        this.Time = 0;
        this.UpdateTime();
        // 나와 있는 두더지는 모두 들어간다 (놓침으로 세지 않음)
        for (const m of this.Moles) if (m.state == eMole.Rising || m.state == eMole.Up) this.StartSink(m, true);
        const combo = this.O("ComboText");
        if (combo) combo.Visible = false;

        zGame.Score = this.Score;
        zGame.MaxCombo = this.MaxCombo;
        zGame.NewRecord = zGame.SubmitScore(this.Score);
        StopSound("BGM");

        const time = this.O("TimeText");
        Punch(time, eMotionAttrib.Scale, 0.6, 2);
        zUpdateUtil.OnceTimer(zRule.ResultDelay, () => {
            if (this.Pp.Visible && !this.Playing) UICtrl.Paper[eDf.Result].Event.Open();
        });
    }
}

function OutBack(t) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export { zPlayEvent };

// 게임 화면 : 화면을 밀거나 방향키를 누르면 로봇이 운석(또는 닫힌 기지) 앞까지 미끄러진다.
// 지나가는 배터리는 모으고, 다 모으면 기지가 열린다. 열린 기지에 닿으면 들어가고 Result 를 연다.
// 칸(바닥 · 운석 · 배터리 · 기지)과 미끄러진 자리의 청록 빛은 OnRenderBefore 에서 코드로 그리고, 로봇만 오브젝트다.
// (오브젝트 · 변수 이름의 Penguin / Fish / House 는 5장 그대로 두었다 : 로봇 / 배터리 / 기지)
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { cPunchItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zUI, zSound, zRule, zGame, zSave, StarsFor } from "../Modules/Define.js";
import { STAGES, DIRS, zSlide } from "../Modules/Stages.js";

// 타일 시트 칸 번호
const T_ROCK = 1, T_FISH = 2, T_HOUSE = 3, T_HOUSE_OPEN = 4;
// 얼음 시트 (ice.webp) 칸 번호
const I_ICE = 0, I_ICE_LIGHT = 1;
// 펭귄 시트 칸 번호 : 방향(위, 오른쪽, 아래, 왼쪽)별 그림, 기뻐하기
const FACE = [1, 2, 0, 4];
const P_HAPPY = 3;
const CENTER = [0.5, 0.5], BOTTOM = [0.5, 1];
// 부딪힌 방향(위, 오른쪽, 아래, 왼쪽)별 늘어나는 기준점 : 벽 반대쪽
const BUMP_ANCHOR = [[0.5, 1], [0, 1], [0.5, 0], [1, 1]];
// 키 → 방향
const KEY_DIR = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3 };

class zPlayEvent extends zPaperEventBase {
    Init() {
        this.Time = 0;
        this.Punches = new Map();
        this.Level = null;
        this.TileRes = UICtrl.ResImage.find(r => r.Filename == "tiles.webp");
        this.IceRes = UICtrl.ResImage.find(r => r.Filename == "ice.webp");
        // 그릴 때 고쳐 쓰는 배열 (매 프레임 새로 만들지 않는다)
        this.Tint = [1, 1, 1, 1];
        this.Scale = [1, 1];
        this.Glow = [1, 0.9, 0.45, 0.5];
        this.TrailColor = [0.2, 0.92, 0.85, 1];   // 청록 빛
        this.Trail = [];                           // 미끄러진 자리 { r, c, age } (칸 단위)
    }

    Obj(name) { return this.Pp.Obj[eDf["Play_" + name]]; }

    Open() {
        super.Open();
        this.StartStage(zGame.Stage);
    }

    Close() {
        super.Close();
        zParticleCtrl.StopPaper(eDf.Play);
        this.Swipe = null;
        this.WinTime = -1;          // 예약된 결과 창을 띄우지 않게
    }

    // ------------------------------------------------------------ 스테이지 준비
    StartStage(index) {
        zGame.Stage = index;
        const st = STAGES[index];
        const lv = zSlide.Parse(st);
        this.StageData = st;
        this.Level = lv;
        this.Eaten = lv.fish.map(() => false);
        this.FishFx = lv.fish.map(() => -1);     // 먹힌 뒤 사라지는 연출 진행 (0~1, -1 = 안 먹음)
        this.Pos = { r: lv.start.r, c: lv.start.c };
        this.Vis = { r: lv.start.r, c: lv.start.c }; // 그려지는 위치 (칸 단위, 소수)
        this.Face = 2;
        this.Anim = null;           // 미끄러지는 중 { res, dir, t, done }
        this.Queued = -1;           // 미끄러지는 동안 들어온 다음 입력 하나
        this.Nudge = null;          // 막혀서 못 간 방향으로 살짝 밀렸다 돌아옴 { dir, t }
        this.Bump = 0;              // 부딪힌 찌그러짐 (1 → 0)
        this.BumpDir = 0;
        this.HouseOpen = false;
        this.HousePop = 0;          // 집이 열릴 때 톡 (1 → 0)
        this.Won = false;
        this.WinTime = -1;
        this.Swipe = null;
        this.Moves = 0;
        this.Trail.length = 0;
        zParticleCtrl.StopPaper(eDf.Play);

        // 판 배치 (가운데 정렬)
        const n = lv.n, T = zRule.TileSize[n];
        this.T = T;
        const bw = n * T;
        this.BX = Math.round((UICtrl.ScreenWidth - bw) / 2);
        this.BY = Math.round(zRule.BoardCenterY - bw / 2);
        const back = this.Obj("BoardBack");
        if (back) { back.x = this.BX - 14; back.y = this.BY - 14; back.width = back.height = bw + 28; }

        const pg = this.Obj("Penguin");
        if (pg) {
            pg.width = pg.height = Math.round(T * zRule.PenguinScale);
            pg.Visible = true; pg.Rotation = 0; pg.RotationOffset = [0.5, 1]; pg.ScaleOffset = [0.5, 1]; pg.Scale = [1, 1];
            pg.Color = [1, 1, 1, 1];
        }

        this.Obj("StageTitle")?.res.SetText(`STAGE ${index + 1}`);
        this.Obj("BestNum")?.res.SetText(String(st.best));
        this.SetMoves(0, false);
        this.SetFish(false);
        this.PlacePenguin();
    }

    SetMoves(v, punch = true) {
        this.Moves = v;
        const oj = this.Obj("MovesNum");
        if (!oj) return;
        oj.res.SetText(String(v));
        if (punch) this.Punch(oj, 0.35);
    }

    SetFish(punch = true) {
        const got = this.Eaten.filter(e => e).length, all = this.Eaten.length;
        const oj = this.Obj("FishNum");
        oj?.res.SetText(`${got}/${all}`);
        if (punch && oj) { this.Punch(oj, 0.4); const icon = this.Obj("FishIcon"); if (icon) this.Punch(icon, 0.4); }
    }

    // 같은 오브젝트에 펀치를 겹쳐 걸지 않도록 이전 것을 빼고 배율을 1 로 되돌린 뒤 건다
    Punch(oj, amount, speed = 3) {
        const old = this.Punches.get(oj);
        if (old) zUpdateCtrl.Remove(old);
        oj.Scale = [1, 1];
        const item = new cPunchItem(oj, speed, eMotionAttrib.Scale, amount);
        this.Punches.set(oj, item);
        zUpdateCtrl.Add(item, 0, null, null, null, () => { if (this.Punches.get(oj) === item) this.Punches.delete(oj); });
    }

    // 칸 (r, c) 의 가운데 (Paper 기준 좌표)
    CellX(c) { return this.BX + (c + 0.5) * this.T; }
    CellY(r) { return this.BY + (r + 0.5) * this.T; }

    // ------------------------------------------------------------ 입력
    OnPress(oj, index, pressed) {
        if (index == eDf.Play_BtnBack || index == eDf.Play_BtnReset) zUI.PressButton(this.Pp, index, pressed);
    }

    OnClick(oj, index, button) {
        if (index == eDf.Play_BtnBack) {
            zUI.ClickFx(eDf.Play);
            this.Won = true;        // 닫히는 동안 입력을 받지 않게
            zUI.Go(eDf.Play, eDf.Stage);
        } else if (index == eDf.Play_BtnReset) {
            zUI.ClickFx(eDf.Play);
            this.StartStage(zGame.Stage);
        }
    }

    // 밀기 : 누른 곳에서 SwipeMin 이상 움직이면 그 방향으로 한 번 (놓을 때까지 한 번만)
    OnDragStart(oj, index, x, y) {
        if (index == eDf.Play_BtnBack || index == eDf.Play_BtnReset) { this.Swipe = null; return; }
        this.Swipe = { x, y, done: false };
    }

    OnDragMove(x, y, dx, dy) {
        const s = this.Swipe;
        if (!s || s.done) return;
        const mx = x - s.x, my = y - s.y;
        if (Math.max(Math.abs(mx), Math.abs(my)) < zRule.SwipeMin) return;
        s.done = true;
        this.TryMove(Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 1 : 3) : (my > 0 ? 2 : 0));
    }

    OnDragEnd(x, y, moved) { this.Swipe = null; }

    OnKey(e) {
        if (e.repeat) return;
        const d = KEY_DIR[e.key];
        if (d != null) { e.preventDefault?.(); this.TryMove(d); return; }
        if ((e.key == "r" || e.key == "R") && !this.Won) this.StartStage(zGame.Stage);
    }

    // ------------------------------------------------------------ 밀기
    TryMove(dir) {
        if (!this.Level || this.Won) return;
        if (this.Anim) { this.Queued = dir; return; }   // 미끄러지는 중이면 하나만 기억해 두었다가 이어서
        this.Face = dir;
        const res = zSlide.Slide(this.Level, this.Pos, this.Eaten, dir);
        if (!res.moved) {
            // 바로 앞이 막힘 : 횟수는 세지 않고 툭 부딪히기만
            this.Nudge = { dir, t: 0 };
            zSound.Play("Bump", 0.7);
            this.BumpFx(this.Pos, dir, 0.6);
            return;
        }
        this.SetMoves(this.Moves + 1);
        zSound.Play("Slide");
        this.Nudge = null;
        this.Anim = { res, dir, t: 0, done: -1, from: { r: this.Pos.r, c: this.Pos.c } };
    }

    // 칸 pos 에서 dir 쪽 벽(경계)에 부딪힌 자리
    BumpFx(pos, dir, power = 1) {
        const [dr, dc] = DIRS[dir];
        const x = this.CellX(pos.c) + dc * this.T * 0.5, y = this.CellY(pos.r) + dr * this.T * 0.5;
        zParticleCtrl.Play("Bump", eDf.Play, x, y);
        this.Bump = power;
        this.BumpDir = dir;
    }

    // 미끄러지는 중 path[k] 칸에 닿았을 때
    Arrive(k) {
        const res = this.Anim.res, cell = res.path[k];
        const x = this.CellX(cell.c), y = this.CellY(cell.r);
        if (!(res.win && k === res.path.length - 1)) zParticleCtrl.Play("IceSpray", eDf.Play, x, y + this.T * 0.35);
        for (const e of res.eat) if (e.step === k) {
            this.Eaten[e.fish] = true;
            this.FishFx[e.fish] = 0;
            zSound.Play("Eat");
            zParticleCtrl.Play("EatFish", eDf.Play, x, y);
            this.SetFish();
        }
        if (res.openStep === k) this.OpenHouse();
    }

    OpenHouse() {
        this.HouseOpen = true;
        this.HousePop = 1;
        zUpdateUtil.OnceTimer(0.12, () => { if (this.HouseOpen) zSound.Play("Open"); });
        const h = this.Level.house;
        zParticleCtrl.Play("HouseOpen", eDf.Play, this.CellX(h.c), this.CellY(h.r));
    }

    FinishSlide() {
        const a = this.Anim, res = a.res, last = res.path[res.path.length - 1];
        this.Pos = { r: last.r, c: last.c };
        this.Vis = { r: last.r, c: last.c };
        this.Anim = null;
        if (res.win) { this.Win(); return; }
        zSound.Play("Bump");
        this.BumpFx(this.Pos, a.dir, 1);
        if (this.Queued >= 0) { const d = this.Queued; this.Queued = -1; this.TryMove(d); }
    }

    // ------------------------------------------------------------ 클리어
    Win() {
        this.Won = true;
        this.Queued = -1;
        this.WinTime = 0;
        const h = this.Level.house;
        zParticleCtrl.Play("EnterHouse", eDf.Play, this.CellX(h.c), this.CellY(h.r));
        zParticleCtrl.Play("Confetti", eDf.Play, UICtrl.ScreenWidth / 2, -20);
        zSound.Play("Win");
        this.HousePop = 1;

        const stage = zGame.Stage, moves = this.Moves;
        const newRecord = zSave.Clear(stage, moves);
        zGame.LastResult = { stage, moves, best: this.StageData.best, stars: StarsFor(stage, moves), newRecord };

        zUpdateUtil.OnceTimer(zRule.ResultDelaySec, () => {
            // 그사이 다른 화면으로 나갔거나 다시 시작했으면 띄우지 않는다
            if (!this.Pp.Visible || zGame.Stage !== stage || this.WinTime < 0) return;
            UICtrl.Paper[eDf.Result].Event.Open();
        });
    }

    // ------------------------------------------------------------ 매 프레임
    Update(DeltaTime) {
        this.Time += DeltaTime;
        if (!this.Level) return;

        // 미끄러지기
        const a = this.Anim;
        if (a) {
            const len = a.res.path.length;
            a.t = Math.min(len, a.t + DeltaTime / zRule.SlideCellSec);
            while (a.done + 1 < Math.floor(a.t + 1e-6) && a.done + 1 < len) this.Arrive(++a.done);
            const i = Math.floor(a.t), f = a.t - i;
            const p0 = i === 0 ? a.from : a.res.path[i - 1], p1 = i < len ? a.res.path[i] : p0;
            this.Vis.r = p0.r + (p1.r - p0.r) * f;
            this.Vis.c = p0.c + (p1.c - p0.c) * f;
            this.AddTrail();
            if (a.t >= len) this.FinishSlide();
        }

        // 청록 빛 : 시간이 지나면 옅어지다 사라진다
        const tr = this.Trail;
        for (const p of tr) p.age += DeltaTime;
        while (tr.length && tr[0].age >= zRule.TrailLifeSec) tr.shift();

        if (this.Nudge) { this.Nudge.t += DeltaTime * 5; if (this.Nudge.t >= 1) this.Nudge = null; }
        this.Bump = Math.max(0, this.Bump - DeltaTime * 3.5);
        this.HousePop = Math.max(0, this.HousePop - DeltaTime * 2.5);
        for (let i = 0; i < this.FishFx.length; i++) if (this.FishFx[i] >= 0 && this.FishFx[i] < 1) this.FishFx[i] = Math.min(1, this.FishFx[i] + DeltaTime * 2.8);
        if (this.WinTime >= 0) this.WinTime += DeltaTime;

        this.PlacePenguin();
    }

    // 지나간 자리에 빛 한 점 (앞 점과 TrailGap 칸 이상 떨어졌을 때만)
    AddTrail() {
        const tr = this.Trail, v = this.Vis, last = tr[tr.length - 1];
        if (last && Math.abs(last.r - v.r) + Math.abs(last.c - v.c) < zRule.TrailGap) return;
        tr.push({ r: v.r, c: v.c, age: 0 });
    }

    // 로봇 오브젝트 위치 · 그림 · 모양
    PlacePenguin() {
        const pg = this.Obj("Penguin");
        if (!pg) return;
        const T = this.T, size = pg.width;
        let cx = this.BX + (this.Vis.c + 0.5) * T, foot = this.BY + (this.Vis.r + 1) * T - T * 0.06;
        let sx = 1, sy = 1, rot = 0;
        pg.ScaleOffset = BOTTOM;

        if (this.Nudge) {
            const [dr, dc] = DIRS[this.Nudge.dir], k = Math.sin(this.Nudge.t * Math.PI) * T * 0.12;
            cx += dc * k; foot += dr * k;
        }
        if (this.Anim) {
            // 미끄러질 때 : 진행 방향으로 기울고 살짝 납작
            const d = this.Anim.dir;
            rot = d === 1 ? 0.14 : d === 3 ? -0.14 : 0;
            sx = 1.06; sy = 0.94;
        } else if (this.Bump > 0) {
            // 부딪힘 : 벽 쪽으로 몸이 쭉 늘어났다가 출렁이며 돌아온다 (벽 반대쪽을 붙잡고 늘어남)
            const w = Math.sin((1 - this.Bump) * Math.PI * 3) * this.Bump * zRule.BumpStretch;
            pg.ScaleOffset = BUMP_ANCHOR[this.BumpDir];
            if (this.BumpDir % 2 === 1) { sx = 1 + w; sy = 1 - w * 0.5; } else { sy = 1 + w; sx = 1 - w * 0.5; }
        } else {
            // 가만히 : 숨쉬기
            const b = Math.sin(this.Time * 3) * 0.025;
            sx = 1 - b * 0.5; sy = 1 + b;
        }

        pg.Frame = FACE[this.Face];
        pg.Color[3] = 1;
        if (this.WinTime >= 0) {
            // 집에 들어감 : 기뻐하며 통통 → 작아지며 쏙
            const t = this.WinTime;
            pg.Frame = P_HAPPY;
            rot = 0;
            const hop = t < 0.6 ? Math.abs(Math.sin(t * Math.PI / 0.3)) * T * 0.25 : 0;
            foot -= hop;
            const shrink = t < 0.6 ? 1 : Math.max(0, 1 - (t - 0.6) / 0.3);
            sx = sy = shrink;
            pg.Color[3] = shrink;
            if (shrink <= 0) pg.Visible = false;
        }

        pg.x = Math.round(cx - size / 2);
        pg.y = Math.round(foot - size);
        pg.Rotation = rot;
        pg.Scale = [sx, sy];
    }

    // ------------------------------------------------------------ 판 그리기
    OnRenderBefore() {
        super.OnRenderBefore();
        const lv = this.Level, res = this.TileRes;
        if (!lv || !res) return;
        const ox = this.Pp.DrawX ?? this.Pp.x, oy = this.Pp.DrawY ?? this.Pp.y;
        const T = this.T, n = lv.n, bx = ox + this.BX, by = oy + this.BY;
        const tint = this.Tint, scale = this.Scale;

        // 바닥 (체크 무늬) + 운석
        for (let r = 0; r < n; r++)
            for (let c = 0; c < n; c++) {
                const x = bx + c * T, y = by + r * T;
                UICtrl.RenderRes(this.IceRes, x, y, (r + c) % 2 ? I_ICE : I_ICE_LIGHT, T, T);
                if (lv.rock[r][c]) UICtrl.RenderRes(res, x, y, T_ROCK, T, T);
            }

        // 미끄러진 자리의 청록 빛 : 바깥 번짐 + 밝은 속, 오래된 점일수록 옅고 작다
        const tc = this.TrailColor;
        for (const p of this.Trail) {
            const k = 1 - p.age / zRule.TrailLifeSec;
            const cx = bx + (p.c + 0.5) * T, cy = by + (p.r + 0.5) * T;
            let s = T * (0.5 + 0.25 * k);
            tc[3] = 0.32 * k;
            UICtrl.RenderTexture(UICtrl.RectTexture, cx - s / 2, cy - s / 2, s, s, tc, undefined, undefined, 0, undefined, undefined, s / 2);
            s = T * 0.3 * (0.6 + 0.4 * k);
            tc[3] = 0.75 * k;
            UICtrl.RenderTexture(UICtrl.RectTexture, cx - s / 2, cy - s / 2, s, s, tc, undefined, undefined, 0, undefined, undefined, s / 2);
        }

        // 기지 : 열리면 뒤에 빛이 숨쉬고 톡 튄다
        const h = lv.house, hx = bx + h.c * T, hy = by + h.r * T;
        if (this.HouseOpen) {
            const g = this.Glow, pulse = 1 + Math.sin(this.Time * 4) * 0.08;
            g[3] = 0.35 + Math.sin(this.Time * 4) * 0.12;
            const gs = T * 1.15 * pulse;
            UICtrl.RenderTexture(UICtrl.RectTexture, hx + T / 2 - gs / 2, hy + T / 2 - gs / 2, gs, gs, g, undefined, undefined, 0, undefined, undefined, gs / 2);
        }
        const hp = 1 + Math.sin(this.HousePop * Math.PI) * 0.25;
        scale[0] = scale[1] = hp;
        tint[0] = tint[1] = tint[2] = tint[3] = 1;
        UICtrl.RenderRes(res, hx, hy, this.HouseOpen ? T_HOUSE_OPEN : T_HOUSE, T, T, tint, scale, 0, CENTER, BOTTOM);

        // 배터리 : 출렁출렁, 모으면 커지며 사라짐
        lv.fish.forEach((p, i) => {
            const fx = this.FishFx[i];
            if (fx >= 1) return;
            const size = T * 0.82;
            let x = bx + p.c * T + (T - size) / 2, y = by + p.r * T + (T - size) / 2;
            let s = 1, alpha = 1, rot = Math.sin(this.Time * 2.6 + i * 1.7) * 0.12;
            if (fx >= 0) { s = 1 + fx * 0.7; alpha = 1 - fx; y -= fx * T * 0.4; }
            else y += Math.sin(this.Time * 3 + i * 1.3) * T * 0.05;
            scale[0] = scale[1] = s;
            tint[3] = alpha;
            UICtrl.RenderRes(res, x, y, T_FISH, size, size, tint, scale, rot);
        });
        tint[3] = 1;
    }
}
export { zPlayEvent };

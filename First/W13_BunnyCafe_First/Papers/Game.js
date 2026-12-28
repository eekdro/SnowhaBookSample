// =====================================================================
// 영업 화면 : 쿼터뷰 방 그리기, 손님 · 말풍선, 접시, 연출.
// 규칙(시간 · 돈 · 손님 상태)은 Modules/Shop.js 의 zShop 이 정하고, 여기서는 보여 주고 입력만 넘긴다.
//   그리는 순서 : 벽 → 바닥(뒤 칸부터) → 가구 · 점원 · 손님(뒤쪽부터 깊이 정렬) → 말풍선
//   방은 오브젝트가 아니라 OnRenderAfter 에서 직접 그린다 (배경 오브젝트 위에 올라가도록).
//   파티클 · 떠오르는 글자 · 날아가는 디저트는 자식 Paper GameFx 에서 그린다 (방 위에 보이도록).
// =====================================================================
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, eMotionAttrib } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zShop, MENU, RULE } from "../Modules/Shop.js";
import { zRoom, zSound } from "../Modules/Define.js";

const WHITE = [1, 1, 1, 1];
const HALF = [0.5, 0.5];
const BROWN = [0.48, 0.28, 0.25, 1];
const BAR_BACK = [0.48, 0.28, 0.25, 0.2];
const outBack = p => { const c = 1.70158, q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; };
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;

class zGameEvent extends zPaperEventBase {

    Init() {
        const find = f => UICtrl.ResImage.find(r => r.Filename == f);
        this.Res = {};
        for (const [k, a] of Object.entries(zRoom.Art)) this.Res[k] = find(a.file);
        this.Res.Tiles = find("tiles.webp");
        this.Res.WallL = find("wall_l.webp");
        this.Res.WallR = find("wall_r.webp");
        this.Res.Foods = find("foods.webp");

        // 움직이지 않는 그림 (가구 · 의자 · 점원) : 깊이 = 발밑 칸 좌표 c + r (클수록 앞)
        this.Props = zRoom.Furniture.map(f => this.MakeProp(f.art, f.c, f.r));
        for (const s of zRoom.Seats) this.Props.push(this.MakeProp("Stool", s.c, s.r));
        this.Clerk = this.MakeProp("Bunny", zRoom.Clerk.c, zRoom.Clerk.r);
        this.Props.push(this.Clerk);

        // 의자마다 걷는 길 : 화면 좌표 점 + 누적 길이
        this.Paths = zRoom.Seats.map(s => {
            const pts = s.path.map(([c, r]) => zRoom.Iso(c, r));
            const len = [0];
            for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
            return { pts, len, depthEnd: s.c + s.r };
        });

        // 손님 그리기 정보 (의자 번호마다 하나, 매 프레임 다시 쓴다)
        this.View = zRoom.Seats.map(() => ({ id: 0, show: false, x: 0, y: 0, lift: 0, depth: 0, frame: 0, flip: false, tint: [1, 1, 1, 1], scale: [1, 1], order: 0, shake: 0 }));
        this.DrawList = [];

        this.TrayBase = [0, 1].map(i => ({
            tray: this.Obj("Tray" + i).x, food: this.Obj("TrayFood" + i).x,
        }));
    }

    MakeProp(art, c, r) {
        const a = zRoom.Art[art];
        return { art, res: this.Res[art], a, c, r, depth: c + r, frame: 0, tint: [1, 1, 1, 1], scale: [1, 1], drop: 0 };
    }

    Obj(name) { return this.Pp.Obj[eDf["Game_" + name]]; }

    Open() {
        super.Open();
        this.Shop = new zShop();
        this.T = 0;                       // 화면을 연 뒤 시간 (등장 연출)
        this.Fly = [];                    // 날아가는 그림 (디저트 → 손님, 코인 → 지갑)
        this.Floats = [];                 // 떠오르는 글자
        this.ShownCoin = 0;               // 화면에 보이는 코인 (날아온 코인이 닿을 때 오른다)
        this.ShownCoinTarget = 0;
        this.CoinPunch = 0; this.StatPunch = [0, 0];
        this.TrayPop = [0, 0]; this.TrayPress = [false, false]; this.TrayShake = 0;
        this.Cheer = 0;                   // 점원 만세 남은 시간
        for (const v of this.View) { v.id = 0; v.show = false; }
        this.Obj("CoinText").res.SetText("0");
        this.Obj("ServedText").res.SetText("0");
        this.Obj("LostText").res.SetText("0");
        const tip = this.Obj("Tip");
        tip.Color[3] = 1;
        tip.Visible = true;
        zUpdateCtrl.Add(new cAttribItem(tip, eMotionAttrib.Alpha, eMoveType.linear, 1, 1, 0, false), 6);
        this.UpdateTrays(0);
    }

    Close() {
        zParticleCtrl.StopPaper(eDf.GameFx);
        super.Close();
    }

    // ---------------- 입력 ----------------
    // 메뉴(GameMenu)에서 부른다
    Make(k) {
        if (this.Shop.Make(k)) return true;
        // 빈 접시가 없다 : 접시를 흔들어 알려 준다
        this.TrayShake = 0.4;
        this.AddFloat("접시가 꽉 찼어요", 360, 900, [1, 0.6, 0.7, 1], "Tip");
        zSound.Play("Click", false, 0.5);
        return false;
    }

    OnPress(oj, index, pressed) {
        for (let i = 0; i < 2; i++) if (index == eDf["Game_Tray" + i]) this.TrayPress[i] = pressed;
    }

    OnClick(oj, index, button) {
        for (let i = 0; i < 2; i++) if (index == eDf["Game_Tray" + i]) {
            if (!this.Shop.Drop(i)) zSound.Play("Click", false, 0.4);   // 빈 접시
            return;
        }
        if (index == eDf.Game_RoomPad) this.ClickRoom(UICtrl.LastMousePos.x - this.Pp.x, UICtrl.LastMousePos.y - this.Pp.y);
    }

    // 방을 누름 : 앉아서 기다리는 손님(몸 또는 말풍선)을 찾아 내준다
    ClickRoom(x, y) {
        let hit = -1, best = -1;
        this.View.forEach((v, i) => {
            const g = this.Shop.Seats[i];
            if (!v.show || !g || g.state != "wait") return;
            const top = v.y - v.lift - 118;
            const inBody = x > v.x - 52 && x < v.x + 52 && y > top && y < v.y;
            const by = top - zRoom.BubbleGap - zRoom.BubbleH;
            const inBubble = x > v.x - zRoom.BubbleW / 2 - 6 && x < v.x + zRoom.BubbleW / 2 + 6 && y > by - 6 && y < top;
            if ((inBody || inBubble) && v.depth > best) { best = v.depth; hit = i; }
        });
        if (hit < 0) return;
        if (!this.Shop.Serve(hit)) {                    // 맞는 디저트가 아직 없다
            this.View[hit].shake = 0.35;
            zSound.Play("Click", false, 0.5);
        }
    }

    // ---------------- 진행 ----------------
    Update(dt) {
        this.T += dt;
        this.Shop.Step(dt);
        for (const e of this.Shop.Events) this.OnShopEvent(e);
        this.Shop.Events.length = 0;

        this.UpdateGuests(dt);
        this.UpdateTrays(dt);
        this.UpdateFx(dt);

        // 점원 : 숨쉬기, 팔 때 만세
        this.Cheer = Math.max(0, this.Cheer - dt);
        this.Clerk.frame = this.Cheer > 0 ? 3 : 0;
        const hop = this.Cheer > 0 ? Math.abs(Math.sin(this.Cheer * 10)) * 10 : 0;
        this.Clerk.hop = hop;
        this.Clerk.scale[1] = 1 + Math.sin(this.T * 3) * 0.02;

        // 지갑 숫자 · 아이콘 펀치
        this.CoinPunch = Math.max(0, this.CoinPunch - dt);
        const ci = this.Obj("CoinIcon"), cs = 1 + Math.sin(this.CoinPunch / 0.3 * Math.PI) * 0.25 * (this.CoinPunch > 0 ? 1 : 0);
        ci.Scale[0] = ci.Scale[1] = cs;
        ["HeartIcon", "CloudIcon"].forEach((n, i) => {
            this.StatPunch[i] = Math.max(0, this.StatPunch[i] - dt);
            const o = this.Obj(n), s = 1 + Math.sin(this.StatPunch[i] / 0.3 * Math.PI) * 0.3 * (this.StatPunch[i] > 0 ? 1 : 0);
            o.Scale[0] = o.Scale[1] = s;
        });
    }

    OnShopEvent(e) {
        const v = this.View[e.seat];
        switch (e.type) {
            case "make":
                this.TrayPop[e.tray] = 0.3;
                zSound.Play("Click", false, 0.6);
                break;
            case "done":                                           // 다 구워짐 : pop
                this.TrayPop[e.tray] = 0.4;
                zSound.Play("Pop");
                zParticleCtrl.Play("Pop", eDf.GameFx, ...this.TrayCenter(e.tray));
                break;
            case "drop":                                           // 접시 비우기
                zSound.Play("Click", false, 0.6);
                zParticleCtrl.Play("Trash", eDf.GameFx, ...this.TrayCenter(e.tray));
                break;
            case "order":
                v.order = 0;
                break;
            case "serve": {                                        // 접시 → 손님으로 날아간다
                zSound.Play("Pop");
                const [sx, sy] = this.TrayCenter(e.tray);
                const tx = v.x, ty = v.y - v.lift - 60;
                this.Fly.push({ frame: e.k, x0: sx, y0: sy, x1: tx, y1: ty, t: 0, dur: 0.38, arc: 140, size: 76, onArrive: () => {
                    zParticleCtrl.Play("Serve", eDf.GameFx, tx, ty);
                    zParticleCtrl.Play("Hearts", eDf.GameFx, tx, ty - 50);
                } });
                break;
            }
            case "pay": {                                          // 먹고 돈을 냄 : coin
                zSound.Play("Coin");
                const hx = v.x, hy = v.y - v.lift - 120;
                zParticleCtrl.Play("CoinGet", eDf.GameFx, hx, hy);
                this.AddFloat("+" + e.coin, hx, hy - 10);
                this.Cheer = 0.9;
                const ci = this.Obj("CoinIcon");
                this.Fly.push({ frame: 3, x0: hx, y0: hy, x1: ci.x + ci.width / 2, y1: ci.y + ci.height / 2, t: 0, dur: 0.6, arc: 120, size: 48, delay: 0.15, onArrive: () => {
                    this.ShownCoinTarget += e.coin;
                    this.CoinPunch = 0.3;
                } });
                this.Obj("ServedText").res.SetText(String(this.Shop.Sold.reduce((a, b) => a + b, 0)));
                this.StatPunch[0] = 0.3;
                break;
            }
            case "angry":                                          // 15초 동안 못 받음 : 화나서 나간다
                zParticleCtrl.Play("Angry", eDf.GameFx, v.x, v.y - v.lift - 130);
                this.Obj("LostText").res.SetText(String(this.Shop.Lost));
                this.StatPunch[1] = 0.3;
                break;
        }
    }

    TrayCenter(i) {
        const t = this.Obj("Tray" + i);
        return [this.TrayBase[i].tray + t.width / 2, t.y + t.height / 2];
    }

    // 손님 위치 · 그림 칸 · 방향 (규칙의 상태와 시간으로 계산)
    UpdateGuests(dt) {
        this.View.forEach((v, i) => {
            const g = this.Shop.Seats[i];
            v.show = !!g;
            if (!g) return;
            if (v.id != g.id) { v.id = g.id; v.order = 0; v.shake = 0; }
            const path = this.Paths[i];
            const row = g.kind * 4;
            let p, back = false;
            v.tint[0] = v.tint[1] = v.tint[2] = 1; v.tint[3] = 1;
            v.order += dt;
            v.shake = Math.max(0, v.shake - dt);

            if (g.state == "walk" || g.state == "leave" || g.state == "angry") {
                const walkIn = g.state == "walk";
                p = clamp01(g.t / (walkIn ? RULE.WalkIn : RULE.WalkOut));
                const d = (walkIn ? p : 1 - p) * path.len[path.len.length - 1];
                const seg = this.AlongPath(path, d, v);
                // 진행 방향 (나갈 때는 반대)
                let dx = seg[0], dy = seg[1];
                if (!walkIn) { dx = -dx; dy = -dy; }
                v.flip = dx < 0;                        // 그림은 오른쪽을 본다
                back = dy < -0.01;                      // 위로(안쪽으로) 걸으면 뒷모습
                v.frame = row + (back ? 3 : 0);
                v.lift = Math.abs(Math.sin(g.t * 11)) * 5;            // 걸음 통통
                // 문에서 나타나고 문으로 사라진다
                const fade = walkIn ? clamp01(g.t / 0.3) : clamp01((RULE.WalkOut - g.t) / 0.3);
                v.tint[3] = fade;
                if (g.state == "angry") { v.tint[1] = 0.72; v.tint[2] = 0.72; }
            } else {
                const [x, y] = path.pts[path.pts.length - 1];
                v.x = x; v.y = y; v.depth = path.depthEnd + 0.01;
                v.flip = !!zRoom.Seats[i].flip;          // 테이블 쪽을 본다
                v.frame = row + (g.state == "eat" ? 2 : 1);
                const hop = v.order < 0.25 ? Math.sin(v.order / 0.25 * Math.PI) * 12 : 0;
                v.lift = zRoom.SitLift + hop + (g.state == "eat" ? Math.abs(Math.sin(g.t * 9)) * 3 : 0);
                // 참을성이 얼마 안 남으면 빨개진다
                if (g.state == "wait") {
                    const left = this.Shop.PatienceLeft(i);
                    if (left < 0.3) { const k = 0.25 * (0.5 + 0.5 * Math.sin(this.T * 12)); v.tint[1] = 1 - k; v.tint[2] = 1 - k; }
                }
            }
            v.scale[0] = v.flip ? -1 : 1;
        });
    }

    // 길 위의 거리 d 위치를 v 에 넣고, 그 구간 방향(화면)을 돌려준다
    AlongPath(path, d, v) {
        const { pts, len } = path;
        let s = 1;
        while (s < pts.length - 1 && len[s] < d) s++;
        const a = pts[s - 1], b = pts[s];
        const k = len[s] > len[s - 1] ? clamp01((d - len[s - 1]) / (len[s] - len[s - 1])) : 1;
        v.x = a[0] + (b[0] - a[0]) * k;
        v.y = a[1] + (b[1] - a[1]) * k;
        // 깊이 : 화면 좌표 → 칸 좌표 (c + r = (y - OY) / 35)
        v.depth = (v.y - zRoom.OY) / (zRoom.TileH / 2) + 0.01;
        return [b[0] - a[0], b[1] - a[1]];
    }

    // 접시 오브젝트 : 디저트 그림 · 진행 막대 · 글자
    UpdateTrays(dt) {
        this.TrayShake = Math.max(0, this.TrayShake - dt);
        const shake = this.TrayShake > 0 ? Math.sin(this.TrayShake * 60) * 8 * (this.TrayShake / 0.4) : 0;
        for (let i = 0; i < 2; i++) {
            const f = this.Shop.Tray[i];
            const tray = this.Obj("Tray" + i), food = this.Obj("TrayFood" + i);
            const bar = this.Obj("TrayBar" + i), text = this.Obj("TrayText" + i);
            this.TrayPop[i] = Math.max(0, this.TrayPop[i] - dt);
            tray.x = this.TrayBase[i].tray + shake;
            food.x = this.TrayBase[i].food + shake;

            const press = this.TrayPress[i] ? 0.92 : 1;
            tray.Scale[0] = tray.Scale[1] = press;
            if (!f) {
                food.Visible = false;
                bar.width = 0;
                text.res.SetText("빈 접시");
                continue;
            }
            food.Visible = true;
            food.Frame = f.k;
            const p = this.Shop.Progress(i);
            bar.width = 120 * p;
            const pop = this.TrayPop[i] > 0 ? Math.sin((1 - this.TrayPop[i] / 0.4) * Math.PI) * 0.3 : 0;
            if (f.done) {
                food.Color[3] = 1;
                bar.Color[0] = 0.45; bar.Color[1] = 0.82; bar.Color[2] = 0.6;
                text.res.SetText("완성!");
                const bob = 1 + Math.sin(this.T * 5 + i) * 0.04;
                food.Scale[0] = food.Scale[1] = (bob + pop) * press;
            } else {
                food.Color[3] = 0.35 + 0.5 * p;                        // 만들수록 진해진다
                bar.Color[0] = 1; bar.Color[1] = 0.48; bar.Color[2] = 0.64;
                text.res.SetText("만드는 중");
                const wob = 1 + Math.sin(this.T * 14) * 0.03;
                food.Scale[0] = food.Scale[1] = (wob * (0.7 + 0.3 * p) + pop) * press;
            }
        }
    }

    UpdateFx(dt) {
        for (const f of this.Fly) {
            if (f.delay > 0) { f.delay -= dt; continue; }
            f.t += dt;
            if (f.t >= f.dur && !f.done) { f.done = true; f.onArrive?.(); }
        }
        this.Fly = this.Fly.filter(f => !f.done);
        for (const t of this.Floats) t.t += dt;
        this.Floats = this.Floats.filter(t => t.t < 1);
        // 지갑 숫자 올리기
        const target = this.ShownCoinTarget;
        if (this.ShownCoin < target) {
            this.ShownCoin = Math.min(target, this.ShownCoin + Math.max(1, (target - this.ShownCoin) * dt * 8));
            this.Obj("CoinText").res.SetText(String(Math.round(this.ShownCoin)));
        }
    }

    AddFloat(text, x, y, tint = null, style = "Float") {
        this.Floats.push({ text, x, y, t: 0, tint: tint ? [...tint] : [1, 1, 1, 1], style });
    }

    // ---------------- 그리기 ----------------
    OnRenderAfter() {
        const ox = this.Pp.DrawX ?? this.Pp.x, oy = this.Pp.DrawY ?? this.Pp.y;
        const T = this.T;

        // 1) 벽 (위에서 내려온다)
        const wp = clamp01(T / 0.45), wy = (1 - outBack(wp)) * -60, wt = [1, 1, 1, wp];
        UICtrl.RenderRes(this.Res.WallL, ox + zRoom.OX - 350, oy + zRoom.OY - 230 + wy, 0, 350, 405, wt);
        UICtrl.RenderRes(this.Res.WallR, ox + zRoom.OX, oy + zRoom.OY - 230 + wy, 0, 350, 405, wt);

        // 2) 바닥 : 뒤 칸부터 (c + r 가 작은 칸부터), 두 색을 번갈아
        const N = zRoom.Size, tw = zRoom.TileW;
        for (let s = 0; s <= (N - 1) * 2; s++)
            for (let c = Math.max(0, s - N + 1); c <= Math.min(N - 1, s); c++) {
                const r = s - c;
                const tp = clamp01((T - 0.1 - s * 0.05) / 0.35);
                if (tp <= 0) continue;
                const [x, y] = zRoom.Iso(c, r);
                const drop = (1 - outBack(tp)) * -40;
                this.TileTint ??= [1, 1, 1, 1];
                this.TileTint[3] = tp;
                UICtrl.RenderRes(this.Res.Tiles, ox + x - tw / 2, oy + y + drop, (c + r) % 2, tw, zRoom.TileImgH, this.TileTint);
            }

        // 3) 가구 · 점원 · 손님 : 깊이(c + r) 순서로
        const list = this.DrawList;
        list.length = 0;
        for (const p of this.Props) list.push(p);
        for (const v of this.View) if (v.show) list.push(v);
        list.sort((a, b) => a.depth - b.depth);
        for (const it of list) {
            if (it.art) this.DrawProp(it, ox, oy, T);
            else this.DrawGuest(it, ox, oy);
        }

        // 4) 말풍선 (모든 그림 위)
        this.View.forEach((v, i) => { if (v.show) this.DrawBubble(v, i, ox, oy); });

        super.OnRenderAfter();
    }

    DrawProp(p, ox, oy, T) {
        const a = p.a;
        // 등장 : 뒤쪽 가구부터 차례로 떨어진다
        const k = clamp01((T - 0.5 - p.depth * 0.06) / 0.4);
        if (k <= 0) return;
        const drop = (1 - outBack(k)) * -70;
        p.tint[3] = k;
        const [fx, fy] = zRoom.Iso(p.c, p.r);
        const sc = p.scale, center = p.center ??= [a.ax / a.w, a.ay / a.h];   // 발밑을 기준으로 늘린다
        UICtrl.RenderRes(p.res, ox + fx - a.ax, oy + fy - a.ay + drop - (p.hop ?? 0), p.frame, a.w, a.h, p.tint, sc, 0, HALF, center);
    }

    DrawGuest(v, ox, oy) {
        const a = zRoom.Art.Guest;
        UICtrl.RenderRes(this.Res.Guest, ox + v.x - a.ax, oy + v.y - v.lift - a.ay, v.frame, a.w, a.h, v.tint, v.scale, 0, HALF, HALF);
    }

    // 말풍선 : 주문 디저트 + 남은 참을성 막대.  화나면 화난 구름
    DrawBubble(v, i, ox, oy) {
        const g = this.Shop.Seats[i];
        if (!g) return;
        const headY = oy + v.y - v.lift - 118, cx = ox + v.x;
        if (g.state == "angry") {
            const s = 56;
            UICtrl.RenderRes(this.Res.Foods, cx - s / 2 + Math.sin(this.T * 30) * 2, headY - s - 4, 5, s, s, WHITE);
            return;
        }
        if (g.state != "wait") return;

        const W = zRoom.BubbleW, H = zRoom.BubbleH;
        const pop = clamp01(v.order / 0.3), s = outBack(pop);            // 툭 튀어나온다
        const left = this.Shop.PatienceLeft(i);
        const shake = (v.shake > 0 ? Math.sin(v.shake * 50) * 6 : 0) + (left < 0.3 ? Math.sin(this.T * 25) * 1.5 : 0);
        const px = cx + shake, py = headY - zRoom.BubbleGap;              // 꼬리 끝 (늘리는 기준점)
        const R = (x, y, w, h, color, rad) => UICtrl.RenderTexture(UICtrl.RectTexture,
            px + (x - px) * s, py + (y - py) * s, w * s, h * s, color, undefined, undefined, 0, undefined, undefined, rad * s);

        const bx = px - W / 2, by = py - H - 12;
        // 맞는 디저트가 접시에 다 되어 있으면 금색 테두리로 알려 준다
        const ready = this.Shop.Tray.some(f => f && f.done && f.k == g.k);
        this.Border ??= [0, 0, 0, 1];
        if (ready) { const k = 0.5 + 0.5 * Math.sin(this.T * 8); this.Border[0] = 1; this.Border[1] = 0.72 + 0.15 * k; this.Border[2] = 0.2; }
        else { this.Border[0] = BROWN[0]; this.Border[1] = BROWN[1]; this.Border[2] = BROWN[2]; }
        R(px - 9, py - 18, 18, 18, this.Border, 9);                     // 꼬리 동그라미
        R(px - 6, py - 15, 12, 12, WHITE, 6);
        R(bx - 3, by - 3, W + 6, H + 6, this.Border, 24);
        R(bx, by, W, H, WHITE, 22);
        // 디저트 그림
        const fs = 62;
        UICtrl.RenderRes(this.Res.Foods, px + (bx + (W - fs) / 2 - px) * s, py + (by + 6 - py) * s, g.k, fs * s, fs * s, WHITE);
        // 참을성 막대 : 초록 → 노랑 → 빨강
        this.Bar ??= [0, 0, 0, 1];
        if (left > 0.5) { this.Bar[0] = 0.35 + (1 - left) * 2 * 0.6; this.Bar[1] = 0.8; }      // 초록 → 노랑
        else { this.Bar[0] = 0.95; this.Bar[1] = 0.3 + left; }                                  // 노랑 → 빨강
        this.Bar[2] = 0.35;
        R(bx + 10, by + H - 20, W - 20, 12, BAR_BACK, 6);
        if (left > 0) R(bx + 10, by + H - 20, (W - 20) * left, 12, this.Bar, 6);
    }

    // GameFx Paper 에서 부른다 : 날아가는 그림, 떠오르는 글자 (파티클 위)
    DrawFx(fxPaper) {
        const ox = fxPaper.DrawX ?? fxPaper.x, oy = fxPaper.DrawY ?? fxPaper.y;
        for (const f of this.Fly) {
            if (f.delay > 0) continue;
            const p = clamp01(f.t / f.dur), e = 1 - (1 - p) * (1 - p);
            const x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(p * Math.PI) * f.arc;
            const sz = f.size * (1 + Math.sin(p * Math.PI) * 0.25);
            UICtrl.RenderRes(this.Res.Foods, ox + x - sz / 2, oy + y - sz / 2, f.frame, sz, sz, WHITE);
        }
        for (const t of this.Floats) {
            const p = t.t, a = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
            t.tint[3] = a;
            const sc = p < 0.15 ? 0.5 + outBack(p / 0.15) * 0.5 : 1;
            UICtrl.RenderText(t.text, ox + t.x, oy + t.y - p * 60, t.style, { align: "center", valign: "middle", tint: t.tint, scale: sc });
        }
    }
}

export { zGameEvent };

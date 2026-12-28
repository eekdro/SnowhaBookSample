// 게임 화면 : 바다 배경 · 적 · 총알을 데이터 배열로 두고 직접 그린다 (Draw.txt '14. 직접 그리기')
//   그리는 순서 : OnRenderBefore(바다 → 적 → 내 총알) → 오브젝트(내 비행기) → OnRenderAfter(적 총알)
//   폭발 · 점수 글자 · 하트는 자식 Paper GameFx 에서 (총알 위에 보인다)
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { cShakeItem, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zRule, zGame, PlaySound } from "../Modules/Define.js";

const eEnemy = { Small: 0, Big: 1 };
const FRAME_PLAYER = 0, FRAME_PLAYER_HIT = 1, FRAME_SMALL = 2, FRAME_BIG = 3;    // planes.webp 칸
const FRAME_SHOT = 0, FRAME_ENEMY_SHOT = 1;                                      // items.webp 칸

class zGameEvent extends zPaperEventBase {
    Init() {
        this.BgRes = UICtrl.ResImage.find(r => r.Filename == "bg.webp");
        this.PlaneRes = UICtrl.ResImage.find(r => r.Filename == "planes.webp");
        this.ItemRes = UICtrl.ResImage.find(r => r.Filename == "items.webp");
        this.Shots = [];        // 내 총알 { used, x, y }
        this.Enemies = [];      // 적 { used, type, x, y, hp, t, fire, baseX, rot }
        this.EnemyShots = [];   // 적 총알 { used, x, y, vx, vy, t, scale:[1,1] }
        this.BgY = 0;
        this.White = [1, 1, 1, 1];
        this.ShotScale = [1, 1];
    }

    Open() {
        super.Open();
        this.Restart();
    }

    Close() {
        super.Close();
        if (this.Shake) { zUpdateCtrl.Remove(this.Shake); this.Shake = null; }
        this.Pp.x = 0; this.Pp.y = 0;
    }

    // 새 판 시작 (결과 창의 '다시 하기' 도 여기)
    Restart() {
        zGame.Score = 0;
        zGame.Hearts = zRule.HEARTS;
        for (const a of [this.Shots, this.Enemies, this.EnemyShots]) for (const o of a) o.used = false;
        this.Px = UICtrl.ScreenWidth / 2;
        this.Py = UICtrl.ScreenHeight - 200;
        this.Tilt = 0;
        this.FireTimer = 0;
        this.SmallTimer = 0.6;
        this.BigTimer = zRule.BIG_SPAWN * 0.6;
        this.Invincible = 0;
        this.HitFlash = 0;
        this.Playing = true;
        this.Dragging = false;
        const p = this.Player;
        if (p) { p.Visible = true; p.Frame = FRAME_PLAYER; p.Color = [1, 1, 1, 1]; p.Scale = [1, 1]; }
        this.SyncPlayer(0);
        UICtrl.Paper[eDf.GameFx].Event.Reset();
    }

    get Player() { return this.Pp.Obj[eDf.Game_Player]; }
    get Fx() { return UICtrl.Paper[eDf.GameFx].Event; }

    // ---------------- 입력 : 끌면 비행기가 같은 만큼 움직인다 ----------------
    OnDragStart(oj, index, x, y) { this.Dragging = true; }
    OnDragMove(x, y, dx, dy) {
        if (!this.Dragging || !this.Playing) return;
        const m = zRule.PLAYER_MARGIN;
        this.Px = Math.min(UICtrl.ScreenWidth - m, Math.max(m, this.Px + dx));
        this.Py = Math.min(UICtrl.ScreenHeight - m, Math.max(m + 80, this.Py + dy));
        this.MoveDx = (this.MoveDx ?? 0) + dx;
    }
    OnDragEnd(x, y, moved) { this.Dragging = false; }

    // ---------------- 매 프레임 ----------------
    Update(DeltaTime) {
        const dt = DeltaTime;
        this.BgY = (this.BgY + zRule.BG_SPEED * dt) % UICtrl.ScreenHeight;

        if (this.Playing) {
            this.UpdateFire(dt);
            this.UpdateSpawn(dt);
        }
        this.UpdateShots(dt);
        this.UpdateEnemies(dt);
        this.UpdateEnemyShots(dt);
        if (this.Playing) this.CheckHits();
        this.SyncPlayer(dt);
    }

    SyncPlayer(dt) {
        const p = this.Player;
        if (!p) return;
        // 좌우로 움직인 만큼 살짝 기울이기
        const target = Math.max(-0.35, Math.min(0.35, (this.MoveDx ?? 0) * 0.02));
        this.MoveDx = 0;
        this.Tilt += (target - this.Tilt) * Math.min(1, dt * 10);
        p.Rotation = this.Tilt;
        const s = zRule.PLAYER_SIZE;
        p.width = s; p.height = s;
        p.x = this.Px - s / 2;
        p.y = this.Py - s / 2;
        // 맞았을 때 잠깐 하얀 비행기
        if (this.HitFlash > 0) {
            this.HitFlash -= dt;
            p.Frame = Math.floor(this.HitFlash * 20) % 2 == 0 ? FRAME_PLAYER_HIT : FRAME_PLAYER;
            if (this.HitFlash <= 0) p.Frame = FRAME_PLAYER;
        }
        if (this.Invincible > 0) {
            this.Invincible -= dt;
            p.Color[3] = this.Invincible > 0 ? 0.45 + 0.45 * Math.abs(Math.sin(this.Invincible * 18)) : 1;
        }
    }

    UpdateFire(dt) {
        this.FireTimer -= dt;
        if (this.FireTimer > 0) return;
        this.FireTimer += zRule.FIRE_INTERVAL;
        if (this.FireTimer < 0) this.FireTimer = 0;
        let s = this.Shots.find(s => !s.used);
        if (!s) { s = {}; this.Shots.push(s); }
        Object.assign(s, { used: true, x: this.Px, y: this.Py - zRule.PLAYER_SIZE * 0.45 });
        PlaySound("Shoot", zRule.SHOOT_VOLUME);
    }

    UpdateSpawn(dt) {
        this.SmallTimer -= dt;
        if (this.SmallTimer <= 0) { this.SmallTimer += zRule.SMALL_SPAWN; this.Spawn(eEnemy.Small); }
        this.BigTimer -= dt;
        if (this.BigTimer <= 0) { this.BigTimer += zRule.BIG_SPAWN; this.Spawn(eEnemy.Big); }
    }

    Spawn(type) {
        const big = type == eEnemy.Big;
        const size = big ? zRule.BIG_SIZE : zRule.SMALL_SIZE;
        const x = size / 2 + 10 + Math.random() * (UICtrl.ScreenWidth - size - 20);
        let e = this.Enemies.find(e => !e.used);
        if (!e) { e = {}; this.Enemies.push(e); }
        Object.assign(e, {
            used: true, type, x, baseX: x, y: -size / 2, size,
            hp: big ? zRule.BIG_HP : zRule.SMALL_HP,
            speed: big ? zRule.BIG_SPEED : zRule.SMALL_SPEED,
            t: Math.random() * 10, fire: zRule.BIG_FIRE_INTERVAL * 0.5, rot: 0, flash: 0,
            tint: e.tint ?? [1, 1, 1, 1],
        });
    }

    UpdateShots(dt) {
        for (const s of this.Shots) if (s.used) {
            s.y -= zRule.SHOT_SPEED * dt;
            if (s.y < -60) s.used = false;
        }
    }

    UpdateEnemies(dt) {
        for (const e of this.Enemies) if (e.used) {
            e.t += dt;
            e.y += e.speed * dt;
            if (e.type == eEnemy.Small) {
                // 작은 적 : 좌우로 살랑살랑
                e.x = e.baseX + Math.sin(e.t * 2.5) * 40;
                e.rot = Math.cos(e.t * 2.5) * -0.15;
            } else {
                e.rot = Math.sin(e.t * 1.5) * 0.05;
                // 큰 적 : 화면 안에서 일정 간격으로 내 비행기를 향해 쏜다
                e.fire -= dt;
                if (e.fire <= 0 && this.Playing && e.y > 40 && e.y < UICtrl.ScreenHeight * 0.75) {
                    e.fire = zRule.BIG_FIRE_INTERVAL;
                    this.EnemyFire(e.x, e.y + e.size * 0.35);
                }
            }
            if (e.flash > 0) e.flash -= dt;
            if (e.y - e.size / 2 > UICtrl.ScreenHeight) e.used = false;
        }
    }

    EnemyFire(x, y) {
        const dx = this.Px - x, dy = this.Py - y;
        const len = Math.hypot(dx, dy) || 1;
        let b = this.EnemyShots.find(b => !b.used);
        if (!b) { b = { scale: [1, 1] }; this.EnemyShots.push(b); }
        Object.assign(b, { used: true, x, y, vx: dx / len * zRule.ENEMY_SHOT_SPEED, vy: dy / len * zRule.ENEMY_SHOT_SPEED, t: 0 });
        zParticleCtrl.Play("Spark", eDf.GameFx, x, y);
    }

    UpdateEnemyShots(dt) {
        const W = UICtrl.ScreenWidth, H = UICtrl.ScreenHeight;
        for (const b of this.EnemyShots) if (b.used) {
            b.t += dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            const s = 1 + Math.sin(b.t * 18) * 0.12;       // 두근두근
            b.scale[0] = s; b.scale[1] = s;
            if (b.x < -50 || b.x > W + 50 || b.y < -50 || b.y > H + 50) b.used = false;
        }
    }

    // ---------------- 충돌 ----------------
    CheckHits() {
        // 내 총알 → 적
        for (const s of this.Shots) if (s.used) {
            for (const e of this.Enemies) if (e.used) {
                const r = e.type == eEnemy.Big ? zRule.BIG_HIT_R : zRule.SMALL_HIT_R;
                if (Math.abs(s.x - e.x) < r + zRule.SHOT_W / 2 && Math.abs(s.y - e.y) < r + zRule.SHOT_H / 2) {
                    s.used = false;
                    e.hp--;
                    e.flash = 0.08;
                    if (e.hp <= 0) this.KillEnemy(e, true);
                    else zParticleCtrl.Play("Spark", eDf.GameFx, s.x, s.y);
                    break;
                }
            }
        }
        // 적 총알 → 나
        const pr = zRule.PLAYER_HIT_R;
        for (const b of this.EnemyShots) if (b.used) {
            if (Math.hypot(b.x - this.Px, b.y - this.Py) < pr + zRule.ENEMY_SHOT_HIT_R) {
                if (this.Invincible > 0) continue;
                b.used = false;
                this.Hurt();
                if (!this.Playing) return;
            }
        }
        // 적 몸통 → 나 (부딪힌 적도 터진다. 점수는 없음)
        for (const e of this.Enemies) if (e.used) {
            const r = e.type == eEnemy.Big ? zRule.BIG_HIT_R : zRule.SMALL_HIT_R;
            if (Math.hypot(e.x - this.Px, e.y - this.Py) < pr + r) {
                if (this.Invincible > 0) continue;
                this.KillEnemy(e, false);
                this.Hurt();
                if (!this.Playing) return;
            }
        }
    }

    KillEnemy(e, scored) {
        e.used = false;
        const big = e.type == eEnemy.Big;
        PlaySound("Boom", big ? 1 : 0.7);
        this.Fx.Explode(e.x, e.y, e.size * (big ? 1.2 : 1), big);
        if (scored) {
            const add = big ? zRule.BIG_SCORE : zRule.SMALL_SCORE;
            zGame.Score += add;
            this.Fx.FloatScore(e.x, e.y - e.size * 0.3, add, big);
            this.Fx.SetScore(zGame.Score, true);
        }
        if (big) this.ShakeScreen(12);
    }

    Hurt() {
        zGame.Hearts--;
        PlaySound("Hurt");
        this.HitFlash = 0.4;
        this.Invincible = zRule.HURT_INVINCIBLE;
        zParticleCtrl.Play("Hurt", eDf.GameFx, this.Px, this.Py);
        this.Fx.LoseHeart(zGame.Hearts);
        this.ShakeScreen(16);
        if (zGame.Hearts <= 0) this.GameOver();
    }

    GameOver() {
        this.Playing = false;
        this.Dragging = false;
        const p = this.Player;
        zUpdateUtil.OnceTimer(0.25, () => {
            if (!this.Pp.Visible || this.Playing) return;
            PlaySound("Boom");
            this.Fx.Explode(this.Px, this.Py, zRule.PLAYER_SIZE * 1.4, true);
            if (p) p.Visible = false;
            this.ShakeScreen(20);
        });
        zUpdateUtil.OnceTimer(zRule.GAMEOVER_DELAY, () => {
            if (!this.Pp.Visible || this.Playing) return;
            UICtrl.Paper[eDf.Result].Event.Open();
        });
    }

    ShakeScreen(power) {
        if (this.Shake) { this.Shake.Finish?.(); this.Shake.Update?.(0); zUpdateCtrl.Remove(this.Shake); }
        this.Pp.x = 0; this.Pp.y = 0;
        this.Shake = new cShakeItem(this.Pp, 4, power);
        zUpdateCtrl.Add(this.Shake, 0, null, null, null, () => { this.Shake = null; });
    }

    // ---------------- 그리기 ----------------
    OnRenderBefore() {
        super.OnRenderBefore();
        const ox = this.Pp.DrawX ?? this.Pp.x, oy = this.Pp.DrawY ?? this.Pp.y;
        const W = UICtrl.ScreenWidth, H = UICtrl.ScreenHeight;
        // 바다 : 두 장을 이어 붙여 아래로 흐른다 (흔들릴 때 가장자리가 비지 않게 조금 크게)
        const y0 = Math.round(this.BgY);
        UICtrl.RenderRes(this.BgRes, ox - 24, oy + y0 - H, 0, W + 48, H + 1);
        UICtrl.RenderRes(this.BgRes, ox - 24, oy + y0, 0, W + 48, H + 1);
        // 적
        for (const e of this.Enemies) if (e.used) {
            const f = e.type == eEnemy.Big ? FRAME_BIG : FRAME_SMALL;
            const c = e.flash > 0 ? 2 : 1;
            e.tint[0] = c; e.tint[1] = c; e.tint[2] = c;
            UICtrl.RenderRes(this.PlaneRes, ox + e.x - e.size / 2, oy + e.y - e.size / 2, f, e.size, e.size, e.tint, undefined, e.rot);
        }
        // 내 총알 (items.webp 칸 안의 총알 그림은 칸 폭의 절반쯤이라 칸을 더 넓게 그린다)
        const sw = zRule.SHOT_W * 2.2, sh = zRule.SHOT_H * 1.08;
        for (const s of this.Shots) if (s.used)
            UICtrl.RenderRes(this.ItemRes, ox + s.x - sw / 2, oy + s.y - sh / 2, FRAME_SHOT, sw, sh, this.White, this.ShotScale);
    }

    OnRenderAfter() {
        const ox = this.Pp.DrawX ?? this.Pp.x, oy = this.Pp.DrawY ?? this.Pp.y;
        const bs = zRule.ENEMY_SHOT_SIZE;
        for (const b of this.EnemyShots) if (b.used)
            UICtrl.RenderRes(this.ItemRes, ox + b.x - bs / 2, oy + b.y - bs / 2, FRAME_ENEMY_SHOT, bs, bs, this.White, b.scale, b.t * 6);
        super.OnRenderAfter();
    }
}
export { zGameEvent };

// =====================================================================
// World3D : 3D 밤길 (맨 아래 Paper). 길 · 여우 · 장애물 · 별을 그리고 달리기 규칙을 맡는다.
// 입력 : 화면 전체 Pad 를 밀기(옆 = 옆 길, 위 = 뛰기), 화살표 키
// =====================================================================
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zUpdateUtil } from "snowha/zUpdateItems.js";
import * as THREE from "../Modules/Three.js";
import { SPEED, LANE_W, LANE_TIME, JUMP, SEE, ROW, SPAWN, SIZE, STAR_HIT, RESULT_DELAY } from "../Modules/Define.js";
import { MakeRow, RowGap, LOW, TALL } from "../Modules/Road.js";
import { zGame } from "../Modules/Game.js";

const LANES = [-LANE_W, 0, LANE_W];
const CAM = { y: 4.2, z: 8, lookY: 0.9, lookZ: -10, fov: 66, follow: 0.4 };
const SKY = 0x2b1752;              // 보라색 밤하늘 = 안개 색
const SWIPE = 45;                  // 이만큼(px) 밀면 한 번 움직인다
const DASH = 4;                    // 길 금 간격 (m)
const DECO_SPAN = SPAWN + 30;      // 나무 · 가로등이 돌아오는 길이

class zWorld3DEvent extends zPaperEventBase {
    Init() {
        this.State = "title";       // title → play → dead
        this.Speed = SPEED.title; this.Dist = 0; this.Stars = 0; this.T = 0;
        this.Rows = [];
        if (UICtrl.UseEditor) return;   // 편집 화면에서는 3D 를 만들지 않는다

        UICtrl.ClearColor = [0, 0, 0, 0];
        const cv = this.Canvas = document.createElement("canvas");
        cv.style.pointerEvents = "none";
        UICtrl.gc.before(cv);
        this.Renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
        this.Scene = new THREE.Scene();
        this.Scene.background = new THREE.Color(SKY);
        this.Scene.fog = new THREE.Fog(SKY, 22, SEE + CAM.z);           // 여우 앞 SEE(75m) 에서 완전히 가려진다
        this.Camera = new THREE.PerspectiveCamera(CAM.fov, UICtrl.ScreenWidth / UICtrl.ScreenHeight, 0.1, 400);
        this.Scene.add(new THREE.HemisphereLight(0xc0a8ff, 0x2a1640, 1.7));
        const moonLight = new THREE.DirectionalLight(0xffe2c4, 1.5);
        moonLight.position.set(-4, 8, 3);
        this.Scene.add(moonLight);

        this.V = new THREE.Vector3(); this.Out = [0, 0];
        this.Shake = 0;
        this.BuildWorld();
        this.BuildFox();
        this.Pool = { crate: [], wall: [], star: [] };
        this.Reset();
        this.Renderer.compile(this.Scene, this.Camera);
    }

    // ------------------------------------------------------------ 만들기
    Mat(color, basic = false, extra = {}) {
        return basic ? new THREE.MeshBasicMaterial({ color, ...extra })
                     : new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
    }
    Mesh(geo, mat, x = 0, y = 0, z = 0, parent = this.Scene) {
        const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
    }

    BuildWorld() {
        const S = this.Scene, roadW = LANE_W * 3 + 0.6;
        // 땅과 길 세 개
        const ground = this.Mesh(new THREE.PlaneGeometry(160, 300), this.Mat(0x22113f), 0, 0, -110);
        ground.rotation.x = -Math.PI / 2;
        const road = this.Mesh(new THREE.PlaneGeometry(roadW, 300), this.Mat(0x3b2370), 0, 0.01, -110);
        road.rotation.x = -Math.PI / 2;
        for (const i of [0, 2]) {   // 가운데 길만 살짝 다른 색
            const lane = this.Mesh(new THREE.PlaneGeometry(LANE_W - 0.1, 300), this.Mat(0x34205f), LANES[i], 0.015, -110);
            lane.rotation.x = -Math.PI / 2;
        }
        // 길 가장자리 빛 줄
        for (const s of [-1, 1]) this.Mesh(new THREE.BoxGeometry(0.14, 0.06, 300), this.Mat(0xff9ad5, true), s * roadW / 2, 0.04, -110);
        // 길 사이 점선 (흘러간다)
        this.Dashes = new THREE.Group(); S.add(this.Dashes);
        const dashGeo = new THREE.BoxGeometry(0.12, 0.03, 1.6), dashMat = this.Mat(0xc9aaff, true);
        for (let z = 12; z > -SPAWN - 12; z -= DASH)
            for (const s of [-1, 1]) this.Mesh(dashGeo, dashMat, s * LANE_W / 2, 0.03, z, this.Dashes);

        // 나무와 덤불, 가로등 (흘러가다 뒤로 돌아온다)
        this.Deco = [];
        const trunk = new THREE.CylinderGeometry(0.15, 0.22, 1.2, 6), trunkMat = this.Mat(0x3a2240);
        const leaf1 = new THREE.ConeGeometry(1.3, 2.2, 7), leaf2 = new THREE.ConeGeometry(0.95, 1.8, 7);
        const leafMats = [this.Mat(0x3d3488), this.Mat(0x4b3a9a), this.Mat(0x2f4a86)];
        const bush = new THREE.IcosahedronGeometry(0.8, 0), bushMat = this.Mat(0x4a2f8a);
        const post = new THREE.CylinderGeometry(0.07, 0.09, 3.2, 6), postMat = this.Mat(0x5b4a7a);
        const bulb = new THREE.SphereGeometry(0.22, 10, 8), bulbMat = this.Mat(0xffd27a, true);
        const halo = new THREE.SphereGeometry(0.55, 12, 10), haloMat = this.Mat(0xffb860, true, { transparent: true, opacity: 0.22, depthWrite: false });
        for (let i = 0; i < 46; i++) {
            const g = new THREE.Group(), side = i % 2 ? 1 : -1;
            const z = -Math.random() * DECO_SPAN + 12;
            if (i % 3 == 2) {   // 덤불
                this.Mesh(bush, bushMat, 0, 0.4, 0, g).scale.set(1, 0.7, 1);
                g.position.set(side * (5.2 + Math.random() * 3), 0, z);
            } else {            // 나무
                const leafMat = leafMats[i % leafMats.length];
                this.Mesh(trunk, trunkMat, 0, 0.6, 0, g);
                this.Mesh(leaf1, leafMat, 0, 2.0, 0, g);
                this.Mesh(leaf2, leafMat, 0, 3.1, 0, g);
                const s = 0.8 + Math.random() * 0.7; g.scale.set(s, s, s);
                g.position.set(side * (6.5 + Math.random() * 9), 0, z);
                g.rotation.y = Math.random() * 6;
            }
            S.add(g); this.Deco.push(g);
        }
        this.Lamps = [];
        for (let z = 6, i = 0; z > -DECO_SPAN + 12; z -= 18, i++) {
            const g = new THREE.Group(), side = i % 2 ? 1 : -1;
            this.Mesh(post, postMat, 0, 1.6, 0, g);
            this.Mesh(bulb, bulbMat, 0, 3.3, 0, g);
            this.Lamps.push(this.Mesh(halo, haloMat, 0, 3.3, 0, g));
            g.position.set(side * (roadW / 2 + 1.0), 0, z);
            S.add(g); this.Deco.push(g);
        }
        // 반딧불
        this.Flies = [];
        const flyGeo = new THREE.SphereGeometry(0.07, 6, 4), flyMat = this.Mat(0xfff08a, true);
        for (let i = 0; i < 24; i++) {
            const f = this.Mesh(flyGeo, flyMat, (i % 2 ? 1 : -1) * (4.5 + Math.random() * 6), 0.6 + Math.random() * 2.5, -Math.random() * 60 + 6);
            f.userData = { base: f.position.y, ph: Math.random() * 6 };
            this.Flies.push(f);
        }
        // 하늘 : 별과 달 (안개를 받지 않는다)
        const pts = [];
        for (let i = 0; i < 700; i++) {
            const a = Math.random() * Math.PI * 2, e = 0.05 + Math.random() * 1.2, r = 190;
            pts.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, -Math.abs(Math.sin(a) * Math.cos(e) * r) - 20);
        }
        const skyGeo = new THREE.BufferGeometry();
        skyGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
        this.SkyMat = new THREE.PointsMaterial({ color: 0xfff6e0, size: 1.3, fog: false, transparent: true });
        S.add(new THREE.Points(skyGeo, this.SkyMat));
        this.Mesh(new THREE.SphereGeometry(9, 24, 16), this.Mat(0xfff1c2, true, { fog: false }), -45, 60, -210);
        this.Mesh(new THREE.SphereGeometry(15, 24, 16), this.Mat(0xffe0a0, true, { fog: false, transparent: true, opacity: 0.15 }), -45, 60, -212);
    }

    BuildFox() {
        const orange = this.Mat(0xff8a2a), cream = this.Mat(0xfff0dc), dark = this.Mat(0x4a2410);
        const F = this.Fox = new THREE.Group(); this.Scene.add(F);
        const body = this.Body = new THREE.Group(); F.add(body);
        this.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.9), orange, 0, 0.64, 0, body);
        this.Mesh(new THREE.BoxGeometry(0.74, 0.62, 0.62), orange, 0, 1.14, -0.38, body);       // 큰 머리 (아기)
        this.Mesh(new THREE.BoxGeometry(0.82, 0.24, 0.42), cream, 0, 0.98, -0.46, body);        // 볼
        for (const s of [-1, 1]) {
            const ear = this.Mesh(new THREE.ConeGeometry(0.17, 0.38, 4), orange, s * 0.24, 1.62, -0.36, body);
            ear.rotation.y = Math.PI / 4; ear.rotation.z = -s * 0.15;
            const tip = this.Mesh(new THREE.ConeGeometry(0.075, 0.13, 4), dark, s * 0.264, 1.77, -0.36, body);
            tip.rotation.y = Math.PI / 4; tip.rotation.z = -s * 0.15;
        }
        // 꼬리 : 뒤로 비스듬히 솟은 복슬 꼬리 + 흰 끝
        const tail = this.Tail = new THREE.Group(); tail.position.set(0, 0.74, 0.42); body.add(tail);
        this.Mesh(new THREE.CylinderGeometry(0.2, 0.09, 0.62, 7), orange, 0, 0.31, 0, tail);
        this.Mesh(new THREE.ConeGeometry(0.2, 0.32, 7), this.Mat(0xffffff), 0, 0.78, 0, tail);   // 흰 꼬리 끝
        tail.rotation.x = 0.45;
        // 다리 4개 (위쪽을 축으로 흔든다)
        this.Legs = [];
        const legGeo = new THREE.BoxGeometry(0.16, 0.42, 0.16);
        for (const [x, z] of [[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.3], [0.2, 0.3]]) {
            const p = new THREE.Group(); p.position.set(x, 0.44, z); body.add(p);
            this.Mesh(legGeo, dark, 0, -0.21, 0, p);
            this.Legs.push(p);
        }
        // 발밑 그림자
        this.Shadow = this.Mesh(new THREE.CircleGeometry(0.55, 20), this.Mat(0x000000, true, { transparent: true, opacity: 0.35, depthWrite: false }), 0, 0.03, 0);
        this.Shadow.rotation.x = -Math.PI / 2;
        // 부딪혔을 때 머리 위를 도는 별
        this.Dizzy = new THREE.Group(); this.Dizzy.position.set(0, 2.0, -0.3); F.add(this.Dizzy);
        for (let i = 0; i < 3; i++) {
            const s = this.Mesh(this.StarGeo(), this.Mat(0xffe066, true), Math.cos(i * 2.09) * 0.5, 0, Math.sin(i * 2.09) * 0.5, this.Dizzy);
            s.scale.setScalar(0.4);
        }
        this.Dizzy.visible = false;
    }

    StarGeo() {
        if (this._starGeo) return this._starGeo;
        const sh = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
            const r = i % 2 ? 0.2 : 0.46, a = i / 10 * Math.PI * 2 + Math.PI / 2;
            i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        const g = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1 });
        g.center();
        return this._starGeo = g;
    }

    // 장애물 · 별 묶음 만들기 (돌려 쓴다)
    MakeCrate() {
        const [w, h, d] = SIZE.LOW, g = new THREE.Group();
        this._crateMat ??= [this.Mat(0xd08f4e), this.Mat(0x8a5a2a)];
        const [wood, plank] = this._crateMat;
        this.Mesh(new THREE.BoxGeometry(w, h, d), wood, 0, h / 2, 0, g);
        for (const y of [0.12, h - 0.12]) this.Mesh(new THREE.BoxGeometry(w + 0.04, 0.12, d + 0.04), plank, 0, y, 0, g);
        for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) this.Mesh(new THREE.BoxGeometry(0.12, h, d + 0.05), plank, x, h / 2, 0, g);
        return g;
    }
    MakeWall() {
        const [w, h, d] = SIZE.TALL, g = new THREE.Group();
        this._wallMat ??= [this.Mat(0x7b47c4), this.Mat(0x5a2f9a), this.Mat(0xff9ad5, true)];
        const [brick, line, glow] = this._wallMat;
        this.Mesh(new THREE.BoxGeometry(w, h, d), brick, 0, h / 2, 0, g);
        for (let y = 0.5; y < h - 0.2; y += 0.55) this.Mesh(new THREE.BoxGeometry(w + 0.02, 0.06, d + 0.02), line, 0, y, 0, g);
        this.Mesh(new THREE.BoxGeometry(w + 0.12, 0.16, d + 0.12), glow, 0, h + 0.08, 0, g);
        return g;
    }
    MakeStar() {
        this._starMat ??= new THREE.MeshLambertMaterial({ color: 0xffd84a, emissive: 0x9a6a00, flatShading: true });
        return new THREE.Mesh(this.StarGeo(), this._starMat);
    }
    Take(kind) {
        const pool = this.Pool[kind];
        let m = pool.find(o => !o.userData.used);
        if (!m) {
            m = kind == "crate" ? this.MakeCrate() : kind == "wall" ? this.MakeWall() : this.MakeStar();
            this.Scene.add(m); pool.push(m);
        }
        m.userData.used = true; m.visible = true; m.scale.setScalar(1);
        return m;
    }
    Give(m) { m.userData.used = false; m.visible = false; }

    // ------------------------------------------------------------ 한 판
    Reset() {
        for (const r of this.Rows) { r.items.forEach(it => this.Give(it.mesh)); if (r.star) this.Give(r.star.mesh); }
        this.Rows = [];
        this.Lane = 1; this.X = 0; this.Y = 0;
        this.Jumping = false; this.JumpT = 0; this.Squash = 0;
        this.Dist = 0; this.Stars = 0; this.Phase = 0; this.DeadT = 0;
        if (this.Fox) {
            this.Fox.position.set(0, 0, 0); this.Fox.rotation.set(0, 0, 0);
            this.Body.scale.set(1, 1, 1); this.Dizzy.visible = false;
        }
    }

    StartRun() {
        this.Reset();
        this.State = "play";
        this.Speed = SPEED.start;
        if (!this.Scene) return;
        for (let z = -ROW.first; z > -SPAWN; z -= RowGap(this.Speed, ROW)) this.SpawnRow(z);
    }

    SpawnRow(z) {
        const { row, star, starY } = MakeRow();
        const r = { z, row, items: [], star: null };
        row.forEach((b, i) => {
            if (b != LOW && b != TALL) return;
            const mesh = this.Take(b == LOW ? "crate" : "wall");
            mesh.position.set(LANES[i], 0, z);
            r.items.push({ mesh, lane: i, type: b });
        });
        if (star >= 0) {
            const mesh = this.Take("star");
            mesh.position.set(LANES[star], starY, z);
            r.star = { mesh, lane: star, y: starY, got: false };
        }
        this.Rows.push(r);
    }

    Move(d) {
        if (this.State != "play") return;
        const n = Math.max(0, Math.min(2, this.Lane + d));
        if (n == this.Lane) { this.Shake = Math.max(this.Shake, 0.08); return; }   // 끝 길 : 살짝 흔들림
        this.Lane = n;
        zGame.Sound("Lane", 0.8);
        this.PlayAt("LaneSwish", this.X, 0.2, 0);
    }
    Jump() {
        if (this.State != "play" || this.Jumping) return;
        this.Jumping = true; this.JumpT = 0;
        zGame.Sound("Jump");
        this.PlayAt("JumpDust", this.X, 0, 0.2);
    }

    Crash() {
        this.State = "dead"; this.DeadT = 0;
        this.Jumping = false;
        zGame.Sound("Crash");
        zGame.Bgm(false);
        this.Shake = 0.6;
        this.PlayAt("Crash", this.X, 1.0, -0.4);
        this.Dizzy.visible = true;
        zUpdateUtil.OnceTimer(RESULT_DELAY, () => UICtrl.Paper[eDf.Result].Event.Show(Math.floor(this.Dist), this.Stars));
    }

    GetStar(r) {
        r.star.got = true;
        this.Stars++;
        zGame.Sound("Star", 0.9);
        const p = r.star.mesh.position;
        this.PlayAt("StarGet", p.x, p.y, p.z);
        r.star.pop = 0;                                   // 커지며 사라지기
        UICtrl.Paper[eDf.HUD].Event.OnStar(this.Stars);
    }

    // 3D 위치에 Snowha 파티클 (World3D Paper 층 = 3D 바로 위, UI 아래)
    PlayAt(name, x, y, z) {
        if (!this.Camera) return;
        this.Camera.updateMatrixWorld();
        this.V.set(x, y, z).project(this.Camera);
        if (this.V.z < -1 || this.V.z > 1) return;
        zParticleCtrl.Play(name, eDf.World3D, (this.V.x + 1) / 2 * UICtrl.ScreenWidth, (1 - this.V.y) / 2 * UICtrl.ScreenHeight);
    }

    // ------------------------------------------------------------ 매 프레임
    Update(dt) {
        this.T += dt;
        if (this.State == "play") {
            this.Speed = Math.min(SPEED.max, this.Speed + SPEED.accel * dt);
            this.Dist += this.Speed * dt;
        } else if (this.State == "title") this.Speed = SPEED.title;
        else this.Speed = Math.max(0, this.Speed - this.Speed * 6 * dt);   // 부딪히면 빠르게 멈춘다
        if (!this.Scene) return;
        const move = this.Speed * dt;

        // 배경 흐르기
        this.Dashes.position.z = (this.Dashes.position.z + move) % DASH;
        for (const g of this.Deco) { g.position.z += move; if (g.position.z > 14) g.position.z -= DECO_SPAN; }
        for (const f of this.Flies) {
            f.position.z += move * 0.6; if (f.position.z > 8) f.position.z -= 66;
            f.position.y = f.userData.base + Math.sin(this.T * 1.7 + f.userData.ph) * 0.3;
        }
        const glow = 0.18 + Math.sin(this.T * 3) * 0.06;
        for (const h of this.Lamps) h.material.opacity = glow;
        this.SkyMat.opacity = 0.8 + Math.sin(this.T * 2.3) * 0.2;

        // 장애물 줄
        for (const r of this.Rows) {
            r.z += move;
            r.items.forEach(it => it.mesh.position.z = r.z);
            if (r.star) {
                const s = r.star.mesh;
                s.position.z = r.z;
                s.rotation.y += 3 * dt;
                if (r.star.pop != null) {                   // 먹은 별 : 커지며 사라진다
                    r.star.pop += dt * 5;
                    s.scale.setScalar(1 + r.star.pop);
                    s.position.y = r.star.y + r.star.pop * 0.5;
                    if (r.star.pop >= 1) { s.visible = false; r.star.pop = null; }
                } else if (!r.star.got) s.position.y = r.star.y + Math.sin(this.T * 4 + r.z) * 0.12;
            }
        }
        if (this.State == "play") this.Collide();
        while (this.Rows.length && this.Rows[0].z > CAM.z + 2) {
            const r = this.Rows.shift();
            r.items.forEach(it => this.Give(it.mesh)); if (r.star) this.Give(r.star.mesh);
        }
        if (this.State == "play") {
            const last = this.Rows[this.Rows.length - 1];
            const gap = RowGap(this.Speed, ROW);
            if (!last) this.SpawnRow(-SPAWN);
            else if (last.z - gap >= -SPAWN) this.SpawnRow(last.z - gap);
        }

        this.UpdateFox(dt);
        this.UpdateCamera(dt);
    }

    Collide() {
        const fd = SIZE.FOX[2];
        for (const r of this.Rows) {
            for (const it of r.items) {
                const [w, h, d] = it.type == LOW ? SIZE.LOW : SIZE.TALL;
                if (Math.abs(r.z) > (d + fd) / 2 * 0.9) continue;
                if (Math.abs(LANES[it.lane] - this.X) > (w + SIZE.FOX[0]) / 2 * 0.85) continue;
                if (it.type == TALL || this.Y < h * 0.9) { this.Crash(); return; }
            }
            const s = r.star;
            if (s && !s.got && Math.abs(r.z) < STAR_HIT && Math.abs(LANES[s.lane] - this.X) < STAR_HIT
                && Math.abs(s.y - (this.Y + 0.7)) < 1.0) this.GetStar(r);
        }
    }

    UpdateFox(dt) {
        const F = this.Fox;
        if (this.State == "dead") {                         // 뒤로 콩 넘어지고 머리 위로 별이 돈다
            this.DeadT += dt;
            const k = Math.min(1, this.DeadT * 3);
            F.rotation.x = k * 0.5; F.position.z = k * 0.6;
            F.position.y = Math.max(0, Math.sin(Math.min(1, this.DeadT * 2.5) * Math.PI) * 0.5) + this.Y * (1 - k);
            this.Dizzy.rotation.y += dt * 5;
            this.Shadow.position.set(this.X, 0.03, F.position.z);
            return;
        }
        // 옆 길로 : LANE_TIME 동안 일정한 속도로
        const tx = LANES[this.Lane], step = LANE_W / LANE_TIME * dt;
        this.X += Math.max(-step, Math.min(step, tx - this.X));
        // 뛰기
        if (this.Jumping) {
            this.JumpT += dt;
            const p = this.JumpT / JUMP.time;
            if (p >= 1) { this.Jumping = false; this.Y = 0; this.Squash = 1; }
            else this.Y = JUMP.height * 4 * p * (1 - p);
        }
        this.Squash = Math.max(0, this.Squash - dt * 6);
        // 달리기 동작
        this.Phase += dt * (6 + this.Speed * 0.55);
        const swing = this.Jumping ? 0 : Math.sin(this.Phase) * 0.9;
        this.Legs[0].rotation.x = this.Legs[3].rotation.x = swing;
        this.Legs[1].rotation.x = this.Legs[2].rotation.x = -swing;
        if (this.Jumping) this.Legs.forEach((l, i) => l.rotation.x = i < 2 ? -0.8 : 0.8);   // 공중에서 다리를 쭉
        const bob = this.Jumping ? 0 : Math.abs(Math.sin(this.Phase)) * 0.07;
        F.position.set(this.X, this.Y + bob, 0);
        F.rotation.z = (this.X - tx) * 0.12;                 // 옮길 때 기울기
        F.rotation.x = this.Jumping ? -0.15 : 0;
        this.Tail.rotation.z = Math.sin(this.T * 9) * 0.3;
        const sq = this.Squash * 0.25;
        this.Body.scale.set(1 + sq, 1 - sq, 1 + sq);         // 착지할 때 납작
        this.Shadow.position.set(this.X, 0.03, 0);
        const ss = 1 - this.Y / JUMP.height * 0.45;
        this.Shadow.scale.set(ss, ss, ss);
    }

    UpdateCamera(dt) {
        const C = this.Camera;
        this.Shake = Math.max(0, this.Shake - dt * 1.2);
        const sx = (Math.random() - 0.5) * this.Shake, sy = (Math.random() - 0.5) * this.Shake;
        const cx = this.X * CAM.follow;
        C.position.set(cx + sx, CAM.y + sy, CAM.z);
        C.lookAt(cx * 0.8, CAM.lookY, CAM.lookZ);
        // 빨라질수록 시야를 조금 넓혀 속도감
        const fov = CAM.fov + (this.Speed - SPEED.start) / (SPEED.max - SPEED.start) * 6 * (this.State == "play" ? 1 : 0);
        if (Math.abs(C.fov - fov) > 0.01) { C.fov += (fov - C.fov) * Math.min(1, dt * 3); C.updateProjectionMatrix(); }
    }

    OnRenderBefore() {
        super.OnRenderBefore();
        if (!this.Renderer) return;
        const s = UICtrl.RenderScale || 1;
        if (this.Renderer.getPixelRatio() !== s || !this.Sized) {
            this.Renderer.setPixelRatio(s);
            this.Renderer.setSize(UICtrl.ScreenWidth, UICtrl.ScreenHeight, false);
            this.Sized = true;
        }
        this.Renderer.render(this.Scene, this.Camera);
    }

    // ------------------------------------------------------------ 입력
    OnDragStart(oj, index, x, y) { this.DragFrom = [x, y]; this.DragUsed = false; }
    OnDragMove(x, y) {
        if (!this.DragFrom || this.DragUsed) return;
        const dx = x - this.DragFrom[0], dy = y - this.DragFrom[1];
        if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
        this.DragUsed = true;                              // 한 번 밀면 한 번만
        if (Math.abs(dx) > Math.abs(dy)) this.Move(dx > 0 ? 1 : -1);
        else if (dy < 0) this.Jump();
    }
    OnDragEnd() { this.DragFrom = null; }

    OnKey(e) {
        if (e.type && e.type != "keydown") return;
        if (e.repeat) return;
        const k = e.code || e.key;
        if (this.State == "title") {
            if (k == "Enter" || k == "Space") UICtrl.Paper[eDf.Title].Event.Start();
            return;
        }
        if (this.State == "dead") {
            if (k == "Enter" || k == "Space") UICtrl.Paper[eDf.Result].Event.Retry();
            return;
        }
        if (k == "ArrowLeft" || k == "KeyA") this.Move(-1);
        else if (k == "ArrowRight" || k == "KeyD") this.Move(1);
        else if (k == "ArrowUp" || k == "KeyW" || k == "Space") this.Jump();
        e.preventDefault?.();
    }
}
export { zWorld3DEvent };

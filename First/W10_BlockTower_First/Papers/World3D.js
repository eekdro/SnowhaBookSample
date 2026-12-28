// 3D 장면과 탑 쌓기 규칙 (맨 아래 Paper). 화면 전체 터치 / 스페이스로 블록을 멈춘다.
import { zDebug } from "snowha/SnowhaDebug.js?version=1";
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zUpdateUtil } from "snowha/zUpdateItems.js";
import * as THREE from "../Modules/Three.js";
import { zRule, zGame, eGameState, PlaySound } from "../Modules/Define.js";

const BASE_ANGLE = Math.PI / 4;   // 비스듬히 내려다보는 방향 (수평 각)
const ELEVATION = 0.62;           // 내려다보는 각 (라디안, 약 35도)

class zWorld3DEvent extends zPaperEventBase {
    Init() {
        if (UICtrl.UseEditor) return;   // 편집 화면에서는 3D 를 만들지 않는다
        UICtrl.ClearColor = [0, 0, 0, 0];

        const cv = document.createElement("canvas");
        cv.style.pointerEvents = "none";
        UICtrl.gc.before(cv);
        this.Canvas = cv;
        this.Renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
        this.Renderer.shadowMap.enabled = true;
        this.Renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        this.Scene = new THREE.Scene();
        this.SkyColor = new THREE.Color(zRule.SKY[0][1]);
        this.Scene.background = this.SkyColor;

        const vh = zRule.VIEW_HEIGHT, vw = vh * UICtrl.ScreenWidth / UICtrl.ScreenHeight;
        this.Camera = new THREE.OrthographicCamera(-vw / 2, vw / 2, vh / 2, -vh / 2, 0.1, 200);

        // 조명 : 하늘빛 + 해
        this.Hemi = new THREE.HemisphereLight(0xffffff, 0x9a86c8, 1.7);
        this.Scene.add(this.Hemi);
        this.Sun = new THREE.DirectionalLight(0xffffff, 2.3);
        this.Sun.castShadow = true;
        this.Sun.shadow.mapSize.set(1024, 1024);
        const sc = this.Sun.shadow.camera;
        sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 50;
        this.Sun.shadow.bias = -0.0008;
        this.Scene.add(this.Sun, this.Sun.target);

        // 다시 쓰는 객체들
        this.BoxGeo = new THREE.BoxGeometry(1, 1, 1);
        const ring = new THREE.RingGeometry(0.64, 0.71, 4, 1);
        ring.rotateZ(Math.PI / 4); ring.rotateX(-Math.PI / 2);
        this.RingGeo = ring;
        this.V = new THREE.Vector3();
        this.Look = new THREE.Vector3();
        this.TmpColor = new THREE.Color();
        this.SunWarm = new THREE.Color(0xffb27a);
        this.Pos2D = [0, 0];

        this.Time = 0;
        this.Angle = BASE_ANGLE;
        this.Shake = 0;
        this.Blocks = [];    // 쌓인 블록 { mesh, x, z, w, d, y }  (0 번 = 섬 위 분홍 상자)
        this.Debris = [];    // 떨어지는 조각
        this.Effects = [];   // 빛 고리 · 반짝임 · 착지 출렁임

        this.BuildIsland();
        this.BuildClouds();
        this.ResetTower();
        this.CamX = 0; this.CamZ = 0; this.CamY = this.TargetCamY(); this.Zoom = 1;
    }

    Open() {
        super.Open();
        if (this.Canvas) { this.Canvas.style.display = ""; UICtrl.ClearColor = [0, 0, 0, 0]; }
    }

    // ------------------------------------------------------------ 장면 만들기
    BuildIsland() {
        const lambert = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
        const island = new THREE.Group();

        const grass = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.3, 0.6, 40), lambert(0x8fdc7a));
        grass.position.y = -0.3; grass.receiveShadow = true;
        const soil = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 3.5, 1.0, 40), lambert(0xd39a63));
        soil.position.y = -1.1;
        const rock = new THREE.Mesh(new THREE.ConeGeometry(3.5, 4.0, 10), lambert(0xa97a5c));
        rock.rotation.x = Math.PI; rock.position.y = -3.6;
        island.add(grass, soil, rock);

        // 나무 (가장자리에 빙 둘러서. 가운데 탑 자리는 비운다)
        this.Trees = [];
        const trunkMat = lambert(0x9c6b45);
        const leafMats = [lambert(0x5fc46a), lambert(0x76d47b), lambert(0x4fb56b)];
        [[0.3, 3.5, 0.95], [1.35, 3.8, 0.75], [2.4, 3.45, 1.05], [3.6, 3.75, 0.85], [4.6, 3.5, 1.0], [5.5, 3.8, 0.7]].forEach(([a, r, s], i) => {
            const tree = new THREE.Group();
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.7, 6), trunkMat);
            trunk.position.y = 0.35;
            const leaf = i % 2 == 0
                ? new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), leafMats[i % 3])
                : new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 7), leafMats[i % 3]);
            leaf.position.y = i % 2 == 0 ? 1.15 : 1.25;
            trunk.castShadow = leaf.castShadow = true;
            tree.add(trunk, leaf);
            tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
            tree.scale.setScalar(s);
            tree.userData.phase = i * 1.3;
            island.add(tree);
            this.Trees.push(tree);
        });

        // 꽃
        const flowerGeo = new THREE.IcosahedronGeometry(0.12, 0);
        [0xffffff, 0xffe066, 0xff8fb8].forEach((c, k) => {
            const m = lambert(c);
            for (let i = 0; i < 6; i++) {
                const a = k * 2.1 + i * 1.05 + 0.4, r = 2.4 + ((i * 37 + k * 11) % 10) / 10 * 1.6;
                const f = new THREE.Mesh(flowerGeo, m);
                f.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r);
                island.add(f);
            }
        });
        this.Scene.add(island);
    }

    BuildClouds() {
        this.Clouds = [];
        const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0.95 });
        const geo = new THREE.IcosahedronGeometry(1, 1);
        for (let i = 0; i < 12; i++) {
            const cloud = new THREE.Group();
            const n = 3 + (i % 3);
            for (let k = 0; k < n; k++) {
                const s = new THREE.Mesh(geo, mat);
                const r = 0.7 + ((k * 7 + i) % 5) * 0.15;
                s.scale.set(r * 1.2, r * 0.8, r);
                s.position.set((k - (n - 1) / 2) * 0.9, ((k * 3) % 2) * 0.3, ((k * 5) % 3 - 1) * 0.3);
                cloud.add(s);
            }
            this.PlaceCloud(cloud, -4 + i * 5.5);
            this.Scene.add(cloud);
            this.Clouds.push(cloud);
        }
    }

    // 구름을 탑 뒤쪽 빈 하늘에 놓는다
    PlaceCloud(cloud, y) {
        const side = Math.random() < 0.5 ? -1 : 1;
        // 화면 가로 방향(카메라 오른쪽) 으로 퍼뜨리고, 카메라 반대쪽(뒤) 으로 밀어 둔다
        const along = side * (4 + Math.random() * 6);
        const back = 6 + Math.random() * 6;
        cloud.position.set(along * 0.707 - back * 0.707, y, -along * 0.707 - back * 0.707);
        cloud.scale.setScalar(0.8 + Math.random() * 0.7);
        cloud.userData.speed = (0.25 + Math.random() * 0.35) * (Math.random() < 0.5 ? -1 : 1);
    }

    // ------------------------------------------------------------ 블록
    LayerColor(n) {
        return new THREE.Color().setHSL((zRule.HUE_START + n * zRule.HUE_STEP) % 1, 0.66, 0.7);
    }

    MakeBlock(n, w, d, h, x, y, z) {
        const mat = new THREE.MeshLambertMaterial({ color: this.LayerColor(n) });
        const mesh = new THREE.Mesh(this.BoxGeo, mat);
        mesh.scale.set(w, h, d);
        mesh.position.set(x, y, z);
        mesh.castShadow = mesh.receiveShadow = true;
        this.Scene.add(mesh);
        return { mesh, x, z, w, d, h, y };
    }

    RemoveMesh(mesh) {
        this.Scene.remove(mesh);
        if (mesh.geometry !== this.BoxGeo && mesh.geometry !== this.RingGeo) mesh.geometry.dispose();
        mesh.material.dispose();
    }

    ResetTower() {
        for (const b of this.Blocks) this.RemoveMesh(b.mesh);
        for (const d of this.Debris) this.RemoveMesh(d.mesh);
        for (const e of this.Effects) if (e.own) this.RemoveMesh(e.mesh);
        if (this.Current) this.RemoveMesh(this.Current.mesh);
        this.Blocks = []; this.Debris = []; this.Effects = []; this.Current = null;
        const S = zRule.BLOCK_SIZE, BH = zRule.BASE_HEIGHT;
        this.Blocks.push(this.MakeBlock(0, S, S, BH, 0, BH / 2, 0));   // 섬 위 분홍 상자
        zGame.Score = 0; zGame.Combo = 0;
    }

    get Top() { return this.Blocks[this.Blocks.length - 1]; }
    TopY() { const t = this.Top; return t.y + t.h / 2; }

    // 다음 블록 : 남은 크기로, 옆(x) · 앞뒤(z) 를 번갈아 오간다
    SpawnNext() {
        const n = this.Blocks.length, top = this.Top, H = zRule.BLOCK_HEIGHT;
        const axis = n % 2 == 1 ? "x" : "z";
        const fromMinus = Math.floor((n - 1) / 2) % 2 == 0;   // 들어오는 쪽도 번갈아
        const b = this.MakeBlock(n, top.w, top.d, H, top.x, this.TopY() + H / 2, top.z);
        b.axis = axis;
        this.Offset = fromMinus ? -zRule.MOVE_RANGE : zRule.MOVE_RANGE;
        this.Dir = fromMinus ? 1 : -1;
        this.Speed = Math.min(zRule.SPEED_MAX, zRule.SPEED_START + (n - 1) * zRule.SPEED_ADD);
        b[axis] = top[axis] + this.Offset;
        b.mesh.position[axis] = b[axis];
        this.Current = b;
    }

    // ------------------------------------------------------------ 게임 흐름 (다른 Paper 가 부른다)
    StartGame() {
        if (!this.Scene) return;
        if (this.Blocks.length > 1 || this.Current || this.Debris.length) this.ResetTower();
        zGame.State = eGameState.Play;
        this.SpawnNext();
    }

    Pause() {
        if (zGame.State != eGameState.Play) return;
        zGame.State = eGameState.Pause;
        UICtrl.Paper[eDf.Pause].Event.Open();
    }

    Resume() {
        if (zGame.State == eGameState.Pause) zGame.State = eGameState.Play;
    }

    GoTitle() {
        if (this.Scene) this.ResetTower();
        zGame.State = eGameState.Title;
        const hud = UICtrl.Paper[eDf.HUD];
        if (hud.Visible) hud.Event.Close();
        UICtrl.Paper[eDf.Title].Event.Open();
    }

    // ------------------------------------------------------------ 입력
    OnClick(oj, index, button) {
        if (index == eDf.World3D_Touch) this.Tap();
    }

    OnKey(e) {
        if (e.type && e.type != "keydown") return;
        if (e.repeat) return;
        if (e.code == "Space" || e.code == "Enter") this.Tap();
    }

    Tap() {
        if (zGame.State != eGameState.Play) return;
        // 멈춤 버튼 위를 누른 것은 블록 놓기로 치지 않는다 (터치 영역은 누르는 순간 반응하므로)
        const btn = UICtrl.Paper[eDf.HUD]?.Obj[eDf.HUD_BtnPause], p = UICtrl.LastMousePos;
        if (btn && p && p.x >= btn.x - 10 && p.x <= btn.x + btn.width + 10 && p.y >= btn.y - 10 && p.y <= btn.y + btn.height + 10) return;
        this.Place();
    }

    // ------------------------------------------------------------ 놓기 · 자르기
    Place() {
        const c = this.Current;
        if (!c) return;
        this.Current = null;
        const top = this.Top, axis = c.axis;
        const size = axis == "x" ? top.w : top.d;
        const delta = c[axis] - top[axis], gap = Math.abs(delta);

        // 전혀 안 겹침 → 통째로 떨어지고 끝
        if (gap >= size) {
            this.AddDebris(c.mesh, Math.sign(delta) || 1, axis);
            this.GameOver(c);
            return;
        }

        const perfect = gap < zRule.PERFECT;
        if (perfect) {
            c[axis] = top[axis];          // 딱 맞음 : 자르지 않고 맞춰 준다
            zGame.Combo++;
        } else {
            zGame.Combo = 0;
            const keep = size - gap, sign = Math.sign(delta);
            const center = top[axis] + delta / 2;
            // 떨어지는 조각
            const cut = this.MakeBlock(this.Blocks.length, axis == "x" ? gap : c.w, axis == "x" ? c.d : gap, c.h, c.x, c.y, c.z);
            cut.mesh.material.color.copy(c.mesh.material.color);
            cut.mesh.position[axis] = center + sign * (keep / 2 + gap / 2);
            this.AddDebris(cut.mesh, sign, axis);
            // 남는 부분
            c[axis] = center;
            if (axis == "x") c.w = keep; else c.d = keep;
            c.mesh.scale.set(c.w, c.h, c.d);
        }
        c.mesh.position.set(c.x, c.y, c.z);
        this.Blocks.push(c);
        zGame.Score = this.Blocks.length - 1;

        // 반응
        PlaySound("Pop");
        this.Effects.push({ type: "land", mesh: c.mesh, t: 0, w: c.w, d: c.d, h: c.h });
        const sp = this.ToScreen(c.mesh.position);
        if (sp) zParticleCtrl.Play("PlaceDust", eDf.HUD, sp[0], sp[1] + 20);
        if (perfect) this.PerfectEffect(c, sp);
        UICtrl.Paper[eDf.HUD].Event.OnPlaced?.(zGame.Score, perfect, zGame.Combo);

        this.SpawnNext();
    }

    // 하얀 빛 + 별 소리
    PerfectEffect(c, sp) {
        PlaySound("Star");
        // 블록이 하얗게 빛났다가 돌아온다
        this.Effects.push({ type: "flash", mesh: c.mesh, t: 0 });
        // 바닥에서 퍼지는 하얀 고리 2개
        for (let k = 0; k < 2; k++) {
            const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
            const ring = new THREE.Mesh(this.RingGeo, mat);
            ring.position.set(c.x, c.y - c.h / 2 + 0.02, c.z);
            this.Scene.add(ring);
            this.Effects.push({ type: "ring", mesh: ring, t: -k * 0.12, w: c.w, d: c.d, own: true });
        }
        // 감싸는 빛
        const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
        const glow = new THREE.Mesh(this.BoxGeo, glowMat);
        glow.position.copy(c.mesh.position);
        this.Scene.add(glow);
        this.Effects.push({ type: "glow", mesh: glow, t: 0, w: c.w, d: c.d, h: c.h, own: true });
        if (sp) zParticleCtrl.Play("PerfectStar", eDf.HUD, sp[0], sp[1]);
    }

    AddDebris(mesh, sign, axis) {
        const v = new THREE.Vector3(0, 1.5, 0);
        v[axis] = sign * 2.2;
        const spin = new THREE.Vector3(0, 0, 0);
        if (axis == "x") spin.z = -sign * (2 + Math.random()); else spin.x = sign * (2 + Math.random());
        this.Debris.push({ mesh, vel: v, spin, life: 3 });
    }

    GameOver(c) {
        zGame.State = eGameState.Over;
        PlaySound("Miss");
        this.Shake = 0.35;
        const sp = this.ToScreen(c.mesh.position);
        if (sp) zParticleCtrl.Play("Miss", eDf.HUD, sp[0], sp[1]);
        zUpdateUtil.OnceTimer(zRule.OVER_DELAY, () => {
            if (zGame.State == eGameState.Over) UICtrl.Paper[eDf.Result].Event.Open();
        });
    }

    // ------------------------------------------------------------ 매 프레임
    Update(DeltaTime) {
        if (!this.Scene) return;
        const dt = DeltaTime;
        this.Time += dt;

        // 오가는 블록
        const c = this.Current;
        if (c && zGame.State == eGameState.Play) {
            this.Offset += this.Dir * this.Speed * dt;
            const R = zRule.MOVE_RANGE;
            if (this.Offset > R) { this.Offset = R; this.Dir = -1; }
            if (this.Offset < -R) { this.Offset = -R; this.Dir = 1; }
            c[c.axis] = this.Top[c.axis] + this.Offset;
            c.mesh.position[c.axis] = c[c.axis];
        }

        this.UpdateDebris(dt);
        this.UpdateEffects(dt);
        this.UpdateCamera(dt);
        this.UpdateSky(dt);
        this.UpdateScenery(dt);
    }

    UpdateDebris(dt) {
        for (let i = this.Debris.length - 1; i >= 0; i--) {
            const d = this.Debris[i];
            d.vel.y -= zRule.GRAVITY * dt;
            d.mesh.position.addScaledVector(d.vel, dt);
            d.mesh.rotation.x += d.spin.x * dt;
            d.mesh.rotation.z += d.spin.z * dt;
            d.life -= dt;
            if (d.life <= 0) { this.RemoveMesh(d.mesh); this.Debris.splice(i, 1); }
        }
    }

    UpdateEffects(dt) {
        for (let i = this.Effects.length - 1; i >= 0; i--) {
            const e = this.Effects[i];
            e.t += dt;
            let done = false;
            if (e.type == "land") {              // 착지 출렁임
                const p = Math.min(1, e.t / 0.25), k = Math.sin(p * Math.PI) * 0.07 * (1 - p);
                e.mesh.scale.set(e.w * (1 + k), e.h * (1 - k), e.d * (1 + k));
                done = p >= 1;
                if (done) e.mesh.scale.set(e.w, e.h, e.d);
            } else if (e.type == "flash") {      // 하얗게 빛남
                const p = Math.min(1, e.t / 0.45), k = (1 - p) * (1 - p) * 0.9;
                e.mesh.material.emissive.setRGB(k, k, k);
                done = p >= 1;
            } else if (e.type == "ring") {       // 퍼지는 고리
                if (e.t < 0) continue;
                const p = Math.min(1, e.t / 0.6), s = 1.04 + p * 0.9;
                e.mesh.scale.set(e.w * s, 1, e.d * s);
                e.mesh.material.opacity = (1 - p) * 0.95;
                done = p >= 1;
            } else if (e.type == "glow") {       // 감싸는 빛
                const p = Math.min(1, e.t / 0.4), g = 0.12 + p * 0.5;
                e.mesh.scale.set(e.w + g, e.h + g * 0.6, e.d + g);
                e.mesh.material.opacity = (1 - p) * 0.7;
                done = p >= 1;
            }
            if (done) { if (e.own) this.RemoveMesh(e.mesh); this.Effects.splice(i, 1); }
        }
    }

    TargetCamY() {
        return this.TopY() + zRule.CAM_ABOVE_TOP;
    }

    UpdateCamera(dt) {
        const follow = 1 - Math.exp(-zRule.CAM_FOLLOW * dt);
        const top = this.Top;
        let ty = this.TargetCamY(), zoom = 1, tx = top.x * 0.7, tz = top.z * 0.7;
        if (zGame.State == eGameState.Over) {
            // 끝나면 탑 전체가 보이도록 물러난다
            const h = this.TopY();
            ty = h / 2 + 1;
            zoom = Math.min(1, zRule.VIEW_HEIGHT / (h + 9));
            tx = 0; tz = 0;
        }
        this.CamY += (ty - this.CamY) * follow;
        this.CamX += (tx - this.CamX) * follow;
        this.CamZ += (tz - this.CamZ) * follow;
        this.Zoom += (zoom - this.Zoom) * follow;

        // 타이틀에서는 천천히 둘러보고, 게임이 시작되면 기본 방향으로 돌아온다
        if (zGame.State == eGameState.Title) this.Angle += 0.12 * dt;
        else {
            let diff = BASE_ANGLE - this.Angle;
            diff = Math.atan2(Math.sin(diff), Math.cos(diff));
            this.Angle += diff * (1 - Math.exp(-4 * dt));
        }

        let sx = 0, sy = 0;
        if (this.Shake > 0) {
            this.Shake = Math.max(0, this.Shake - dt);
            const a = this.Shake * 0.5;
            sx = (Math.random() - 0.5) * a; sy = (Math.random() - 0.5) * a;
        }
        this.Look.set(this.CamX + sx, this.CamY + sy, this.CamZ);
        const r = 40;
        this.Camera.position.set(
            this.Look.x + Math.cos(ELEVATION) * Math.sin(this.Angle) * r,
            this.Look.y + Math.sin(ELEVATION) * r,
            this.Look.z + Math.cos(ELEVATION) * Math.cos(this.Angle) * r);
        this.Camera.lookAt(this.Look);
        if (this.Camera.zoom != this.Zoom) { this.Camera.zoom = this.Zoom; this.Camera.updateProjectionMatrix(); }
        this.Camera.updateMatrixWorld();

        // 해와 그림자 범위도 따라 올라간다
        this.Sun.position.set(this.CamX + 6, this.CamY + 12, this.CamZ + 4);
        this.Sun.target.position.set(this.CamX, this.CamY - 2, this.CamZ);
    }

    // 높이 갈수록 하늘이 저녁빛으로
    UpdateSky(dt) {
        // 쌓은 층 수를 부드럽게 따라가는 값 (끝난 뒤 카메라가 물러나도 하늘은 그대로)
        const target = (this.TopY() - zRule.BASE_HEIGHT) / zRule.BLOCK_HEIGHT;
        this.SkyLevel = (this.SkyLevel ?? 0) + (target - (this.SkyLevel ?? 0)) * (1 - Math.exp(-1.5 * dt));
        const level = Math.max(0, this.SkyLevel);
        const S = zRule.SKY;
        let i = 0;
        while (i < S.length - 2 && level > S[i + 1][0]) i++;
        const t = Math.min(1, Math.max(0, (level - S[i][0]) / (S[i + 1][0] - S[i][0])));
        this.SkyColor.setHex(S[i][1]).lerp(this.TmpColor.setHex(S[i + 1][1]), t);
        const dusk = Math.min(1, level / S[S.length - 1][0]);
        this.Hemi.color.copy(this.SkyColor).lerp(this.TmpColor.setHex(0xffffff), 0.55);
        this.Sun.color.setHex(0xffffff).lerp(this.SunWarm, Math.min(1, dusk * 1.4));
        this.Sun.intensity = 2.3 - dusk * 0.6;
    }

    UpdateScenery(dt) {
        for (const tree of this.Trees) tree.rotation.z = Math.sin(this.Time * 1.6 + tree.userData.phase) * 0.04;
        for (const cloud of this.Clouds) {
            // 화면 가로 방향으로 흐른다
            const s = cloud.userData.speed * dt;
            cloud.position.x += s * 0.707; cloud.position.z -= s * 0.707;
            cloud.position.y += Math.sin(this.Time * 0.6 + cloud.id) * 0.002;
            const along = (cloud.position.x - cloud.position.z) * 0.707;
            if (Math.abs(along) > 13) cloud.userData.speed = -cloud.userData.speed;
            // 아래로 지나간 구름은 위쪽 하늘로 다시 보낸다 (탑이 높아져도 구름이 이어진다)
            if (cloud.position.y < this.CamY - 14) this.PlaceCloud(cloud, this.CamY + 10 + Math.random() * 6);
            else if (cloud.position.y > this.CamY + 40 && zGame.State == eGameState.Title) this.PlaceCloud(cloud, this.CamY - 6 + Math.random() * 30);
        }
    }

    // 3D 위치 → 게임 화면 좌표
    ToScreen(pos, out = this.Pos2D) {
        if (!this.Camera) return null;
        this.V.copy(pos).project(this.Camera);
        if (this.V.z < -1 || this.V.z > 1) return null;
        out[0] = (this.V.x + 1) / 2 * UICtrl.ScreenWidth;
        out[1] = (1 - this.V.y) / 2 * UICtrl.ScreenHeight;
        return out;
    }

    OnRenderBefore() {
        super.OnRenderBefore();
        if (!this.Renderer) return;
        const s = Math.min(UICtrl.RenderScale || 1, 1.5);
        if (this.Renderer.getPixelRatio() !== s || !this.Sized) {
            this.Renderer.setPixelRatio(s);
            this.Renderer.setSize(UICtrl.ScreenWidth, UICtrl.ScreenHeight, false);
            this.Sized = true;
            zDebug.write("World3D render scale " + s);
        }
        this.Renderer.render(this.Scene, this.Camera);
    }
}
export { zWorld3DEvent };

// =====================================================================
// 3D 장면 (맨 아래 Paper) : 밤하늘에 떠 있는 둥근 잔디 마당 + 꼬마 마법사
// 모든 물체는 three.js 기본 도형으로 만든다. (ThreeJS.txt '17-2. 전체 화면 3D')
// =====================================================================
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import * as THREE from "../Modules/Three.js";
import { zYard, zWizardLook } from "../Modules/Define.js";

// 늘 같은 배치가 나오는 난수
function Seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// 카메라 자리 : Title = 멀리서 섬 둘레를 천천히 돈다, Play = 마법사 앞 위쪽
const VIEW = {
    Title: { Dist: 37, Height: 17, Look: [0, -1.2, 0], Fov: 55, Orbit: 0.07 },
    Play: { Dist: 10, Height: 7.5, Look: [0, 1.4, 0], Fov: 55, Orbit: 0 },
};

class zWorld3DEvent extends zPaperEventBase {
    Init() {
        if (UICtrl.UseEditor) return;                          // 편집 화면에서는 3D 를 만들지 않는다
        UICtrl.ClearColor = [0, 0, 0, 0];                      // Snowha 바탕 투명 → 뒤의 3D 가 보인다
        const cv = this.Canvas = document.createElement("canvas");
        cv.style.pointerEvents = "none";
        UICtrl.gc.before(cv);                                   // Snowha 캔버스 뒤

        const r = this.Renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
        r.shadowMap.enabled = true;
        r.shadowMap.type = THREE.PCFSoftShadowMap;
        this.Scene = new THREE.Scene();
        this.Scene.fog = new THREE.Fog(0x1b1745, 45, 150);
        this.Camera = new THREE.PerspectiveCamera(55, UICtrl.ScreenWidth / UICtrl.ScreenHeight, 0.1, 400);
        this.V = new THREE.Vector3(); this.LookNow = new THREE.Vector3(0, -1.2, 0); this.LookGoal = new THREE.Vector3();
        this.CamGoal = new THREE.Vector3(); this.T = 0; this.Angle = 0.5; this.View = VIEW.Title;
        this.Glow = this.MakeGlowTexture();
        this.Rand = Seeded(zYard.SEED);

        this.MakeSky();
        this.MakeLights();
        this.Island = new THREE.Group(); this.Scene.add(this.Island);
        this.MakeIsland();
        this.MakeEdge();
        this.MakeWizard();
        this.MakeFireflies();
        this.MakeDrifters();

        this.PlaceCamera(1);
        r.compile(this.Scene, this.Camera);                     // 처음 보이는 재질에서 멈칫하지 않게
    }

    Open() { super.Open(); if (this.Canvas) { this.Canvas.style.display = ""; UICtrl.ClearColor = [0, 0, 0, 0]; } }
    Close() { super.Close(); if (this.Canvas) { this.Canvas.style.display = "none"; UICtrl.ClearColor = [0, 0, 0, 1]; } }

    // 다른 Paper 가 부른다 : "Title" | "Play"
    SetView(name) { this.View = VIEW[name] ?? VIEW.Title; }

    // 마법사가 톡 튀어나오는 연출 (Play 를 열 때)
    PopWizard() { this.PopT = 0; }

    // ------------------------------------------------------------------
    // 만들기
    // ------------------------------------------------------------------
    MakeGlowTexture() {
        const c = document.createElement("canvas"); c.width = c.height = 64;
        const g = c.getContext("2d"), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.25, "rgba(255,255,255,0.55)"); grd.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    GlowSprite(color, size, opacity = 1) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.Glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
        s.scale.set(size, size, 1); return s;
    }
    Mesh(geo, color, opt = {}) {
        const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: opt.flat ?? true, emissive: opt.emissive ?? 0x000000 }));
        m.castShadow = opt.cast ?? true; m.receiveShadow = opt.receive ?? false;
        return m;
    }

    MakeSky() {
        // 위는 깊은 남색, 지평선은 보랏빛
        const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
            side: THREE.BackSide, depthWrite: false, fog: false,
            uniforms: { Top: { value: new THREE.Color(0x070b26) }, Mid: { value: new THREE.Color(0x2b2166) }, Bottom: { value: new THREE.Color(0x0b0a1e) } },
            vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
            fragmentShader: "uniform vec3 Top; uniform vec3 Mid; uniform vec3 Bottom; varying vec3 vP;" +
                "void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(Mid, Top, pow(h, 0.55)) : mix(Mid, Bottom, pow(-h, 0.45)); gl_FragColor = vec4(c, 1.0); }",
        }));
        this.Scene.add(sky);

        // 별 두 무리를 엇갈려 반짝이게 한다
        this.Stars = [];
        for (let k = 0; k < 2; k++) {
            const n = zYard.STARS / 2, pos = new Float32Array(n * 3);
            for (let i = 0; i < n; i++) {
                const u = Math.random() * Math.PI * 2, v = Math.acos(1 - Math.random() * 1.15);   // 대부분 위쪽 하늘
                const rr = 220 + Math.random() * 40;
                pos[i * 3] = Math.sin(v) * Math.cos(u) * rr; pos[i * 3 + 1] = Math.cos(v) * rr; pos[i * 3 + 2] = Math.sin(v) * Math.sin(u) * rr;
            }
            const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
            const p = new THREE.Points(g, new THREE.PointsMaterial({ map: this.Glow, size: k ? 4.5 : 3, color: k ? 0xfff2c8 : 0xd8e4ff, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
            this.Scene.add(p); this.Stars.push(p);
        }

        // 달 + 달무리
        const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff4cf, fog: false }));
        moon.position.set(-70, 95, -170);
        const halo = this.GlowSprite(0xbcc6ff, 70, 0.55); halo.material.fog = false; halo.position.copy(moon.position);
        this.Scene.add(moon, halo);
        this.Moon = moon;

        // 별똥별
        this.Shoot = this.GlowSprite(0xffffff, 3, 0); this.Shoot.material.fog = false; this.Scene.add(this.Shoot);
        this.ShootT = 3; this.ShootFrom = new THREE.Vector3(); this.ShootDir = new THREE.Vector3();
    }

    MakeLights() {
        this.Scene.add(new THREE.HemisphereLight(0x8ea2ff, 0x2a1f44, 1.25));
        const moonLight = new THREE.DirectionalLight(0xc8d4ff, 1.8);
        moonLight.position.set(-12, 24, 16);
        moonLight.castShadow = true;
        moonLight.shadow.mapSize.set(1024, 1024);
        const sc = moonLight.shadow.camera; sc.left = -15; sc.right = 15; sc.top = 15; sc.bottom = -15; sc.near = 1; sc.far = 60;
        moonLight.shadow.bias = -0.0008;
        this.Scene.add(moonLight);
    }

    MakeIsland() {
        const R = zYard.RADIUS, rnd = this.Rand, isl = this.Island;
        // 잔디 판 (윗면 y = 0)
        const grass = this.Mesh(new THREE.CylinderGeometry(R, R, 0.5, 72), 0x3f9a4c, { cast: false, receive: true });
        grass.position.y = -0.25; isl.add(grass);
        // 가장자리 둥근 테
        const lip = this.Mesh(new THREE.TorusGeometry(R, 0.22, 6, 72), 0x2f7d3d, { cast: false, receive: true });
        lip.rotation.x = Math.PI / 2; lip.position.y = -0.05; isl.add(lip);
        // 흙층
        const dirt = this.Mesh(new THREE.CylinderGeometry(R, R - 0.8, 1.4, 48), 0x6e4a30, { cast: false });
        dirt.position.y = -1.2; isl.add(dirt);
        // 아래로 뾰족한 바위 덩어리 (꼭짓점을 조금씩 흔들어 울퉁불퉁하게)
        const rockGeo = new THREE.ConeGeometry(R - 0.8, 10, 22, 4);
        const pa = rockGeo.attributes.position;
        for (let i = 0; i < pa.count; i++) {
            const y = pa.getY(i);
            if (y > 4.9 || y < -4.9) continue;                  // 윗면 테두리와 맨 아래 끝은 그대로
            pa.setX(i, pa.getX(i) * (0.88 + rnd() * 0.24)); pa.setZ(i, pa.getZ(i) * (0.88 + rnd() * 0.24)); pa.setY(i, y + (rnd() - 0.5) * 0.8);
        }
        rockGeo.computeVertexNormals();
        const rock = this.Mesh(rockGeo, 0x5a4a5e, { cast: false });
        rock.rotation.x = Math.PI; rock.position.y = -6.9; isl.add(rock);
        // 바위 아래 매달린 작은 돌
        for (let i = 0; i < 7; i++) {
            const s = this.Mesh(new THREE.DodecahedronGeometry(0.5 + rnd() * 0.9), 0x4d4052, { cast: false });
            const a = rnd() * Math.PI * 2, d = 3 + rnd() * 6;
            s.position.set(Math.cos(a) * d, -3.2 - rnd() * 5, Math.sin(a) * d); isl.add(s);
        }

        // 잔디 포기 (하나의 InstancedMesh)
        const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 0.35, 4), new THREE.MeshLambertMaterial({ color: 0x5cc265, flatShading: true }), zYard.GRASS_TUFTS * 3);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
        let k = 0;
        for (let i = 0; i < zYard.GRASS_TUFTS; i++) {
            const a = rnd() * Math.PI * 2, d = 1.8 + Math.sqrt(rnd()) * (R - 2.6);
            for (let j = 0; j < 3; j++) {
                e.set((rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5); q.setFromEuler(e);
                const s = 0.7 + rnd() * 0.7; sv.set(s, s, s);
                pv.set(Math.cos(a) * d + (rnd() - 0.5) * 0.25, 0.15 * s, Math.sin(a) * d + (rnd() - 0.5) * 0.25);
                tuft.setMatrixAt(k++, m4.compose(pv, q, sv));
            }
        }
        tuft.receiveShadow = true; isl.add(tuft);

        // 작은 꽃
        const flowerCols = [0xffe36b, 0xff9ad5, 0xa6d8ff, 0xffffff];
        for (let i = 0; i < 26; i++) {
            const a = rnd() * Math.PI * 2, d = 2.5 + rnd() * (R - 4);
            const f = this.Mesh(new THREE.IcosahedronGeometry(0.08), flowerCols[i % 4], { cast: false, emissive: 0x111111 });
            f.position.set(Math.cos(a) * d, 0.12, Math.sin(a) * d); isl.add(f);
        }
    }

    // 둘레 : 등불 6개를 고르게, 그 사이에 나무와 버섯 무리를 번갈아 놓는다
    MakeEdge() {
        const rnd = this.Rand, isl = this.Island, ring = zYard.EDGE_RING;
        this.Lanterns = [];
        const nL = zYard.LANTERN_COUNT;
        for (let i = 0; i < nL; i++) {
            const a = (i / nL) * Math.PI * 2 + Math.PI / nL * 0.5;
            const l = this.MakeLantern(); l.position.set(Math.cos(a) * (ring - 0.4), 0, Math.sin(a) * (ring - 0.4));
            isl.add(l);
        }
        const slots = zYard.TREE_COUNT + zYard.MUSHROOM_COUNT;
        let tree = 0, mush = 0;
        for (let i = 0; i < slots; i++) {
            const a = (i / slots) * Math.PI * 2 + (rnd() - 0.5) * 0.12;
            const wantTree = (i % 2 == 0 && tree < zYard.TREE_COUNT) || mush >= zYard.MUSHROOM_COUNT;
            const d = ring + (rnd() - 0.5) * 1.1 + (wantTree ? 0.3 : -0.4);
            const o = wantTree ? this.MakeTree(tree++ % 2) : this.MakeMushrooms();
            if (!wantTree) mush++;
            o.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
            o.rotation.y = rnd() * Math.PI * 2;
            isl.add(o);
        }
    }

    MakeTree(kind) {
        const rnd = this.Rand, g = new THREE.Group(), s = 0.85 + rnd() * 0.5;
        const trunk = this.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.4, 7), 0x7a4e2d);
        trunk.position.y = 0.7; g.add(trunk);
        const greens = [0x2e7d4f, 0x3a8f5a, 0x266b45];
        if (kind == 0) {                                        // 뾰족한 전나무
            for (let j = 0; j < 3; j++) {
                const c = this.Mesh(new THREE.ConeGeometry(1.25 - j * 0.32, 1.35, 8), greens[j]);
                c.position.y = 1.55 + j * 0.75; g.add(c);
            }
        } else {                                                // 동글동글한 나무
            const c1 = this.Mesh(new THREE.IcosahedronGeometry(1.05, 0), greens[1]); c1.position.y = 2.0; g.add(c1);
            const c2 = this.Mesh(new THREE.IcosahedronGeometry(0.75, 0), greens[0]); c2.position.set(0.45, 2.7, 0.2); g.add(c2);
            const c3 = this.Mesh(new THREE.IcosahedronGeometry(0.6, 0), greens[2]); c3.position.set(-0.5, 2.5, -0.25); g.add(c3);
        }
        g.scale.setScalar(s);
        return g;
    }

    MakeMushrooms() {
        const rnd = this.Rand, g = new THREE.Group();
        const caps = [[0xe0474c, 0x000000], [0xa25be8, 0x3a1060], [0x55c8ff, 0x0d4a70]];   // 빨강 · 보라 · 빛나는 파랑
        const n = 1 + Math.floor(rnd() * 3);
        for (let i = 0; i < n; i++) {
            const [col, emi] = caps[Math.floor(rnd() * caps.length)];
            const s = i == 0 ? 1 + rnd() * 0.5 : 0.5 + rnd() * 0.4;
            const m = new THREE.Group();
            const stem = this.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.5, 8), 0xf3e6cf); stem.position.y = 0.25; m.add(stem);
            const cap = this.Mesh(new THREE.SphereGeometry(0.38, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), col, { emissive: emi });
            cap.position.y = 0.45; cap.scale.y = 0.75; m.add(cap);
            for (let d = 0; d < 4; d++) {                       // 하얀 점
                const a = d / 4 * Math.PI * 2 + 0.4;
                const dot = this.Mesh(new THREE.SphereGeometry(0.05, 6, 4), 0xffffff, { cast: false });
                dot.position.set(Math.cos(a) * 0.24, 0.66, Math.sin(a) * 0.24); m.add(dot);
            }
            m.scale.setScalar(s);
            m.position.set(i == 0 ? 0 : (rnd() - 0.5) * 1.1, 0, i == 0 ? 0 : (rnd() - 0.5) * 1.1);
            m.rotation.z = (rnd() - 0.5) * 0.25;
            g.add(m);
        }
        return g;
    }

    MakeLantern() {
        const g = new THREE.Group();
        const post = this.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.9, 6), 0x3b2b25); post.position.y = 0.95; g.add(post);
        const base = this.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.16, 6), 0x3b2b25); base.position.y = 0.08; g.add(base);
        const cage = this.Mesh(new THREE.BoxGeometry(0.4, 0.46, 0.4), 0x2d2224); cage.position.y = 2.12; cage.scale.set(1, 1, 1); g.add(cage);
        const flame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.3), new THREE.MeshBasicMaterial({ color: 0xffd27a }));   // 빛나는 유리
        flame.position.y = 2.12; flame.scale.set(1.12, 1, 1.12); g.add(flame);
        const roof = this.Mesh(new THREE.ConeGeometry(0.38, 0.3, 4), 0x2d2224); roof.position.y = 2.5; roof.rotation.y = Math.PI / 4; g.add(roof);
        const knob = this.Mesh(new THREE.SphereGeometry(0.06, 6, 4), 0xffd54a); knob.position.y = 2.7; g.add(knob);
        const glow = this.GlowSprite(0xffb75e, 2.4, 0.85); glow.position.y = 2.12; g.add(glow);
        const light = new THREE.PointLight(0xffb45a, 7, 9, 1.6); light.position.y = 2.1; g.add(light);
        this.Lanterns.push({ Glow: glow, Light: light, Flame: flame, Phase: Math.random() * 10 });
        return g;
    }

    // ------------------------------------------------------------------
    // 꼬마 마법사 : 큰 살구색 공 얼굴, 까맣고 반짝이는 눈, 보라 뾰족 원뿔 모자
    // ------------------------------------------------------------------
    MakeWizard() {
        const L = zWizardLook, w = this.Wizard = new THREE.Group(), body = this.WizBody = new THREE.Group();
        w.add(body); this.Island.add(w);

        // 발밑 그림자
        const blob = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
        blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; w.add(blob);

        // 옷 (아래가 넓은 원뿔) + 발
        const robe = this.Mesh(new THREE.ConeGeometry(0.58, 1.05, 14), L.ROBE); robe.position.y = 0.52; body.add(robe);
        const hem = this.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 20), 0xffd54a); hem.rotation.x = Math.PI / 2; hem.position.y = 0.12; body.add(hem);
        for (const sx of [-1, 1]) {
            const foot = this.Mesh(new THREE.SphereGeometry(0.15, 10, 8), 0x4a2f22, { flat: false }); foot.scale.set(1, 0.6, 1.3);
            foot.position.set(sx * 0.2, 0.06, 0.32); body.add(foot);
            const hand = this.Mesh(new THREE.SphereGeometry(0.12, 12, 8), L.FACE, { flat: false, emissive: 0x6a3a22 });
            hand.position.set(sx * 0.48, 0.62, 0.12); body.add(hand);
        }

        // 지팡이 (오른손) + 빛나는 끝
        const wand = this.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.9, 6), 0x8b5a2b);
        wand.position.set(0.52, 0.85, 0.16); wand.rotation.z = -0.18; body.add(wand);
        const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color: 0xfff1a6 }));
        tip.position.set(0.6, 1.31, 0.16); body.add(tip);
        this.WandGlow = this.GlowSprite(0xffe48a, 0.8, 0.9); this.WandGlow.position.copy(tip.position); body.add(this.WandGlow);
        this.WandTip = tip;

        // 얼굴 : 큰 살구색 공
        const head = this.Head = new THREE.Group(); head.position.y = 1.42; body.add(head);
        // 푸른 달빛 아래에서도 살구색으로 보이게 따뜻한 빛을 조금 더한다
        const face = this.Mesh(new THREE.SphereGeometry(0.55, 32, 24), L.FACE, { flat: false, emissive: 0x6a3a22 }); head.add(face);

        // 눈 : 까맣고 반짝이게 (광택 재질 + 하얀 빛 두 점)
        this.Eyes = [];
        for (const sx of [-1, 1]) {
            const eye = new THREE.Group(); eye.position.set(sx * 0.19, 0.05, 0.47); eye.rotation.y = sx * 0.3; head.add(eye);
            const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshPhongMaterial({ color: L.EYE, specular: 0xffffff, shininess: 140 }));
            ball.scale.set(1, 1.18, 0.7); eye.add(ball);
            const hi1 = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
            hi1.position.set(0.035, 0.045, 0.06); eye.add(hi1);
            const hi2 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
            hi2.position.set(-0.03, -0.035, 0.065); eye.add(hi2);
            this.Eyes.push(eye);

            const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshBasicMaterial({ color: L.CHEEK, transparent: true, opacity: 0.55 }));
            cheek.scale.set(1.2, 0.7, 0.4); cheek.position.set(sx * 0.32, -0.1, 0.43); head.add(cheek);
        }
        // 웃는 입
        const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 14, Math.PI), new THREE.MeshBasicMaterial({ color: 0x6a2d2d }));
        mouth.rotation.z = Math.PI; mouth.position.set(0, -0.12, 0.53); head.add(mouth);

        // 모자 : 보라색 뾰족한 원뿔 + 챙 + 띠 + 끝의 별
        const hat = this.Hat = new THREE.Group(); hat.position.y = 0.36; hat.rotation.z = 0.1; hat.rotation.x = -0.08; head.add(hat);
        const brim = this.Mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.07, 28), L.HAT); hat.add(brim);
        const cone = this.Mesh(new THREE.ConeGeometry(0.5, 1.35, 18), L.HAT); cone.position.y = 0.7; hat.add(cone);
        const band = this.Mesh(new THREE.CylinderGeometry(0.47, 0.5, 0.12, 18), L.HAT_BAND); band.position.y = 0.1; hat.add(band);
        const star = this.HatStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
        star.position.y = 1.42; hat.add(star);
        const sg = this.GlowSprite(0xffe066, 0.7, 0.8); sg.position.y = 1.42; hat.add(sg);

        this.Blink = 2.5; this.PopT = 1;
    }

    // 반딧불 : 둘레 근처를 둥둥 떠다닌다
    MakeFireflies() {
        const n = zYard.FIREFLIES, pos = new Float32Array(n * 3);
        this.Flies = [];
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, d = 5 + Math.random() * (zYard.RADIUS - 4.5);
            this.Flies.push({ A: a, D: d, Y: 0.5 + Math.random() * 2.6, S: 0.1 + Math.random() * 0.25, P: Math.random() * 10 });
        }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        this.FlyPts = new THREE.Points(g, new THREE.PointsMaterial({ map: this.Glow, size: 0.45, color: 0xd8ff7a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        this.FlyPts.frustumCulled = false;
        this.Island.add(this.FlyPts);
    }

    // 섬 둘레를 도는 작은 떠 있는 바위와 아래 구름
    MakeDrifters() {
        const rnd = this.Rand;
        this.Rocks = [];
        for (let i = 0; i < 6; i++) {
            const m = this.Mesh(new THREE.DodecahedronGeometry(0.5 + rnd() * 0.7), 0x6a5870, { cast: false });
            const top = this.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 7), 0x3f9a4c, { cast: false }); top.position.y = 0.45; m.add(top);
            this.Scene.add(m);
            this.Rocks.push({ M: m, A: i / 6 * Math.PI * 2, D: 17 + rnd() * 4, Y: -2 + rnd() * 4, S: 0.04 + rnd() * 0.05, P: rnd() * 10 });
        }
        this.Clouds = new THREE.Group(); this.Scene.add(this.Clouds);
        const cm = new THREE.MeshLambertMaterial({ color: 0x9a90d8, transparent: true, opacity: 0.55, flatShading: true, depthWrite: false });
        for (let i = 0; i < 9; i++) {
            const c = new THREE.Group(), a = i / 9 * Math.PI * 2, d = 20 + rnd() * 18;
            for (let j = 0; j < 4; j++) {
                const p = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + rnd() * 2, 0), cm);
                p.position.set(j * 2.4 - 3.6, rnd() * 0.8, rnd() * 1.5); p.scale.y = 0.45; c.add(p);
            }
            c.position.set(Math.cos(a) * d, -13 - rnd() * 6, Math.sin(a) * d); c.rotation.y = -a;
            this.Clouds.add(c);
        }
    }

    // ------------------------------------------------------------------
    // 움직임
    // ------------------------------------------------------------------
    PlaceCamera(k) {
        const v = this.View, bob = this.Island.position.y;
        this.CamGoal.set(Math.sin(this.Angle) * v.Dist, v.Height + bob, Math.cos(this.Angle) * v.Dist);
        this.LookGoal.set(v.Look[0], v.Look[1] + bob, v.Look[2]);
        this.Camera.position.lerp(this.CamGoal, k);
        this.LookNow.lerp(this.LookGoal, k);
        this.Camera.lookAt(this.LookNow);
        if (Math.abs(this.Camera.fov - v.Fov) > 0.01) { this.Camera.fov += (v.Fov - this.Camera.fov) * k; this.Camera.updateProjectionMatrix(); }
    }

    Update(DeltaTime) {
        if (!this.Renderer) return;
        const dt = DeltaTime, t = (this.T += dt);

        // 섬 떠다니기
        this.Island.position.y = Math.sin(t * 0.6) * zYard.BOB_HEIGHT;
        this.Island.rotation.z = Math.sin(t * 0.35) * 0.008;

        // 카메라 : 타이틀에서는 천천히 돌고, 게임에서는 마법사 정면으로 돌아온다
        if (this.View.Orbit) this.Angle += this.View.Orbit * dt;
        else this.Angle += (0 - this.Angle) * Math.min(1, dt * 2.5);
        this.PlaceCamera(1 - Math.exp(-dt * 2.6));

        // 별 반짝임 · 별똥별
        this.Stars[0].material.opacity = 0.65 + Math.sin(t * 1.7) * 0.3;
        this.Stars[1].material.opacity = 0.65 + Math.sin(t * 1.3 + 2) * 0.3;
        this.UpdateShootingStar(dt);

        // 등불 깜빡임
        for (const l of this.Lanterns) {
            const f = 0.85 + Math.sin(t * 7 + l.Phase) * 0.06 + Math.sin(t * 13.3 + l.Phase * 2) * 0.05;
            l.Light.intensity = 7 * f; l.Glow.material.opacity = 0.75 * f; l.Glow.scale.setScalar(2.2 + f * 0.4);
        }

        // 반딧불
        const pa = this.FlyPts.geometry.attributes.position;
        for (let i = 0; i < this.Flies.length; i++) {
            const f = this.Flies[i]; f.A += f.S * dt * 0.3;
            pa.setXYZ(i, Math.cos(f.A) * f.D + Math.sin(t * 0.7 + f.P) * 0.6, f.Y + Math.sin(t * 1.3 + f.P) * 0.35, Math.sin(f.A) * f.D + Math.cos(t * 0.9 + f.P) * 0.6);
        }
        pa.needsUpdate = true;
        this.FlyPts.material.opacity = 0.7 + Math.sin(t * 2.2) * 0.3;

        // 떠 있는 바위 · 구름
        for (const r of this.Rocks) {
            r.A += r.S * dt;
            r.M.position.set(Math.cos(r.A) * r.D, r.Y + Math.sin(t * 0.8 + r.P) * 0.4, Math.sin(r.A) * r.D);
            r.M.rotation.y += dt * 0.2;
        }
        this.Clouds.rotation.y += dt * 0.012;

        this.UpdateWizard(dt, t);
    }

    UpdateWizard(dt, t) {
        // 숨쉬기 (제자리. 아직 걷지 않는다)
        const breath = Math.sin(t * 2.4);
        this.WizBody.scale.set(1 - breath * 0.012, 1 + breath * 0.022, 1 - breath * 0.012);
        this.Head.rotation.z = Math.sin(t * 0.9) * 0.05;
        this.Hat.rotation.z = 0.1 + Math.sin(t * 1.4 + 1) * 0.05;
        this.HatStar.rotation.y += dt * 2.5;
        this.WandTip.rotation.y -= dt * 3;
        this.WandGlow.material.opacity = 0.7 + Math.sin(t * 4) * 0.25;

        // 눈 깜빡임
        this.Blink -= dt;
        let ey = 1;
        if (this.Blink < 0.14) ey = Math.max(0.08, Math.abs(this.Blink - 0.07) / 0.07);
        if (this.Blink <= 0) this.Blink = 2.2 + Math.random() * 2.8;
        for (const e of this.Eyes) e.scale.y = ey;

        // 톡 튀어나오기 (점프 + 출렁)
        if (this.PopT < 1) {
            this.PopT = Math.min(1, this.PopT + dt * 1.4);
            const p = this.PopT;
            this.Wizard.position.y = Math.sin(Math.min(1, p * 1.6) * Math.PI) * 0.9;
            const sq = p > 0.62 ? Math.sin((p - 0.62) / 0.38 * Math.PI * 2) * 0.12 * (1 - p) * 2.6 : 0;
            this.Wizard.scale.set(1 + sq, 1 - sq, 1 + sq);
        } else { this.Wizard.position.y = 0; this.Wizard.scale.set(1, 1, 1); }
    }

    UpdateShootingStar(dt) {
        const s = this.Shoot;
        this.ShootT -= dt;
        if (this.ShootT <= 0 && s.material.opacity <= 0) {
            const a = Math.random() * Math.PI * 2;
            this.ShootFrom.set(Math.cos(a) * 150, 90 + Math.random() * 50, Math.sin(a) * 150 - 40);
            this.ShootDir.set(-Math.cos(a) * 0.4 + (Math.random() - 0.5), -0.35, -Math.sin(a) * 0.4).normalize();
            s.position.copy(this.ShootFrom); this.ShootLife = 1; this.ShootT = 4 + Math.random() * 5;
        }
        if (this.ShootLife > 0) {
            this.ShootLife -= dt * 1.3;
            s.position.addScaledVector(this.ShootDir, dt * 120);
            s.material.opacity = Math.max(0, Math.sin(Math.max(0, this.ShootLife) * Math.PI));
            s.scale.set(3 + (1 - this.ShootLife) * 4, 3, 1);
        } else s.material.opacity = 0;
    }

    // 3D 위치 → 게임 화면 좌표 [x, y] (파티클 · 글자를 3D 위에 띄울 때). 카메라 뒤면 null
    ToScreen(pos, out = [0, 0]) {
        if (!this.Camera) return null;
        this.V.copy(pos).project(this.Camera);
        if (this.V.z < -1 || this.V.z > 1) return null;
        out[0] = (this.V.x + 1) / 2 * UICtrl.ScreenWidth;
        out[1] = (1 - this.V.y) / 2 * UICtrl.ScreenHeight;
        return out;
    }
    // 마법사 머리 위 화면 좌표
    WizardHeadScreen(out = [0, 0]) {
        if (!this.Head) return null;
        this.Camera.updateMatrixWorld();
        this.Head.getWorldPosition(this.V); this.V.y += 1.2;
        return this.ToScreen(this.V, out);
    }

    OnRenderBefore() {
        super.OnRenderBefore();
        if (!this.Renderer) return;
        const s = Math.min(UICtrl.RenderScale || 1, 1.5);
        if (this.Renderer.getPixelRatio() !== s || !this.Sized) {
            this.Renderer.setPixelRatio(s); this.Renderer.setSize(UICtrl.ScreenWidth, UICtrl.ScreenHeight, false); this.Sized = true;
        }
        this.Renderer.render(this.Scene, this.Camera);
    }
}
export { zWorld3DEvent };

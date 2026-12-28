// 게임 화면 : 파이프를 눌러 90도씩 돌리고, 수도꼭지에서 이어진 파이프에 물이 찬다. 꽃까지 이어지면 꽃이 피고 Result 를 연다.
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cPunchItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zUI, zSound, zRule, zGame, zSave } from "../Modules/Define.js";
import { STAGES, zPipe } from "../Modules/Stages.js";

const MAX_CELLS = 25;
const QUARTER = Math.PI / 2;

class zPlayEvent extends zPaperEventBase {
    Init() {
        this.Time = 0;
        this.Punches = new Map();
        this.Tiles = [];
    }

    Obj(name) { return this.Pp.Obj[eDf["Play_" + name]]; }

    Open() {
        super.Open();
        this.StartStage(zGame.Stage);
    }

    Close() {
        super.Close();
        zParticleCtrl.StopPaper(eDf.Play);
    }

    // ------------------------------------------------------------ 스테이지 준비
    StartStage(index) {
        zGame.Stage = index;
        const st = STAGES[index];
        const n = st.size, tile = zRule.TileSize[n];
        this.StageData = st;
        this.N = n;
        this.Tile = tile;
        this.Tiles = zPipe.Parse(st).map(t => ({
            type: t.type, rot: t.rot,
            turns: t.rot,           // 돌린 누적 수 (그림은 늘 시계 방향으로 따라 돈다)
            angle: t.rot * QUARTER, // 지금 그려지는 각도
            pulse: 0,               // 눌림 반동
            filled: false,
            wait: -1,               // 물이 닿기까지 남은 시간 (-1 = 기다리지 않음)
        }));
        this.Moves = 0;
        this.Won = false;
        this.WinPending = false;
        this.BloomTime = -1;
        zParticleCtrl.StopPaper(eDf.Play);

        // 판 배치 (가운데 정렬)
        const bw = n * tile;
        this.BX = Math.round((UICtrl.ScreenWidth - bw) / 2);
        this.BY = Math.round(zRule.BoardCenterY - bw / 2);
        const back = this.Obj("BoardBack");
        if (back) { back.x = this.BX - 16; back.y = this.BY - 16; back.width = back.height = bw + 32; }

        for (let i = 0; i < MAX_CELLS; i++) {
            const cell = this.Obj("Cell" + i), pipe = this.Obj("Pipe" + i);
            const use = i < n * n;
            if (cell) cell.Visible = use;
            if (!pipe) continue;
            pipe.Visible = use;
            if (!use) continue;
            const r = Math.floor(i / n), c = i % n, x = this.BX + c * tile, y = this.BY + r * tile;
            if (cell) { cell.x = x + 4; cell.y = y + 4; cell.width = cell.height = tile - 8; }
            pipe.x = x; pipe.y = y; pipe.width = pipe.height = tile;
            pipe.RotationOffset = [0.5, 0.5];
            pipe.ScaleOffset = [0.5, 0.5];
            pipe.Scale = [1, 1];
            const t = this.Tiles[i];
            pipe.Rotation = t.angle;
            pipe.Frame = t.type;
        }

        // 수도꼭지 : 왼쪽 벽, 가로 몸통(그림 높이의 59%)이 물 들어가는 줄 가운데
        const rowY = r => this.BY + r * tile + tile / 2;
        const faucet = this.Obj("Faucet");
        if (faucet) {
            const w = zRule.FaucetWidth[n], h = Math.round(w * 161 / 190);
            faucet.width = w; faucet.height = h;
            faucet.x = this.BX - w + 6;
            faucet.y = Math.round(rowY(st.faucetRow) - h * 0.59);
            faucet.Scale = [1, 1];
        }
        // 꽃 : 오른쪽 벽, 화분 가운데가 꽃 줄 가운데
        const fw = zRule.FlowerWidth[n], fx = this.BX + bw - 4, fy = rowY(st.flowerRow);
        const dry = this.Obj("FlowerDry"), bloom = this.Obj("FlowerBloom");
        if (dry) {
            dry.width = fw; dry.height = Math.round(fw * 262 / 180);
            dry.x = fx; dry.y = Math.round(fy - dry.height * 0.79);
            dry.Visible = true; dry.Rotation = 0; dry.RotationOffset = [0.5, 1]; dry.Scale = [1, 1];
        }
        if (bloom) {
            bloom.width = fw; bloom.height = Math.round(fw * 321 / 180);
            bloom.x = fx; bloom.y = Math.round(fy - bloom.height * 0.81);
            bloom.Visible = false; bloom.ScaleOffset = [0.5, 1]; bloom.Scale = [1, 1];
        }

        this.Obj("StageTitle")?.res.SetText(`STAGE ${index + 1}`);
        this.Obj("BestNum")?.res.SetText(String(st.best));
        this.SetMoves(0, false);

        this.Flow();
    }

    SetMoves(v, punch = true) {
        this.Moves = v;
        const oj = this.Obj("MovesNum");
        if (!oj) return;
        oj.res.SetText(String(v));
        if (punch) this.Punch(oj, 0.35);
    }

    // 같은 오브젝트에 펀치를 겹쳐 걸지 않도록 이전 것을 빼고 배율을 1 로 되돌린 뒤 건다
    // (이전 것이 아직 시작 전일 수 있어 Finish/Update 를 부르지 않는다 : 같은 프레임에 두 번 누르면 시작 전이다)
    Punch(oj, amount, speed = 3) {
        const old = this.Punches.get(oj);
        if (old) zUpdateCtrl.Remove(old);
        oj.Scale = [1, 1];
        const item = new cPunchItem(oj, speed, eMotionAttrib.Scale, amount);
        this.Punches.set(oj, item);
        zUpdateCtrl.Add(item, 0, null, null, null, () => { if (this.Punches.get(oj) === item) this.Punches.delete(oj); });
    }

    // ------------------------------------------------------------ 물 흐름
    // 수도꼭지부터 이어진 칸을 다시 계산한다. 끊긴 칸은 바로 마르고, 새로 이어진 칸은 거리 순서대로 차례로 찬다.
    Flow() {
        const n = this.N, st = this.StageData;
        const depth = zPipe.Flow(this.Tiles, n, st.faucetRow);
        let minNew = Infinity, added = 0;
        for (let i = 0; i < n * n; i++) {
            const t = this.Tiles[i];
            if (depth[i] < 0) {
                if (t.filled || t.wait >= 0) { t.filled = false; t.wait = -1; this.SetFrame(i); }
            } else if (!t.filled && t.wait < 0) {
                minNew = Math.min(minNew, depth[i]);
            }
        }
        for (let i = 0; i < n * n; i++) {
            const t = this.Tiles[i];
            if (depth[i] >= 0 && !t.filled && t.wait < 0) {
                t.wait = (depth[i] - minNew + 1) * zRule.WaterStepSec;
                added++;
            }
        }
        if (added > 0) zSound.Play("Water", 0.8);

        if (zPipe.Reached(this.Tiles, n, st.flowerRow, depth)) {
            this.Won = true;         // 이제 입력을 받지 않는다
            this.WinPending = true;  // 물이 다 찬 뒤 꽃이 핀다
        }
    }

    SetFrame(i) {
        const pipe = this.Obj("Pipe" + i), t = this.Tiles[i];
        if (pipe) pipe.Frame = t.type + (t.filled ? 3 : 0);
    }

    // ------------------------------------------------------------ 매 프레임
    Update(DeltaTime) {
        this.Time += DeltaTime;
        const n = this.N;
        if (!n) return;
        const follow = Math.min(1, DeltaTime * zRule.RotateSharpness);
        let waiting = false;

        for (let i = 0; i < n * n; i++) {
            const t = this.Tiles[i], pipe = this.Obj("Pipe" + i);
            if (!pipe) continue;
            // 돌기
            const target = t.turns * QUARTER;
            t.angle += (target - t.angle) * follow;
            if (Math.abs(target - t.angle) < 0.001) t.angle = target;
            pipe.Rotation = t.angle;
            // 눌림 반동
            if (t.pulse > 0) {
                t.pulse = Math.max(0, t.pulse - DeltaTime * 5);
                const s = 1 - Math.sin(t.pulse * Math.PI) * 0.12;
                pipe.Scale = [s, s];
            }
            // 물 차기
            if (t.wait >= 0) {
                waiting = true;
                t.wait -= DeltaTime;
                if (t.wait < 0) {
                    t.filled = true;
                    t.wait = -1;
                    this.SetFrame(i);
                    zParticleCtrl.Play("WaterSplash", eDf.Play, pipe.x + pipe.width / 2, pipe.y + pipe.height / 2);
                }
            }
        }

        if (this.WinPending && !waiting) {
            this.WinPending = false;
            this.Bloom();
        }

        // 시든 꽃은 살랑살랑, 핀 꽃은 톡 튀어나온 뒤 숨쉬기
        const dry = this.Obj("FlowerDry");
        if (dry?.Visible) dry.Rotation = Math.sin(this.Time * 1.6) * 0.06;
        const bloom = this.Obj("FlowerBloom");
        if (bloom && this.BloomTime >= 0) {
            this.BloomTime += DeltaTime;
            const t = this.BloomTime;
            const pop = 1 - Math.cos(t * 14) * Math.exp(-t * 6) * 0.6;
            const breathe = 1 + Math.sin(t * 3) * 0.03;
            bloom.Scale = [pop * breathe, pop * breathe];
        }
    }

    // ------------------------------------------------------------ 클리어
    Bloom() {
        const st = this.StageData;
        const dry = this.Obj("FlowerDry"), bloom = this.Obj("FlowerBloom");
        if (dry) dry.Visible = false;
        if (bloom) {
            bloom.Visible = true;
            this.BloomTime = 0;
            zParticleCtrl.Play("Bloom", eDf.Play, bloom.x + bloom.width / 2, bloom.y + bloom.height * 0.3);
        }
        zParticleCtrl.Play("Confetti", eDf.Play, UICtrl.ScreenWidth / 2, -20);
        zSound.Play("Win");

        const stage = zGame.Stage;
        const newRecord = zSave.Clear(stage, this.Moves);
        zGame.LastResult = { stage, moves: this.Moves, best: st.best, newRecord };

        zUpdateUtil.OnceTimer(zRule.ResultDelaySec, () => {
            // 그사이 다른 화면으로 나갔거나 다시 시작했으면 띄우지 않는다
            if (!this.Pp.Visible || zGame.Stage !== stage || !this.Won) return;
            UICtrl.Paper[eDf.Result].Event.Open();
        });
    }

    // ------------------------------------------------------------ 입력
    OnPress(oj, index, pressed) {
        if (index == eDf.Play_BtnBack || index == eDf.Play_BtnReset) zUI.PressButton(this.Pp, index, pressed);
    }

    OnClick(oj, index, button) {
        if (index == eDf.Play_BtnBack) {
            zUI.ClickFx(eDf.Play);
            this.Won = false;
            zUI.Go(eDf.Play, eDf.Stage);
            return;
        }
        if (index == eDf.Play_BtnReset) {
            zUI.ClickFx(eDf.Play);
            this.StartStage(zGame.Stage);
            return;
        }
        const i = index - eDf.Play_Pipe0;
        if (i < 0 || i >= this.N * this.N || this.Won) return;
        this.Rotate(i);
    }

    Rotate(i) {
        const t = this.Tiles[i], pipe = this.Obj("Pipe" + i);
        t.rot = (t.rot + 1) % 4;
        t.turns += 1;
        t.pulse = 1;
        zSound.Play("Rotate");
        if (pipe) zParticleCtrl.Play("TapRipple", eDf.Play, pipe.x + pipe.width / 2, pipe.y + pipe.height / 2);
        this.SetMoves(this.Moves + 1);
        this.Flow();
    }
}
export { zPlayEvent };

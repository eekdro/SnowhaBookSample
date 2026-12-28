// 낚시 규칙만 있다. 화면을 모르기 때문에 검사 도구에서도 그대로 쓴다. 위치는 화면 px, 시간은 초
export const PLANS = {
    // 처음 정한 숫자 : 물고기가 크고 느리고, 줄이 빠르다
    first: { drop: 1400, up: 2400, fish: [{ w: 210, speed: 90, y: 470 }, { w: 210, speed: 110, y: 700 }, { w: 210, speed: 130, y: 930 }], gap: 340 },
    // 고친 숫자 : 깊은 물고기일수록 작고 빠르고, 놓치면 줄을 감는 동안 기다린다
    tuned: { drop: 900, up: 900, fish: [{ w: 130, speed: 120, y: 470 }, { w: 110, speed: 190, y: 700 }, { w: 90, speed: 270, y: 930 }], gap: 430 },
};
export const POINT = [10, 20, 50], TIME = 40, HOOK_X = 360, TOP = 300, BOTTOM = 1010;
const H = 60;                                                    // 물고기 두께

export class zPond {
    constructor(plan = PLANS.tuned, rnd = Math.random) {
        this.Plan = plan; this.Left = TIME; this.Score = 0; this.Catch = [0, 0, 0]; this.Miss = 0;
        this.State = "wait"; this.Y = TOP; this.Got = null; this.Fish = [];
        plan.fish.forEach((f, k) => {                            // 줄마다 물고기 세 마리. 간격은 조금씩 다르다
            const dir = k % 2 ? -1 : 1; let x = rnd() * 300;
            for (let n = 0; n < 3; n++) { this.Fish.push({ k, x, w: f.w, y: f.y, v: f.speed * dir }); x += plan.gap * (0.75 + rnd() * 0.5); }
        });
        this.Round = plan.gap * 3 + 200;                         // 한쪽 끝으로 나가면 반대쪽에서 다시 들어온다
    }
    Drop() { if (this.State != "wait" || this.Left <= 0) return false; this.State = "down"; return true; }
    Step(dt) {
        if (this.Left <= 0) return null;
        this.Left = Math.max(0, this.Left - dt);
        for (const f of this.Fish) if (f != this.Got) { f.x += f.v * dt; if (f.x > this.Round - 250) f.x -= this.Round; if (f.x < -250) f.x += this.Round; }
        if (this.State == "down") {
            const was = this.Y; this.Y += this.Plan.drop * dt;   // 지난 자리부터 지금 자리까지 본다
            const hit = this.Fish.filter(f => Math.abs(f.x - HOOK_X) < f.w / 2 && was < f.y + H / 2 && this.Y > f.y - H / 2).sort((a, b) => a.y - b.y)[0];
            if (hit) { this.Got = hit; this.Y = hit.y; this.State = "up"; return "hit"; }
            if (this.Y >= BOTTOM) { this.Y = BOTTOM; this.State = "up"; this.Miss++; return "miss"; }
        } else if (this.State == "up") {
            this.Y -= this.Plan.up * dt;
            if (this.Y <= TOP) {
                this.Y = TOP; this.State = "wait"; const f = this.Got; this.Got = null;
                if (f) { this.Score += POINT[f.k]; this.Catch[f.k]++; f.x = f.v > 0 ? -250 : this.Round - 250; return "land"; }
            }
        }
        return null;
    }
}

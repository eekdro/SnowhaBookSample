// =====================================================================
// 가게 규칙 (화면과 상관없는 순수 계산). 엔진을 import 하지 않는다.
//   - 화면(Papers/Game.js)은 Step(dt) 를 부르고, Events 를 읽어 소리 · 연출만 한다.
//   - node 에서도 돌아가므로 사람 대신 여러 판을 돌려 볼 수 있다. (tools/check-shop.mjs 이름 규약 : zShop, MENU)
// 하루의 끝(영업 시간, 정산)은 아직 없다.
// =====================================================================

// 메뉴 : 만드는 시간(초), 값(코인)
export const MENU = [
    { Name: "하트 쿠키",   Time: 1.5, Price: 10 },
    { Name: "딸기 우유",   Time: 3,   Price: 20 },
    { Name: "딸기 케이크", Time: 5,   Price: 30 },
];

// 규칙 수치 (임의로 정한 값은 ★)
export const RULE = {
    Trays: 2,            // 접시 수
    Seats: 4,            // ★ 의자 수 (테이블 두 개 x 의자 두 개)
    Patience: 15,        // 앉아서 주문한 뒤 이 시간(초) 안에 못 받으면 화나서 나간다
    WalkIn: 3,           // ★ 문에서 의자까지 걷는 시간(초)
    WalkOut: 2.5,        // ★ 의자에서 문까지 걷는 시간(초)
    Eat: 2,              // ★ 먹는 시간(초). 다 먹으면 돈을 낸다
    FirstGuest: 1,       // ★ 문을 열고 첫 손님이 오기까지(초)
    GuestGap: [3, 6],    // ★ 다음 손님이 오기까지(초, 이 사이에서 무작위)
    Kinds: 3,            // 손님 종류 (곰, 고양이, 오리)
};

// 손님 상태 (Guest.state)
//   walk  : 문에서 의자로 걷는 중        wait  : 앉아서 주문을 기다림 (참을성 줄어듦)
//   eat   : 디저트를 받아 먹는 중        leave : 돈을 내고 나가는 중
//   angry : 화나서 나가는 중
export class zShop {
    // up : 나중에 붙일 가게 꾸미기 (지금은 쓰지 않음),  rand : 0~1 난수 함수 (검사 도구는 시드 난수를 넣는다)
    constructor(up = {}, rand = Math.random) {
        this.Up = up;
        this.Rand = rand;
        this.Time = 0;                                   // 문을 연 뒤 지난 시간(초)
        this.Tray = new Array(RULE.Trays).fill(null);    // 접시 : null 또는 { k, t, done }
        this.Seats = new Array(RULE.Seats).fill(null);   // 의자 : null 또는 손님
        this.Earn = 0;                                   // 번 코인
        this.Lost = 0;                                   // 화나서 나간 손님 수
        this.Sold = MENU.map(() => 0);                   // 메뉴별 판 개수
        this.Over = false;                               // 하루가 끝났는지 (하루의 끝은 아직 없다)
        this.Next = RULE.FirstGuest;                     // 다음 손님까지 남은 시간
        this.Events = [];                                // 화면에 알릴 일 { type, ... } (화면이 읽고 비운다)
        this.GuestId = 0;
    }

    // 메뉴 k 를 빈 접시에서 만들기 시작한다. 빈 접시가 없으면 false
    Make(k) {
        if (this.Over || MENU[k] == null) return false;
        const i = this.Tray.indexOf(null);
        if (i < 0) return false;
        this.Tray[i] = { k, t: 0, done: false };
        this.Events.push({ type: "make", tray: i, k });
        return true;
    }

    // 접시 i 를 비운다 (잘못 만든 것 치우기). 비울 것이 없으면 false
    Drop(i) {
        const f = this.Tray[i];
        if (!f) return false;
        this.Tray[i] = null;
        this.Events.push({ type: "drop", tray: i, k: f.k, done: f.done });
        return true;
    }

    // 의자 i 의 손님에게 다 된 디저트를 내준다. 기다리는 손님이 아니거나 맞는 디저트가 없으면 false
    Serve(i) {
        const g = this.Seats[i];
        if (!g || g.state != "wait") return false;
        const t = this.Tray.findIndex(f => f && f.done && f.k == g.k);
        if (t < 0) return false;
        this.Tray[t] = null;
        g.state = "eat"; g.t = 0;
        this.Events.push({ type: "serve", seat: i, tray: t, k: g.k });
        return true;
    }

    // 의자 i 손님의 남은 참을성 (0~1). 기다리는 중이 아니면 1
    PatienceLeft(i) {
        const g = this.Seats[i];
        return g && g.state == "wait" ? Math.max(0, 1 - g.t / RULE.Patience) : 1;
    }

    // 접시 i 의 진행률 (0~1)
    Progress(i) {
        const f = this.Tray[i];
        return f ? Math.min(1, f.t / MENU[f.k].Time) : 0;
    }

    // 시간을 dt 초 흐르게 한다
    Step(dt) {
        if (this.Over) return;
        this.Time += dt;

        // 접시 : 다 되면 done
        this.Tray.forEach((f, i) => {
            if (!f || f.done) return;
            f.t += dt;
            if (f.t >= MENU[f.k].Time) { f.done = true; this.Events.push({ type: "done", tray: i, k: f.k }); }
        });

        // 손님
        this.Seats.forEach((g, i) => {
            if (!g) return;
            g.t += dt;
            switch (g.state) {
                case "walk":
                    if (g.t >= RULE.WalkIn) { g.state = "wait"; g.t = 0; this.Events.push({ type: "order", seat: i, k: g.k }); }
                    break;
                case "wait":
                    if (g.t >= RULE.Patience) { g.state = "angry"; g.t = 0; this.Lost++; this.Events.push({ type: "angry", seat: i, k: g.k }); }
                    break;
                case "eat":
                    if (g.t >= RULE.Eat) {
                        const coin = MENU[g.k].Price;
                        this.Earn += coin; this.Sold[g.k]++;
                        g.state = "leave"; g.t = 0;
                        this.Events.push({ type: "pay", seat: i, k: g.k, coin });
                    }
                    break;
                case "leave":
                case "angry":
                    if (g.t >= RULE.WalkOut) { this.Seats[i] = null; this.Events.push({ type: "gone", seat: i }); }
                    break;
            }
        });

        // 새 손님 : 빈 의자가 있을 때만
        this.Next -= dt;
        if (this.Next <= 0) {
            const free = [];
            this.Seats.forEach((g, i) => { if (!g) free.push(i); });
            if (free.length) {
                const seat = free[Math.floor(this.Rand() * free.length)];
                const g = {
                    id: ++this.GuestId,
                    kind: Math.floor(this.Rand() * RULE.Kinds),   // 0 곰, 1 고양이, 2 오리
                    k: Math.floor(this.Rand() * MENU.length),      // 주문할 메뉴
                    state: "walk", t: 0,
                };
                this.Seats[seat] = g;
                this.Events.push({ type: "arrive", seat, k: g.k });
                const [a, b] = RULE.GuestGap;
                this.Next = a + this.Rand() * (b - a);
            } else this.Next = 0.5;                       // 자리가 없으면 잠시 뒤 다시 본다
        }
    }
}

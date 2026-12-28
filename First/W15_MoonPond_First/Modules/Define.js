// =====================================================================
// 게임 공용 정의 : 전역 옵션, 규칙 상수, 저장 데이터 (static class)
// 게임 전용 상수·상태는 여기에 모으고 Papers/*.js 에서 import 해서 쓴다.
// =====================================================================

// ---------------------------------------------------------------------
// 화면 구성 데이터(Snowha.json) 파일 위치 (프로젝트 폴더 기준, 대소문자를 맞춘다)
// 읽는 함수는 Modules/Comm.js 의 zComm.GetGameData() : 이 파일이 있으면 이 파일, 없으면(올린 게임) 게임 API.
// ---------------------------------------------------------------------
export class zConfig {
    static DataFile = "Data/Snowha.json";
}

// ---------------------------------------------------------------------
// ★ 손볼 수치는 모두 여기 : 빠르기 · 크기 · 시간 · 점수
//   (화면 좌표 단위는 px, 빠르기는 px/초, 시간은 초)
// ---------------------------------------------------------------------
export class zTune {
    // 시간
    static GameTime = 40;              // 한 판 길이

    // 낚싯줄 빠르기
    static DropSpeed = 900;             // 줄이 내려가는 빠르기
    static ReelSpeed = 700;             // 빈 줄이 올라오는 빠르기
    static ReelSpeedLoaded = 380;       // 물고기를 단 줄이 올라오는 빠르기 (나중에 상점의 '빨리 감기는 줄'이 올릴 값)

    // 크기
    static HookSize = 28;               // 바늘(걸리는 판정 상자) 한 변
    static LineWidth = 4;               // 줄 두께
    static WaterTop = 380;              // 물 표면 y (물고기는 이 아래로만 다닌다)
    static LineBottom = 1230;           // 줄이 내려갈 수 있는 가장 깊은 곳 (바늘 위쪽 y)

    // 물고기 3종 : 점수 · 크기 · 빠르기 · 다니는 깊이 · 나올 비율 · 그림 칸
    //   Frame = Resources/Chars/Fish.webp 의 칸 (0 초록, 1 주황, 2 노랑 달 물고기. 왼쪽으로 갈 때는 +3 = 좌우 반전 칸)
    //   W, H 를 바꾸면 tools/cut-sheets.py 의 FISH_OUT 도 맞추고 다시 돌린다
    static FishTypes = [
        { Score: 10, W: 130, H: 62, Speed: [110, 170], MinY: 430, MaxY: 720,  Weight: 6, Frame: 0 },
        { Score: 20, W: 96,  H: 48, Speed: [190, 270], MinY: 640, MaxY: 980,  Weight: 3, Frame: 1 },
        { Score: 50, W: 64,  H: 34, Speed: [320, 430], MinY: 930, MaxY: 1190, Weight: 1, Frame: 2 },
    ];
    static HappyTime = 0.8;             // 물고기를 낚으면 너구리가 기뻐하는 시간

    // 물고기 나오기
    static FishMax = 8;                 // 한 번에 물속에 있는 최대 수 (Snowha.json 의 Fish0 ~ Fish7 개수와 같게)
    static SpawnGap = [0.35, 0.9];      // 다음 물고기가 나오기까지 (최소, 최대)
    static StartFish = 4;               // 시작할 때 미리 물속에 깔아 두는 수
}

// ---------------------------------------------------------------------
// 소리 3개 자리 (Drop 줄 내림, Catch 낚음, End 끝). 지금은 리소스가 없어 아무 소리도 나지 않는다.
// Snowha.json 의 ResSound 에 같은 이름(Drop, Catch, End)으로 넣으면 그대로 난다.
// ---------------------------------------------------------------------
export class zSound {
    static Play(Name, UICtrl, eDf) {
        const idx = eDf?.["Sound_" + Name];
        if (idx !== undefined) UICtrl.ResSound[idx]?.Play();
    }
}

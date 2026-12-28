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
// 첫 화면 규칙 상수 (필요하면 여기 값만 바꾼다)
// ---------------------------------------------------------------------
export class zRule {
    static BgColorChangeSec = 0.3;   // 배경색이 바뀌는 데 걸리는 시간(초)
    static RandomColorMin = 0.15;    // 무작위 색 각 채널(R,G,B)의 최소값 (0~1, 너무 어두운 색 방지)
    static RandomColorMax = 1.0;     // 무작위 색 각 채널의 최대값
    static TitleFloatPx = 12;        // 제목이 위아래로 떠다니는 폭(px)
    static BtnBreathScale = 1.05;    // 버튼이 숨쉬듯 커지는 배율
}

// 무작위 배경색 [r, g, b, 1] 을 만든다
export function RandomColor() {
    const c = () => zRule.RandomColorMin + Math.random() * (zRule.RandomColorMax - zRule.RandomColorMin);
    return [c(), c(), c(), 1];
}

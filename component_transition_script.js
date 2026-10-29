/**
 * @description PoC 시나리오의 단계별 시각적 전환을 관리하는 함수.
 *              Deep Red (위협) -> Warning Yellow (인지) -> Cyan Blue (통제) 순서를 강제합니다.
 * @param {HTMLElement} element - 상태 변화를 적용할 DOM 요소.
 */
function runControlFlow(element) {
    const states = ['state-deep-red', 'state-warning', 'state-cyan-blue'];

    // 1. 초기화 (Deep Red Zone 진입)
    element.className = ''; // 기존 클래스 제거
    setTimeout(() => {
        element.classList.add(states[0]);
        console.log("➡️ Phase 1: Deep Red State Activated. System Under Threat.");
    }, 50);

    // 2. 위협 감지 (Deep Red -> Warning Yellow) - T + 2초 지연
    setTimeout(() => {
        element.classList.remove(states[0]); // Deep Red 제거
        element.classList.add(states[1]); // Warning Yellow 적용
        console.log("🟡 Phase 2: Warning Yellow State Activated. System Detection Initiated.");
    }, 2000);

    // 3. 통제 시스템 작동 (Warning Yellow -> Cyan Blue) - T + 4초 지연
    setTimeout(() => {
        element.classList.remove(states[1]); // Yellow 제거
        element.classList.add(states[2]); // Cyan Blue 적용
        console.log("🔵 Phase 3: Cyan Blue State Activated. Control Achieved.");
    }, 4000);
}

// 예시 사용법 (실제 DOM 요소에 runControlFlow(document.getElementById('main-visual')); 호출)
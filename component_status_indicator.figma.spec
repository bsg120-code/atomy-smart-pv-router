# 🖼️ Status Indicator Component Specification (Figma/Sketch 대체 명세)

## 🔷 컴포넌트 이름
StatusIndicator (System State Visualizer)

## 📐 기본 레이아웃 및 규격
*   **사이즈:** W: 120px, H: 48px.
*   **Corner Radius:** 4px.
*   **레이어 구조:** [Background Container] $\to$ [State Text Layer] $\to$ [Border/Shadow Effect].

## 🔴 Critical State (Fail/Alert)
*   **시각적 특징:** 배경이 Deep Red (`#9F222B`)로 채워지고, 내부 텍스트는 흰색으로 대비됩니다. 가장 중요한 것은 **'깜빡임(Blink)' 애니메이션**. 깜빡이는 효과는 단순 투명도 변화가 아닌, `box-shadow`를 이용한 빠른 깜빡임을 구현하여 경각심을 극대화해야 합니다.
*   **상호작용:** 마우스 오버 시, 컴포넌트 전체에 `#FFC300` (경고)의 미세한 떨림(Jitter) 효과가 추가되어 '위험' 상태를 재차 상기시킵니다.

## 🟡 Warning State (Pre-Failure/Caution)
*   **시각적 특징:** 배경은 Accent Yellow (`#FFC300`). 시각적으로 가장 불안정한 느낌을 주도록, **수평 방향으로 미세한 '파동(Wave)' 애니메이션**이 지속되어야 합니다. 이는 시스템에 부하가 걸리고 있음을 직관적으로 표현합니다.
*   **상호작용:** 이 상태에서는 클릭 액션은 비활성화되며, 대신 `Warning` 텍스트 아래에 작은 아이콘(`⚠️`)을 추가하여 경고의 구체적인 원인(예: "Latency Spike")이 발생했음을 암시해야 합니다.

## 🔵 Normal State (Control/Success)
*   **시각적 특징:** 배경은 Cyan Blue (`#00A8E0`). 가장 부드럽고 안도감을 주는 색상입니다. 핵심은 **'회복의 여운(Residual Calm)'**을 남기는 것입니다. Critical $\to$ Normal 전환 시, Deep Red가 사라지는 과정에서 `#FFC300` 톤이 지나치게 급격히 제거되는 것이 아니라, 마치 '잔여 전력처럼' 짧고 부드럽게 소멸하는 애니메이션 효과가 필요합니다.
*   **상호작용:** 시스템이 정상화되면, 컴포넌트 자체가 미세하게 **'안정적인 진동(Steady Pulse)'**을 일으키며 통제력을 증명해야 합니다.
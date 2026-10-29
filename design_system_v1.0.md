# 🎨 Design System Brief v1.0: Control Silence (핵심 전환 구간 디자인 가이드)

## 🎯 I. 개요 및 목표
본 시스템은 영상 콘텐츠의 핵심 전환 구간(T+0:35~T+0:42)에 삽입되어, 시장의 '통제 공백(Control Gap)'과 우리 솔루션의 '시스템적 통제력(Systemic Control)'을 시각적으로 극대화하는 것을 목표로 합니다. 단순한 UI 요소가 아닌, **'권위와 기술적 정밀함'**을 전달하는 인터랙티브 아트워크입니다.

*   **핵심 컨셉:** 시스템 경고 $\to$ 침묵/정지 $\to$ 통제력 회복 (Silence $\to$ Control)
*   **톤앤매너:** 전문적, 고도로 기술적(Technical), 권위적(Authoritative). 다크 모드 기반.

## 🎨 II. 컬러 및 타이포그래피 시스템 가이드라인
### 1. 컬러 팔레트 (Color Palette)
| 이름 | HEX Code | 용도/의미 | 적용 원칙 | 근거 |
| :--- | :--- | :--- | :--- | :--- |
| **Base/Authority** | `#1A1A2E` | 기본 배경색, 시스템 패널, 권위적 톤 유지. | 모든 섹션 및 컴포넌트의 주 배경. 대비 효과 극대화용 다크 모드 사용 필수. | [Designer 검증된 지식] |
| **Deep Red** | `#9F222B` | 🔴 위협 (Threat), 위험(Risk), 통제 공백($L_{규제}$). 경각심 극대화. | 실패 벡터 카드, 리스크 그래프의 '위험 구간', Status Indicator: Critical 상태 배경 및 애니메이션 시 색상 전이 시작점. | [Designer 검증된 지식] |
| **Accent/Warning** | `#FFC300` | 🟡 경고 신호 (Alert), 사용자 입력 포커스, 시스템 초기 감지 단계. | Failure Vector 카드 상단 라벨, Status Indicator: Warning 상태 배경. Deep Red $\to$ Cyan Blue로 넘어가는 '과도기적 불안정성' 강조. | [Designer 검증된 지식] |
| **Cyan Blue** | `#00A8E0` | 🔵 통제력 확보 (Control), 안도감, 해결책 제시(Solution). | 통제 아키텍처 다이어그램의 최종 결과물, Status Indicator: Normal 상태 배경 및 성공 시점. Deep Red $\to$ Cyan Blue로의 전환이 가장 중요. | [Designer 검증된 지식] |

### 2. 타이포그래피 (Typography)
*   **Headline:** `Montserrat Bold` (대문자 사용 필수). 정보의 위계와 권위를 즉각적으로 전달합니다.
*   **Body/Data:** `Noto Sans KR Regular/Medium`. 기술적 데이터를 담는 패널에서는 가독성을 극대화하기 위해 **모노스페이스 폰트**를 병행하여 사용합니다 (예: Source Code Pro).

## ⚙️ III. 컴포넌트 시스템 정의: Status Indicator (핵심)
Status Indicator는 단순한 색상 표시가 아니라, *시스템의 생존 상태*와 *사용자가 즉각적으로 인지해야 할 위험 수준*을 나타내는 핵심 인터랙션 요소입니다.

### 1. 크기와 배치 원칙
*   **크기:** 패널 상단 좌측 또는 중앙에 위치하며, 항상 가로 직사각형 형태를 유지합니다 (최소 너비: 80px).
*   **디자인 변수:** 컴포넌트의 `Border Radius`는 4px로 통일하여 기술적이고 견고한 느낌을 줍니다.

### 2. 상태별 명세서 및 애니메이션 (CSS/JS 기반)
| 상태 | 시각 요소 | 배경색 (Color) | 트랜지션 로직 & 속성 | 개발 구현명세 (CSS) |
| :--- | :--- | :--- | :--- | :--- |
| **Critical** | `[🚨 CRITICAL]` 텍스트 + 깜빡이는 배경. | `#9F222B` (Deep Red) | **애니메이션:** 1초 주기로 Background Color가 50% 투명해지며 깜빡임 (`@keyframes blink`). **트랜지션:** `all 0.3s ease-in-out`. 즉각적이고 격렬한 반응. | `.status-indicator[data-state="critical"] { background: #9F222B; animation: blink 1s infinite step-end; }` |
| **Warning** | `[⚠️ WARNING]` 텍스트 + 경고색 배경. | `#FFC300` (Accent) | **애니메이션:** 미세한 맥동(Pulsing Effect). Background Size가 1초 주기로 95% $\leftrightarrow$ 100%로 변화하며 불안정성을 암시합니다. **트랜지션:** `background-size 2s infinite ease-in-out`. | `.status-indicator[data-state="warning"] { background: #FFC300; animation: pulse 2s infinite ease-in-out; }` |
| **Normal** | `[✅ NORMAL]` 텍스트 + 안정적인 배경. | `#00A8E0` (Cyan Blue) | **애니메이션:** 정적(Static). 단, 상태가 'Warning'에서 넘어올 때, *잔여 진동 효과*를 주어 통제력을 시각적으로 증명해야 합니다 (예: `box-shadow`의 부드러운 확산 후 소멸). **트랜지션:** `all 0.5s ease-out`. 부드럽고 안정적인 회복을 강조. | `.status-indicator[data-state="normal"] { background: #00A8E0; transition: all 0.5s cubic-bezier(0.25, 1, 0.5, 1); }` |

## 🏃 IV. 인터랙션 및 애니메이션 명세 (JS/UX)
1.  **Deep Red $\to$ Cyan Blue 전환 로직:** 이 구간은 단순한 색상 변경이 아닌 '시스템의 회복 과정'을 시뮬레이션합니다. `Critical` 상태에서 `Normal`로 바뀔 때, **배경에 `#FFC300` (Warning) 톤의 필터가 짧게 오버레이**되었다가 (`transition-duration: 0.1s`), 최종적으로 `Cyan Blue` 색상으로 *'정착'*하는 과정을 거쳐야 합니다.
2.  **공백 강조 타이포그래피:** 시스템이 과부하되거나 정보가 부재할 때는, 메시지 자체를 최소화하고 **좌우 간격(Letter Spacing)**을 넓게 잡아주는 '침묵의 미학'을 적용합니다. 이는 기술적인 여백과 권위를 동시에 상징합니다.
3.  **전체 흐름 제어:** 모든 컴포넌트와 애니메이션은 반드시 `requestAnimationFrame` 기반으로 구현하여 TTI(Time To Interactivity) 안정성을 확보해야 합니다.

---
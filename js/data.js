// 기본 데이터 및 초기 설정
const DEFAULT_CONFIG = {
  adminPasscode: "1234",
  myAtomyId: "", // 사용자 본인의 애터미 회원번호 (아이디)
  myAtomyName: "내 파트너십", // 회원 이름
  myPersonalShopUrl: "", // 애터미 공식 개인상품관(PPS) 또는 간편구매(Easy Buy) 공유 링크
  atomyLoginUrl: "https://kr.atomy.com/login?returnUrl=%2Fmain", // 애터미 공식 홈페이지 로그인 URL
  atomyJoinUrl: "https://kr.atomy.com/login", // 애터미 공식 회원가입/로그인 진입 URL
  defaultEasyBuyUrl: "https://kr.atomy.com/main", // 애터미 공식 쇼핑몰 메인 URL
  atomyGenealogyUrl: "https://kr.atomy.com/login?returnUrl=%2Fmyoffice%2Fgenealogy", // 애터미 공식 마이오피스 계보도 로그인 연동 URL
  
  // 좌/우 레그 밸런싱을 위한 스마트 후원인 대기열 (내 아이디 등록 시 내 아이디 우선 연동 가능)
  sponsors: [
    { id: "41029384", name: "이*수", leg: "좌측 레그 (1라인)", pvTarget: 300000, allocatedCount: 14 },
    { id: "41099821", name: "박*영", leg: "우측 레그 (2라인)", pvTarget: 300000, allocatedCount: 12 },
    { id: "41255403", name: "김*진", leg: "좌측 레그 (최하단)", pvTarget: 300000, allocatedCount: 8 },
    { id: "41311099", name: "최*우", leg: "우측 레그 (최하단)", pvTarget: 300000, allocatedCount: 9 }
  ],
  currentQueueIndex: 0,

  // 바이너리 계보도 조직도 데이터 (좌/우 레그)
  genealogyTree: {
    id: "ROOT",
    name: "대표 계정",
    level: "특약점",
    pv: 300000,
    left: {
      id: "41029384",
      name: "이*수",
      level: "대리점",
      leg: "좌측 라인",
      pv: 340000,
      left: {
        id: "41255403",
        name: "김*진",
        level: "회원",
        leg: "좌측 라인",
        pv: 180000,
        left: null,
        right: null
      },
      right: {
        id: "41400211",
        name: "정*희",
        level: "회원",
        leg: "좌측 파생",
        pv: 85000,
        left: null,
        right: null
      }
    },
    right: {
      id: "41099821",
      name: "박*영",
      level: "대리점",
      leg: "우측 라인",
      pv: 310000,
      left: {
        id: "41311099",
        name: "최*우",
        level: "회원",
        leg: "우측 라인",
        pv: 154000,
        left: null,
        right: null
      },
      right: {
        id: "41558290",
        name: "강*호",
        level: "회원",
        leg: "우측 파생",
        pv: 92000,
        left: null,
        right: null
      }
    }
  },

  // 전환 통계 데이터
  stats: {
    totalViews: 142,
    easyBuyClicks: 38,
    memberJoinClicks: 27,
    creditedPv: 54600,
    creditedPrice: 88000
  },

  // 카테고리 목록
  categories: [
    { id: "all", name: "전체 상품", icon: "✨" },
    { id: "health", name: "건강기능식품", icon: "🌿" },
    { id: "beauty", name: "프리미엄 뷰티", icon: "💎" },
    { id: "living", name: "생활/위생", icon: "🏠" }
  ],

  // 회원가입 시점별 절차 & 맞춤 안내문 데이터
  joinStepGuides: [
    {
      step: 1,
      timing: "시점 1 · 가입 시작 전 (준비 단계)",
      title: "본인 명의 휴대폰과 후원인 번호 준비",
      steps: [
        "가입비·연회비·월간 유지비가 100% 무료인 평생 회원제입니다.",
        "본인 인증을 위해 [본인 명의 휴대폰]을 준비해 주세요.",
        "스마트 라우터가 배정한 [최적 라인 후원인 번호]가 자동 복사됩니다."
      ],
      scriptTemplate: `[애터미 무료 회원가입 - 1단계 시작 안내]
안녕하세요! 애터미 정회원 가입은 가입비·유지비가 전혀 없는 100% 무료입니다.
✅ 준비물: 본인 명의 휴대폰
✅ 배정된 공식 후원인 번호: {{SPONSOR_ID}} ({{SPONSOR_NAME}} 님)
👉 지금 바로 애터미 공식 가입 링크(https://kr.atomy.com/login)로 이동해 [회원가입]을 눌러주세요!`
    },
    {
      step: 2,
      timing: "시점 2 · 공식몰 접속 & 본인인증 시점",
      title: "내국인(만 20세 이상) 선택 및 약관 동의·본인인증",
      steps: [
        "애터미 로그인 화면 하단의 [회원가입] 버튼을 클릭합니다.",
        "[내국인 회원가입 (만 20세 이상)] 항목에서 [가입하기]를 선택합니다.",
        "약관 [전체 동의]에 체크한 뒤, 휴대폰 인증(PASS 또는 문자 인증)을 완료합니다."
      ],
      scriptTemplate: `[애터미 회원가입 - 2단계 약관동의 및 본인인증 안내]
공식 화면에 접속하셨다면 아래 순서대로 진행해 주세요!
1️⃣ 로그인 화면 아래 [회원가입] 클릭
2️⃣ [내국인 회원가입(만 20세 이상)] 선택
3️⃣ 회원약관 [전체 동의] 체크 후 다음 클릭
4️⃣ 휴대폰 본인인증(문자 또는 PASS)을 진행해 주세요.`
    },
    {
      step: 3,
      timing: "시점 3 · 회원 기본정보 입력 시점",
      title: "비밀번호 설정 및 기본 주소·연락처 입력",
      steps: [
        "본인인증으로 자동 입력된 이름과 생년월일을 확인합니다.",
        "로그인에 사용할 [비밀번호]와 비회원 주문용 [게스트 비밀번호]를 입력합니다.",
        "상품을 배송받을 기본 주소와 이메일을 입력하고 다음 단계로 이동합니다."
      ],
      scriptTemplate: `[애터미 회원가입 - 3단계 회원정보 입력 안내]
본인인증이 완료되었다면 기본 정보를 입력해 주세요!
1️⃣ 로그인용 비밀번호(영문+숫자+특수문자 조합)를 설정합니다.
2️⃣ 게스트 비밀번호에는 기억하기 쉬운 숫자(예: 1234)를 입력하시면 됩니다.
3️⃣ 기본 주소와 이메일을 입력 후 [다음]을 눌러 후원인 지정 단계로 이동해 주세요.`
    },
    {
      step: 4,
      timing: "시점 4 · ★가장 중요★ 후원인(추천인) 입력 시점",
      title: "복사된 후원인 회원번호 붙여넣기 & 센터 자동 매칭",
      steps: [
        "후원인 입력란에 자동 복사된 회원번호 [{{SPONSOR_ID}}]를 붙여넣기(Ctrl+V) 합니다.",
        "번호 입력 후 옆의 [조회/확인] 버튼을 누르면 후원인 성함({{SPONSOR_NAME}} 님)이 표시됩니다.",
        "상위 후원인의 소속 교육센터가 자동으로 매칭되면 [확인]을 눌러 완료합니다."
      ],
      scriptTemplate: `[애터미 회원가입 - 4단계 ★후원인 지정(핵심)★ 안내]
가장 중요한 후원인 입력 단계입니다!
✅ 후원인 회원번호: {{SPONSOR_ID}}
✅ 후원인 성함 확인: {{SPONSOR_NAME}} 님
1️⃣ 후원인 번호 칸에 [{{SPONSOR_ID}}]를 붙여넣고 [조회/확인]을 눌러주세요.
2️⃣ 화면에 '{{SPONSOR_NAME}}' 성함과 소속 센터가 맞는지 확인 후 [다음]을 누르시면 최적 라인 배치가 완료됩니다!`
    },
    {
      step: 5,
      timing: "시점 5 · 가입 완료 직후 (내 회원번호 발급 시점)",
      title: "발급된 내 회원번호(ID) 연결 및 첫 구매 PV 적립 시작",
      steps: [
        "가입 완료 화면에 표시되는 [내 애터미 회원번호(8자리 숫자)]를 꼭 메모하거나 캡처해 두세요.",
        "본 스마트몰 상단 [내 애터미 회원번호 연결] 칸에 내 번호와 성함을 입력하고 저장합니다.",
        "이제부터 구매하는 모든 상품의 PV가 내 계정에 평생 누적되며 캐시백 수당이 적립됩니다!"
      ],
      scriptTemplate: `[애터미 회원가입 - 5단계 가입 완료 축하 & 이용 안내]
🎉 애터미 정회원 가입을 진심으로 축하드립니다!
1️⃣ 화면에 발급된 [내 회원번호(아이디)]를 꼭 저장해 두세요.
2️⃣ 스마트 프리미엄 몰 상단 입력창에 내 회원번호와 이름을 입력하고 [에터미 연결·로그인]을 누르시면 즉시 공식몰 로그인이 연결됩니다.
3️⃣ 이제 회원가로 구매하시면서 평생 PV 적립과 수당 혜택을 받아보세요!`
    }
  ],

  // 주력 큐레이션 상품 목록 (대표 상품 1개만 유지)
  products: [
    {
      id: "prod-1",
      category: "health",
      name: "애터미 헤모힘 (1개월분 / 60포)",
      badge: "👑 면역력 압도적 1위",
      badgeColor: "gold",
      desc: "식약처 개별인정형 제1호 면역기능 개선 원료! 지친 활력을 깨우는 대한민국 대표 건강식품",
      highlights: ["NK세포 활성화", "면역세포 활력증진", "국내산 당귀·천궁·백작약"],
      price: 88000,
      pv: 54600,
      easyBuyUrl: "https://m.atomy.com",
      imageUrl: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&auto=format&fit=crop&q=80",
      isPopular: true
    }
  ]
};

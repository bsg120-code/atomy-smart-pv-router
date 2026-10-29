// 기본 데이터 및 초기 설정
const DEFAULT_CONFIG = {
  adminPasscode: "1234",
  myAtomyId: "", // 사용자 본인의 애터미 회원번호 (아이디)
  myAtomyName: "내 파트너십", // 회원 이름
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
    memberJoinClicks: 27
  },

  // 카테고리 목록
  categories: [
    { id: "all", name: "전체 상품", icon: "✨" },
    { id: "health", name: "건강기능식품", icon: "🌿" },
    { id: "beauty", name: "프리미엄 뷰티", icon: "💎" },
    { id: "living", name: "생활/위생", icon: "🏠" }
  ],

  // 주력 큐레이션 상품 목록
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
    },
    {
      id: "prod-2",
      category: "beauty",
      name: "애터미 앱솔루트 셀랙티브 스킨케어 6종",
      badge: "💎 프리미엄 안티에이징",
      badgeColor: "purple",
      desc: "피부 시간을 멈추는 첨단 디-에이징 셀랙티브 테크놀로지! 세종대왕상 수상 명품 스킨케어",
      highlights: ["고효능 피부 활성화", "피부 장벽 리프팅", "자연유래 고농축 포뮬러"],
      price: 198000,
      pv: 130000,
      easyBuyUrl: "https://m.atomy.com",
      imageUrl: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=600&auto=format&fit=crop&q=80",
      isPopular: true
    },
    {
      id: "prod-3",
      category: "health",
      name: "애터미 100% 홍삼단 (2개월분 / 60포)",
      badge: "🔥 진한 활력 충전",
      badgeColor: "rose",
      desc: "국내산 100% 4년근 홍삼 분말 97% 함유! 미세 분말 스틱으로 간편하게 섭취하는 고농축 진세노사이드",
      highlights: ["진세노사이드 20mg", "특허 마이크로 미세분말", "피로개선 & 기억력 향상"],
      price: 83000,
      pv: 40000,
      easyBuyUrl: "https://m.atomy.com",
      imageUrl: "https://images.unsplash.com/photo-1514733670139-4d87a1941d55?w=600&auto=format&fit=crop&q=80",
      isPopular: false
    },
    {
      id: "prod-4",
      category: "health",
      name: "애터미 친생 유산균 10+ (4개월분 / 120포)",
      badge: "🌱 온가족 장건강",
      badgeColor: "cyan",
      desc: "살아있는 12종 유익균 30억 마리 이상 투입! 유익균 증식 및 유해균 억제로 편안한 아침",
      highlights: ["12종 복합 프로바이오틱스", "프리바이오틱스 부원료", "맛있는 사과맛 분말"],
      price: 53800,
      pv: 21000,
      easyBuyUrl: "https://m.atomy.com",
      imageUrl: "https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=600&auto=format&fit=crop&q=80",
      isPopular: false
    },
    {
      id: "prod-5",
      category: "beauty",
      name: "애터미 더페임 스킨케어 5종 세트",
      badge: "✨ 국민 기초 5종",
      badgeColor: "pink",
      desc: "10년간 1위 자리를 지킨 보습과 진정의 정석! 판테놀, 5중 히알루론산, 세라마이드 트리플 케어",
      highlights: ["초저자극 독일 더마테스트 엑설런트", "깊은 속보습", "무결점 피부결"],
      price: 91000,
      pv: 43000,
      easyBuyUrl: "https://m.atomy.com",
      imageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&auto=format&fit=crop&q=80",
      isPopular: false
    },
    {
      id: "prod-6",
      category: "living",
      name: "애터미 치약 플러스 (200g x 5개)",
      badge: "🏆 1초에 1개 판매",
      badgeColor: "teal",
      desc: "수용성 프로폴리스와 녹차추출물이 함유된 프리미엄 구강 케어! 입냄새 제거 및 잇몸 보호",
      highlights: ["수용성 천연 프로폴리스", "충치예방 & 잇몸케어", "상쾌한 쿨민트향"],
      price: 17500,
      pv: 4000,
      easyBuyUrl: "https://m.atomy.com",
      imageUrl: "https://images.unsplash.com/photo-1559656914-a30970c1affd?w=600&auto=format&fit=crop&q=80",
      isPopular: false
    }
  ]
};

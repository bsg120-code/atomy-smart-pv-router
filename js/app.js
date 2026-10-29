/**
 * 애터미 스마트 프리미엄 몰 (SMART PV ROUTER)
 * 메인 애플리케이션 제어 스크립트 + 계보도(Genealogy) 모듈
 */

const STORAGE_KEY = "atomy_smart_mall_config_v3";

class AtomyMallApp {
  constructor() {
    this.config = this.loadConfig();
    this.currentCategory = "all";
    this.selectedCartProducts = new Set(["prod-1"]);
    this.currentAdminTab = "dashboard"; // 'dashboard' | 'genealogy'
    this.dom = {};
  }

  // 1. 설정 및 상태 로드
  loadConfig() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          stats: { ...DEFAULT_CONFIG.stats, ...(parsed.stats || {}) },
          sponsors: parsed.sponsors && parsed.sponsors.length > 0 ? parsed.sponsors : DEFAULT_CONFIG.sponsors,
          products: parsed.products && parsed.products.length > 0 ? parsed.products : DEFAULT_CONFIG.products,
          genealogyTree: parsed.genealogyTree || DEFAULT_CONFIG.genealogyTree
        };
      }
    } catch (e) {
      console.warn("로컬 설정 로드 실패, 기본값 사용:", e);
    }
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }

  // 2. 설정 저장
  saveConfig() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
    } catch (e) {
      console.error("설정 저장 실패:", e);
    }
  }

  // 3. 앱 초기화
  init() {
    this.cacheDom();
    this.bindEvents();
    this.recordPageView();
    this.updateMyIdUI();
    this.renderCategories();
    this.renderProducts();
    this.updatePvCalculator();
    this.updateRoutingPreview();
  }

  cacheDom() {
    this.dom = {
      // 상단 헤더 & 내 아이디 카드
      btnGoOfficialAtomy: document.getElementById("btn-go-official-atomy"),
      inputMyAtomyId: document.getElementById("input-my-atomy-id"),
      inputMyAtomyName: document.getElementById("input-my-atomy-name"),
      myNameDisplayTag: document.getElementById("my-name-display-tag"),
      btnSaveMyId: document.getElementById("btn-save-my-id"),
      myIdBadge: document.getElementById("my-id-badge"),
      myIdDescText: document.getElementById("my-id-desc-text"),
      myIdQuickActions: document.getElementById("my-id-quick-actions"),
      btnQuickLogin: document.getElementById("btn-quick-login"),
      btnQuickMall: document.getElementById("btn-quick-mall"),
      btnQuickDisconnect: document.getElementById("btn-quick-disconnect"),

      // 메인 피드 및 카테고리
      categoryBar: document.getElementById("category-bar"),
      productFeed: document.getElementById("product-feed"),
      adminStatusLeg: document.getElementById("admin-status-leg"),
      adminStatusSponsor: document.getElementById("admin-status-sponsor"),
      btnOpenAdmin: document.getElementById("btn-open-admin"),
      
      // PV 계산기
      calcTotalPrice: document.getElementById("calc-total-price"),
      calcTotalPv: document.getElementById("calc-total-pv"),
      calcProgressBar: document.getElementById("calc-progress-bar"),
      calcPercentText: document.getElementById("calc-percent-text"),
      
      // 브릿지 모달
      bridgeModal: document.getElementById("bridge-modal"),
      copiedSponsorId: document.getElementById("copied-sponsor-id"),
      copiedSponsorName: document.getElementById("copied-sponsor-name"),
      copiedSponsorInfo: document.getElementById("copied-sponsor-info"),
      btnGoAtomyJoin: document.getElementById("btn-go-atomy-join"),
      btnCloseBridge: document.getElementById("btn-close-bridge"),
      
      // 관리자 모달
      adminModal: document.getElementById("admin-modal"),
      btnCloseAdmin: document.getElementById("btn-close-admin"),
      adminPasscodeSection: document.getElementById("admin-passcode-section"),
      adminDashboardSection: document.getElementById("admin-dashboard-section"),
      adminPassInput: document.getElementById("admin-pass-input"),
      btnAdminLogin: document.getElementById("btn-admin-login"),
      
      // 관리자 탭
      adminTabBar: document.getElementById("admin-tab-bar"),
      tabBtnDashboard: document.getElementById("tab-btn-dashboard"),
      tabBtnGenealogy: document.getElementById("tab-btn-genealogy"),
      adminGenealogySection: document.getElementById("admin-genealogy-section"),

      // 계보도 관련 요소
      btnOpenOfficialGenealogy: document.getElementById("btn-open-official-genealogy"),
      statLeftPv: document.getElementById("stat-left-pv"),
      statRightPv: document.getElementById("stat-right-pv"),
      genealogyBalanceBadge: document.getElementById("genealogy-balance-badge"),
      treeContainer: document.getElementById("tree-container"),
      genealogyNewId: document.getElementById("genealogy-new-id"),
      genealogyNewName: document.getElementById("genealogy-new-name"),
      genealogyNewParent: document.getElementById("genealogy-new-parent"),
      genealogyNewLeg: document.getElementById("genealogy-new-leg"),
      btnAddGenealogyNode: document.getElementById("btn-add-genealogy-node"),

      // 관리자 통계 및 목록
      statViews: document.getElementById("stat-views"),
      statEasyBuy: document.getElementById("stat-easybuy"),
      statJoin: document.getElementById("stat-join"),
      statMyIdDisplay: document.getElementById("stat-my-id-display"),
      adminMyAtomyId: document.getElementById("admin-my-atomy-id"),
      adminMyAtomyName: document.getElementById("admin-my-atomy-name"),
      btnSaveAdminMyId: document.getElementById("btn-save-admin-my-id"),
      sponsorAdminList: document.getElementById("sponsor-admin-list"),
      newSponsorId: document.getElementById("new-sponsor-id"),
      newSponsorName: document.getElementById("new-sponsor-name"),
      newSponsorLeg: document.getElementById("new-sponsor-leg"),
      btnAddSponsor: document.getElementById("btn-add-sponsor"),
      
      // 토스트
      toast: document.getElementById("toast-notice")
    };
  }

  bindEvents() {
    // 상단 공식몰 바로가기
    if (this.dom.btnGoOfficialAtomy) {
      this.dom.btnGoOfficialAtomy.addEventListener("click", () => this.handleGoOfficialAtomy());
    }

    // 내 아이디 연결 저장 버튼 & 엔터키
    if (this.dom.btnSaveMyId) {
      this.dom.btnSaveMyId.addEventListener("click", () => this.saveMyAtomyIdFromInput(true));
    }
    if (this.dom.inputMyAtomyId) {
      this.dom.inputMyAtomyId.addEventListener("input", () => {
        const typedId = this.dom.inputMyAtomyId.value.trim();
        const matchedName = this.findMemberNameById(typedId);
        if (matchedName && this.dom.inputMyAtomyName) {
          this.dom.inputMyAtomyName.value = matchedName;
          if (this.dom.myNameDisplayTag) {
            this.dom.myNameDisplayTag.innerText = `${matchedName} 님`;
          }
        }
      });
      this.dom.inputMyAtomyId.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.saveMyAtomyIdFromInput(true);
        }
      });
    }
    if (this.dom.inputMyAtomyName) {
      this.dom.inputMyAtomyName.addEventListener("input", () => {
        const typedName = this.dom.inputMyAtomyName.value.trim();
        this.config.myAtomyName = typedName || "내 파트너십";
        this.saveConfig();
        if (this.dom.myNameDisplayTag) {
          this.dom.myNameDisplayTag.innerText = typedName ? `${typedName} 님` : "미등록";
        }
      });
      this.dom.inputMyAtomyName.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.saveMyAtomyIdFromInput(true);
        }
      });
    }

    // 연결 완료 후 원클릭 바로가기 버튼들
    if (this.dom.btnQuickLogin) {
      this.dom.btnQuickLogin.addEventListener("click", () => this.openAtomyLoginWithMyId());
    }
    if (this.dom.btnQuickMall) {
      this.dom.btnQuickMall.addEventListener("click", () => this.handleGoOfficialAtomy());
    }
    if (this.dom.btnQuickDisconnect) {
      this.dom.btnQuickDisconnect.addEventListener("click", () => this.disconnectMyAtomyId());
    }

    // 관리자 내 아이디 저장
    if (this.dom.btnSaveAdminMyId) {
      this.dom.btnSaveAdminMyId.addEventListener("click", () => this.saveMyAtomyIdFromAdmin());
    }

    // 모달 닫기
    this.dom.btnCloseBridge.addEventListener("click", () => this.closeBridgeModal());
    this.dom.btnGoAtomyJoin.addEventListener("click", () => this.goToAtomyJoin());

    // 관리자 진입
    this.dom.btnOpenAdmin.addEventListener("click", () => this.openAdminModal());
    this.dom.btnCloseAdmin.addEventListener("click", () => this.closeAdminModal());
    this.dom.btnAdminLogin.addEventListener("click", () => this.verifyAdminPasscode());
    this.dom.adminPassInput.addEventListener("keyup", (e) => {
      if (e.key === "Enter") this.verifyAdminPasscode();
    });

    // 관리자 탭 전환
    if (this.dom.tabBtnDashboard) {
      this.dom.tabBtnDashboard.addEventListener("click", () => this.switchAdminTab("dashboard"));
    }
    if (this.dom.tabBtnGenealogy) {
      this.dom.tabBtnGenealogy.addEventListener("click", () => this.switchAdminTab("genealogy"));
    }

    // 공식 계보도 바로가기
    if (this.dom.btnOpenOfficialGenealogy) {
      this.dom.btnOpenOfficialGenealogy.addEventListener("click", () => this.openOfficialGenealogy());
    }

    // 계보도 노드 추가
    if (this.dom.btnAddGenealogyNode) {
      this.dom.btnAddGenealogyNode.addEventListener("click", () => this.handleAddGenealogyNode());
    }

    // 관리자 스폰서 추가
    this.dom.btnAddSponsor.addEventListener("click", () => this.handleAddSponsor());

    // 오버레이 클릭 시 닫기
    this.dom.bridgeModal.addEventListener("click", (e) => {
      if (e.target === this.dom.bridgeModal) this.closeBridgeModal();
    });
    this.dom.adminModal.addEventListener("click", (e) => {
      if (e.target === this.dom.adminModal) this.closeAdminModal();
    });
  }

  // 관리자 탭 전환
  switchAdminTab(tabName) {
    this.currentAdminTab = tabName;
    if (tabName === "dashboard") {
      this.dom.tabBtnDashboard.classList.add("active");
      this.dom.tabBtnGenealogy.classList.remove("active");
      this.dom.adminDashboardSection.style.display = "block";
      this.dom.adminGenealogySection.style.display = "none";
    } else {
      this.dom.tabBtnGenealogy.classList.add("active");
      this.dom.tabBtnDashboard.classList.remove("active");
      this.dom.adminDashboardSection.style.display = "none";
      this.dom.adminGenealogySection.style.display = "block";
      this.renderGenealogyView();
    }
  }

    // 공식 애터미 계보도 페이지 열기
  openOfficialGenealogy() {
    const url = "https://kr.atomy.com/login?returnUrl=%2Fmyoffice%2Fgenealogy";
    if (this.config.myAtomyId) {
      this.copyToClipboard(this.config.myAtomyId);
      this.showToast(`내 회원번호 [${this.config.myAtomyId}] 복사 완료! 로그인 후 계보도로 이동합니다.`);
    } else {
      this.showToast("애터미 공식 마이오피스 계보도 로그인 화면으로 이동합니다.");
    }
    window.open(url, "_blank");
  }

  // 등록된 후원인/계보도에서 회원번호로 이름 자동 조회
  findMemberNameById(id) {
    if (!id) return "";
    if (this.config.sponsors) {
      const found = this.config.sponsors.find(s => s.id === id);
      if (found && found.name) return found.name;
    }
    let treeMatch = "";
    const searchTree = (node) => {
      if (!node || treeMatch) return;
      if (node.id === id && node.name && node.id !== "ROOT") {
        treeMatch = node.name;
        return;
      }
      searchTree(node.left);
      searchTree(node.right);
    };
    searchTree(this.config.genealogyTree);
    return treeMatch;
  }

  // 내 아이디 UI 상태 동기화
  updateMyIdUI() {
    const myId = (this.config.myAtomyId || "").trim();
    const matchedName = this.findMemberNameById(myId);
    const myName = (this.config.myAtomyName && this.config.myAtomyName !== "내 파트너십"
      ? this.config.myAtomyName
      : (matchedName || this.config.myAtomyName || "")).trim();

    if (this.dom.inputMyAtomyId) {
      this.dom.inputMyAtomyId.value = myId;
    }
    if (this.dom.inputMyAtomyName) {
      this.dom.inputMyAtomyName.value = myName === "내 파트너십" && !myId ? "" : myName;
    }
    if (this.dom.myNameDisplayTag) {
      this.dom.myNameDisplayTag.innerText = myId && myName ? `✓ ${myName} 님` : (myName && myName !== "내 파트너십" ? `${myName} 님` : "이름 표기");
    }
    if (this.dom.adminMyAtomyId) {
      this.dom.adminMyAtomyId.value = myId;
    }
    if (this.dom.adminMyAtomyName) {
      this.dom.adminMyAtomyName.value = myName || "내 파트너십";
    }

    if (myId) {
      const displayName = myName || "회원";
      if (this.dom.myIdBadge) {
        this.dom.myIdBadge.innerText = `${myId} (${displayName}) 연결됨`;
        this.dom.myIdBadge.className = "my-id-status-badge";
      }
      if (this.dom.myIdDescText) {
        this.dom.myIdDescText.innerHTML = `회원번호 <strong>${myId}</strong> · 성함 <strong>${displayName} 님</strong> 연결 완료! 로그인 창에서 <strong>붙여넣기(Ctrl+V)</strong>로 바로 로그인하세요.`;
      }
      if (this.dom.myIdQuickActions) {
        this.dom.myIdQuickActions.style.display = "flex";
      }
      if (this.dom.statMyIdDisplay) {
        this.dom.statMyIdDisplay.innerHTML = `${myId}<div style="font-size:12px; color:#f472b6; margin-top:2px;">👤 ${displayName} 님</div>`;
      }
    } else {
      if (this.dom.myIdBadge) {
        this.dom.myIdBadge.innerText = "미연결";
        this.dom.myIdBadge.className = "my-id-status-badge empty";
      }
      if (this.dom.myIdDescText) {
        this.dom.myIdDescText.innerHTML = `회원번호와 이름을 입력하고 <strong>[에터미 연결·로그인]</strong>을 누르면 회원번호가 자동 복사되고 <strong>애터미 공식 로그인 화면</strong>으로 즉시 이동합니다.`;
      }
      if (this.dom.myIdQuickActions) {
        this.dom.myIdQuickActions.style.display = "none";
      }
      if (this.dom.statMyIdDisplay) {
        this.dom.statMyIdDisplay.innerText = "미연결";
      }
    }
  }

  // 상단 입력창에서 내 아이디 저장 및 애터미 공식 홈페이지 로그인 연결
  saveMyAtomyIdFromInput(openLogin = true) {
    const rawVal = this.dom.inputMyAtomyId.value.trim();
    if (!rawVal) {
      alert("연결할 애터미 회원번호(아이디)를 입력해주세요. (예: 41234567)");
      this.dom.inputMyAtomyId.focus();
      return;
    }

    const inputName = this.dom.inputMyAtomyName ? this.dom.inputMyAtomyName.value.trim() : "";
    const autoName = this.findMemberNameById(rawVal);
    this.config.myAtomyId = rawVal;
    this.config.myAtomyName = inputName || autoName || this.config.myAtomyName || "내 파트너십";

    this.saveConfig();
    this.updateMyIdUI();
    this.updateRoutingPreview();

    if (openLogin) {
      this.openAtomyLoginWithMyId();
    } else {
      this.showToast(`내 애터미 회원번호 [${rawVal} / ${this.config.myAtomyName}] 연결 완료!`);
    }
  }

  // 내 아이디 복사 후 애터미 공식 로그인 페이지 열기
  openAtomyLoginWithMyId() {
    const myId = (this.config.myAtomyId || this.dom.inputMyAtomyId.value || "").trim();
    const loginUrl = "https://kr.atomy.com/login?returnUrl=%2Fmain";

    if (myId) {
      this.copyToClipboard(myId);
      this.showToast(`회원번호 [${myId}] 자동 복사됨! 애터미 로그인 창에 붙여넣기 하세요.`);
    } else {
      this.showToast("애터미 공식 로그인 페이지로 이동합니다.");
    }

    window.open(loginUrl, "_blank");
  }

  // 연결된 내 아이디 해제
  disconnectMyAtomyId() {
    this.config.myAtomyId = "";
    this.config.myAtomyName = "내 파트너십";
    if (this.dom.inputMyAtomyId) this.dom.inputMyAtomyId.value = "";
    if (this.dom.inputMyAtomyName) this.dom.inputMyAtomyName.value = "";
    this.saveConfig();
    this.updateMyIdUI();
    this.updateRoutingPreview();
    this.showToast("연결된 내 애터미 회원번호 및 이름이 해제되었습니다.");
  }

  // 관리자 패널에서 내 아이디 저장
  saveMyAtomyIdFromAdmin() {
    const id = this.dom.adminMyAtomyId.value.trim();
    const name = this.dom.adminMyAtomyName.value.trim();
    this.config.myAtomyId = id;
    if (name) this.config.myAtomyName = name;
    this.saveConfig();
    this.updateMyIdUI();
    this.updateRoutingPreview();
    this.showToast("관리자에서 내 아이디 연결 설정이 저장되었습니다!");
  }

  // 상단 애터미 공식몰 바로가기
  handleGoOfficialAtomy() {
    const myId = (this.config.myAtomyId || "").trim();
    if (myId) {
      this.copyToClipboard(myId);
      this.showToast(`내 회원번호 [${myId}] 복사 완료! 애터미 공식 로그인/쇼핑몰로 이동합니다.`);
      window.open("https://kr.atomy.com/login?returnUrl=%2Fmain", "_blank");
    } else {
      this.showToast("애터미 공식 쇼핑몰로 이동합니다.");
      window.open("https://kr.atomy.com/main", "_blank");
    }
  }

  // 조회수 기록
  recordPageView() {
    this.config.stats.totalViews = (this.config.stats.totalViews || 0) + 1;
    this.saveConfig();
  }

  // 토스트 메시지
  showToast(message) {
    if (!this.dom.toast) return;
    this.dom.toast.innerHTML = `<span>✨</span><span>${message}</span>`;
    this.dom.toast.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.dom.toast.classList.remove("show");
    }, 2800);
  }

  // 4. 카테고리 렌더링
  renderCategories() {
    const categories = this.config.categories || DEFAULT_CONFIG.categories;
    this.dom.categoryBar.innerHTML = categories.map(cat => `
      <button class="category-chip ${this.currentCategory === cat.id ? 'active' : ''}" 
              data-id="${cat.id}">
        <span>${cat.icon}</span>
        <span>${cat.name}</span>
      </button>
    `).join("");

    this.dom.categoryBar.querySelectorAll(".category-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        this.currentCategory = btn.dataset.id;
        this.renderCategories();
        this.renderProducts();
      });
    });
  }

  // 5. 상품 목록 렌더링
  renderProducts() {
    const products = this.config.products.filter(item => {
      if (this.currentCategory === "all") return true;
      return item.category === this.currentCategory;
    });

    if (products.length === 0) {
      this.dom.productFeed.innerHTML = `
        <div style="text-align: center; padding: 40px 10px; color: #94a3b8;">
          <p style="font-size: 24px; margin-bottom: 8px;">📦</p>
          <p>해당 카테고리의 추천 상품이 준비 중입니다.</p>
        </div>
      `;
      return;
    }

    this.dom.productFeed.innerHTML = products.map(item => {
      return `
        <article class="product-card" id="card-${item.id}">
          <div class="product-media">
            <span class="product-badge-float badge-${item.badgeColor || 'pink'}">${item.badge}</span>
            <img src="${item.imageUrl}" alt="${item.name}" class="product-image" loading="lazy" 
                 onerror="this.src='https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600'">
            <div class="product-overlay-gradient"></div>
          </div>
          
          <div class="product-body">
            <h2 class="product-name">${item.name}</h2>
            <p class="product-desc">${item.desc}</p>
            
            <div class="product-highlights">
              ${(item.highlights || []).map(tag => `<span class="highlight-pill">${tag}</span>`).join('')}
            </div>

            <!-- 가격 및 PV -->
            <div class="price-pv-box">
              <div>
                <p class="price-sub">공식 회원가 (배송비 무료 기준)</p>
                <p class="price-val">${Number(item.price).toLocaleString()}원</p>
              </div>
              <div style="text-align: right;">
                <p class="pv-sub">적립 인정 포인트</p>
                <p class="pv-val">+ ${Number(item.pv).toLocaleString()} PV</p>
              </div>
            </div>

            <!-- 2원화 구매 버튼 -->
            <div class="action-buttons">
              <!-- 비회원 간편구매 -->
              <button class="btn-action btn-easy-buy" data-action="easy-buy" data-id="${item.id}">
                <span>⚡ 비회원으로 1분 만에 바로 구매</span>
                <span class="btn-badge-dark">공식 간편결제</span>
              </button>

              <!-- 정회원 브릿지 -->
              <button class="btn-action btn-member-bridge" data-action="member-bridge" data-id="${item.id}">
                <span>🎁 정회원 가입하고 ${Number(item.pv).toLocaleString()} PV 받기</span>
                <span class="btn-badge-light">후원인 자동복사</span>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    // 버튼 이벤트 바인딩
    this.dom.productFeed.querySelectorAll("[data-action='easy-buy']").forEach(btn => {
      btn.addEventListener("click", () => {
        const prod = this.config.products.find(p => p.id === btn.dataset.id);
        this.handleEasyBuy(prod);
      });
    });

    this.dom.productFeed.querySelectorAll("[data-action='member-bridge']").forEach(btn => {
      btn.addEventListener("click", () => {
        const prod = this.config.products.find(p => p.id === btn.dataset.id);
        this.handleMemberBridge(prod);
      });
    });
  }

  // 6. PV 계산기 위젯 업데이트
  updatePvCalculator(addedPv = 0) {
    let totalPv = 54600 + addedPv;
    let totalPrice = 88000;
    const targetPv = 300000;
    const percent = Math.min(100, Math.round((totalPv / targetPv) * 100));

    if (this.dom.calcTotalPrice) this.dom.calcTotalPrice.innerText = `${totalPrice.toLocaleString()}원`;
    if (this.dom.calcTotalPv) this.dom.calcTotalPv.innerText = `${totalPv.toLocaleString()} PV`;
    if (this.dom.calcProgressBar) this.dom.calcProgressBar.style.width = `${percent}%`;
    if (this.dom.calcPercentText) this.dom.calcPercentText.innerText = `${percent}% 도달 (${(targetPv - totalPv > 0 ? (targetPv - totalPv).toLocaleString() : 0)} PV 남음)`;
  }

  // 7. 하단 라우팅 상태 미리보기 업데이트
  updateRoutingPreview() {
    if (this.config.myAtomyId) {
      if (this.dom.adminStatusLeg) {
        this.dom.adminStatusLeg.innerText = `현재 우선 배정: 내 회원번호 직결`;
      }
      if (this.dom.adminStatusSponsor) {
        this.dom.adminStatusSponsor.innerText = `[${this.config.myAtomyId}] ${this.config.myAtomyName || '내 계정'} 추천인 연동`;
      }
      return;
    }

    if (!this.config.sponsors || this.config.sponsors.length === 0) {
      if (this.dom.adminStatusLeg) this.dom.adminStatusLeg.innerText = "등록된 대기열 없음";
      return;
    }
    const idx = this.config.currentQueueIndex % this.config.sponsors.length;
    const current = this.config.sponsors[idx];
    if (this.dom.adminStatusLeg) {
      this.dom.adminStatusLeg.innerText = `현재 1순위: ${current.leg}`;
    }
    if (this.dom.adminStatusSponsor) {
      this.dom.adminStatusSponsor.innerText = `[${current.id}] ${current.name} 님 하위`;
    }
  }

  // 8. 비회원 간편구매 / 회원 로그인 구매 핸들러
  handleEasyBuy(product) {
    this.config.stats.easyBuyClicks = (this.config.stats.easyBuyClicks || 0) + 1;
    this.saveConfig();

    if (this.config.myAtomyId) {
      this.copyToClipboard(this.config.myAtomyId);
      this.showToast(`내 회원번호 [${this.config.myAtomyId}] 복사 완료! 애터미 로그인 화면으로 이동합니다.`);
      window.open("https://kr.atomy.com/login?returnUrl=%2Fmain", "_blank");
    } else {
      this.showToast(`[${product.name}] 공식 쇼핑몰로 이동합니다.`);
      window.open("https://kr.atomy.com/main", "_blank");
    }
  }

  // 9. 정회원 가입 브릿지 핸들러
  handleMemberBridge(product) {
    let sponsorId = "";
    let sponsorName = "";
    let sponsorInfo = "";

    if (this.config.myAtomyId) {
      sponsorId = this.config.myAtomyId;
      sponsorName = this.config.myAtomyName || "내 파트너십";
      sponsorInfo = `(내 파트너십 직하위 - ${sponsorName} 추천인 자동지정)`;
    } else {
      if (!this.config.sponsors || this.config.sponsors.length === 0) {
        alert("배정 가능한 후원인 정보가 없습니다. 상단에서 [내 회원번호]를 입력해주세요.");
        return;
      }
      const currentIdx = this.config.currentQueueIndex % this.config.sponsors.length;
      const sponsor = this.config.sponsors[currentIdx];
      sponsor.allocatedCount = (sponsor.allocatedCount || 0) + 1;
      sponsorId = sponsor.id;
      sponsorName = sponsor.name;
      sponsorInfo = `[${sponsor.leg}] - ${sponsor.name} 님 직하위 자동배정`;
    }

    this.config.stats.memberJoinClicks = (this.config.stats.memberJoinClicks || 0) + 1;
    this.saveConfig();

    this.copyToClipboard(sponsorId, () => {
      this.showToast(`후원인 번호(${sponsorId} / ${sponsorName})가 자동 복사되었습니다!`);
    });

    this.dom.copiedSponsorId.innerText = sponsorId;
    if (this.dom.copiedSponsorName) {
      this.dom.copiedSponsorName.innerText = `👤 ${sponsorName} 님`;
    }
    this.dom.copiedSponsorInfo.innerText = sponsorInfo;
    this.dom.bridgeModal.classList.add("active");
  }

  copyToClipboard(text, callback) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(callback).catch(() => this.fallbackCopy(text, callback));
    } else {
      this.fallbackCopy(text, callback);
    }
  }

  fallbackCopy(text, callback) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand("copy");
      if (callback) callback();
    } catch (err) {
      console.error("복사 실패:", err);
    }
    document.body.removeChild(textArea);
  }

  closeBridgeModal() {
    this.dom.bridgeModal.classList.remove("active");
  }

  goToAtomyJoin() {
    this.closeBridgeModal();
    if (this.config.sponsors && this.config.sponsors.length > 0) {
      this.config.currentQueueIndex = (this.config.currentQueueIndex + 1) % this.config.sponsors.length;
      this.saveConfig();
      this.updateRoutingPreview();
    }

    const url = "https://kr.atomy.com/login";
    window.open(url, "_blank");
  }

  // 10. 관리자 모달 진입
  openAdminModal() {
    this.dom.adminPassInput.value = "";
    this.dom.adminPasscodeSection.style.display = "block";
    this.dom.adminTabBar.style.display = "none";
    this.dom.adminDashboardSection.style.display = "none";
    this.dom.adminGenealogySection.style.display = "none";
    this.dom.adminModal.classList.add("active");
  }

  closeAdminModal() {
    this.dom.adminModal.classList.remove("active");
  }

  verifyAdminPasscode() {
    const pass = this.dom.adminPassInput.value.trim();
    if (pass === (this.config.adminPasscode || "1234")) {
      this.dom.adminPasscodeSection.style.display = "none";
      this.dom.adminTabBar.style.display = "flex";
      this.switchAdminTab("dashboard");
      this.renderAdminDashboard();
    } else {
      alert("관리자 비밀번호가 일치하지 않습니다. (기본 비밀번호: 1234)");
    }
  }

  renderAdminDashboard() {
    this.dom.statViews.innerText = (this.config.stats.totalViews || 0).toLocaleString();
    this.dom.statEasyBuy.innerText = (this.config.stats.easyBuyClicks || 0).toLocaleString();
    this.dom.statJoin.innerText = (this.config.stats.memberJoinClicks || 0).toLocaleString();
    
    this.updateMyIdUI();
    this.renderAdminSponsors();
  }

  renderAdminSponsors() {
    this.dom.sponsorAdminList.innerHTML = this.config.sponsors.map((sp, idx) => `
      <div class="sponsor-item-row">
        <div>
          <div style="display:flex; align-items:center; gap:6px;">
            <span class="sponsor-badge-tag">${sp.leg}</span>
            <strong style="color: #f8fafc; font-size: 13px;">${sp.id} (${sp.name})</strong>
          </div>
          <p style="font-size: 11px; color: #94a3b8; margin-top: 2px;">
            누적 배정 횟수: <span style="color:#f472b6; font-weight:bold;">${sp.allocatedCount || 0}회</span>
            ${idx === (this.config.currentQueueIndex % this.config.sponsors.length) ? ' <b style="color:#fbbf24;">[현재 1순위]</b>' : ''}
          </p>
        </div>
        <button style="background:#ef4444; color:white; border:none; padding:4px 8px; border-radius:6px; font-size:11px; cursor:pointer;"
                onclick="window.app.deleteSponsor(${idx})">삭제</button>
      </div>
    `).join("");
  }

  handleAddSponsor() {
    const id = this.dom.newSponsorId.value.trim();
    const name = this.dom.newSponsorName.value.trim();
    const leg = this.dom.newSponsorLeg.value;

    if (!id || !name) {
      alert("후원인 회원번호와 이름을 모두 입력해주세요.");
      return;
    }

    this.config.sponsors.push({
      id,
      name,
      leg,
      pvTarget: 300000,
      allocatedCount: 0
    });

    this.dom.newSponsorId.value = "";
    this.dom.newSponsorName.value = "";
    this.saveConfig();
    this.renderAdminSponsors();
    this.updateRoutingPreview();
    this.showToast(`후원인 [${name}]님이 대기열에 추가되었습니다.`);
  }

  deleteSponsor(idx) {
    if (this.config.sponsors.length <= 1) {
      alert("최소 1명 이상의 후원인이 등록되어 있어야 합니다.");
      return;
    }
    const target = this.config.sponsors[idx];
    if (confirm(`[${target.name} / ${target.id}] 후원인을 대기열에서 삭제하시겠습니까?`)) {
      this.config.sponsors.splice(idx, 1);
      this.saveConfig();
      this.renderAdminSponsors();
      this.updateRoutingPreview();
    }
  }

  // ========================================================
  // 11. 계보도(Genealogy) 트리 로직 & 렌더링
  // ========================================================
  renderGenealogyView() {
    const tree = this.config.genealogyTree || DEFAULT_CONFIG.genealogyTree;
    
    // 루트 노드를 사용자의 내 아이디와 동기화
    if (this.config.myAtomyId) {
      tree.id = this.config.myAtomyId;
      tree.name = this.config.myAtomyName || "대표 계정";
    }

    // 좌/우 PV 총합 계산
    const leftPv = this.calculateSubtreePv(tree.left);
    const rightPv = this.calculateSubtreePv(tree.right);

    this.dom.statLeftPv.innerText = `${leftPv.toLocaleString()} PV`;
    this.dom.statRightPv.innerText = `${rightPv.toLocaleString()} PV`;

    // 밸런스 비율 계산
    const minPv = Math.min(leftPv, rightPv);
    const maxPv = Math.max(leftPv, rightPv);
    const ratio = maxPv > 0 ? Math.round((minPv / maxPv) * 100) : 100;

    if (ratio >= 80) {
      this.dom.genealogyBalanceBadge.innerText = `균형 최적 (${ratio}%)`;
      this.dom.genealogyBalanceBadge.style.color = "#34d399";
      this.dom.genealogyBalanceBadge.style.background = "rgba(16, 185, 129, 0.15)";
    } else if (ratio >= 60) {
      this.dom.genealogyBalanceBadge.innerText = `밸런스 보통 (${ratio}%)`;
      this.dom.genealogyBalanceBadge.style.color = "#fbbf24";
      this.dom.genealogyBalanceBadge.style.background = "rgba(245, 158, 11, 0.15)";
    } else {
      this.dom.genealogyBalanceBadge.innerText = `한쪽 레그 집중 필요 (${ratio}%)`;
      this.dom.genealogyBalanceBadge.style.color = "#f43f5e";
      this.dom.genealogyBalanceBadge.style.background = "rgba(244, 63, 94, 0.15)";
    }

    // 트리 그래픽 렌더링
    this.dom.treeContainer.innerHTML = this.renderTreeHtml(tree);

    // 신규 파트너 추가 폼의 상위 후원인 셀렉트 박스 채우기
    this.populateParentSelect(tree);

    // 트리 노드 클릭 시 후원인 대기열 지정 이벤트
    this.dom.treeContainer.querySelectorAll(".tree-node-card").forEach(nodeCard => {
      nodeCard.addEventListener("click", () => {
        const id = nodeCard.dataset.id;
        const name = nodeCard.dataset.name;
        if (id) {
          this.copyToClipboard(id, () => {
            this.showToast(`[${name} / ${id}] 회원번호가 복사되었습니다!`);
          });
        }
      });
    });
  }

  calculateSubtreePv(node) {
    if (!node) return 0;
    return (node.pv || 0) + this.calculateSubtreePv(node.left) + this.calculateSubtreePv(node.right);
  }

  renderTreeHtml(root) {
    return `
      <div class="tree-root-wrapper">
        <!-- 루트 노드 -->
        <div class="tree-node-card root" data-id="${root.id}" data-name="${root.name}">
          <span class="tree-node-role">👑 대표</span>
          <div class="tree-node-id" style="font-size:11px; color:#38bdf8; font-weight:800;">${root.id}</div>
          <div class="tree-node-name" style="margin-top:2px;">${root.name}</div>
          <div class="tree-node-pv">${(root.pv || 300000).toLocaleString()} PV</div>
        </div>

        <div class="tree-line-v"></div>

        <!-- 1단계 좌/우 가지 -->
        <div class="tree-branches">
          <!-- 좌측 1단계 -->
          <div class="tree-sub-branch">
            ${this.renderBranchNode(root.left, "좌측 레그 (A라인)", "left-branch")}
          </div>

          <!-- 우측 1단계 -->
          <div class="tree-sub-branch">
            ${this.renderBranchNode(root.right, "우측 레그 (B라인)", "right-branch")}
          </div>
        </div>
      </div>
    `;
  }

  renderBranchNode(node, label, branchClass) {
    if (!node) {
      return `
        <div class="tree-node-empty" onclick="window.app.showToast('새 파트너를 아래에서 등록해주세요')">
          + 파트너 배치 대기
        </div>
      `;
    }

    return `
      <div class="tree-node-card ${branchClass}" data-id="${node.id}" data-name="${node.name}">
        <span class="tree-node-role">${node.level || '회원'}</span>
        <div class="tree-node-id" style="font-size:11px; color:#cbd5e1; font-weight:700;">${node.id}</div>
        <div class="tree-node-name" style="margin-top:2px;">${node.name}</div>
        <div class="tree-node-pv">${(node.pv || 0).toLocaleString()} PV</div>
      </div>

      ${(node.left || node.right) ? `
        <div class="tree-line-v"></div>
        <div class="tree-branches">
          <div class="tree-sub-branch">
            ${this.renderSubNode(node.left, "좌측")}
          </div>
          <div class="tree-sub-branch">
            ${this.renderSubNode(node.right, "우측")}
          </div>
        </div>
      ` : ''}
    `;
  }

  renderSubNode(node, legTitle) {
    if (!node) {
      return `
        <div class="tree-node-empty" style="padding:6px; font-size:10px;">
          + 대기
        </div>
      `;
    }

    return `
      <div class="tree-node-card" style="min-width: 75px; padding: 6px 8px;" data-id="${node.id}" data-name="${node.name}">
        <span class="tree-node-role" style="font-size:8px;">${legTitle}</span>
        <div class="tree-node-id" style="font-size:10px; color:#cbd5e1; font-weight:700;">${node.id}</div>
        <div class="tree-node-name" style="font-size:11px; margin-top:1px;">${node.name}</div>
        <div class="tree-node-pv" style="font-size:9px;">${(node.pv || 0).toLocaleString()} PV</div>
      </div>
    `;
  }

  populateParentSelect(root) {
    const options = [];
    const collectNodes = (node) => {
      if (!node) return;
      options.push({ id: node.id, name: node.name });
      collectNodes(node.left);
      collectNodes(node.right);
    };
    collectNodes(root);

    if (this.dom.genealogyNewParent) {
      this.dom.genealogyNewParent.innerHTML = options.map(opt => `
        <option value="${opt.id}">${opt.name} (${opt.id})</option>
      `).join("");
    }
  }

  handleAddGenealogyNode() {
    const newId = this.dom.genealogyNewId.value.trim();
    const newName = this.dom.genealogyNewName.value.trim();
    const parentId = this.dom.genealogyNewParent.value;
    const leg = this.dom.genealogyNewLeg.value; // 'left' | 'right'

    if (!newId || !newName) {
      alert("신규 파트너 회원번호와 성함을 모두 입력해주세요.");
      return;
    }

    const tree = this.config.genealogyTree || DEFAULT_CONFIG.genealogyTree;
    let targetParent = null;

    const findNode = (node) => {
      if (!node) return;
      if (node.id === parentId) {
        targetParent = node;
        return;
      }
      findNode(node.left);
      findNode(node.right);
    };

    findNode(tree);

    if (!targetParent) {
      alert("상위 후원인 노드를 찾을 수 없습니다.");
      return;
    }

    const newNode = {
      id: newId,
      name: newName,
      level: "신규회원",
      leg: leg === "left" ? "좌측" : "우측",
      pv: 0,
      left: null,
      right: null
    };

    if (leg === "left") {
      targetParent.left = newNode;
    } else {
      targetParent.right = newNode;
    }

    this.saveConfig();
    this.renderGenealogyView();
    this.dom.genealogyNewId.value = "";
    this.dom.genealogyNewName.value = "";
    this.showToast(`[${newName}]님이 ${targetParent.name}님 하위 계보도에 배치되었습니다!`);
  }
}

// 초기 로드
document.addEventListener("DOMContentLoaded", () => {
  window.app = new AtomyMallApp();
  window.app.init();
});

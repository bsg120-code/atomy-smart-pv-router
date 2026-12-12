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
    this.currentJoinStepIndex = 0;
    this.currentModalStepIndex = 0;
    this.isVisitorMode = false;
    this.pendingEasyBuyProduct = null;
    this.liveClockTimer = null;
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
          products: DEFAULT_CONFIG.products,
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
    this.applyReferralFromUrl();
    this.cacheDom();
    this.bindEvents();
    this.recordPageView();
    this.updateMyIdUI();
    this.renderCategories();
    this.renderProducts();
    this.updatePvCalculator();
    this.updateRoutingPreview();
    this.renderJoinStepGuide();
    this.renderModalStepGuide();
  }

  // 공유 링크(?ref=최초회원번호&name=이름&shop=간편구매URL&spId=마지막회원ID...) 접속 시 최초 발송 회원으로 실적 고정
  applyReferralFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const refId = (params.get("ref") || "").trim();
      const refName = (params.get("name") || "").trim();
      const refShop = (params.get("shop") || "").trim();
      const spId = (params.get("spId") || "").trim();
      const spName = (params.get("spName") || "").trim();
      const spLeg = (params.get("spLeg") || "").trim();

      if (refId) {
        this.isVisitorMode = true;
        this.config.myAtomyId = refId;
        if (refName) {
          this.config.myAtomyName = refName;
        }
        if (refShop) {
          this.config.myPersonalShopUrl = refShop;
        }
        // 최초 링크 발송 회원 정보 고정 저장 (비회원이 재전달할 때도 유지)
        this.config.originSender = {
          id: refId,
          name: refName || this.config.myAtomyName || "추천인",
          shop: refShop || "",
          spId: spId || "",
          spName: spName || "",
          spLeg: spLeg || ""
        };
        this.syncGenealogyRoot();

        if (spId) {
          this.urlBalancedSponsor = {
            id: spId,
            name: spName || "마지막 회원",
            leg: spLeg || "좌·우 자동균형 최하단"
          };
        }
        this.saveConfig();
      } else if (this.config.originSender && this.config.originSender.id) {
        // 비회원이 주소창 없이 재방문해도 최초 발송 회원 정보 & URL 쿼리 유지
        const orig = this.config.originSender;
        this.isVisitorMode = true;
        this.config.myAtomyId = orig.id;
        this.config.myAtomyName = orig.name;
        if (orig.shop) this.config.myPersonalShopUrl = orig.shop;
        if (orig.spId) {
          this.urlBalancedSponsor = {
            id: orig.spId,
            name: orig.spName || "마지막 회원",
            leg: orig.spLeg || "좌·우 자동균형 최하단"
          };
        }
        this.syncGenealogyRoot();
        const keepUrl = this.buildShareUrlFromOrigin(orig);
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, "", keepUrl);
        }
      } else {
        this.syncGenealogyRoot();
      }
    } catch (e) {
      console.warn("URL 파라미터 파싱 실패:", e);
    }
  }

  buildShareUrlFromOrigin(sender) {
    const baseUrl = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    params.set("ref", sender.id);
    if (sender.name && sender.name !== "내 파트너십") {
      params.set("name", sender.name);
    }
    if (sender.shop) {
      params.set("shop", sender.shop);
    }
    if (sender.spId) {
      params.set("spId", sender.spId);
      params.set("spName", sender.spName || "");
      params.set("spLeg", sender.spLeg || "");
    }
    return `${baseUrl}?${params.toString()}`;
  }

  cacheDom() {
    this.dom = {
      // 상단 헤더 & 내 아이디 카드
      btnGoOfficialAtomy: document.getElementById("btn-go-official-atomy"),
      inputMyAtomyId: document.getElementById("input-my-atomy-id"),
      inputMyAtomyName: document.getElementById("input-my-atomy-name"),
      inputMyShopUrl: document.getElementById("input-my-shop-url"),
      myShopUrlRow: document.getElementById("my-shop-url-row"),
      visitorRefBanner: document.getElementById("visitor-ref-banner"),
      visitorRefText: document.getElementById("visitor-ref-text"),
      btnVisitorForwardLink: document.getElementById("btn-visitor-forward-link"),
      myNameDisplayTag: document.getElementById("my-name-display-tag"),
      btnSaveMyId: document.getElementById("btn-save-my-id"),
      myIdBadge: document.getElementById("my-id-badge"),
      myIdDescText: document.getElementById("my-id-desc-text"),
      myIdQuickActions: document.getElementById("my-id-quick-actions"),
      btnCopyMyShareLink: document.getElementById("btn-copy-my-share-link"),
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
      bridgeLiveProductBox: document.getElementById("bridge-live-product-box"),
      copiedSponsorId: document.getElementById("copied-sponsor-id"),
      copiedSponsorName: document.getElementById("copied-sponsor-name"),
      copiedSponsorInfo: document.getElementById("copied-sponsor-info"),
      bridgeBalanceSummary: document.getElementById("bridge-balance-summary"),
      bridgeNewMemberName: document.getElementById("bridge-new-member-name"),
      bridgeNewMemberId: document.getElementById("bridge-new-member-id"),
      btnBridgeAttachTree: document.getElementById("btn-bridge-attach-tree"),
      btnGoAtomyJoin: document.getElementById("btn-go-atomy-join"),
      btnCloseBridge: document.getElementById("btn-close-bridge"),
      modalStepTabs: document.getElementById("modal-step-tabs"),
      modalStepBody: document.getElementById("modal-step-body"),
      btnCopyModalGuide: document.getElementById("btn-copy-modal-guide"),

      // 비회원 구매 실적 적립 & 수령주소 변경 모달
      easybuyModal: document.getElementById("easybuy-modal"),
      easybuyLiveProductBox: document.getElementById("easybuy-live-product-box"),
      easybuyModalProdName: document.getElementById("easybuy-modal-prod-name"),
      easybuySponsorId: document.getElementById("easybuy-sponsor-id"),
      easybuySponsorName: document.getElementById("easybuy-sponsor-name"),
      easybuyPvBadge: document.getElementById("easybuy-pv-badge"),
      easybuyShipName: document.getElementById("easybuy-ship-name"),
      easybuyShipPhone: document.getElementById("easybuy-ship-phone"),
      easybuyShipAddr: document.getElementById("easybuy-ship-addr"),
      btnCopyShipping: document.getElementById("btn-copy-shipping"),
      btnEasybuyMemberJoin: document.getElementById("btn-easybuy-member-join"),
      btnEasybuyDirectMall: document.getElementById("btn-easybuy-direct-mall"),
      btnCloseEasybuy: document.getElementById("btn-close-easybuy"),

      // 시점별 회원가입 가이드 섹션
      btnOpenStepGuide: document.getElementById("btn-open-step-guide"),
      joinTimelineSection: document.getElementById("join-timeline-section"),
      btnCopyAllGuide: document.getElementById("btn-copy-all-guide"),
      stepSelectorBar: document.getElementById("step-selector-bar"),
      stepDetailCard: document.getElementById("step-detail-card"),
      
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
        this.config.myAtomyId = typedId;
        const matchedName = this.findMemberNameById(typedId);
        if (matchedName && this.dom.inputMyAtomyName && !this.dom.inputMyAtomyName.value.trim()) {
          this.dom.inputMyAtomyName.value = matchedName;
          this.config.myAtomyName = matchedName;
        }
        this.saveConfig();
        this.syncMyIdStatusDisplay();
        this.updateRoutingPreview();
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
    if (this.dom.inputMyShopUrl) {
      this.dom.inputMyShopUrl.addEventListener("input", () => {
        this.config.myPersonalShopUrl = this.dom.inputMyShopUrl.value.trim();
        this.saveConfig();
      });
    }
    if (this.dom.btnCopyMyShareLink) {
      this.dom.btnCopyMyShareLink.addEventListener("click", () => this.copyMyShareableLink());
    }
    if (this.dom.btnVisitorForwardLink) {
      this.dom.btnVisitorForwardLink.addEventListener("click", () => this.copyMyShareableLink());
    }
    if (this.dom.btnQuickLogin) {
      this.dom.btnQuickLogin.addEventListener("click", () => this.openAtomyLoginWithMyId());
    }
    if (this.dom.btnQuickMall) {
      this.dom.btnQuickMall.addEventListener("click", () => this.handleGoOfficialAtomy());
    }
    if (this.dom.btnQuickDisconnect) {
      this.dom.btnQuickDisconnect.addEventListener("click", () => this.disconnectMyAtomyId());
    }

    // 비회원 간편구매 실적 적립 & 수령주소 변경 모달 버튼
    if (this.dom.btnCloseEasybuy) {
      this.dom.btnCloseEasybuy.addEventListener("click", () => this.closeEasyBuyModal());
    }
    if (this.dom.easybuyModal) {
      this.dom.easybuyModal.addEventListener("click", (e) => {
        if (e.target === this.dom.easybuyModal) this.closeEasyBuyModal();
      });
    }
    if (this.dom.btnCopyShipping) {
      this.dom.btnCopyShipping.addEventListener("click", () => this.copyShippingInfo(true));
    }
    if (this.dom.btnEasybuyMemberJoin) {
      this.dom.btnEasybuyMemberJoin.addEventListener("click", () => {
        const prod = this.pendingEasyBuyProduct;
        this.closeEasyBuyModal();
        this.handleMemberBridge(prod || { id: "prod-1", name: "애터미 상품", pv: 0 });
      });
    }
    if (this.dom.btnEasybuyDirectMall) {
      this.dom.btnEasybuyDirectMall.addEventListener("click", () => this.proceedEasyBuyCheckout());
    }

    // 브릿지 모달: 개발자 계보도에 수령자 자동 연결 저장
    if (this.dom.btnBridgeAttachTree) {
      this.dom.btnBridgeAttachTree.addEventListener("click", () => this.handleAttachFromBridge());
    }

    // 관리자 내 아이디 저장
    if (this.dom.btnSaveAdminMyId) {
      this.dom.btnSaveAdminMyId.addEventListener("click", () => this.saveMyAtomyIdFromAdmin());
    }

    // 모달 닫기
    this.dom.btnCloseBridge.addEventListener("click", () => this.closeBridgeModal());
    this.dom.btnGoAtomyJoin.addEventListener("click", () => this.goToAtomyJoin());

    // 시점별 회원가입 가이드 이벤트
    if (this.dom.btnOpenStepGuide && this.dom.joinTimelineSection) {
      this.dom.btnOpenStepGuide.addEventListener("click", () => {
        this.dom.joinTimelineSection.scrollIntoView({ behavior: "smooth", block: "start" });
        this.showToast("회원가입 시점별 안내문 카드에서 단계별로 확인·복사하세요!");
      });
    }
    if (this.dom.stepSelectorBar) {
      this.dom.stepSelectorBar.querySelectorAll(".step-pill").forEach(btn => {
        btn.addEventListener("click", () => {
          this.currentJoinStepIndex = Number(btn.dataset.step) || 0;
          this.renderJoinStepGuide();
        });
      });
    }
    if (this.dom.btnCopyAllGuide) {
      this.dom.btnCopyAllGuide.addEventListener("click", () => this.copyAllJoinGuides());
    }
    if (this.dom.modalStepTabs) {
      this.dom.modalStepTabs.querySelectorAll(".modal-step-tab").forEach(tab => {
        tab.addEventListener("click", () => {
          this.currentModalStepIndex = Number(tab.dataset.mstep) || 0;
          this.renderModalStepGuide();
        });
      });
    }
    if (this.dom.btnCopyModalGuide) {
      this.dom.btnCopyModalGuide.addEventListener("click", () => this.copyCurrentModalGuide());
    }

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
    if (this.dom.inputMyShopUrl) {
      this.dom.inputMyShopUrl.value = (this.config.myPersonalShopUrl || "").trim();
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
      if (this.dom.visitorRefBanner && this.dom.visitorRefText) {
        if (this.isVisitorMode) {
          this.dom.visitorRefBanner.style.display = "block";
          this.dom.visitorRefText.innerText = `${displayName} (${myId}) 님 전용 추천 몰`;
        } else {
          this.dom.visitorRefBanner.style.display = "none";
        }
      }
      if (this.dom.myIdDescText) {
        this.dom.myIdDescText.innerHTML = this.config.myPersonalShopUrl
          ? `회원번호 <strong>${myId} (${displayName} 님)</strong> + <strong>간편구매 URL</strong> 연동 완료! [🔗 내 판매 링크 복사]로 지인에게 공유하세요.`
          : `회원번호 <strong>${myId} (${displayName} 님)</strong> 연결 완료! <strong>[🔗 내 판매 링크 복사]</strong>로 미가입자에게 공유하면 내 실적으로 연결됩니다.`;
      }
      if (this.dom.myIdQuickActions) {
        this.dom.myIdQuickActions.style.display = "flex";
      }
      if (this.dom.statMyIdDisplay) {
        this.dom.statMyIdDisplay.innerHTML = `${myId}<div style="font-size:12px; color:#f472b6; margin-top:2px;">👤 ${displayName} 님</div>`;
      }
    } else {
      if (this.dom.visitorRefBanner) {
        this.dom.visitorRefBanner.style.display = "none";
      }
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

  // 입력 중 커서 튕김 없이 상태 배지/이름 태그/바로가기 바만 즉시 동기화
  syncMyIdStatusDisplay() {
    const myId = (this.config.myAtomyId || "").trim();
    const myName = (this.config.myAtomyName || "").trim();
    const displayName = myName && myName !== "내 파트너십" ? myName : "회원";

    if (this.dom.myNameDisplayTag) {
      this.dom.myNameDisplayTag.innerText = myId && displayName !== "회원"
        ? `✓ ${displayName} 님`
        : (displayName !== "회원" ? `${displayName} 님` : "이름 표기");
    }

    if (myId) {
      if (this.dom.myIdBadge) {
        this.dom.myIdBadge.innerText = `${myId} (${displayName}) 연결됨`;
        this.dom.myIdBadge.className = "my-id-status-badge";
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
      if (this.dom.myIdQuickActions) {
        this.dom.myIdQuickActions.style.display = "none";
      }
      if (this.dom.statMyIdDisplay) {
        this.dom.statMyIdDisplay.innerText = "미연결";
      }
    }
  }

  // 내 전용 판매 링크 또는 비회원 재전달 링크 복사 (비회원 전달 시에도 최초 발송 회원 ID 100% 유지)
  copyMyShareableLink() {
    // 비회원(방문자) 모드인 경우 최초 링크 발송 회원의 정보를 절대 변경하지 않고 그대로 유지하여 복사
    if (this.isVisitorMode && this.config.originSender && this.config.originSender.id) {
      const orig = this.config.originSender;
      const shareUrl = this.buildShareUrlFromOrigin(orig);
      this.copyToClipboard(shareUrl, () => {
        this.showToast(`링크 복사 완료! 전달받은 분이 구매·가입해도 최초 추천인(${orig.name} / ${orig.id})께 실적이 연결됩니다.`);
      });
      return;
    }

    const typedId = this.dom.inputMyAtomyId ? this.dom.inputMyAtomyId.value.trim() : "";
    const typedName = this.dom.inputMyAtomyName ? this.dom.inputMyAtomyName.value.trim() : "";
    if (typedId) {
      this.config.myAtomyId = typedId;
    }
    if (typedName) {
      this.config.myAtomyName = typedName;
    }
    this.saveConfig();

    const myId = (this.config.myAtomyId || "").trim();
    if (!myId) {
      alert("먼저 상단에 내 애터미 회원번호(아이디)를 입력해주세요.");
      if (this.dom.inputMyAtomyId) this.dom.inputMyAtomyId.focus();
      return;
    }

    const myName = (this.config.myAtomyName || "").trim();
    const myShop = (this.config.myPersonalShopUrl || "").trim();
    const balanced = this.findAutoBalancedLastSponsor();

    const shareUrl = this.buildShareUrlFromOrigin({
      id: myId,
      name: myName,
      shop: myShop,
      spId: balanced ? balanced.sponsorId : "",
      spName: balanced ? balanced.sponsorName : "",
      spLeg: balanced ? balanced.legLabel : ""
    });

    this.copyToClipboard(shareUrl, () => {
      this.showToast(`전용 링크 복사 완료! (비회원 구매·재전달→내 실적 / 가입→${balanced.sponsorName}님 하위 연결)`);
    });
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
    const inputShop = this.dom.inputMyShopUrl ? this.dom.inputMyShopUrl.value.trim() : "";
    const autoName = this.findMemberNameById(rawVal);
    this.config.myAtomyId = rawVal;
    this.config.myAtomyName = inputName || autoName || this.config.myAtomyName || "내 파트너십";
    this.config.myPersonalShopUrl = inputShop;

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
    this.isVisitorMode = false;
    this.urlBalancedSponsor = null;
    this.config.originSender = null;
    this.config.myAtomyId = "";
    this.config.myAtomyName = "내 파트너십";
    this.config.myPersonalShopUrl = "";
    if (this.dom.inputMyAtomyId) this.dom.inputMyAtomyId.value = "";
    if (this.dom.inputMyAtomyName) this.dom.inputMyAtomyName.value = "";
    if (this.dom.inputMyShopUrl) this.dom.inputMyShopUrl.value = "";
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, "", window.location.pathname);
    }
    this.saveConfig();
    this.updateMyIdUI();
    this.updateRoutingPreview();
    this.showToast("연결된 내 애터미 회원번호 및 링크 설정이 해제되었습니다.");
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

    this.dom.productFeed.innerHTML = products.map((item, idx) => {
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

            <!-- 구매 버튼 (비회원 바로구매하기는 1개만 유지) -->
            <div class="action-buttons">
              ${idx === 0 ? `
              <!-- 비회원 바로구매 (1개만 유지) -->
              <button class="btn-action btn-easy-buy" data-action="easy-buy" data-id="${item.id}">
                <span>⚡ 비회원으로 1분 만에 바로 구매</span>
                <span class="btn-badge-dark">공식 간편결제</span>
              </button>
              ` : ''}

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

  // 6. PV 계산기 위젯 업데이트 (미가입자 유입 구매 시 예상 실적 실시간 합산)
  updatePvCalculator(addedPv = 0) {
    let totalPv = (this.config.stats.creditedPv ?? 54600) + addedPv;
    let totalPrice = this.config.stats.creditedPrice ?? 88000;
    const targetPv = 300000;
    const percent = Math.min(100, Math.round((totalPv / targetPv) * 100));

    if (this.dom.calcTotalPrice) this.dom.calcTotalPrice.innerText = `${totalPrice.toLocaleString()}원`;
    if (this.dom.calcTotalPv) this.dom.calcTotalPv.innerText = `+ ${totalPv.toLocaleString()} PV`;
    if (this.dom.calcProgressBar) this.dom.calcProgressBar.style.width = `${percent}%`;
    if (this.dom.calcPercentText) {
      this.dom.calcPercentText.innerText = `300,000 PV 목표 중 ${percent}% 달성 (${(targetPv - totalPv > 0 ? (targetPv - totalPv).toLocaleString() : 0)} PV 남음)`;
    }
  }

  // 7. 하단 라우팅 상태 미리보기 업데이트 (계보도 좌·우 검토 후 마지막 회원 표시)
  updateRoutingPreview() {
    this.syncGenealogyRoot();
    this.renderJoinStepGuide();

    const balanced = this.findAutoBalancedLastSponsor();
    if (this.dom.adminStatusLeg) {
      this.dom.adminStatusLeg.innerText = `자동 균형 배정: ${balanced.legLabel} (좌 ${balanced.leftPv.toLocaleString()} vs 우 ${balanced.rightPv.toLocaleString()} PV)`;
    }
    if (this.dom.adminStatusSponsor) {
      const devLabel = this.config.myAtomyId ? `개발자(${this.config.myAtomyId}) 계보도` : `대표 계보도`;
      this.dom.adminStatusSponsor.innerText = `${devLabel} 마지막 회원 [${balanced.sponsorId}] ${balanced.sponsorName} 님 하위 연결`;
    }
  }

  // 8. 비회원 바로구매 (로그인한 ID로 실적 적립 + 수령주소 반드시 변경 가능)
  handleEasyBuy(product) {
    // 입력창에 적힌 최신 내 ID / 이름을 즉시 반영
    const typedId = this.dom.inputMyAtomyId ? this.dom.inputMyAtomyId.value.trim() : "";
    const typedName = this.dom.inputMyAtomyName ? this.dom.inputMyAtomyName.value.trim() : "";
    if (typedId) {
      this.config.myAtomyId = typedId;
    }
    if (typedName) {
      this.config.myAtomyName = typedName;
    }

    const ownerId = (this.config.myAtomyId || "").trim();
    if (!ownerId) {
      alert("먼저 상단에 로그인할 내 애터미 회원번호(아이디)를 입력해주세요.");
      if (this.dom.inputMyAtomyId) this.dom.inputMyAtomyId.focus();
      return;
    }

    const ownerName = (this.config.myAtomyName || "").trim() || "내 파트너십";

    this.config.stats.easyBuyClicks = (this.config.stats.easyBuyClicks || 0) + 1;
    this.config.stats.creditedPv = (this.config.stats.creditedPv ?? 54600) + Number(product.pv || 0);
    this.config.stats.creditedPrice = (this.config.stats.creditedPrice ?? 88000) + Number(product.price || 0);
    this.saveConfig();
    this.updatePvCalculator();

    this.pendingEasyBuyProduct = product;
    this.copyToClipboard(ownerId);

    if (this.dom.easybuyModalProdName) {
      this.dom.easybuyModalProdName.innerText = product.name;
    }
    if (this.dom.easybuySponsorId) {
      this.dom.easybuySponsorId.innerText = ownerId;
    }
    if (this.dom.easybuySponsorName) {
      this.dom.easybuySponsorName.innerText = `👤 ${ownerName} 님 (매출 실적 적립)`;
    }
    if (this.dom.easybuyPvBadge) {
      this.dom.easybuyPvBadge.innerText = `+ ${Number(product.pv).toLocaleString()} PV 매출 실적 자동 적립`;
    }

    // 기존 저장된 수령지 복원
    const savedShip = this.config.shippingAddress || {};
    if (this.dom.easybuyShipName) this.dom.easybuyShipName.value = savedShip.name || "";
    if (this.dom.easybuyShipPhone) this.dom.easybuyShipPhone.value = savedShip.phone || "";
    if (this.dom.easybuyShipAddr) this.dom.easybuyShipAddr.value = savedShip.addr || "";

    this.renderLiveProductInfo(this.dom.easybuyLiveProductBox, product);
    this.startLiveProductClock();

    if (this.dom.easybuyModal) {
      this.dom.easybuyModal.classList.add("active");
    }
  }

  // 팝업창 실시간 상품 안내 렌더링 (현재 시각 + 상품가/PV/배송기준/누적실적)
  renderLiveProductInfo(container, product) {
    if (!container || !product) return;
    const nowStr = this.formatLiveTimestamp();
    const price = Number(product.price || 0);
    const pv = Number(product.pv || 0);
    const shippingText = price >= 50000 ? "무료배송 (5만원↑)" : "3,000원 (5만원↑ 무료)";
    const totalCreditedPv = Number(this.config.stats.creditedPv ?? 54600);
    const easyBuyCount = Number(this.config.stats.easyBuyClicks || 0);

    container.innerHTML = `
      <div class="live-prod-header">
        <span class="live-dot-badge">🟢 LIVE 실시간 상품 안내</span>
        <span class="live-clock-text" data-live-clock>${nowStr}</span>
      </div>
      <div class="live-prod-row">
        <img src="${product.imageUrl}" alt="${product.name}" class="live-prod-thumb"
             onerror="this.src='https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=300'">
        <div class="live-prod-meta">
          <div class="live-prod-title">${product.name}</div>
          <div class="live-prod-desc">${product.desc || ""}</div>
        </div>
      </div>
      <div class="live-prod-stats">
        <div class="live-stat-cell">
          <div class="live-stat-label">실시간 회원가</div>
          <div class="live-stat-val">${price.toLocaleString()}원</div>
        </div>
        <div class="live-stat-cell">
          <div class="live-stat-label">적립 포인트</div>
          <div class="live-stat-val" style="color:#f472b6;">+${pv.toLocaleString()} PV</div>
        </div>
        <div class="live-stat-cell">
          <div class="live-stat-label">배송 / 누적</div>
          <div class="live-stat-val" style="color:#34d399;">${shippingText}</div>
        </div>
      </div>
      <div style="font-size:10px; color:#94a3b8; margin-top:6px; text-align:right;">
        실시간 누적 적립: <b style="color:#38bdf8;">${totalCreditedPv.toLocaleString()} PV</b> · 구매 클릭 <b>${easyBuyCount}회</b>
      </div>
    `;
  }

  formatLiveTimestamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  startLiveProductClock() {
    this.stopLiveProductClock();
    this.liveClockTimer = setInterval(() => {
      const nowStr = this.formatLiveTimestamp();
      document.querySelectorAll("[data-live-clock]").forEach((el) => {
        el.textContent = nowStr;
      });
    }, 1000);
  }

  stopLiveProductClock() {
    if (this.liveClockTimer) {
      clearInterval(this.liveClockTimer);
      this.liveClockTimer = null;
    }
  }

  // 수령주소 저장 및 복사
  copyShippingInfo(showAlert = false) {
    const name = (this.dom.easybuyShipName ? this.dom.easybuyShipName.value : "").trim();
    const phone = (this.dom.easybuyShipPhone ? this.dom.easybuyShipPhone.value : "").trim();
    const addr = (this.dom.easybuyShipAddr ? this.dom.easybuyShipAddr.value : "").trim();

    if (!name || !phone || !addr) {
      if (showAlert) {
        alert("변경할 수령인 성함, 연락처, 수령 주소를 모두 입력해주세요.");
      }
      return null;
    }

    this.config.shippingAddress = { name, phone, addr };
    this.saveConfig();

    const shipText = `[애터미 비회원 구매 수령지]\n수령인: ${name}\n연락처: ${phone}\n수령주소: ${addr}`;
    this.copyToClipboard(shipText, () => {
      this.showToast("변경된 수령 주소가 복사되었습니다! 결제창 배송지란에 붙여넣으세요.");
    });
    return this.config.shippingAddress;
  }

  // 수령주소 변경 확인 후 애터미 몰 바로구매 이동
  proceedEasyBuyCheckout() {
    const ship = this.copyShippingInfo(true);
    if (!ship) return;

    const prod = this.pendingEasyBuyProduct || {};
    const personalShop = (this.config.myPersonalShopUrl || "").trim();
    const customProductUrl =
      prod.easyBuyUrl &&
      prod.easyBuyUrl !== "https://m.atomy.com" &&
      prod.easyBuyUrl !== "https://kr.atomy.com/main"
        ? prod.easyBuyUrl
        : "";
    const targetUrl = personalShop || customProductUrl || "https://kr.atomy.com/main";

    this.closeEasyBuyModal();
    window.open(targetUrl, "_blank");
  }

  closeEasyBuyModal() {
    this.stopLiveProductClock();
    if (this.dom.easybuyModal) {
      this.dom.easybuyModal.classList.remove("active");
    }
  }

  // 9. 정회원 가입 브릿지 핸들러 (반드시 개발자 ID 계보도의 좌·우 검토 후 마지막 회원이 후원인으로 자동 연결)
  handleMemberBridge(product) {
    this.syncGenealogyRoot();
    const balanced = this.findAutoBalancedLastSponsor();

    let sponsorId = balanced.sponsorId;
    let sponsorName = balanced.sponsorName;
    let sponsorInfo = `${balanced.legLabel} 마지막 회원 직하위 자동 배정`;

    // 공유 링크로 접속한 수령자이고 로컬 계보도보다 URL 배정 후원인이 지정된 경우 동기화
    if (this.isVisitorMode && this.urlBalancedSponsor && this.urlBalancedSponsor.id) {
      sponsorId = this.urlBalancedSponsor.id;
      sponsorName = this.urlBalancedSponsor.name || sponsorName;
      sponsorInfo = `${this.urlBalancedSponsor.leg} 마지막 회원 직하위 자동 배정`;
    }

    this.config.stats.memberJoinClicks = (this.config.stats.memberJoinClicks || 0) + 1;
    this.saveConfig();

    this.copyToClipboard(sponsorId, () => {
      this.showToast(`계보도 마지막 후원인(${sponsorId} / ${sponsorName})이 자동 복사되었습니다!`);
    });

    this.dom.copiedSponsorId.innerText = sponsorId;
    if (this.dom.copiedSponsorName) {
      this.dom.copiedSponsorName.innerText = `👤 ${sponsorName} 님`;
    }
    this.dom.copiedSponsorInfo.innerText = sponsorInfo;
    if (this.dom.bridgeBalanceSummary) {
      this.dom.bridgeBalanceSummary.innerHTML = `⚖️ 개발자(${balanced.rootId}) 계보도 좌·우 검토 결과:<br>좌측 ${balanced.leftPv.toLocaleString()} PV (${balanced.leftCount}명) vs 우측 ${balanced.rightPv.toLocaleString()} PV (${balanced.rightCount}명) → <span style="color:#34d399;">${balanced.legLabel} 선택</span>`;
    }
    if (this.dom.bridgeNewMemberName) this.dom.bridgeNewMemberName.value = "";
    if (this.dom.bridgeNewMemberId) this.dom.bridgeNewMemberId.value = "";

    this.currentModalStepIndex = 2;
    this.renderModalStepGuide(sponsorId, sponsorName);
    this.renderLiveProductInfo(this.dom.bridgeLiveProductBox, product);
    this.startLiveProductClock();
    this.dom.bridgeModal.classList.add("active");
  }

  // 브릿지 모달에서 수령자 정보 입력 시 개발자 계보도 마지막 회원 하위에 자동 배치
  handleAttachFromBridge() {
    const newName = (this.dom.bridgeNewMemberName ? this.dom.bridgeNewMemberName.value : "").trim();
    const rawId = (this.dom.bridgeNewMemberId ? this.dom.bridgeNewMemberId.value : "").trim();

    if (!newName) {
      alert("계보도에 연결할 신규 가입자 성함을 입력해주세요.");
      if (this.dom.bridgeNewMemberName) this.dom.bridgeNewMemberName.focus();
      return;
    }

    const newId = rawId || `NEW${String(Date.now()).slice(-5)}`;
    const result = this.attachNewMemberToGenealogy(newName, newId);
    if (result) {
      this.showToast(`[${newName}]님이 마지막 회원 [${result.parentName}]님 하위에 자동 연결되었습니다!`);
      this.updateRoutingPreview();
      // 다음 대기자를 위해 모달 내 후원인 정보도 갱신
      const nextBal = this.findAutoBalancedLastSponsor();
      if (this.dom.bridgeBalanceSummary) {
        this.dom.bridgeBalanceSummary.innerHTML = `✅ <b>[${newName}]</b> 계보도 배치 완료!<br>다음 가입자 자동 배정: <b>${nextBal.sponsorName} (${nextBal.sponsorId})</b> 님 하위`;
      }
      if (this.dom.bridgeNewMemberName) this.dom.bridgeNewMemberName.value = "";
      if (this.dom.bridgeNewMemberId) this.dom.bridgeNewMemberId.value = "";
    }
  }

  // 현재 활성 후원인 번호 및 성함 반환
  getActiveSponsorInfo() {
    if (this.config.myAtomyId) {
      return {
        id: this.config.myAtomyId,
        name: this.config.myAtomyName || this.findMemberNameById(this.config.myAtomyId) || "내 파트너십"
      };
    }
    if (this.config.sponsors && this.config.sponsors.length > 0) {
      const idx = this.config.currentQueueIndex % this.config.sponsors.length;
      const sp = this.config.sponsors[idx];
      return { id: sp.id, name: sp.name };
    }
    return { id: "41029384", name: "이*수" };
  }

  // 시점별 안내문 내 치환자({{SPONSOR_ID}}, {{SPONSOR_NAME}}) 적용
  formatGuideText(text, customId, customName) {
    const active = this.getActiveSponsorInfo();
    const sId = customId || active.id;
    const sName = customName || active.name;
    return (text || "")
      .replace(/\{\{SPONSOR_ID\}\}/g, sId)
      .replace(/\{\{SPONSOR_NAME\}\}/g, sName);
  }

  // 메인 화면: 시점별 회원가입 절차 카드 렌더링
  renderJoinStepGuide() {
    if (!this.dom.stepDetailCard) return;
    const guides = this.config.joinStepGuides || DEFAULT_CONFIG.joinStepGuides || [];
    if (guides.length === 0) return;

    const idx = Math.min(guides.length - 1, Math.max(0, this.currentJoinStepIndex));
    const item = guides[idx];

    if (this.dom.stepSelectorBar) {
      this.dom.stepSelectorBar.querySelectorAll(".step-pill").forEach((btn, i) => {
        btn.classList.toggle("active", i === idx);
      });
    }

    const formattedScript = this.formatGuideText(item.scriptTemplate);
    const checklistHtml = (item.steps || [])
      .map(line => `<li>${this.formatGuideText(line)}</li>`)
      .join("");

    this.dom.stepDetailCard.innerHTML = `
      <div class="step-detail-top">
        <span class="step-timing-tag">${item.timing}</span>
        <span style="font-size:11px; color:#94a3b8; font-weight:700;">STEP ${item.step} / ${guides.length}</span>
      </div>
      <div class="step-detail-title">${this.formatGuideText(item.title)}</div>
      <ul class="step-checklist">
        ${checklistHtml}
      </ul>
      <div class="step-msg-preview" id="current-step-script-box">${formattedScript}</div>
      <div class="step-action-row">
        <button type="button" class="btn-step-copy" id="btn-copy-this-step">
          📋 STEP ${item.step} 시점 안내문 복사하기
        </button>
        <button type="button" class="btn-step-next" id="btn-next-join-step">
          다음 시점 👉
        </button>
      </div>
    `;

    const btnCopyStep = document.getElementById("btn-copy-this-step");
    if (btnCopyStep) {
      btnCopyStep.addEventListener("click", () => {
        this.copyToClipboard(formattedScript, () => {
          this.showToast(`[STEP ${item.step} 안내문]이 복사되었습니다! 카톡이나 문자에 붙여넣으세요.`);
        });
      });
    }

    const btnNextStep = document.getElementById("btn-next-join-step");
    if (btnNextStep) {
      btnNextStep.addEventListener("click", () => {
        this.currentJoinStepIndex = (idx + 1) % guides.length;
        this.renderJoinStepGuide();
      });
    }
  }

  // 전체 시점(1~5단계) 통합 안내문 복사
  copyAllJoinGuides() {
    const guides = this.config.joinStepGuides || DEFAULT_CONFIG.joinStepGuides || [];
    const active = this.getActiveSponsorInfo();
    const header = `✨ [애터미 정회원 무료가입 시점별 전체 가이드]\n배정 후원인: ${active.id} (${active.name} 님)\n공식 가입 링크: https://kr.atomy.com/login\n`;
    const body = guides.map(g => this.formatGuideText(g.scriptTemplate)).join("\n\n--------------------\n\n");
    const fullText = `${header}\n${body}`;

    this.copyToClipboard(fullText, () => {
      this.showToast("전 과정(1~5단계) 시점별 안내문이 모두 복사되었습니다!");
    });
  }

  // 브릿지 모달 내부 시점별 가이드 렌더링
  renderModalStepGuide(customId, customName) {
    if (!this.dom.modalStepBody) return;
    const active = this.getActiveSponsorInfo();
    const sId = customId || (this.dom.copiedSponsorId ? this.dom.copiedSponsorId.innerText.trim() : active.id);
    const sName = customName || active.name;

    const modalSteps = [
      {
        title: "시점 ① [공식몰 이동 & 본인인증]",
        desc: `• 아래 <b>[공식 가입 화면으로 이동하기]</b> 클릭 후 <b>[회원가입] → [내국인(만 20세 이상)]</b>을 선택하세요.<br>• 약관 <b>전체 동의</b> 후 본인 명의 휴대폰으로 인증을 진행합니다.`
      },
      {
        title: "시점 ② [회원 기본정보 입력]",
        desc: `• 로그인 <b>비밀번호</b>와 <b>게스트 비밀번호(예: 1234)</b>를 설정합니다.<br>• 상품을 배송받을 기본 주소와 이메일을 입력하고 다음으로 이동합니다.`
      },
      {
        title: "시점 ③ [★핵심★ 후원인 번호 붙여넣기]",
        desc: `• 후원인 입력칸에 자동 복사된 <b style="color:#fde047;">[${sId}]</b>를 <b>붙여넣기(Ctrl+V)</b> 후 <b>[조회/확인]</b>을 누릅니다.<br>• 후원인 성함 <b style="color:#38bdf8;">[${sName} 님]</b>과 소속 센터 자동 매칭을 확인하고 완료합니다.`
      },
      {
        title: "시점 ④ [가입 완료 직후 ID 연결]",
        desc: `• 가입 완료 시 발급된 <b>[내 회원번호 8자리]</b>를 꼭 저장해 두세요.<br>• 본 페이지 상단 입력칸에 내 회원번호와 이름을 연결하면 즉시 공식몰 로그인 및 PV 적립이 시작됩니다.`
      }
    ];

    const idx = Math.min(modalSteps.length - 1, Math.max(0, this.currentModalStepIndex));
    if (this.dom.modalStepTabs) {
      this.dom.modalStepTabs.querySelectorAll(".modal-step-tab").forEach((tab, i) => {
        tab.classList.toggle("active", i === idx);
      });
    }

    const current = modalSteps[idx];
    this.dom.modalStepBody.innerHTML = `
      <div style="font-weight:800; color:#f472b6; margin-bottom:4px;">${current.title}</div>
      <div>${current.desc}</div>
    `;
  }

  copyCurrentModalGuide() {
    const guides = this.config.joinStepGuides || DEFAULT_CONFIG.joinStepGuides || [];
    const mapIdx = [1, 2, 3, 4][this.currentModalStepIndex] || 0;
    const item = guides[mapIdx] || guides[0];
    const formatted = this.formatGuideText(item.scriptTemplate);
    this.copyToClipboard(formatted, () => {
      this.showToast("선택한 시점의 상세 가입 안내문이 복사되었습니다!");
    });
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
    this.stopLiveProductClock();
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
  // 11. 계보도(Genealogy) 트리 로직, 좌/우 자동 균형 탐색 & 렌더링
  // ========================================================
  syncGenealogyRoot() {
    if (!this.config.genealogyTree) {
      this.config.genealogyTree = JSON.parse(JSON.stringify(DEFAULT_CONFIG.genealogyTree));
    }
    if (this.config.myAtomyId) {
      this.config.genealogyTree.id = this.config.myAtomyId;
      this.config.genealogyTree.name = this.config.myAtomyName || "대표 계정";
    }
  }

  countSubtreeNodes(node) {
    if (!node) return 0;
    return 1 + this.countSubtreeNodes(node.left) + this.countSubtreeNodes(node.right);
  }

  // 계보도 좌·우 PV 및 인원수를 검토하여 약한 쪽 레그의 마지막(최하단) 회원 자동 선정
  findAutoBalancedLastSponsor() {
    this.syncGenealogyRoot();
    const tree = this.config.genealogyTree;

    const leftPv = this.calculateSubtreePv(tree.left);
    const rightPv = this.calculateSubtreePv(tree.right);
    const leftCount = this.countSubtreeNodes(tree.left);
    const rightCount = this.countSubtreeNodes(tree.right);

    // 좌측/우측 중 PV가 적은 레그 선택 (PV가 같으면 인원수가 적은 레그 선택)
    let chosenLeg = "left";
    if (rightPv < leftPv) {
      chosenLeg = "right";
    } else if (rightPv === leftPv && rightCount < leftCount) {
      chosenLeg = "right";
    }

    // 선택된 레그의 외곽 라인을 따라 마지막 회원(Leaf)까지 이동
    let lastNode = tree;
    if (tree[chosenLeg]) {
      let curr = tree[chosenLeg];
      while (curr[chosenLeg]) {
        curr = curr[chosenLeg];
      }
      lastNode = curr;
    }

    return {
      rootId: tree.id,
      rootName: tree.name,
      chosenLeg,
      legLabel: chosenLeg === "left" ? "좌측 레그 (A라인)" : "우측 레그 (B라인)",
      leftPv,
      rightPv,
      leftCount,
      rightCount,
      sponsorNode: lastNode,
      sponsorId: lastNode.id,
      sponsorName: lastNode.name
    };
  }

  // 신규 가입 회원을 개발자 ID 계보도의 좌·우 균형 마지막 회원 하위에 자동 연결
  attachNewMemberToGenealogy(newName, newId) {
    const balanced = this.findAutoBalancedLastSponsor();
    const targetParent = balanced.sponsorNode;
    if (!targetParent) return null;

    const newNode = {
      id: newId,
      name: newName,
      level: "신규회원",
      leg: balanced.chosenLeg === "left" ? "좌측 라인" : "우측 라인",
      pv: 0,
      left: null,
      right: null
    };

    targetParent[balanced.chosenLeg] = newNode;
    this.saveConfig();
    return {
      parentId: targetParent.id,
      parentName: targetParent.name,
      leg: balanced.legLabel,
      newNode
    };
  }

  renderGenealogyView() {
    this.syncGenealogyRoot();
    const tree = this.config.genealogyTree;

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

  renderSubNode(node, legTitle, depth = 2) {
    if (!node) {
      return `
        <div class="tree-node-empty" style="padding:6px; font-size:10px;">
          + 대기
        </div>
      `;
    }

    const hasChildren = (node.left || node.right) && depth < 6;
    return `
      <div class="tree-node-card" style="min-width: 75px; padding: 6px 8px;" data-id="${node.id}" data-name="${node.name}">
        <span class="tree-node-role" style="font-size:8px;">${legTitle}</span>
        <div class="tree-node-id" style="font-size:10px; color:#cbd5e1; font-weight:700;">${node.id}</div>
        <div class="tree-node-name" style="font-size:11px; margin-top:1px;">${node.name}</div>
        <div class="tree-node-pv" style="font-size:9px;">${(node.pv || 0).toLocaleString()} PV</div>
      </div>
      ${hasChildren ? `
        <div class="tree-line-v"></div>
        <div class="tree-branches">
          <div class="tree-sub-branch">
            ${this.renderSubNode(node.left, "좌측", depth + 1)}
          </div>
          <div class="tree-sub-branch">
            ${this.renderSubNode(node.right, "우측", depth + 1)}
          </div>
        </div>
      ` : ''}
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

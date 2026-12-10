(function () {
  "use strict";

  var GAMES = {
    tangram: "https://tangram-azure.vercel.app",
    typing: "https://typing-practice-izqt.vercel.app/",
    memory: "https://memory-virid-five.vercel.app",
    puzzle: "https://puzzle-lyart-one.vercel.app",
    findhidden: "https://find-hidden-picture.vercel.app",
    multiplication: "multiplication/index.html",
    clock: "clock/index.html",
    coding: "coding/index.html",
    english: "english/index.html",
    talk: "talk/index.html"
  };
  // GitHub Pages(…github.io)에서는 같은 저장소 안의 게임 폴더를 바로 열어요
  if (/\.github\.io$/.test(location.hostname)) {
    GAMES.tangram = "tangram/index.html";
    GAMES.typing = "typing-practice/index.html";
    GAMES.memory = "memory/index.html";
    GAMES.puzzle = "puzzle/index.html";
    GAMES.findhidden = "spot-the-difference/index.html";
  }

  var homeScreen = document.getElementById("home-screen");
  var gameScreen = document.getElementById("game-screen");
  var gameFrame = document.getElementById("game-frame");

  /* ---------- 누가 놀까요? (이 탭에서 한 번 고르면 모든 게임이 같은 사용자) ---------- */
  // hub_user: "guest" 또는 "u:이름" — 같은 주소의 게임은 sessionStorage로, 다른 주소의 게임은 ?hub= 로 받아요
  var USERS_KEY = "hub_users";
  function getStore(s, k) { try { return s.getItem(k); } catch (e) { return null; } }
  function setStore(s, k, v) { try { s.setItem(k, v); } catch (e) { /* storage unavailable, ignore */ } }
  function currentUser() { return getStore(sessionStorage, "hub_user"); }
  // 마지막으로 고른 사용자를 기억해 두었다가, 앱을 다시 켜면 그대로 이어서 해요
  var LAST_USER_KEY = "hub_last_user";
  if (!currentUser()) {
    var last = getStore(localStorage, LAST_USER_KEY);
    if (last === "guest" || /^u:.+/.test(last || "")) setStore(sessionStorage, "hub_user", last);
  }
  // 등록한 이름 + 각 게임에 이미 저장된 사용자 이름(…profiles)을 모아요
  function knownUsers() {
    var names = [];
    try { names = JSON.parse(getStore(localStorage, USERS_KEY) || "[]"); } catch (e) { names = []; }
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!/profiles$/.test(k)) continue;
        var obj = JSON.parse(localStorage.getItem(k));
        if (obj && typeof obj === "object" && !Array.isArray(obj)) Object.keys(obj).forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); });
      }
    } catch (e) { /* ignore broken data */ }
    return names.filter(function (n) { return n && n.length <= 10; });
  }
  function renderUserBtn() {
    var u = currentUser();
    document.getElementById("hub-user-name").textContent = !u ? "사용자 선택" : u === "guest" ? "게스트" : u.slice(2);
  }
  var who = document.getElementById("who"), pendingGame = null;
  function setUser(v) {
    setStore(sessionStorage, "hub_user", v);
    setStore(localStorage, LAST_USER_KEY, v);
    renderUserBtn();
    who.classList.remove("show");
    var g = pendingGame; pendingGame = null;
    if (g) openGame(g);
    // 게임 안의 이름표로 바꿨으면, 보던 게임을 새 사용자로 다시 열어요
    else if (gameScreen.classList.contains("active") && currentGame) reloadGame(v);
  }
  function openWho(gameKey) {
    pendingGame = gameKey || null;
    var u = currentUser();
    document.getElementById("who-title").textContent = gameKey ? "누가 놀까요?" : "사용자 전환";
    document.getElementById("who-sub").textContent = gameKey ? "한 번 고르면 다른 게임도 같은 이름으로 해요" : "고른 사용자로 모든 게임을 해요";
    var list = document.getElementById("who-list"); list.innerHTML = "";
    var names = knownUsers();
    if (!names.length) list.innerHTML = '<div class="who-empty">아직 등록한 사용자가 없어요. 새 이름을 적어 보세요!</div>';
    names.forEach(function (n) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "who-user" + (u === "u:" + n ? " on" : "");
      b.textContent = "👤 " + n;
      b.addEventListener("click", function () { setUser("u:" + n); });
      list.appendChild(b);
    });
    document.getElementById("who-guest").classList.toggle("on", u === "guest");
    document.getElementById("who-input").value = "";
    who.classList.add("show");
  }
  function addUser() {
    var inp = document.getElementById("who-input"), n = inp.value.trim().slice(0, 10);
    if (!n) { inp.focus(); return; }
    var names = [];
    try { names = JSON.parse(getStore(localStorage, USERS_KEY) || "[]"); } catch (e) { names = []; }
    if (names.indexOf(n) < 0) { names.push(n); setStore(localStorage, USERS_KEY, JSON.stringify(names)); }
    setUser("u:" + n);
  }
  document.getElementById("who-add").addEventListener("click", addUser);
  document.getElementById("who-input").addEventListener("keydown", function (e) { if (e.key === "Enter") addUser(); });
  document.getElementById("who-guest").addEventListener("click", function () { setUser("guest"); });
  document.getElementById("who-close").addEventListener("click", function () { pendingGame = null; who.classList.remove("show"); });
  who.addEventListener("click", function (e) { if (e.target === who) { pendingGame = null; who.classList.remove("show"); } });
  document.getElementById("btn-switch-user").addEventListener("click", function () { openWho(null); });
  // 게임 안의 이름표(👤 게스트 [전환])를 누르면 게임이 알려줘요 → 같은 사용자 전환 팝업
  window.addEventListener("message", function (e) {
    if (e.source === gameFrame.contentWindow && e.data && e.data.type === "hub-switch-user") openWho(null);
    // 게임 제목 왼쪽 ← 버튼: 더 돌아갈 화면이 없으면 허브 홈으로
    if (e.source === gameFrame.contentWindow && e.data && e.data.type === "hub-home") document.getElementById("btn-home").click();
  });
  renderUserBtn();

  var currentGame = null;
  // 보던 게임 페이지를 그대로 새 사용자로 다시 열어요 (다른 주소의 게임은 처음부터)
  function reloadGame(u) {
    var href = null;
    try { href = gameFrame.contentWindow.location.href; } catch (e) { href = null; }
    if (!href || href === "about:blank") { openGame(currentGame); return; }
    var url = new URL(href);
    url.searchParams.set("hub", u);
    url.searchParams.delete("back");
    // 구구단 놀이터에서 연 게임(?mul=1)은 기록을 저장할 사용자도 바꿔요
    if (url.searchParams.has("u")) url.searchParams.set("u", u === "guest" ? "" : u.slice(2));
    gameFrame.contentWindow.location.replace(url.toString());
  }
  function openGame(key) {
    if (!GAMES[key]) return;
    var u = currentUser();
    if (!u) { openWho(key); return; }
    currentGame = key;
    var url = GAMES[key];
    gameFrame.src = url + (url.indexOf("?") < 0 ? "?" : "&") + "hub=" + encodeURIComponent(u);
    Array.prototype.forEach.call(document.querySelectorAll(".nav-item"), function (btn) {
      btn.classList.toggle("active", btn.dataset.game === key);
    });
    homeScreen.classList.remove("active");
    gameScreen.classList.add("active");
    updateBar.classList.remove("show");
  }

  function goHome() {
    currentGame = null;
    gameScreen.classList.remove("active");
    homeScreen.classList.add("active");
    gameFrame.src = "";
    showUpdateIfReady();
  }

  /* ---------- 업데이트 안내: 새 버전이 올라오면 홈 화면에 "업데이트" 버튼을 띄워요 ---------- */
  // version.json 은 커밋할 때마다 자동으로 바뀌어요 (.githooks/pre-commit)
  var loadedVersion = null, updateReady = false;
  var updateBar = document.getElementById("update-bar");
  function fetchVersion() {
    return fetch("version.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { return d && d.version ? String(d.version) : null; })
      .catch(function () { return null; });
  }
  // 게임하는 중에는 방해하지 않고, 홈 화면에 있을 때만 보여 줘요
  function showUpdateIfReady() {
    if (updateReady && homeScreen.classList.contains("active")) updateBar.classList.add("show");
  }
  function checkUpdate() {
    if (updateReady) return;
    fetchVersion().then(function (v) {
      if (!v) return;
      if (!loadedVersion) { loadedVersion = v; return; } // 인터넷 없이 켰을 때는 처음 연결될 때 기준을 잡아요
      if (v !== loadedVersion) { updateReady = true; showUpdateIfReady(); }
    });
  }
  fetchVersion().then(function (v) { loadedVersion = v; });
  setInterval(checkUpdate, 5 * 60 * 1000);
  // 태블릿에서 앱을 다시 켜면(화면으로 돌아오면) 바로 확인해요
  document.addEventListener("visibilitychange", function () { if (!document.hidden) checkUpdate(); });
  window.addEventListener("online", checkUpdate);
  document.getElementById("update-btn").addEventListener("click", function () {
    var btn = this;
    btn.disabled = true; btn.textContent = "업데이트 중…";
    // 웨일 등 일부 브라우저는 서비스 워커 확인이 끝나지 않고 멈춰요 → 기다리지 않고 0.8초 안에 무조건 다시 열어요
    var went = false;
    var done = function () { if (went) return; went = true; location.reload(); };
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (reg) { return reg ? reg.update() : null; }).then(done, done);
      }
    } catch (e) { /* 그냥 다시 열어요 */ }
    setTimeout(done, 800);
    // 그래도 안 열리면 주소를 살짝 바꿔서 새로 받아요
    setTimeout(function () { location.replace(location.pathname + "?v=" + Date.now()); }, 4000);
  });
  document.getElementById("update-later").addEventListener("click", function () { updateBar.classList.remove("show"); });

  Array.prototype.forEach.call(document.querySelectorAll(".tile"), function (btn) {
    btn.addEventListener("click", function () { openGame(btn.dataset.game); });
  });
  Array.prototype.forEach.call(document.querySelectorAll(".nav-item"), function (btn) {
    btn.addEventListener("click", function () { openGame(btn.dataset.game); });
  });
  document.getElementById("btn-home").addEventListener("click", goHome);

  // 📲 앱 설치 버튼: 브라우저가 "설치할 수 있어요" 신호를 주면 보여 주고, 누르면 설치 창을 띄워요
  // (브라우저 메뉴에서 설치 항목을 찾기 어려운 삼성 인터넷·크롬용)
  // 브라우저가 신호를 안 주면(웨일·삼성 인터넷 등) 누를 때 설치 방법을 보여 주고, 크롬으로 바로 열 수 있게 해요
  var installBtn = document.getElementById("btn-install"), installEvt = null;
  var installHelp = document.getElementById("install-help");
  var isApp = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  if (isApp) installBtn.hidden = true; // 이미 앱으로 열었으면 버튼이 필요 없어요
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    installEvt = e;
  });
  function showInstallHelp() {
    var ua = navigator.userAgent;
    var android = /Android/i.test(ua);
    var ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var otherBrowser = /SamsungBrowser|Whale|NAVER|KAKAOTALK|Instagram|FBAN|; wv\)/i.test(ua);
    var msg = document.getElementById("install-msg"), steps = document.getElementById("install-steps");
    var chromeBtn = document.getElementById("install-chrome");
    chromeBtn.hidden = true;
    var list = [];
    if (android && otherBrowser) {
      msg.textContent = "이 브라우저에서는 바로 설치가 안 돼요. 크롬에서 열면 설치할 수 있어요!";
      var fallback = encodeURIComponent("https://play.google.com/store/apps/details?id=com.android.chrome");
      chromeBtn.href = "intent://" + location.host + location.pathname + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + fallback + ";end";
      chromeBtn.hidden = false;
      list = ["위의 [크롬으로 열기]를 눌러요", "크롬에서 이 화면이 열리면 다시 📲 앱 설치를 눌러요", "[설치]를 누르면 홈 화면에 아이콘이 생겨요"];
    } else if (ios) {
      msg.textContent = "아이패드는 사파리에서 홈 화면에 추가하면 앱처럼 쓸 수 있어요.";
      list = ["사파리로 이 주소를 열어요", "공유 버튼(□↑)을 눌러요", "[홈 화면에 추가]를 눌러요"];
    } else {
      msg.textContent = "브라우저 메뉴에서 설치할 수 있어요.";
      list = ["오른쪽 위 ⋮ 메뉴를 눌러요", "[앱 설치] 또는 [홈 화면에 추가]를 눌러요", "[설치]를 누르면 홈 화면에 아이콘이 생겨요"];
    }
    steps.innerHTML = "";
    list.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; steps.appendChild(li); });
    installHelp.classList.add("show");
  }
  installBtn.addEventListener("click", function () {
    if (!installEvt) { showInstallHelp(); return; }
    var evt = installEvt; installEvt = null; // 설치 창은 한 번만 띄울 수 있어요
    try {
      var shown = evt.prompt();
      if (shown && shown.catch) shown.catch(showInstallHelp);
      evt.userChoice.then(function (c) {
        if (c && c.outcome === "accepted") installBtn.hidden = true;
      }, function () {});
    } catch (e) { showInstallHelp(); } // 설치 창이 안 뜨면 방법이라도 보여 줘요
  });
  window.addEventListener("appinstalled", function () { installEvt = null; installBtn.hidden = true; installHelp.classList.remove("show"); });
  document.getElementById("install-close").addEventListener("click", function () { installHelp.classList.remove("show"); });
  installHelp.addEventListener("click", function (e) { if (e.target === installHelp) installHelp.classList.remove("show"); });

  // 태블릿 홈 화면에 앱으로 설치할 수 있게 서비스 워커를 등록해요
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () { /* 설치 기능만 빠지고 게임은 그대로 돼요 */ });
    });
  }
})();

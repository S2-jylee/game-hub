/* 게임 플레이 존 앱(PWA) 서비스 워커
   - 인터넷이 되면 항상 서버의 최신 파일을 받아요 (게임을 고치면 바로 반영)
   - 받은 파일은 저장해 두었다가, 인터넷이 끊기면 저장해 둔 것으로 열어요 */
var CACHE = "game-hub-v1";

self.addEventListener("install", function () { self.skipWaiting(); });

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 다른 주소(외부 게임, 글꼴, AI 서버)는 건드리지 않아요

  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: req.mode === "navigate" });
    })
  );
});

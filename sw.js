/* 暮蝶学习桌宠 · Service Worker（离线缓存）
 * index.html 采用网络优先：发布新版后手机自动更新；
 * 静态资源缓存优先，离线时兜底。 */
var CACHE = "clove-pet-v2";
var CORE = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});
self.addEventListener("fetch", function (e) {
  if (e.request.mode === "navigate") {
    // 页面导航：网络优先，拿不到再用缓存（保证更新及时）
    e.respondWith(
      fetch(e.request).then(function (resp) {
        var copy = resp.clone();
        caches.open(CACHE).then(function (c) { c.put("./index.html", copy); }).catch(function () {});
        return resp;
      }).catch(function () { return caches.match("./index.html"); })
    );
    return;
  }
  // 其他资源：缓存优先，后台刷新
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      var net = fetch(e.request).then(function (resp) {
        var copy = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); }).catch(function () {});
        return resp;
      }).catch(function () {});
      return hit || net;
    })
  );
});

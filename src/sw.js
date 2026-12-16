/**
 * このファイルは何か：オフラインでも開けるようにする Service Worker。
 * 一度開いたページや画像を端末に保存しておき、次からはそこから出す。
 *
 * __CACHE_VERSION__ は npm run build のときに index.html の中身から作った番号に置きかわる。
 * 中身が変わると番号も変わるので、古い保存分が消えて新しい版に入れかわる。
 */
const CACHE_NAME = "omaesei-__CACHE_VERSION__";
const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
];

// インストール時：必要なファイルをまとめて保存し、すぐに有効にする
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(FILES_TO_CACHE))
      .then(() => self.skipWaiting()),
  );
});

// 有効になったとき：古い版の保存分を消す
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))),
      )
      .then(() => self.clients.claim()),
  );
});

// 読みこみ時：保存分があればそれを返し、なければネットから取って保存する。
// オフラインで取れなければ index.html を返す
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then(
      (cached) =>
        cached ||
        fetch(event.request)
          .then((response) => {
            if (response.ok && new URL(event.request.url).origin === location.origin) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
            }
            return response;
          })
          .catch(() => caches.match("./index.html")),
    ),
  );
});

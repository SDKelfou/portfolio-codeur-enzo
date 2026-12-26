/* Notifications de la gestion. Aucune page n'est mise en cache. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  e.waitUntil(self.registration.showNotification("À voir dans la gestion", { body: "Une demande, un message ou un client à tenir au courant. Touchez pour ouvrir.", icon: "/icon-192.png", badge: "/icon-192.png", tag: "gestion", renotify: true }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window" }).then((all) => {
      const open = all.find((c) => new URL(c.url).pathname.startsWith("/gestion"));
      return open ? open.navigate("/gestion").then((c) => c && c.focus()) : self.clients.openWindow("/gestion");
    })
  );
});

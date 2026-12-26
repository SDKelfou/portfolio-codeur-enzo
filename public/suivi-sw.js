/* Notifications du suivi client. Aucune page n'est mise en cache, aucun message ne passe par ici. */
const WORDS = {
  "fr": [
    "Enzo vous a écrit",
    "Touchez pour ouvrir votre suivi."
  ],
  "en": [
    "Enzo has written to you",
    "Tap to open your project."
  ],
  "es": [
    "Enzo le ha escrito",
    "Toque para abrir su proyecto."
  ],
  "de": [
    "Enzo hat Ihnen geschrieben",
    "Tippen Sie, um Ihr Projekt zu öffnen."
  ],
  "it": [
    "Enzo le ha scritto",
    "Tocchi per aprire il suo progetto."
  ],
  "pt": [
    "Enzo escreveu-lhe",
    "Toque para abrir o seu projeto."
  ],
  "nl": [
    "Enzo heeft u geschreven",
    "Tik om uw project te openen."
  ]
};
const home = new URL(self.registration.scope).pathname;
const [title, body] = WORDS[home.split("/")[1]] || WORDS.fr;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  e.waitUntil(self.registration.showNotification(title, { body, icon: "/icon-192.png", badge: "/icon-192.png", tag: "suivi", renotify: true }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window" }).then((all) => {
      const open = all.find((c) => new URL(c.url).pathname === home);
      return open ? open.focus() : self.clients.openWindow(home);
    })
  );
});

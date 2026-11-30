// pwa.js — SO!Crates als app: service worker, "nieuwe versie"-melding en installatieknop
(function () {
  "use strict";
  const T = {
    nl: { install: "Installeer app", update: "Nieuwe versie beschikbaar", reload: "Herladen",
          iosTitle: "SO!Crates op je beginscherm", iosSteps: ["Tik onderaan op het deel-icoon (vierkant met pijl omhoog).", "Kies „Zet op beginscherm”.", "Tik op „Voeg toe”."], close: "Sluiten" },
    fr: { install: "Installer l'app", update: "Nouvelle version disponible", reload: "Recharger",
          iosTitle: "SO!Crates sur votre écran d'accueil", iosSteps: ["Touchez l'icône de partage en bas (carré avec flèche).", "Choisissez « Sur l'écran d'accueil ».", "Touchez « Ajouter »."], close: "Fermer" },
    en: { install: "Install app", update: "New version available", reload: "Reload",
          iosTitle: "SO!Crates on your home screen", iosSteps: ["Tap the share icon at the bottom (square with arrow).", "Choose “Add to Home Screen”.", "Tap “Add”."], close: "Close" },
    de: { install: "App installieren", update: "Neue Version verfügbar", reload: "Neu laden",
          iosTitle: "SO!Crates auf dem Home-Bildschirm", iosSteps: ["Tippen Sie unten auf das Teilen-Symbol (Quadrat mit Pfeil).", "Wählen Sie „Zum Home-Bildschirm“.", "Tippen Sie auf „Hinzufügen“."], close: "Schließen" },
    es: { install: "Instalar app", update: "Nueva versión disponible", reload: "Recargar",
          iosTitle: "SO!Crates en tu pantalla de inicio", iosSteps: ["Toca el icono de compartir abajo (cuadrado con flecha).", "Elige «Añadir a pantalla de inicio».", "Toca «Añadir»."], close: "Cerrar" },
    it: { install: "Installa app", update: "Nuova versione disponibile", reload: "Ricarica",
          iosTitle: "SO!Crates nella schermata Home", iosSteps: ["Tocca l'icona di condivisione in basso (quadrato con freccia).", "Scegli «Aggiungi alla schermata Home».", "Tocca «Aggiungi»."], close: "Chiudi" },
  };
  const lang = () => {
    const v = document.getElementById("language")?.value || "auto";
    const c = v === "auto" ? (navigator.language || "nl").slice(0, 2).toLowerCase() : v;
    return T[c] ? c : "nl";
  };
  const t = () => T[lang()];

  const standalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  // ── Installatieknop (Android/Chrome/Edge: echte prompt; iPhone/iPad: uitleg) ──
  let deferred = null;
  const buttons = () => document.querySelectorAll("[data-install]");
  function refreshButtons() {
    const show = !standalone() && (deferred || isIOS);
    buttons().forEach(b => { b.hidden = !show; b.textContent = "📲 " + t().install; });
  }
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; refreshButtons(); });
  window.addEventListener("appinstalled", () => { deferred = null; refreshButtons(); });
  document.addEventListener("click", async e => {
    if (!e.target.closest("[data-install]")) return;
    if (deferred) { deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; refreshButtons(); return; }
    if (isIOS) iosHelp();
  });
  function iosHelp() {
    const L = t();
    const ov = document.createElement("div");
    ov.className = "sup-modal";
    ov.innerHTML = `<div class="sup-modal-box"><h2>📲 ${L.iosTitle}</h2>
      <ol class="sup-privacy">${L.iosSteps.map(x => `<li>${x}</li>`).join("")}</ol>
      <div class="sup-actions"><button class="ts-btn primary ts-btn-sm">${L.close}</button></div></div>`;
    ov.querySelector("button").onclick = () => ov.remove();
    document.body.appendChild(ov);
  }
  document.getElementById("language")?.addEventListener("change", refreshButtons);
  document.getElementById("login-lang")?.addEventListener("change", () => setTimeout(refreshButtons, 0));

  // ── Service worker + melding bij nieuwe versie ──
  function updateBanner(reg) {
    if (document.getElementById("pwa-update")) return;
    const L = t();
    const bar = document.createElement("div");
    bar.id = "pwa-update"; bar.className = "pwa-update";
    bar.innerHTML = `<span>🔄 ${L.update}</span><button class="ts-btn primary ts-btn-sm">${L.reload}</button>`;
    bar.querySelector("button").onclick = () => {
      if (reg.waiting) reg.waiting.postMessage("SKIP_WAITING"); else location.reload();
    };
    document.body.appendChild(bar);
  }
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", async () => {
      try {
        const reg = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
        const hadController = !!navigator.serviceWorker.controller;
        if (reg.waiting && hadController) updateBanner(reg);
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          nw && nw.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) updateBanner(reg);
          });
        });
        let reloading = false;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (hadController && !reloading) { reloading = true; location.reload(); }
        });
        // App terug op de voorgrond → nakijken of er een nieuwe versie is
        document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
      } catch {}
    });
  }
  refreshButtons();
})();

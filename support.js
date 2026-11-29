// support.js — Live support-chat (fase 1, stap 1: status + tekstchat, nog zonder vertaling)
// Gebruikt uit index.html: TS_API, authToken, authUsername, escHtml(), activateTab()
// Wordt gestart door showApp() via window.supStart(info) en gestopt bij uitloggen via window.supStop().
(function () {
  "use strict";

  const WS_URL = TS_API.replace(/^http/, "ws") + "/support/ws";
  const MAIL   = "pergolasupport@winsol.eu";

  // ── Teksten voor de installateur (6 talen). Supportkant = Nederlands. ─────
  const L = {
    nl: { title:"Live support", sub:"Chat rechtstreeks met een Winsol-technieker.", choose:"Kies een productgroep",
          available:"Beschikbaar", busy:"Helpt iemand anders", offline:"Offline", chat:"Chat",
          none:"Momenteel is er geen support beschikbaar.", alt:"Stel je vraag hieronder aan SO!Crates, of mail ons.",
          mail:"Mail support", back:"Terug", end:"Afsluiten", endQ:"Gesprek afsluiten?", ph:"Typ je bericht…", send:"Verstuur",
          ended:"Het gesprek werd afgesloten.", away:"{n} is momenteel niet verbonden. Je bericht komt aan zodra de verbinding terug is.",
          connecting:"Verbinden met support…", notAvail:"Deze medewerker is niet meer beschikbaar.", with:"Chat met {n}" },
    fr: { title:"Support en direct", sub:"Chattez directement avec un technicien Winsol.", choose:"Choisissez un groupe de produits",
          available:"Disponible", busy:"Aide quelqu'un d'autre", offline:"Hors ligne", chat:"Chat",
          none:"Aucun support n'est disponible pour le moment.", alt:"Posez votre question à SO!Crates ci-dessous, ou envoyez-nous un e-mail.",
          mail:"E-mail au support", back:"Retour", end:"Terminer", endQ:"Terminer la conversation ?", ph:"Tapez votre message…", send:"Envoyer",
          ended:"La conversation est terminée.", away:"{n} n'est pas connecté pour le moment. Votre message arrivera dès le retour de la connexion.",
          connecting:"Connexion au support…", notAvail:"Ce collaborateur n'est plus disponible.", with:"Chat avec {n}" },
    en: { title:"Live support", sub:"Chat directly with a Winsol technician.", choose:"Choose a product group",
          available:"Available", busy:"Helping someone else", offline:"Offline", chat:"Chat",
          none:"No support is available at the moment.", alt:"Ask SO!Crates your question below, or send us an e-mail.",
          mail:"E-mail support", back:"Back", end:"End chat", endQ:"End the conversation?", ph:"Type your message…", send:"Send",
          ended:"The conversation has ended.", away:"{n} is not connected at the moment. Your message will arrive as soon as the connection is back.",
          connecting:"Connecting to support…", notAvail:"This colleague is no longer available.", with:"Chat with {n}" },
    de: { title:"Live-Support", sub:"Chatten Sie direkt mit einem Winsol-Techniker.", choose:"Wählen Sie eine Produktgruppe",
          available:"Verfügbar", busy:"Hilft gerade jemand anderem", offline:"Offline", chat:"Chat",
          none:"Derzeit ist kein Support verfügbar.", alt:"Stellen Sie Ihre Frage unten an SO!Crates oder schreiben Sie uns eine E-Mail.",
          mail:"E-Mail an Support", back:"Zurück", end:"Beenden", endQ:"Gespräch beenden?", ph:"Nachricht eingeben…", send:"Senden",
          ended:"Das Gespräch wurde beendet.", away:"{n} ist derzeit nicht verbunden. Ihre Nachricht kommt an, sobald die Verbindung wieder steht.",
          connecting:"Verbindung zum Support…", notAvail:"Dieser Mitarbeiter ist nicht mehr verfügbar.", with:"Chat mit {n}" },
    es: { title:"Soporte en directo", sub:"Chatea directamente con un técnico de Winsol.", choose:"Elige un grupo de productos",
          available:"Disponible", busy:"Atendiendo a otra persona", offline:"Desconectado", chat:"Chat",
          none:"En este momento no hay soporte disponible.", alt:"Haz tu pregunta a SO!Crates abajo, o envíanos un correo.",
          mail:"Correo a soporte", back:"Volver", end:"Finalizar", endQ:"¿Finalizar la conversación?", ph:"Escribe tu mensaje…", send:"Enviar",
          ended:"La conversación ha finalizado.", away:"{n} no está conectado en este momento. Tu mensaje llegará en cuanto vuelva la conexión.",
          connecting:"Conectando con soporte…", notAvail:"Este técnico ya no está disponible.", with:"Chat con {n}" },
    it: { title:"Supporto dal vivo", sub:"Chatta direttamente con un tecnico Winsol.", choose:"Scegli un gruppo di prodotti",
          available:"Disponibile", busy:"Sta aiutando un'altra persona", offline:"Offline", chat:"Chat",
          none:"Al momento non è disponibile alcun supporto.", alt:"Fai la tua domanda a SO!Crates qui sotto, oppure inviaci un'e-mail.",
          mail:"E-mail al supporto", back:"Indietro", end:"Termina", endQ:"Terminare la conversazione?", ph:"Scrivi il tuo messaggio…", send:"Invia",
          ended:"La conversazione è terminata.", away:"{n} non è collegato al momento. Il tuo messaggio arriverà appena la connessione torna.",
          connecting:"Connessione al supporto…", notAvail:"Questo tecnico non è più disponibile.", with:"Chat con {n}" },
  };
  function langCode() {
    const v = document.getElementById("language")?.value || "auto";
    const c = v === "auto" ? (navigator.language || "nl").slice(0, 2).toLowerCase() : v;
    return L[c] ? c : "nl";
  }
  const t = () => L[langCode()];
  const fmt = (s, n) => s.replace("{n}", n);
  const esc = s => escHtml(String(s ?? ""));

  // ── Toestand ───────────────────────────────────────────────────────────────
  let ws = null, stopped = true, backoff = 1000, reconnectTimer = null, pingTimer = null;
  let info = {}, me = null, presence = { groups: [], supports: [] }, conv = null;
  let selGroup = null, lastNotice = "", lastError = "";
  const rendered = { chat: null, desk: null };   // conv-id die momenteel in elk paneel staat

  // ── Verbinding ─────────────────────────────────────────────────────────────
  function connect() {
    if (stopped || !authToken) return;
    let sock;
    try { sock = new WebSocket(`${WS_URL}?token=${encodeURIComponent(authToken)}`); } catch { return schedule(); }
    ws = sock;
    sock.onopen = () => {
      if (ws !== sock) return;
      backoff = 1000;
      clearInterval(pingTimer);
      pingTimer = setInterval(() => { try { sock.send("ping"); } catch {} }, 25000);
      render();
    };
    sock.onmessage = e => {
      if (ws !== sock || e.data === "pong") return;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      handle(m);
    };
    // Alleen de huidige verbinding mag opnieuw verbinden (oude, bewust gesloten sockets niet)
    sock.onclose = () => { if (ws !== sock) return; clearInterval(pingTimer); ws = null; render(); schedule(); };
    sock.onerror = () => { try { sock.close(); } catch {} };
  }
  function schedule() {
    if (stopped) return;
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connect, backoff);
    backoff = Math.min(backoff * 2, 30000);
  }
  const connected = () => ws && ws.readyState === 1;
  function send(obj) { if (connected()) ws.send(JSON.stringify(obj)); }

  function handle(m) {
    if (m.type === "hello")    { me = m.me; renderDesk(); return; }
    if (m.type === "presence") { presence = m; render(); return; }
    if (m.type === "conv")     { conv = m.conv; lastNotice = ""; lastError = ""; render(); if (isSupportSide()) badge(true); return; }
    if (m.type === "msg") {
      if (conv && conv.id === m.convId && !conv.messages.some(x => x.id === m.message.id)) {
        conv.messages.push(m.message);
        appendMsg(m.message);
        if (m.message.sender !== authUsername && isSupportSide()) badge(true);
      }
      return;
    }
    if (m.type === "closed") {
      if (conv && conv.id === m.convId) {
        const wasInstaller = conv.installer.username === authUsername;
        conv = null; selGroup = null;
        lastNotice = wasInstaller ? t().ended : "";
      }
      render(); return;
    }
    if (m.type === "error") {
      lastError = m.message === "not_available" ? t().notAvail : (m.message || "");
      render();
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  const isSupportSide = () => !!(conv && conv.support.username === authUsername);
  const statusOf = username => (presence.supports.find(s => s.username === username) || {}).status || "offline";
  const groupName = code => (presence.groups.find(g => g.code === code) || {}).naam || code;
  const timeStr = ts => new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  function mailHref(code) {
    const who = (info.naam || authUsername || "") + (info.firma ? ` (${info.firma})` : "");
    const subj = `SO!Crates support${code ? " – " + groupName(code) : ""} – ${who}`;
    return `mailto:${MAIL}?subject=${encodeURIComponent(subj)}`;
  }
  function badge(on) {
    const btn = document.getElementById("tab-btn-support");
    if (!btn) return;
    const active = document.getElementById("tab-support")?.classList.contains("active");
    let b = btn.querySelector(".sup-badge");
    if (on && !active) { if (!b) { b = document.createElement("span"); b.className = "sup-badge"; btn.appendChild(b); } }
    else if (b) b.remove();
  }

  // ── Weergave ───────────────────────────────────────────────────────────────
  function render() { renderChat(); renderDesk(); }

  // Installateurskant (Chat-tab)
  function renderChat() {
    const el = document.getElementById("sup-panel");
    const tab = document.getElementById("tab-chat");
    if (!el || stopped) return;
    const T = t();
    const mine = conv && conv.installer.username === authUsername ? conv : null;
    tab.classList.toggle("sup-live", !!mine);

    if (mine) {
      const partner = mine.support.naam || mine.support.username;
      const away = statusOf(mine.support.username) === "offline" ? `<div class="sup-banner">${esc(fmt(T.away, partner))}</div>` : "";
      if (rendered.chat !== mine.id) {
        el.innerHTML = convHtml("chat", `<span class="sup-dot ${statusOf(mine.support.username)}"></span> ${esc(fmt(T.with, partner))}`
          + (mine.group ? `<small>${esc(groupName(mine.group))}</small>` : ""), T.end, T.ph, T.send);
        wireConv(el, "chat", T.endQ);
        mine.messages.forEach(appendMsg);
        rendered.chat = mine.id;
      }
      el.querySelector(".sup-away").innerHTML = away;
      const dot = el.querySelector(".sup-who .sup-dot"); if (dot) dot.className = `sup-dot ${statusOf(mine.support.username)}`;
      return;
    }
    rendered.chat = null;

    if (!connected()) {
      el.innerHTML = `<div class="sup-card"><div class="sup-note">${esc(T.connecting)}</div></div>`;
      return;
    }
    const notice = lastNotice ? `<div class="sup-banner">${esc(lastNotice)}</div>` : "";
    const err = `<div class="sup-error">${esc(lastError)}</div>`;
    const others = presence.supports.filter(s => s.username !== authUsername);

    if (!selGroup) {
      const btns = presence.groups.map(g => {
        const st = others.filter(s => s.groups.includes(g.code)).map(s => s.status);
        const dot = st.includes("available") ? "available" : st.includes("busy") ? "busy" : "";
        return `<button class="ts-btn" data-grp="${esc(g.code)}"><span class="sup-dot ${dot}"></span>${esc(g.naam)}</button>`;
      }).join("");
      el.innerHTML = `<div class="sup-card">${notice}<h2>💬 ${esc(T.title)}</h2><p class="sup-sub">${esc(T.sub)} ${esc(T.choose)}:</p>
        <div class="sup-groups">${btns || `<span class="sup-note">${esc(T.none)}</span>`}</div>${err}</div>`;
      el.querySelectorAll("[data-grp]").forEach(b => b.addEventListener("click", () => { selGroup = b.dataset.grp; lastError = ""; lastNotice = ""; renderChat(); }));
      return;
    }

    const list = others.filter(s => s.groups.includes(selGroup));
    const rows = list.map(s => `<div class="sup-row"><span class="sup-dot ${s.status}"></span><span class="sup-name">${esc(s.naam)}</span>
        <span class="sup-state">${esc(T[s.status])}</span>
        ${s.status === "available" ? `<button class="ts-btn primary ts-btn-sm" data-start="${esc(s.username)}">${esc(T.chat)}</button>` : ""}</div>`).join("");
    const anyAvail = list.some(s => s.status === "available");
    el.innerHTML = `<div class="sup-card"><h2>💬 ${esc(T.title)} · ${esc(groupName(selGroup))}</h2>
      ${rows || ""}
      ${anyAvail ? "" : `<p class="sup-sub" style="margin-top:8px">${esc(list.length ? T.alt : T.none + " " + T.alt)}</p>`}
      <div class="sup-actions">
        <button class="ts-btn secondary ts-btn-sm" data-back>← ${esc(T.back)}</button>
        <a class="ts-btn secondary ts-btn-sm" href="${mailHref(selGroup)}">✉️ ${esc(T.mail)}</a>
      </div>${err}</div>`;
    el.querySelector("[data-back]").addEventListener("click", () => { selGroup = null; lastError = ""; renderChat(); });
    el.querySelectorAll("[data-start]").forEach(b => b.addEventListener("click", () => {
      lastError = ""; send({ type: "start", support: b.dataset.start, group: selGroup });
    }));
  }

  // Supportkant (Support-tab, Nederlands)
  function renderDesk() {
    const el = document.getElementById("sup-desk");
    if (!el || stopped || !info.support) return;
    const mine = conv && conv.support.username === authUsername ? conv : null;
    const manual = me?.status || "offline";

    if (mine) {
      if (rendered.desk !== mine.id) {
        const i = mine.installer;
        const who = `${esc(i.naam || i.username)}${i.firma ? " – " + esc(i.firma) : ""}
          <small>${[i.username, i.gsm, i.email].filter(Boolean).map(esc).join(" · ")}${mine.group ? " · " + esc(groupName(mine.group)) : ""}</small>`;
        el.innerHTML = convHtml("desk", `<span class="sup-dot available"></span> ${who}`, "Afsluiten", "Typ je antwoord…", "Verstuur");
        wireConv(el, "desk", "Gesprek afsluiten?");
        mine.messages.forEach(appendMsg);
        rendered.desk = mine.id;
      }
      return;
    }
    rendered.desk = null;

    const toggle = `<div class="sup-status-toggle">
        <button class="ts-btn ${manual === "available" ? "on-available" : ""}" data-st="available"><span class="sup-dot available"></span>Beschikbaar</button>
        <button class="ts-btn ${manual !== "available" ? "on-offline" : ""}" data-st="offline"><span class="sup-dot"></span>Offline</button>
      </div>`;
    const myGroups = (info.groups || []).map(groupName).join(", ");
    el.innerHTML = `<div class="sup-card"><h2>🎧 Support</h2>
      <p class="sup-sub">${connected() ? "Verbonden" : "Niet verbonden — opnieuw verbinden…"} · Groepen: ${esc(myGroups || "—")}</p>
      ${toggle}
      <p class="sup-note" style="margin-top:14px">${manual === "available"
        ? "Je bent beschikbaar. Een nieuw gesprek verschijnt hier automatisch. Laat dit tabblad openstaan."
        : "Je bent offline. Installateurs zien je niet als beschikbaar."}</p>
      <p class="sup-note">Sluit je de app, dan sta je automatisch offline.</p></div>`;
    el.querySelectorAll("[data-st]").forEach(b => b.addEventListener("click", () => send({ type: "status", status: b.dataset.st })));
  }

  // Gemeenschappelijk gespreksscherm
  function convHtml(side, whoHtml, endLbl, ph, sendLbl) {
    return `<div class="sup-card sup-conv" data-side="${side}">
      <div class="sup-conv-head"><div class="sup-who"><b>${whoHtml}</b></div>
        <button class="ts-btn secondary ts-btn-sm" data-end>${esc(endLbl)}</button></div>
      <div class="sup-away"></div>
      <div class="sup-msgs" aria-live="polite"></div>
      <div class="composer">
        <textarea rows="2" placeholder="${esc(ph)}" maxlength="4000"></textarea>
        <button class="primary" data-send>${esc(sendLbl)}</button>
      </div></div>`;
  }
  function wireConv(el, side, endQ) {
    const ta = el.querySelector("textarea");
    const doSend = () => {
      const text = ta.value.trim();
      if (!text || !conv) return;
      send({ type: "msg", convId: conv.id, text });
      ta.value = ""; ta.focus();
    };
    el.querySelector("[data-send]").addEventListener("click", doSend);
    ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); doSend(); } });
    el.querySelector("[data-end]").addEventListener("click", () => { if (conv && confirm(endQ)) send({ type: "close", convId: conv.id }); });
  }
  function appendMsg(msg) {
    if (!conv) return;
    const side = conv.support.username === authUsername ? "desk" : "chat";
    const box = document.querySelector(`.sup-conv[data-side="${side}"] .sup-msgs`);
    if (!box) return;
    const wrap = document.createElement("div");
    wrap.className = `msg ${msg.sender === authUsername ? "user" : "assistant"}`;
    wrap.innerHTML = `<div class="bubble">${esc(msg.text).replace(/\n/g, "<br>")}<div class="sup-time">${timeStr(msg.ts)}</div></div>`;
    box.appendChild(wrap);
    box.scrollTop = box.scrollHeight;
  }

  // ── Start / stop (aangeroepen vanuit index.html) ───────────────────────────
  window.supStart = function (profile) {
    info = profile || {};
    stopped = false; backoff = 1000;
    me = null; conv = null; selGroup = null; lastNotice = ""; lastError = "";
    rendered.chat = rendered.desk = null;
    const old = ws; ws = null;
    if (old) { try { old.close(); } catch {} }
    clearTimeout(reconnectTimer);
    render();
    connect();
  };
  window.supStop = function () {
    stopped = true;
    clearTimeout(reconnectTimer); clearInterval(pingTimer);
    const old = ws; ws = null;
    if (old) { try { old.close(); } catch {} }
    conv = null; me = null; info = {};
    const p = document.getElementById("sup-panel"); if (p) p.innerHTML = "";
    const d = document.getElementById("sup-desk");  if (d) d.innerHTML = "";
    document.getElementById("tab-chat")?.classList.remove("sup-live");
    badge(false);
  };

  // Taalwissel → installateurskant opnieuw tekenen (lopend gesprek blijft staan)
  document.getElementById("language")?.addEventListener("change", () => { rendered.chat = null; renderChat(); });
  // Support-tab openen → badge weg
  document.getElementById("tab-btn-support")?.addEventListener("click", () => badge(false));
})();

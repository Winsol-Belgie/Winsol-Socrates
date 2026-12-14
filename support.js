// support.js — Live support-chat (fase 1, stap 1 + 2: status, tekstchat, vertaling, foto's)
// Gebruikt uit index.html: TS_API, authToken, authUsername, escHtml(), activateTab()
// Wordt gestart door showApp() via window.supStart(info) en gestopt bij uitloggen via window.supStop().
(function () {
  "use strict";

  const WS_URL = TS_API.replace(/^http/, "ws") + "/support/ws";
  const MAIL   = "pergolasupport@winsol.eu";

  // ── Teksten voor de installateur (6 talen). Supportkant = Nederlands. ─────
  const L = {
    nl: { down:"Live support is tijdelijk niet beschikbaar. Stel je vraag aan SO!Crates of mail ons.", myTitle:"Mijn gesprekken", mySub:"Je laatste {max} afgesloten gesprekken van de afgelopen {days} dagen.", myNone:"Nog geen afgesloten gesprekken.", msgsN:"ber.", closedByOther:"{n} heeft het gesprek afgesloten.", closedByMe:"Je hebt het gesprek afgesloten.", newChat:"Nieuw gesprek", pdf:"Bewaar als PDF / afdrukken", convWith:"Gesprek met {n}", you:"Jij", printTitle:"Supportgesprek Winsol", printHint:"Tip: kies „Opslaan als PDF” als printer.", readonly:"Afgesloten gesprek — enkel lezen.",
          pTitle:"Voor je start: privacy", pAccept:"Akkoord, start de chat", pCancel:"Annuleren",
          pBody:["Je gesprek en je foto's worden bewaard om je te helpen en onze service te verbeteren: tekst 24 maanden en foto's 12 maanden na het afsluiten van het gesprek. Daarna worden ze automatisch gewist.", "Berichten worden automatisch vertaald via een AI-dienst (OpenAI). Spraak wordt omgezet naar tekst; de opname zelf wordt niet bewaard.", "Alles wordt versleuteld verstuurd en versleuteld opgeslagen in de EU. Dit is geen end-to-end-versleuteling: supportmedewerkers van Winsol en hun teamleiding kunnen je gesprekken lezen.", "Fotografeer bij voorkeur geen personen, nummerplaten of huisnummers.", "Vragen over je gegevens? Mail naar pergolasupport@winsol.eu."],
          drop:"Laat los om te versturen", tipDrop:"Tip: sleep een afbeelding in het gesprek of plak een schermafdruk (Ctrl+V).",
          mic:"Inspreken", micStop:"Stop opname", micBusy:"Spraak omzetten…", micErr:"Spraak omzetten mislukt.",
          modeAi:"SO!Crates", modeAiSub:"AI-assistent, altijd beschikbaar", modeLive:"Live support", liveAvail:"{n} beschikbaar", liveBusy:"Momenteel bezet", liveOff:"Offline — stuur een mail", start:"Start chat met {n}",
          camera:"Foto nemen", gallery:"Foto kiezen", shoot:"Neem foto", switchCam:"Andere camera", cancel:"Annuleren", camErr:"Camera niet beschikbaar.",
          orig:"Toon origineel", trans:"Toon vertaling", photo:"Foto", sending:"Foto verzenden…", photoErr:"Foto verzenden mislukt.",
          title:"Live support", sub:"Chat rechtstreeks met een Winsol-technieker.", choose:"Kies een productgroep",
          available:"Beschikbaar", busy:"Helpt iemand anders", offline:"Offline", chat:"Chat",
          none:"Momenteel is er geen support beschikbaar.", alt:"Stel je vraag hieronder aan SO!Crates, of mail ons.",
          mail:"Mail support", back:"Terug", end:"Afsluiten", endQ:"Gesprek afsluiten?", ph:"Typ je bericht…", send:"Verstuur",
          ended:"Het gesprek werd afgesloten.", away:"{n} is momenteel niet verbonden. Je bericht komt aan zodra de verbinding terug is.",
          connecting:"Verbinden met support…", notAvail:"Deze medewerker is niet meer beschikbaar.", with:"Chat met {n}" },
    fr: { down:"Le support en direct est temporairement indisponible. Posez votre question à SO!Crates ou envoyez-nous un e-mail.", myTitle:"Mes conversations", mySub:"Vos {max} dernières conversations clôturées des {days} derniers jours.", myNone:"Pas encore de conversations clôturées.", msgsN:"msg.", closedByOther:"{n} a clôturé la conversation.", closedByMe:"Vous avez clôturé la conversation.", newChat:"Nouvelle conversation", pdf:"Enregistrer en PDF / imprimer", convWith:"Conversation avec {n}", you:"Vous", printTitle:"Conversation support Winsol", printHint:"Astuce : choisissez « Enregistrer au format PDF » comme imprimante.", readonly:"Conversation clôturée — lecture seule.",
          pTitle:"Avant de commencer : confidentialité", pAccept:"J'accepte, démarrer le chat", pCancel:"Annuler",
          pBody:["Votre conversation et vos photos sont conservées pour vous aider et améliorer notre service : le texte 24 mois et les photos 12 mois après la clôture de la conversation. Elles sont ensuite supprimées automatiquement.", "Les messages sont traduits automatiquement par un service d'IA (OpenAI). La voix est convertie en texte ; l'enregistrement lui-même n'est pas conservé.", "Tout est transmis et stocké de manière chiffrée dans l'UE. Il ne s'agit pas d'un chiffrement de bout en bout : les collaborateurs du support Winsol et leur responsable peuvent lire vos conversations.", "Évitez de photographier des personnes, des plaques d'immatriculation ou des numéros de maison.", "Des questions sur vos données ? Écrivez à pergolasupport@winsol.eu."],
          drop:"Relâchez pour envoyer", tipDrop:"Astuce : glissez une image dans la conversation ou collez une capture d'écran (Ctrl+V).",
          mic:"Dicter", micStop:"Arrêter l'enregistrement", micBusy:"Conversion de la voix…", micErr:"Échec de la reconnaissance vocale.",
          modeAi:"SO!Crates", modeAiSub:"Assistant IA, toujours disponible", modeLive:"Support en direct", liveAvail:"{n} disponible", liveBusy:"Occupé pour le moment", liveOff:"Hors ligne — envoyez un e-mail", start:"Démarrer le chat avec {n}",
          camera:"Prendre une photo", gallery:"Choisir une photo", shoot:"Prendre", switchCam:"Autre caméra", cancel:"Annuler", camErr:"Caméra indisponible.",
          orig:"Voir l'original", trans:"Voir la traduction", photo:"Photo", sending:"Envoi de la photo…", photoErr:"Échec de l'envoi de la photo.",
          title:"Support en direct", sub:"Chattez directement avec un technicien Winsol.", choose:"Choisissez un groupe de produits",
          available:"Disponible", busy:"Aide quelqu'un d'autre", offline:"Hors ligne", chat:"Chat",
          none:"Aucun support n'est disponible pour le moment.", alt:"Posez votre question à SO!Crates ci-dessous, ou envoyez-nous un e-mail.",
          mail:"E-mail au support", back:"Retour", end:"Terminer", endQ:"Terminer la conversation ?", ph:"Tapez votre message…", send:"Envoyer",
          ended:"La conversation est terminée.", away:"{n} n'est pas connecté pour le moment. Votre message arrivera dès le retour de la connexion.",
          connecting:"Connexion au support…", notAvail:"Ce collaborateur n'est plus disponible.", with:"Chat avec {n}" },
    en: { down:"Live support is temporarily unavailable. Ask SO!Crates or send us an e-mail.", myTitle:"My conversations", mySub:"Your last {max} closed conversations from the past {days} days.", myNone:"No closed conversations yet.", msgsN:"msg.", closedByOther:"{n} closed the conversation.", closedByMe:"You closed the conversation.", newChat:"New conversation", pdf:"Save as PDF / print", convWith:"Conversation with {n}", you:"You", printTitle:"Winsol support conversation", printHint:"Tip: choose “Save as PDF” as the printer.", readonly:"Closed conversation — read only.",
          pTitle:"Before you start: privacy", pAccept:"I agree, start the chat", pCancel:"Cancel",
          pBody:["Your conversation and photos are kept to help you and improve our service: text for 24 months and photos for 12 months after the conversation is closed. After that they are deleted automatically.", "Messages are translated automatically by an AI service (OpenAI). Speech is converted to text; the recording itself is not kept.", "Everything is sent and stored encrypted in the EU. This is not end-to-end encryption: Winsol support staff and their team lead can read your conversations.", "Please avoid photographing people, licence plates or house numbers.", "Questions about your data? E-mail pergolasupport@winsol.eu."],
          drop:"Drop to send", tipDrop:"Tip: drag an image into the chat or paste a screenshot (Ctrl+V).",
          mic:"Dictate", micStop:"Stop recording", micBusy:"Converting speech…", micErr:"Speech recognition failed.",
          modeAi:"SO!Crates", modeAiSub:"AI assistant, always available", modeLive:"Live support", liveAvail:"{n} available", liveBusy:"Currently busy", liveOff:"Offline — send an e-mail", start:"Start chat with {n}",
          camera:"Take photo", gallery:"Choose photo", shoot:"Capture", switchCam:"Switch camera", cancel:"Cancel", camErr:"Camera not available.",
          orig:"Show original", trans:"Show translation", photo:"Photo", sending:"Sending photo…", photoErr:"Sending the photo failed.",
          title:"Live support", sub:"Chat directly with a Winsol technician.", choose:"Choose a product group",
          available:"Available", busy:"Helping someone else", offline:"Offline", chat:"Chat",
          none:"No support is available at the moment.", alt:"Ask SO!Crates your question below, or send us an e-mail.",
          mail:"E-mail support", back:"Back", end:"End chat", endQ:"End the conversation?", ph:"Type your message…", send:"Send",
          ended:"The conversation has ended.", away:"{n} is not connected at the moment. Your message will arrive as soon as the connection is back.",
          connecting:"Connecting to support…", notAvail:"This colleague is no longer available.", with:"Chat with {n}" },
    de: { down:"Der Live-Support ist vorübergehend nicht verfügbar. Fragen Sie SO!Crates oder schreiben Sie uns eine E-Mail.", myTitle:"Meine Gespräche", mySub:"Ihre letzten {max} abgeschlossenen Gespräche der letzten {days} Tage.", myNone:"Noch keine abgeschlossenen Gespräche.", msgsN:"Nachr.", closedByOther:"{n} hat das Gespräch beendet.", closedByMe:"Sie haben das Gespräch beendet.", newChat:"Neues Gespräch", pdf:"Als PDF speichern / drucken", convWith:"Gespräch mit {n}", you:"Sie", printTitle:"Winsol-Supportgespräch", printHint:"Tipp: Wählen Sie „Als PDF speichern“ als Drucker.", readonly:"Beendetes Gespräch — nur lesen.",
          pTitle:"Bevor Sie beginnen: Datenschutz", pAccept:"Einverstanden, Chat starten", pCancel:"Abbrechen",
          pBody:["Ihr Gespräch und Ihre Fotos werden gespeichert, um Ihnen zu helfen und unseren Service zu verbessern: Text 24 Monate und Fotos 12 Monate nach Abschluss des Gesprächs. Danach werden sie automatisch gelöscht.", "Nachrichten werden automatisch von einem KI-Dienst (OpenAI) übersetzt. Sprache wird in Text umgewandelt; die Aufnahme selbst wird nicht gespeichert.", "Alles wird verschlüsselt übertragen und verschlüsselt in der EU gespeichert. Es handelt sich nicht um eine Ende-zu-Ende-Verschlüsselung: Supportmitarbeiter von Winsol und ihre Teamleitung können Ihre Gespräche lesen.", "Fotografieren Sie möglichst keine Personen, Kennzeichen oder Hausnummern.", "Fragen zu Ihren Daten? Schreiben Sie an pergolasupport@winsol.eu."],
          drop:"Zum Senden loslassen", tipDrop:"Tipp: Ziehen Sie ein Bild in den Chat oder fügen Sie einen Screenshot ein (Strg+V).",
          mic:"Diktieren", micStop:"Aufnahme stoppen", micBusy:"Sprache wird umgewandelt…", micErr:"Spracherkennung fehlgeschlagen.",
          modeAi:"SO!Crates", modeAiSub:"KI-Assistent, immer verfügbar", modeLive:"Live-Support", liveAvail:"{n} verfügbar", liveBusy:"Derzeit besetzt", liveOff:"Offline — schreiben Sie eine E-Mail", start:"Chat mit {n} starten",
          camera:"Foto aufnehmen", gallery:"Foto auswählen", shoot:"Aufnehmen", switchCam:"Andere Kamera", cancel:"Abbrechen", camErr:"Kamera nicht verfügbar.",
          orig:"Original anzeigen", trans:"Übersetzung anzeigen", photo:"Foto", sending:"Foto wird gesendet…", photoErr:"Senden des Fotos fehlgeschlagen.",
          title:"Live-Support", sub:"Chatten Sie direkt mit einem Winsol-Techniker.", choose:"Wählen Sie eine Produktgruppe",
          available:"Verfügbar", busy:"Hilft gerade jemand anderem", offline:"Offline", chat:"Chat",
          none:"Derzeit ist kein Support verfügbar.", alt:"Stellen Sie Ihre Frage unten an SO!Crates oder schreiben Sie uns eine E-Mail.",
          mail:"E-Mail an Support", back:"Zurück", end:"Beenden", endQ:"Gespräch beenden?", ph:"Nachricht eingeben…", send:"Senden",
          ended:"Das Gespräch wurde beendet.", away:"{n} ist derzeit nicht verbunden. Ihre Nachricht kommt an, sobald die Verbindung wieder steht.",
          connecting:"Verbindung zum Support…", notAvail:"Dieser Mitarbeiter ist nicht mehr verfügbar.", with:"Chat mit {n}" },
    es: { down:"El soporte en directo no está disponible temporalmente. Pregunte a SO!Crates o envíenos un correo.", myTitle:"Mis conversaciones", mySub:"Sus últimas {max} conversaciones cerradas de los últimos {days} días.", myNone:"Aún no hay conversaciones cerradas.", msgsN:"mens.", closedByOther:"{n} ha cerrado la conversación.", closedByMe:"Ha cerrado la conversación.", newChat:"Nueva conversación", pdf:"Guardar como PDF / imprimir", convWith:"Conversación con {n}", you:"Usted", printTitle:"Conversación de soporte Winsol", printHint:"Consejo: elija «Guardar como PDF» como impresora.", readonly:"Conversación cerrada — solo lectura.",
          pTitle:"Antes de empezar: privacidad", pAccept:"Acepto, iniciar el chat", pCancel:"Cancelar",
          pBody:["Su conversación y sus fotos se conservan para ayudarle y mejorar nuestro servicio: el texto 24 meses y las fotos 12 meses después de cerrar la conversación. Después se eliminan automáticamente.", "Los mensajes se traducen automáticamente mediante un servicio de IA (OpenAI). La voz se convierte en texto; la grabación en sí no se conserva.", "Todo se envía y se almacena cifrado en la UE. No se trata de un cifrado de extremo a extremo: el personal de soporte de Winsol y su responsable pueden leer sus conversaciones.", "Evite fotografiar personas, matrículas o números de casa.", "¿Preguntas sobre sus datos? Escriba a pergolasupport@winsol.eu."],
          drop:"Suelte para enviar", tipDrop:"Consejo: arrastre una imagen al chat o pegue una captura de pantalla (Ctrl+V).",
          mic:"Dictar", micStop:"Detener grabación", micBusy:"Convirtiendo voz…", micErr:"Error en el reconocimiento de voz.",
          modeAi:"SO!Crates", modeAiSub:"Asistente IA, siempre disponible", modeLive:"Soporte en directo", liveAvail:"{n} disponible", liveBusy:"Ocupado en este momento", liveOff:"Desconectado — envíe un correo", start:"Iniciar chat con {n}",
          camera:"Hacer foto", gallery:"Elegir foto", shoot:"Capturar", switchCam:"Cambiar cámara", cancel:"Cancelar", camErr:"Cámara no disponible.",
          orig:"Ver original", trans:"Ver traducción", photo:"Foto", sending:"Enviando foto…", photoErr:"No se pudo enviar la foto.",
          title:"Soporte en directo", sub:"Chatea directamente con un técnico de Winsol.", choose:"Elige un grupo de productos",
          available:"Disponible", busy:"Atendiendo a otra persona", offline:"Desconectado", chat:"Chat",
          none:"En este momento no hay soporte disponible.", alt:"Haz tu pregunta a SO!Crates abajo, o envíanos un correo.",
          mail:"Correo a soporte", back:"Volver", end:"Finalizar", endQ:"¿Finalizar la conversación?", ph:"Escribe tu mensaje…", send:"Enviar",
          ended:"La conversación ha finalizado.", away:"{n} no está conectado en este momento. Tu mensaje llegará en cuanto vuelva la conexión.",
          connecting:"Conectando con soporte…", notAvail:"Este técnico ya no está disponible.", with:"Chat con {n}" },
    it: { down:"Il supporto dal vivo non è temporaneamente disponibile. Chiedi a SO!Crates o inviaci un'e-mail.", myTitle:"Le mie conversazioni", mySub:"Le tue ultime {max} conversazioni chiuse degli ultimi {days} giorni.", myNone:"Nessuna conversazione chiusa.", msgsN:"mess.", closedByOther:"{n} ha chiuso la conversazione.", closedByMe:"Hai chiuso la conversazione.", newChat:"Nuova conversazione", pdf:"Salva come PDF / stampa", convWith:"Conversazione con {n}", you:"Tu", printTitle:"Conversazione di supporto Winsol", printHint:"Suggerimento: scegli «Salva come PDF» come stampante.", readonly:"Conversazione chiusa — sola lettura.",
          pTitle:"Prima di iniziare: privacy", pAccept:"Accetto, avvia la chat", pCancel:"Annulla",
          pBody:["La conversazione e le foto vengono conservate per aiutarti e migliorare il nostro servizio: il testo per 24 mesi e le foto per 12 mesi dopo la chiusura della conversazione. Poi vengono eliminate automaticamente.", "I messaggi vengono tradotti automaticamente da un servizio di IA (OpenAI). La voce viene convertita in testo; la registrazione non viene conservata.", "Tutto viene trasmesso e archiviato in forma crittografata nell'UE. Non si tratta di crittografia end-to-end: il personale di supporto Winsol e il loro responsabile possono leggere le tue conversazioni.", "Evita di fotografare persone, targhe o numeri civici.", "Domande sui tuoi dati? Scrivi a pergolasupport@winsol.eu."],
          drop:"Rilascia per inviare", tipDrop:"Suggerimento: trascina un'immagine nella chat o incolla uno screenshot (Ctrl+V).",
          mic:"Detta", micStop:"Ferma registrazione", micBusy:"Conversione della voce…", micErr:"Riconoscimento vocale non riuscito.",
          modeAi:"SO!Crates", modeAiSub:"Assistente IA, sempre disponibile", modeLive:"Supporto dal vivo", liveAvail:"{n} disponibile", liveBusy:"Al momento occupato", liveOff:"Offline — invia un'e-mail", start:"Avvia chat con {n}",
          camera:"Scatta foto", gallery:"Scegli foto", shoot:"Scatta", switchCam:"Cambia fotocamera", cancel:"Annulla", camErr:"Fotocamera non disponibile.",
          orig:"Mostra originale", trans:"Mostra traduzione", photo:"Foto", sending:"Invio foto…", photoErr:"Invio della foto non riuscito.",
          title:"Supporto dal vivo", sub:"Chatta direttamente con un tecnico Winsol.", choose:"Scegli un gruppo di prodotti",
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
  let downSince = null;                            // sinds wanneer de verbinding met de hub niet lukt
  let info = {}, me = null, presence = { groups: [], supports: [] }, conv = null;
  let selGroup = null, lastNotice = "", lastError = "";
  const rendered = { chat: null, desk: null };   // conv-id die momenteel in elk paneel staat
  let ackedUpTo = 0;
  let chatMode = "ai";
  let lastClosedForNote = null;
  let roConv = null, roFrom = null;               // afgesloten gesprek (enkel lezen) bij de installateur; roFrom: "closed" | "history"
  let myHist = null;                              // "Mijn gesprekken"
  let myOpen = false;                             // kaart "Mijn gesprekken" open/dicht (standaard dicht)                   // {id, naam} na afsluiten door installateur
  let histItems = null, histQuery = "", histOpen = null, histFocusNote = false, histMsg = "";
  let ovLive = null, ovStats = null, ovPeriod = "month", ovFrom = "", ovTo = "", ovOpenSup = null, ovTimer = null;
  const missedSent = {};                          // groep → tijdstip (gemiste vraag max. 1x per 10 min melden)                            // "ai" = SO!Crates, "live" = live support                              // hoogste id van de ander dat we al bevestigd hebben

  // Vinkjes (WhatsApp-stijl) voor eigen berichten
  const TICK1 = '<svg viewBox="0 0 16 11" width="16" height="11"><path d="M11.1.6 4.6 7.9 1.9 5.3.8 6.4l3.9 3.8L12.2 1.7z" fill="currentColor"/></svg>';
  const TICK2 = '<svg viewBox="0 0 20 11" width="20" height="11"><path d="M11.1.6 4.6 7.9 1.9 5.3.8 6.4l3.9 3.8L12.2 1.7zM15.1.6 8.6 7.9l-.9-.9-1.1 1.2 2.1 2 7.5-8.5z" fill="currentColor"/></svg>';
  function ticks(msg) {
    if (msg._local)    return `<span class="sup-ticks" title="Verstuurd">${TICK1}</span>`;
    if (msg.delivered) return `<span class="sup-ticks read" title="Gelezen">${TICK2}</span>`;
    return `<span class="sup-ticks" title="${msg.pending ? "In vertaling" : "Ontvangen"}">${TICK2}</span>`;
  }
  const newCid = () => "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // Iconen
  const ICON_TRASH = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9zm4 2v8h2v-8h-2zm4 0v8h2v-8h-2z" fill="currentColor"/></svg>';
  const ICON_MIC = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z" fill="currentColor"/></svg>';
  const ICON_STOP = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';
  const ICON_HEADSET = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 3a8 8 0 0 0-8 8v6a3 3 0 0 0 3 3h1a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1H6v-1a6 6 0 0 1 12 0v1h-2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2v.5a.5.5 0 0 1-.5.5H13a1 1 0 1 0 0 2h4.5a2.5 2.5 0 0 0 2.5-2.5V11a8 8 0 0 0-8-8z" fill="currentColor"/></svg>';
  const ICON_CAM = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 4 7.2 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.2L15 4H9zm3 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" fill="currentColor"/></svg>';
  const ICON_IMG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 2v9.6l4.3-4.3a1 1 0 0 1 1.4 0l3.3 3.3 2.3-2.3a1 1 0 0 1 1.4 0L20 15.6V6H4zm11 1.5a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5z" fill="currentColor"/></svg>';

  // ── Verbinding ─────────────────────────────────────────────────────────────
  function connect() {
    if (stopped || !authToken) return;
    let sock;
    try { sock = new WebSocket(`${WS_URL}?token=${encodeURIComponent(authToken)}&lang=${langCode()}`); } catch { return schedule(); }
    ws = sock;
    sock.onopen = () => {
      if (ws !== sock) return;
      backoff = 1000; downSince = null;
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
    sock.onclose = () => {
      if (ws !== sock) return; clearInterval(pingTimer); ws = null;
      if (!downSince) { downSince = Date.now(); setTimeout(render, 15500); }
      render(); schedule();
    };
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
    if (m.type === "hello")    {
      me = m.me; renderDesk();
      if (canArchive() && histItems === null) { renderArchive(); loadHistory(); }
      if (canStats() && !ovStats) loadStats();
      if (authRole === "admin" && !auditData) { renderAudit(); send({ type: "audit" }); }
      return;
    }
    if (m.type === "presence") { presence = m; render(); return; }
    if (m.type === "conv") {
      roConv = null; roFrom = null;
      conv = m.conv; ackedUpTo = 0; lastNotice = ""; lastError = ""; render();
      if (isSupportSide()) {
        badge(true);
        if (notifiedConv !== conv.id && !conv.messages.length) {
          const i = conv.installer;
          notifySupport("Nieuw supportgesprek", `${i.naam || i.username}${i.firma ? " – " + i.firma : ""} · ${groupName(conv.group)}`, true);
        }
        notifiedConv = conv.id;
      }
      ackVisible(); updateAppBadge(); return;
    }
    if (m.type === "msg") {
      if (conv && conv.id === m.convId) {
        const i = conv.messages.findIndex(x => x.id === m.message.id);
        const isNew = i < 0;
        if (isNew) conv.messages.push(m.message); else conv.messages[i] = m.message;
        upsertMsg(m.message);
        if (m.message.sender !== authUsername) {
          if (isNew && isSupportSide()) {
            badge(true);
            const i = conv.installer;
            notifySupport(`Bericht van ${i.naam || i.username}`, m.message.photo ? "📷 Foto" : (m.message.tr?.nl || m.message.text));
          }
          ackVisible(); updateAppBadge();
        }
      }
      return;
    }
    if (m.type === "delivered") {
      if (conv && conv.id === m.convId) {
        conv.messages.forEach(x => {
          if (x.sender === authUsername && x.id <= m.upTo && !x.delivered) { x.delivered = m.ts; upsertMsg(x); }
        });
      }
      return;
    }
    if (m.type === "closed") {
      if (conv && conv.id === m.convId) {
        const wasInstaller = conv.installer.username === authUsername;
        if (!wasInstaller && m.by !== authUsername) {
          lastClosedForNote = { id: conv.id, naam: conv.installer.naam || conv.installer.username };
        }
        if (wasInstaller) { roConv = { ...conv, status: "closed", closed: Date.now(), closedBy: m.by }; roFrom = "closed"; myHist = null; }
        conv = null; selGroup = null;
        lastNotice = "";
      }
      render(); updateAppBadge();
      if (canArchive()) loadHistory();
      return;
    }
    if (m.type === "history")     { histItems = m.items; renderArchive(); return; }
    if (m.type === "myHistory")   { myHist = m; renderChat(); return; }
    if (m.type === "myConv")      { roConv = m.conv; roFrom = "history"; rendered.ro = null; renderChat(); return; }
    if (m.type === "overview")    { ovLive = m; renderOverview(); return; }
    if (m.type === "stats")       { ovStats = m; renderOverview(); return; }
    if (m.type === "historyConv") { histOpen = m.conv; renderArchive(); if (authRole === "admin") send({ type: "audit" }); return; }
    if (m.type === "convDeleted") {
      histItems = (histItems || []).filter(x => x.id !== m.convId);
      if (histOpen && histOpen.id === m.convId) histOpen = null;
      renderArchive(); if (canStats()) loadStats(); if (authRole === "admin") send({ type: "audit" });
      return;
    }
    if (m.type === "noteSaved") {
      const it = (histItems || []).find(x => x.id === m.convId); if (it) it.note = m.note;
      if (histOpen && histOpen.id === m.convId) histOpen.note = m.note;
      histMsg = "✓ Notitie opgeslagen"; renderArchive(); return;
    }
    if (m.type === "consentOk") { if (me) me.consent = true; return; }
    if (m.type === "audit")     { auditData = m; renderAudit(); return; }
    if (m.type === "cleanupDone") { auditMsg = `✓ Opkuis uitgevoerd: ${m.photos} foto's en ${m.convs} gesprekken volgens bewaartermijn gewist, ${m.migrated || 0} bestaande gegevens alsnog versleuteld.`; send({ type: "audit" }); return; }
    if (m.type === "error" && m.message === "consent_required") { if (me) me.consent = false; lastError = ""; renderChat(); return; }
    if (m.type === "error") {
      lastError = m.message === "not_available" ? t().notAvail : (m.message || "");
      render();
    }
  }

  // ── Meldingen voor support (Windows-melding + geluid + knipperende titel) ──
  let audioCtx = null, notifiedConv = null, titleTimer = null;
  const baseTitle = document.title;
  function unlockSound() {               // na een klik van de gebruiker mag de browser geluid afspelen
    try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch {}
  }
  function beep() {
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime;
      [[880, 0], [1175, 0.18]].forEach(([f, d]) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.25, t0 + d + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.16);
        o.connect(g).connect(audioCtx.destination); o.start(t0 + d); o.stop(t0 + d + 0.17);
      });
    } catch {}
  }
  const supportLooking = () => document.visibilityState === "visible" && document.hasFocus() && document.getElementById("tab-support")?.classList.contains("active");
  function flashTitle(text) {
    clearInterval(titleTimer);
    let on = false;
    titleTimer = setInterval(() => {
      if (document.visibilityState === "visible" && supportLooking()) { clearInterval(titleTimer); document.title = baseTitle; return; }
      on = !on; document.title = on ? `🔔 ${text}` : baseTitle;
    }, 1000);
  }
  function notifySupport(title, body, always) {
    if (!info.support) return;
    if (supportLooking() && !always) return;
    beep();
    if (supportLooking()) return;
    flashTitle(title);
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        const n = new Notification(title, { body, icon: "SO-Crates_Icon.png", tag: "socrates-support", renotify: true });
        n.onclick = () => { window.focus(); activateTab("support"); badge(false); ackVisible(); n.close(); };
      } catch {}
    }
  }
  // Cijfer op het app-icoon (taakbalk/dock): aantal nog niet gelezen berichten van de installateur.
  // Werkt enkel in de geïnstalleerde app; de kleur bepaalt de browser.
  function updateAppBadge() {
    if (!("setAppBadge" in navigator)) return;
    const n = isSupportSide()
      ? conv.messages.filter(x => x.sender !== authUsername && !x.pending && !x.delivered && x.id > ackedUpTo).length
      : 0;
    (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  }
  async function askNotifyPermission() {
    unlockSound();
    if ("Notification" in window && Notification.permission === "default") {
      try { await Notification.requestPermission(); } catch {}
    }
  }
  document.addEventListener("visibilitychange", () => { if (supportLooking()) { clearInterval(titleTimer); document.title = baseTitle; } });
  // Geluid vrijgeven bij de eerste klik ergens in de app (browsers blokkeren geluid zonder klik)
  document.addEventListener("pointerdown", unlockSound, { once: true });

  // Berichten van de ander bevestigen zodra ze echt op het scherm staan
  // (venster zichtbaar + juiste tab actief) → afzender krijgt blauwe vinkjes
  function ackVisible() {
    if (!conv || document.visibilityState !== "visible") return;
    const tabId = conv.support.username === authUsername ? "tab-support" : "tab-chat";
    if (!document.getElementById(tabId)?.classList.contains("active")) return;
    if (tabId === "tab-support" && !document.hasFocus()) return;   // venster niet actief → nog niet gelezen
    const max = conv.messages.filter(x => x.sender !== authUsername && !x.pending).reduce((a, x) => Math.max(a, x.id), 0);
    if (max > ackedUpTo) { ackedUpTo = max; send({ type: "ack", convId: conv.id, upTo: max }); }
    updateAppBadge();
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
  function render() { renderChat(); renderDesk(); updateToolbar(); }

  // Installateurskant (Chat-tab)
  function renderChat() {
    const el = document.getElementById("sup-panel");
    const tab = document.getElementById("tab-chat");
    if (!el || stopped) return;
    const T = t();
    const mine = conv && conv.installer.username === authUsername ? conv : null;
    tab.classList.toggle("sup-live", !!mine);
    if (mine) chatMode = "live";
    renderModeSwitch(!!mine);
    tab.classList.toggle("mode-ai", chatMode === "ai");
    tab.classList.toggle("mode-live", chatMode === "live");

    if (mine) {
      const partner = mine.support.naam || mine.support.username;
      const away = statusOf(mine.support.username) === "offline" ? `<div class="sup-banner">${esc(fmt(T.away, partner))}</div>` : "";
      if (rendered.chat !== mine.id) {
        el.innerHTML = convHtml("chat", `<span class="sup-dot ${statusOf(mine.support.username)}"></span> ${esc(fmt(T.with, partner))}`
          + (mine.group ? `<small>${esc(groupName(mine.group))}</small>` : ""), T.end, T.ph, T.send);
        wireConv(el, "chat", T.endQ);
        mine.messages.forEach(upsertMsg);
        rendered.chat = mine.id;
      }
      el.querySelector(".sup-away").innerHTML = away;
      const dot = el.querySelector(".sup-who .sup-dot"); if (dot) dot.className = `sup-dot ${statusOf(mine.support.username)}`;
      return;
    }
    rendered.chat = null;

    if (roConv && chatMode === "live") { renderReadOnly(el, T); return; }
    rendered.ro = null;

    if (!connected()) {
      // Vangnet: lukt verbinden niet binnen 15 s, dan duidelijke melding + mail i.p.v. eindeloos "Verbinden…"
      el.innerHTML = downSince && Date.now() - downSince > 15000
        ? `<div class="sup-card"><div class="sup-banner">⚠️ ${esc(T.down)}</div><div class="sup-actions">
             <a class="ts-btn secondary ts-btn-sm" href="${mailHref("")}">✉️ ${esc(T.mail)}</a></div></div>`
        : `<div class="sup-card"><div class="sup-note">${esc(T.connecting)}</div></div>`;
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
      if (myHist === null) { myHist = { items: null }; send({ type: "myHistory" }); }
      const mh = myHist && myHist.items;
      const myList = mh === null || mh === undefined ? `<p class="sup-note">…</p>`
        : mh.length ? mh.map(x => `<button class="sup-my-row" data-my="${esc(x.id)}">
            <span class="sup-hist-date">${dateStr(x.closed)}</span>
            <span><b>${esc(fmt(T.convWith, x.supportNaam))}</b><small>${esc(groupName(x.group))} · ${x.n} ${esc(T.msgsN)}${x.np ? " · 📷 " + x.np : ""}</small></span>
            <span class="sup-my-open">›</span></button>`).join("")
        : `<p class="sup-note">${esc(T.myNone)}</p>`;
      el.innerHTML = `<div class="sup-card">${notice}<h2>💬 ${esc(T.title)}</h2><p class="sup-sub">${esc(T.sub)} ${esc(T.choose)}:</p>
        <div class="sup-groups">${btns || `<span class="sup-note">${esc(T.none)}</span>`}</div>${err}</div>
        <details class="sup-card sup-my-card" style="margin-top:12px" ${myOpen ? "open" : ""}>
          <summary><h2>🕘 ${esc(T.myTitle)}${Array.isArray(mh) ? ` <span class="sup-my-count">${mh.length}</span>` : ""}</h2></summary>
          <p class="sup-sub">${esc(T.mySub.replace("{max}", myHist?.max || 10).replace("{days}", myHist?.days || 30))}</p>
          <div class="sup-my-list">${myList}</div></details>`;
      el.querySelector(".sup-my-card").addEventListener("toggle", e => { myOpen = e.target.open; });
      el.querySelectorAll("[data-grp]").forEach(b => b.addEventListener("click", () => { selGroup = b.dataset.grp; lastError = ""; lastNotice = ""; renderChat(); }));
      el.querySelectorAll("[data-my]").forEach(b => b.addEventListener("click", () => send({ type: "myConv", convId: b.dataset.my })));
      return;
    }

    const list = others.filter(s => s.groups.includes(selGroup));
    const rows = list.map(s => `<div class="sup-row"><span class="sup-dot ${s.status}"></span><span class="sup-name">${esc(s.naam)}</span>
        <span class="sup-state">${esc(T[s.status])}</span>
        </div>${s.status === "available" ? `<button class="ts-btn primary sup-start-btn" data-start="${esc(s.username)}">💬 ${esc(fmt(T.start, s.naam))}</button>` : ""}`).join("");
    const anyAvail = list.some(s => s.status === "available");
    // Gemiste vraag registreren (max. 1x per 10 min per groep) — voor de cijfers van de teamlead
    if (!anyAvail && (!missedSent[selGroup] || Date.now() - missedSent[selGroup] > 10 * 60 * 1000)) {
      missedSent[selGroup] = Date.now();
      send({ type: "missed", group: selGroup, reason: list.some(s => s.status === "busy") ? "busy" : "none" });
    }
    el.innerHTML = `<div class="sup-card"><h2>💬 ${esc(T.title)} · ${esc(groupName(selGroup))}</h2>
      ${rows || ""}
      ${anyAvail ? "" : `<p class="sup-sub" style="margin-top:8px">${esc(list.length ? T.alt : T.none + " " + T.alt)}</p>`}
      <div class="sup-actions">
        <button class="ts-btn secondary ts-btn-sm" data-back>← ${esc(T.back)}</button>
        <a class="ts-btn secondary ts-btn-sm" href="${mailHref(selGroup)}">✉️ ${esc(T.mail)}</a>
      </div>${err}</div>`;
    el.querySelector("[data-back]").addEventListener("click", () => { selGroup = null; lastError = ""; renderChat(); });
    const mailA = el.querySelector('a[href^="mailto:"]');
    if (mailA && !anyAvail) {
      const grp = selGroup, reason = list.some(s => s.status === "busy") ? "busy" : "none";
      mailA.addEventListener("click", () => send({ type: "missed", group: grp, reason, mail: true }));
    }
    el.querySelectorAll("[data-start]").forEach(b => b.addEventListener("click", async () => {
      lastError = "";
      const target = b.dataset.start, grp = selGroup;
      if (!me?.consent) {
        if (!(await privacyDialog())) return;
        send({ type: "consent" }); if (me) me.consent = true;
      }
      send({ type: "start", support: target, group: grp });
    }));
  }

  // ── Afgesloten gesprek bij de installateur: enkel lezen (A1 / B1) ──────────
  function msgBodyFor(x, c, myLang, T) {
    const mine = x.sender === authUsername;
    if (x.photo === "deleted") return `<i>📷</i>`;
    if (x.photo) return `<img class="sup-photo" data-key="${esc(x.photo)}" alt="${esc(T.photo)}">`;
    const tr = !mine && x.tr && x.tr[myLang];
    return esc(tr || x.text).replace(/\n/g, "<br>") + (tr ? `<div class="sup-orig">${esc(x.text)}</div>` : "");
  }
  function renderReadOnly(el, T) {
    const c = roConv, myLang = langCode();
    if (rendered.ro === c.id + myLang) return;
    rendered.ro = c.id + myLang;
    const partner = c.support.naam || c.support.username;
    const banner = roFrom === "closed"
      ? (c.closedBy === authUsername ? T.closedByMe : fmt(T.closedByOther, partner)) : T.readonly;
    const msgs = c.messages.map(x => `<div class="msg ${x.sender === authUsername ? "user" : "assistant"}"><div class="bubble">${msgBodyFor(x, c, myLang, T)}<div class="sup-time">${timeStr(x.ts)}</div></div></div>`).join("");
    el.innerHTML = `<div class="sup-card sup-conv">
      <div class="sup-conv-head"><div class="sup-who"><b>${esc(fmt(T.convWith, partner))}<small>${esc(groupName(c.group))} · ${dateStr(c.created)}</small></b></div></div>
      <div class="sup-banner">🔒 ${esc(banner)}</div>
      <div class="sup-msgs">${msgs}</div>
      <div class="sup-actions">
        ${roFrom === "closed" ? `<button class="ts-btn primary ts-btn-sm" data-new>💬 ${esc(T.newChat)}</button>` : `<button class="ts-btn secondary ts-btn-sm" data-back>← ${esc(T.back)}</button>`}
        <button class="ts-btn secondary ts-btn-sm" data-pdf>⬇ ${esc(T.pdf)}</button>
      </div></div>`;
    const box = el.querySelector(".sup-msgs"); box.scrollTop = box.scrollHeight;
    el.querySelectorAll("img[data-key]").forEach(img => photoUrl(img.dataset.key)
      .then(u => { img.src = u; img.onclick = () => openPhoto(u); }).catch(() => img.replaceWith(document.createTextNode("📷"))));
    const leave = () => { roConv = null; roFrom = null; rendered.ro = null; selGroup = null; renderChat(); };
    el.querySelector("[data-new]")?.addEventListener("click", leave);
    el.querySelector("[data-back]")?.addEventListener("click", leave);
    el.querySelector("[data-pdf]").addEventListener("click", () => printConv(c, T));
  }

  // A2: afdrukken / bewaren als PDF (in de browser, in de taal van de installateur, met foto's)
  async function printConv(c, T) {
    const myLang = langCode(), partner = c.support.naam || c.support.username;
    const imgs = {};
    for (const x of c.messages) if (x.photo && x.photo !== "deleted") { try { imgs[x.photo] = await photoUrl(x.photo); } catch {} }
    const rows = c.messages.map(x => {
      const mine = x.sender === authUsername;
      const who = mine ? T.you : partner;
      const tr = !mine && x.tr && x.tr[myLang];
      const body = x.photo === "deleted" ? "<i>📷</i>"
        : x.photo ? (imgs[x.photo] ? `<img src="${imgs[x.photo]}">` : "📷")
        : esc(tr || x.text).replace(/\n/g, "<br>") + (tr ? `<div class="o">${esc(x.text)}</div>` : "");
      return `<div class="m ${mine ? "me" : ""}"><div class="h"><b>${esc(who)}</b> · ${dateStr(x.ts)}</div><div class="b">${body}</div></div>`;
    }).join("");
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(T.printTitle)}</title><style>
      body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:24px;font-size:12pt}
      h1{font-size:16pt;margin:0 0 4px} .meta{color:#555;margin-bottom:16px;font-size:10pt}
      .m{border:1px solid #ddd;border-radius:8px;padding:8px 10px;margin:0 0 8px;page-break-inside:avoid}
      .m.me{background:#fff8d1;border-color:#f5d77a} .h{font-size:9pt;color:#555;margin-bottom:4px}
      .o{font-size:9pt;color:#777;font-style:italic;margin-top:4px} img{max-width:320px;max-height:320px;border-radius:6px}
      .hint{color:#888;font-size:9pt;margin-top:16px} @media print{.hint{display:none}}
    </style></head><body>
      <h1>${esc(T.printTitle)}</h1>
      <div class="meta">${esc(fmt(T.convWith, partner))} · ${esc(groupName(c.group))} · ${dateStr(c.created)}${c.closed ? " – " + dateStr(c.closed) : ""}</div>
      ${rows}<div class="hint">${esc(T.printHint)}</div></body></html>`;
    const fr = document.createElement("iframe");
    fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.appendChild(fr);
    fr.srcdoc = html;
    fr.onload = async () => {
      const d = fr.contentDocument;
      await Promise.all([...d.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
      fr.contentWindow.focus(); fr.contentWindow.print();
      setTimeout(() => fr.remove(), 60000);
    };
  }

  // Twee grote keuzes bovenaan de Chat-tab; tijdens een live gesprek verborgen
  function renderModeSwitch(hidden) {
    const el = document.getElementById("chat-mode");
    if (!el) return;
    if (hidden || stopped) { el.innerHTML = ""; return; }
    const T = t();
    const others = presence.supports.filter(s => s.username !== authUsername);
    const avail = others.filter(s => s.status === "available");
    const busy  = others.some(s => s.status === "busy");
    const liveDot = avail.length ? "available" : busy ? "busy" : "";
    const liveSub = avail.length ? fmt(T.liveAvail, avail.map(s => s.naam).join(", ")) : busy ? T.liveBusy : T.liveOff;
    el.innerHTML = `<div class="chat-mode">
      <button type="button" class="chat-mode-btn ${chatMode === "ai" ? "active" : ""}" data-mode="ai">
        <img class="chat-mode-ico" src="SO-Crates_Icon.png" alt=""><span><b>${esc(T.modeAi)}</b><small>${esc(T.modeAiSub)}</small></span></button>
      <button type="button" class="chat-mode-btn ${chatMode === "live" ? "active" : ""}" data-mode="live">
        <span class="chat-mode-ico chat-mode-ico-live">${ICON_HEADSET}</span><span><b>${esc(T.modeLive)} <span class="sup-dot ${liveDot}"></span></b><small>${esc(liveSub)}</small></span></button>
    </div>`;
    el.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
      chatMode = b.dataset.mode; lastError = "";
      renderChat(); updateToolbar();
      if (chatMode === "ai") setTimeout(() => document.getElementById("input")?.focus(), 0);
    }));
  }

  // Supportkant (Support-tab, Nederlands)
  const canArchive = () => !!(info.support || info.supervisor || authRole === "admin");
  const canStats   = () => !!(info.supervisor || authRole === "admin");
  function deskParts() {
    const root = document.getElementById("sup-desk");
    if (!root) return {};
    if (!root.querySelector("#sup-desk-main")) root.innerHTML = `<div id="sup-desk-main"></div><div id="sup-overview"></div><div id="sup-archive"></div>`;
    return { main: root.querySelector("#sup-desk-main"), ov: root.querySelector("#sup-overview"), arch: root.querySelector("#sup-archive") };
  }
  function renderDesk() {
    if (stopped || !canArchive()) return;
    const { main: el, arch } = deskParts();
    if (!el) return;
    const mine = conv && conv.support.username === authUsername ? conv : null;
    const manual = me?.status || "offline";
    arch.style.display = mine ? "none" : "";
    const ovEl = document.getElementById("sup-overview"); if (ovEl) ovEl.style.display = mine ? "none" : "";
    if (!info.support) { el.innerHTML = ""; rendered.desk = null; return; }   // supervisor/admin zonder supportprofiel: overzicht + archief

    if (mine) {
      if (rendered.desk !== mine.id) {
        const i = mine.installer;
        const who = `${esc(i.naam || i.username)}${i.firma ? " – " + esc(i.firma) : ""}
          <small>${[i.username, i.gsm, i.email].filter(Boolean).map(esc).join(" · ")}${mine.group ? " · " + esc(groupName(mine.group)) : ""}</small>`;
        el.innerHTML = convHtml("desk", `<span class="sup-dot available"></span> ${who}`, "Afsluiten", "Typ je antwoord…", "Verstuur");
        wireConv(el, "desk", "Gesprek afsluiten?");
        mine.messages.forEach(upsertMsg);
        rendered.desk = mine.id;
      }
      return;
    }
    rendered.desk = null;

    // Eén statusbalk (huidige toestand) + één knop (de actie)
    const on = manual === "available";
    const closedBanner = lastClosedForNote
      ? `<div class="sup-banner">Het gesprek met ${esc(lastClosedForNote.naam)} werd afgesloten door de installateur.
           <button class="ts-btn primary ts-btn-sm" data-addnote style="margin-left:8px">Notitie toevoegen</button>
           <button class="ts-btn secondary ts-btn-sm" data-skipnote>Later</button></div>` : "";
    const myGroups = (info.groups || []).map(groupName).join(", ");
    el.innerHTML = `${closedBanner}<div class="sup-card"><h2>🎧 Support</h2>
      <p class="sup-sub">${connected() ? "Verbonden" : "Niet verbonden — opnieuw verbinden…"} · Groepen: ${esc(myGroups || "—")}</p>
      <div class="sup-state-bar ${on ? "on" : "off"}">
        <span class="sup-dot ${on ? "available" : ""}"></span>
        <div><b>${on ? "Je bent BESCHIKBAAR" : "Je bent OFFLINE"}</b>
          <small>${on ? "Installateurs kunnen een gesprek met je starten. Een nieuw gesprek verschijnt hier automatisch — laat dit tabblad openstaan."
                      : "Installateurs zien je niet als beschikbaar."}</small></div>
      </div>
      <button class="ts-btn ${on ? "secondary" : "primary"} sup-state-btn" data-st="${on ? "offline" : "available"}">
        ${on ? "Zet mij offline" : "Zet mij beschikbaar"}</button>
      <p class="sup-note" style="margin-top:12px">Sluit je de app, dan sta je automatisch offline.</p>
      ${!("Notification" in window) ? "" : Notification.permission === "granted"
        ? `<p class="sup-note">🔔 Meldingen staan aan: je krijgt een Windows-melding en een geluid bij een nieuw gesprek of bericht.</p>`
        : Notification.permission === "denied"
          ? `<p class="sup-note sup-error">🔕 Meldingen zijn geblokkeerd in je browser. Klik op het slotje links van het webadres → Meldingen → Toestaan, en herlaad de pagina.</p>`
          : `<p class="sup-note">🔔 Bij "Zet mij beschikbaar" vraagt je browser of SO!Crates meldingen mag tonen — kies <b>Toestaan</b>.</p>`}
      </div>`;
    el.querySelector("[data-addnote]")?.addEventListener("click", () => {
      const id = lastClosedForNote.id; lastClosedForNote = null; renderDesk(); openHistoryConv(id, true);
    });
    el.querySelector("[data-skipnote]")?.addEventListener("click", () => { lastClosedForNote = null; renderDesk(); });
    el.querySelectorAll("[data-st]").forEach(b => b.addEventListener("click", async () => {
      if (b.dataset.st === "available") await askNotifyPermission();
      send({ type: "status", status: b.dataset.st });
    }));
  }

  // ── Supervisor/admin: live overzicht + cijfers (nooit berichten) ────────────
  const durStr = ms => {
    if (ms == null) return "—";
    const m = Math.round(ms / 60000);
    if (m < 1) return `${Math.max(1, Math.round(ms / 1000))} s`;
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)} u ${String(m % 60).padStart(2, "0")}`;
  };
  function periodRange() {
    const now = new Date(), d0 = x => new Date(x.getFullYear(), x.getMonth(), x.getDate());
    if (ovPeriod === "week") { const d = d0(now); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return [d.getTime(), Date.now() + 1]; }
    if (ovPeriod === "month") return [new Date(now.getFullYear(), now.getMonth(), 1).getTime(), Date.now() + 1];
    if (ovPeriod === "lastmonth") return [new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime(), new Date(now.getFullYear(), now.getMonth(), 1).getTime()];
    if (ovPeriod === "year") { const d = d0(now); d.setFullYear(d.getFullYear() - 1); return [d.getTime(), Date.now() + 1]; }
    const f = ovFrom ? new Date(ovFrom).getTime() : Date.now() - 30 * 86400000;
    const t2 = ovTo ? new Date(ovTo).getTime() + 86400000 : Date.now() + 1;
    return [f, t2];
  }
  function loadStats() { const [from, to] = periodRange(); send({ type: "stats", from, to }); }
  function renderOverview() {
    const { ov } = deskParts();
    if (!ov || stopped || !canStats()) return;
    if (!ov.querySelector(".sup-ov-live")) {
      ov.innerHTML = `<div class="sup-card"><h2>👥 Supportteam — nu</h2><div class="sup-ov-live"></div>
          <p class="sup-note" style="margin-top:8px">Je ziet wie in gesprek is, met wie en hoe lang — niet wat er gezegd wordt.</p></div>
        <div class="sup-card" style="margin-top:12px"><h2>📊 Cijfers</h2>
          <div class="sup-ov-periods">
            ${[["week","Deze week"],["month","Deze maand"],["lastmonth","Vorige maand"],["year","Laatste 12 maanden"],["custom","Zelf kiezen"]]
              .map(([k, l]) => `<button class="ts-btn secondary ts-btn-sm" data-period="${k}">${l}</button>`).join("")}
            <span class="sup-ov-custom"><input type="date" data-from> – <input type="date" data-to>
              <button class="ts-btn primary ts-btn-sm" data-apply>Toon</button></span>
          </div>
          <div class="sup-ov-stats"><p class="sup-note">Laden…</p></div></div>`;
      ov.querySelectorAll("[data-period]").forEach(b => b.onclick = () => { ovPeriod = b.dataset.period; ovOpenSup = null; if (ovPeriod !== "custom") loadStats(); renderOverview(); });
      ov.querySelector("[data-apply]").onclick = () => { ovFrom = ov.querySelector("[data-from]").value; ovTo = ov.querySelector("[data-to]").value; loadStats(); };
      clearInterval(ovTimer); ovTimer = setInterval(() => { if (ovLive) renderOverview(); }, 30000);  // "sinds" bijwerken
    }
    ov.querySelectorAll("[data-period]").forEach(b => b.classList.toggle("on", b.dataset.period === ovPeriod));
    ov.querySelector(".sup-ov-custom").style.display = ovPeriod === "custom" ? "" : "none";

    // Live
    const stLbl = { available: "🟢 Beschikbaar", busy: "🟠 In gesprek", offline: "⚪ Offline" };
    const live = ovLive ? ovLive.live : [];
    ov.querySelector(".sup-ov-live").innerHTML = live.length ? `<table class="sup-table"><thead><tr><th>Medewerker</th><th>Status</th><th>Sinds</th><th>Gesprek met</th></tr></thead><tbody>
      ${live.map(x => `<tr><td><b>${esc(x.naam)}</b><small>${esc((x.groups || []).map(groupName).join(", "))}</small></td>
        <td>${stLbl[x.status] || x.status}</td>
        <td>${x.since ? `${timeStr(x.since)} <small>(${durStr(Date.now() - x.since)})</small>` : "—"}</td>
        <td>${x.current ? `${esc(x.current.naam)}${x.current.firma ? " – " + esc(x.current.firma) : ""}<small>${esc(groupName(x.current.group))}${x.current.lang && x.current.lang !== "nl" ? " · " + esc(x.current.lang.toUpperCase()) : ""}</small>` : "—"}</td></tr>`).join("")}
      </tbody></table>` : `<p class="sup-note">Nog geen supportmedewerkers ingesteld.</p>`;

    // Cijfers
    const box = ov.querySelector(".sup-ov-stats");
    if (!ovStats) { box.innerHTML = `<p class="sup-note">Laden…</p>`; return; }
    const S = ovStats;
    const per = S.perSupport.map(x => `<tr class="sup-ov-row" data-sup="${esc(x.username)}">
        <td><b>${esc(x.naam)}</b> <small>${ovOpenSup === x.username ? "▾" : "▸"} per firma</small></td><td>${x.n}${x.active ? ` <small>(${x.active} lopend)</small>` : ""}</td>
        <td>${durStr(x.totalMs)}</td><td>${durStr(x.avgMs)}</td><td>${durStr(x.avgFirstMs)}</td>
        <td class="${x.noNote ? "warn" : ""}">${x.noNote}</td></tr>
      ${ovOpenSup === x.username ? `<tr><td colspan="6"><div class="sup-ov-firms">${x.firms.map(f => `<span>${esc(f.firma)} <b>${f.n}</b></span>`).join("") || "—"}</div></td></tr>` : ""}`).join("");
    const chips = (arr, fmtK) => arr.map(x => `<span class="sup-chip">${esc(fmtK(x))} <b>${x.n}</b></span>`).join("") || `<span class="sup-note">—</span>`;
    const reasonLbl = { none: "niemand beschikbaar", busy: "iedereen bezet" };
    box.innerHTML = `
      <p class="sup-note">${dateStr(S.from).slice(0, 10)} – ${dateStr(Math.min(S.to - 1, Date.now())).slice(0, 10)} · <b>${S.total}</b> gesprekken</p>
      ${S.perSupport.length ? `<table class="sup-table"><thead><tr><th>Medewerker</th><th>Gesprekken</th><th>Totale duur</th><th>Gem. duur</th><th>Gem. eerste reactie</th><th>Zonder notitie</th></tr></thead><tbody>${per}</tbody></table>`
        : `<p class="sup-note">Geen gesprekken in deze periode.</p>`}
      <div class="sup-ov-grid">
        <div><h3 class="sup-h3">Per productgroep</h3>${chips(S.byGroup, x => groupName(x.group))}</div>
        <div><h3 class="sup-h3">Per taal installateur</h3>${chips(S.byLang, x => x.lang.toUpperCase())}</div>
      </div>
      <h3 class="sup-h3">Gemiste vragen <small class="sup-note">(installateur opende Live support en niemand was beschikbaar)</small></h3>
      <p><b>${S.missed.total}</b> gemist · waarvan <b>${S.missed.mail}</b> daarna gemaild ${S.missed.byGroup.length ? "· " + chips(S.missed.byGroup, x => groupName(x.group)) : ""}</p>
      ${S.missed.list.length ? `<table class="sup-table"><thead><tr><th>Wanneer</th><th>Installateur</th><th>Groep</th><th>Situatie</th><th>Mail</th></tr></thead><tbody>
        ${S.missed.list.map(r => `<tr><td>${dateStr(r.ts)}</td><td>${esc(r.naam)}${r.firma ? " – " + esc(r.firma) : ""}</td><td>${esc(groupName(r.group))}</td><td>${reasonLbl[r.reason] || r.reason}</td><td>${r.mail ? "✉️" : ""}</td></tr>`).join("")}
      </tbody></table>` : ""}`;
    box.querySelectorAll("[data-sup]").forEach(tr => tr.onclick = () => { ovOpenSup = ovOpenSup === tr.dataset.sup ? null : tr.dataset.sup; renderOverview(); });
  }

  // ── Privacymelding (eenmalig per installateur, bewaard in de hub) ───────────
  function privacyDialog() {
    const T = t();
    return new Promise(resolve => {
      const ov = document.createElement("div");
      ov.className = "sup-modal";
      ov.innerHTML = `<div class="sup-modal-box"><h2>🔒 ${esc(T.pTitle)}</h2>
        <ul class="sup-privacy">${T.pBody.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
        <div class="sup-actions"><button class="ts-btn secondary ts-btn-sm" data-x="no">${esc(T.pCancel)}</button>
          <button class="ts-btn primary" data-x="ok">${esc(T.pAccept)}</button></div></div>`;
      document.body.appendChild(ov);
      const done = v => { ov.remove(); resolve(v); };
      ov.querySelector('[data-x="no"]').onclick = () => done(false);
      ov.querySelector('[data-x="ok"]').onclick = () => done(true);
    });
  }

  // ── Logboek inzage (enkel admin) ────────────────────────────────────────────
  let auditData = null, auditMsg = "";
  const AUDIT_LBL = { open: "👁 gesprek geopend", photo: "🖼 foto bekeken", note: "✏️ notitie aangepast", note_cleared: "✏️ notitie gewist",
                      delete: "🗑 gesprek verwijderd", cleanup: "🧹 opkuis handmatig gestart" };
  function renderAudit() {
    const root = document.getElementById("sup-desk");
    if (!root || stopped || authRole !== "admin") return;
    let box = root.querySelector("#sup-audit");
    if (!box) { box = document.createElement("div"); box.id = "sup-audit"; root.appendChild(box); }
    const A = auditData;
    const rows = (A?.items || []).map(r => {
      const d = r.detail || {};
      const conv = d.installer ? `${esc(d.installer)}${d.firma ? " – " + esc(d.firma) : ""}<small>${esc(groupName(d.group || ""))}${d.closed ? " · afgesloten " + dateStr(d.closed) : ""}${r.action === "delete" ? ` · ${d.msgs} ber., ${d.photos} foto's` : ""}</small>`
        : r.action === "cleanup" ? `<small>${d.photos} foto's, ${d.convs} gesprekken, ${d.migrated || 0} versleuteld</small>` : "—";
      return `<tr class="${r.action === "delete" ? "sup-audit-del" : ""}"><td>${dateStr(r.ts)}</td><td><b>${esc(r.actorNaam)}</b><small>${esc(r.role || "")}</small></td>
        <td>${AUDIT_LBL[r.action] || esc(r.action)}</td><td>${conv}</td></tr>`;
    }).join("");
    box.innerHTML = `<div class="sup-card" style="margin-top:12px"><h2>🔍 Logboek inzage <small class="sup-note">(enkel admins)</small></h2>
      <p class="sup-note">${A ? (A.encryption ? "🔒 Versleuteling in de opslag: <b>actief</b>." : "⚠️ Versleuteling in de opslag: <b>niet actief</b> (secret SUPPORT_ENC_KEY ontbreekt).") : ""}
        Wie opende, wijzigde of verwijderde een afgesloten gesprek. Wordt 24 maanden bewaard en kan niet via de app gewist worden.</p>
      <div class="sup-actions" style="margin:6px 0 10px"><button class="ts-btn secondary ts-btn-sm" data-ref>↻ Vernieuwen</button>
        <button class="ts-btn secondary ts-btn-sm" data-clean>🧹 Opkuis + versleuteling nu uitvoeren</button><span class="sup-note">${esc(auditMsg)}</span></div>
      ${rows ? `<div style="max-height:50vh;overflow:auto"><table class="sup-table"><thead><tr><th>Wanneer</th><th>Wie</th><th>Actie</th><th>Gesprek</th></tr></thead><tbody>${rows}</tbody></table></div>`
             : `<p class="sup-note">${A ? "Nog geen inzage gelogd." : "Laden…"}</p>`}</div>`;
    box.querySelector("[data-ref]").onclick = () => { auditMsg = ""; send({ type: "audit" }); };
    box.querySelector("[data-clean]").onclick = () => {
      if (confirm("Opkuis nu uitvoeren? Gesprekken en foto's die ouder zijn dan de bewaartermijn worden gewist, en bestaande leesbare gegevens worden versleuteld.")) {
        auditMsg = "Bezig…"; renderAudit(); send({ type: "cleanupNow" });
      }
    };
  }

  // ── Afsluiten met notitie (support) ─────────────────────────────────────────
  function noteDialog(initial) {
    return new Promise(resolve => {
      const ov = document.createElement("div");
      ov.className = "sup-modal";
      ov.innerHTML = `<div class="sup-modal-box">
        <h2>Gesprek afsluiten</h2>
        <label class="sup-note" for="sup-note-ta">Wat was het probleem en de oplossing? Kort en technisch, <b>zonder namen</b> — deze notitie wordt later gebruikt om SO!Crates slimmer te maken.</label>
        <textarea id="sup-note-ta" rows="5" maxlength="4000" placeholder="bv. Lamellen sloten niet: eindpunten verloren na stroomonderbreking. Opgelost door opnieuw in te lopen (handleiding MP0xx).">${esc(initial)}</textarea>
        <div class="sup-actions">
          <button class="ts-btn secondary ts-btn-sm" data-x="cancel">Annuleren</button>
          <button class="ts-btn secondary ts-btn-sm" data-x="skip">Afsluiten zonder notitie</button>
          <button class="ts-btn primary ts-btn-sm" data-x="ok">Afsluiten</button>
        </div></div>`;
      document.body.appendChild(ov);
      const ta = ov.querySelector("textarea"); ta.focus();
      const done = v => { ov.remove(); resolve(v); };
      ov.querySelector('[data-x="cancel"]').onclick = () => done(null);
      ov.querySelector('[data-x="skip"]').onclick = () => done("");
      ov.querySelector('[data-x="ok"]').onclick = () => done(ta.value.trim());
    });
  }

  // ── Archief afgesloten gesprekken (support + admin) ─────────────────────────
  function loadHistory() { send({ type: "history", q: histQuery }); }
  function openHistoryConv(id, focusNote) { histFocusNote = !!focusNote; histMsg = ""; send({ type: "historyConv", convId: id }); }
  const dateStr = ts => ts ? new Date(ts).toLocaleString("nl-BE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
  function renderArchive() {
    const { arch } = deskParts();
    if (!arch || stopped || !canArchive()) return;
    if (histOpen) {
      const c = histOpen, i = c.installer;
      const msgs = c.purged ? `<p class="sup-note">Berichten gewist volgens de bewaartermijn. De notitie blijft bewaard.</p>`
        : c.messages.map(x => {
            const fromInstaller = x.sender === i.username;
            const body = x.photo === "deleted" ? `<i>📷 Foto verwijderd (bewaartermijn)</i>`
              : x.photo ? `<img class="sup-photo" data-key="${esc(x.photo)}" alt="Foto">`
              : esc(fromInstaller ? (x.tr?.nl || x.text) : x.text).replace(/\n/g, "<br>")
                + (fromInstaller && x.tr?.nl ? `<div class="sup-orig">${esc(x.lang ? x.lang.toUpperCase() + ": " : "")}${esc(x.text)}</div>` : "");
            return `<div class="msg ${fromInstaller ? "assistant" : "user"}"><div class="bubble">${body}<div class="sup-time">${timeStr(x.ts)}</div></div></div>`;
          }).join("");
      arch.innerHTML = `<div class="sup-card">
        <div class="sup-conv-head"><div class="sup-who"><b>${esc(i.naam || i.username)}${i.firma ? " – " + esc(i.firma) : ""}
          <small>${esc(groupName(c.group))} · ${esc(c.support.naam)} · ${dateStr(c.created)} → ${dateStr(c.closed)}${i.gsm ? " · " + esc(i.gsm) : ""}${i.email ? " · " + esc(i.email) : ""}</small></b></div>
          <button class="ts-btn secondary ts-btn-sm" data-back>← Lijst</button></div>
        <div class="sup-msgs" style="min-height:0">${msgs || `<p class="sup-note">Geen berichten.</p>`}</div>
        <h3 class="sup-h3">Notitie (probleem + oplossing, zonder namen)</h3>
        <textarea class="sup-note-edit" rows="4" maxlength="4000">${esc(c.note || "")}</textarea>
        <div class="sup-actions"><button class="ts-btn primary ts-btn-sm" data-savenote>Notitie opslaan</button>
          ${authRole === "admin" ? `<button class="ts-btn secondary ts-btn-sm sup-danger" data-delconv>${ICON_TRASH} Gesprek verwijderen</button>` : ""}
          <span class="sup-note">${esc(histMsg)}</span></div></div>`;
      arch.querySelector("[data-back]").onclick = () => { histOpen = null; histMsg = ""; renderArchive(); loadHistory(); };
      arch.querySelector("[data-delconv]")?.addEventListener("click", () => askDeleteConv(c.id));
      arch.querySelector("[data-savenote]").onclick = () => send({ type: "note", convId: c.id, note: arch.querySelector(".sup-note-edit").value });
      arch.querySelectorAll("img[data-key]").forEach(img => photoUrl(img.dataset.key)
        .then(u => { img.src = u; img.onclick = () => openPhoto(u); })
        .catch(() => img.replaceWith(document.createTextNode("📷 Foto niet beschikbaar"))));
      if (histFocusNote) { histFocusNote = false; const ta = arch.querySelector(".sup-note-edit"); ta.focus(); ta.scrollIntoView({ block: "center" }); }
      return;
    }
    const isAdmin = authRole === "admin";
    const rows = (histItems || []).map(x => `<div class="sup-hist-row${isAdmin ? " with-del" : ""}" role="button" tabindex="0" data-open="${esc(x.id)}">
        <span class="sup-hist-date">${dateStr(x.closed)}</span>
        <span class="sup-hist-who"><b>${esc(x.purged ? "(gewist)" : (x.naam || x.installer))}</b>${x.firma ? " – " + esc(x.firma) : ""}
          <small>${esc(groupName(x.group))} · ${esc(x.supportNaam)} · ${x.n} ber.${x.np ? " · 📷 " + x.np : ""}${x.lang && x.lang !== "nl" ? " · " + esc(x.lang.toUpperCase()) : ""}</small></span>
        <span class="sup-hist-note ${x.note ? "" : "empty"}">${x.note ? esc(x.note.slice(0, 120)) + (x.note.length > 120 ? "…" : "") : "geen notitie"}</span>
        ${isAdmin ? `<button type="button" class="sup-hist-del" data-del="${esc(x.id)}" title="Gesprek verwijderen" aria-label="Gesprek verwijderen">${ICON_TRASH}</button>` : ""}
      </div>`).join("");
    const listHtml = histItems === null ? `<p class="sup-note">Laden…</p>` : rows || `<p class="sup-note">Geen gesprekken gevonden.</p>`;
    const existing = arch.querySelector(".sup-hist-list");
    if (existing && arch.querySelector(".sup-hist-search")) {          // zoekbalk behouden (cursor blijft staan)
      existing.innerHTML = listHtml;
      wireHistRows(existing);
      return;
    }
    arch.innerHTML = `<div class="sup-card"><h2>📚 Afgesloten gesprekken</h2>
      <input type="search" class="sup-hist-search" placeholder="Zoek op naam, firma, groep of notitie…" value="${esc(histQuery)}">
      <div class="sup-hist-list">${listHtml}</div>
      <p class="sup-note" style="margin-top:10px">Bewaartermijn: berichten 24 maanden, foto's 12 maanden na afsluiten. Daarna automatisch gewist; de notitie blijft (zonder naam van de installateur).</p></div>`;
    const search = arch.querySelector(".sup-hist-search");
    let tmr; search.oninput = () => { clearTimeout(tmr); tmr = setTimeout(() => { histQuery = search.value; loadHistory(); }, 300); };
    wireHistRows(arch);
  }
  function wireHistRows(root) {
    root.querySelectorAll("[data-open]").forEach(r => {
      r.onclick = () => openHistoryConv(r.dataset.open);
      r.onkeydown = e => { if (e.key === "Enter") openHistoryConv(r.dataset.open); };
    });
    root.querySelectorAll("[data-del]").forEach(b => b.onclick = e => { e.stopPropagation(); askDeleteConv(b.dataset.del); });
  }
  function askDeleteConv(id) {
    const x = (histItems || []).find(i => i.id === id) || (histOpen && histOpen.id === id ? { naam: histOpen.installer.naam || histOpen.installer.username, closed: histOpen.closed } : {});
    if (confirm(`Gesprek met ${x.naam || x.installer || "?"} van ${dateStr(x.closed)} definitief verwijderen?\n\nBerichten, foto's en notitie worden gewist. Dit kan niet ongedaan gemaakt worden.`)) {
      send({ type: "deleteConv", convId: id });
    }
  }

  // Gemeenschappelijk gespreksscherm
  function convHtml(side, whoHtml, endLbl, ph, sendLbl) {
    return `<div class="sup-card sup-conv" data-side="${side}">
      <div class="sup-conv-head"><div class="sup-who"><b>${whoHtml}</b></div>
        <button class="ts-btn secondary ts-btn-sm" data-end>${esc(endLbl)}</button></div>
      <div class="sup-away"></div>
      <div class="sup-msgs" aria-live="polite"></div>
      <div class="sup-photo-status"></div>
      <div class="sup-dropzone" hidden><span>📥 ${esc((side === "desk" ? L.nl : t()).drop)}</span></div>
      <div class="composer">
        <button type="button" class="sup-icon-btn" data-cam title="${esc((side === "desk" ? L.nl : t()).camera)}" aria-label="${esc((side === "desk" ? L.nl : t()).camera)}">${ICON_CAM}</button>
        <label class="sup-icon-btn" title="${esc((side === "desk" ? L.nl : t()).gallery)}" aria-label="${esc((side === "desk" ? L.nl : t()).gallery)}">${ICON_IMG}
          <input type="file" accept="image/*" data-photo hidden></label>
        <input type="file" accept="image/*" capture="environment" data-photo-capture hidden>
        <button type="button" class="sup-icon-btn" data-mic title="${esc((side === "desk" ? L.nl : t()).mic)}" aria-label="${esc((side === "desk" ? L.nl : t()).mic)}">${ICON_MIC}</button>
        <textarea rows="2" placeholder="${esc(ph)}" maxlength="4000"></textarea>
        <button class="primary" data-send>${esc(sendLbl)}</button>
      </div>
      <div class="sup-tip">${esc((side === "desk" ? L.nl : t()).tipDrop)}</div></div>`;
  }
  function wireConv(el, side, endQ) {
    const ta = el.querySelector("textarea");
    const doSend = () => {
      const text = ta.value.trim();
      if (!text || !conv || !connected()) return;
      const cid = newCid();
      upsertMsg({ id: 0, cid, _local: true, sender: authUsername, text, ts: Date.now(), tr: {} });
      send({ type: "msg", convId: conv.id, text, cid });
      ta.value = ""; ta.focus();
    };
    el.querySelector("[data-send]").addEventListener("click", doSend);
    ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); doSend(); } });
    el.querySelector("[data-end]").addEventListener("click", async () => {
      if (!conv) return;
      if (side !== "desk") { if (confirm(endQ)) send({ type: "close", convId: conv.id }); return; }
      const note = await noteDialog("");
      if (note !== null) send({ type: "close", convId: conv.id, note });
    });
    const statusEl = el.querySelector(".sup-photo-status");
    for (const inp of el.querySelectorAll("[data-photo], [data-photo-capture]")) {
      inp.addEventListener("change", async () => {
        const f = inp.files[0]; inp.value = "";
        if (f && conv) await sendPhoto(f, statusEl, side);
      });
    }
    // Afbeeldingen slepen in het gesprek, of plakken (schermafdruk, Ctrl+V)
    const card = el.querySelector(".sup-conv");
    const dz = el.querySelector(".sup-dropzone");
    const imagesFrom = list => [...(list || [])].filter(f => f && f.type && f.type.startsWith("image/"));
    const sendAll = async files => { for (const f of files) { if (conv) await sendPhoto(f, statusEl, side); } };
    let dragDepth = 0;
    const hasFiles = e => [...(e.dataTransfer?.types || [])].includes("Files");
    card.addEventListener("dragenter", e => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth++; dz.hidden = false; });
    card.addEventListener("dragover",  e => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; });
    card.addEventListener("dragleave", e => { if (!hasFiles(e)) return; if (--dragDepth <= 0) { dragDepth = 0; dz.hidden = true; } });
    card.addEventListener("drop", async e => {
      if (!hasFiles(e)) return;
      e.preventDefault(); dragDepth = 0; dz.hidden = true;
      const files = imagesFrom(e.dataTransfer.files);
      if (files.length) await sendAll(files);
    });
    card.addEventListener("paste", async e => {
      const files = imagesFrom([...(e.clipboardData?.items || [])].filter(i => i.kind === "file").map(i => i.getAsFile()));
      if (!files.length) return;           // gewone tekst plakken blijft gewoon werken
      e.preventDefault();
      await sendAll(files);
    });

    // Spraak: opnemen → omzetten naar tekst (in de taal van deze kant) → in het tekstvak, nalezen, dan Verstuur
    const micBtn = el.querySelector("[data-mic]");
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) micBtn.style.display = "none";
    let rec = null, chunks = [];
    micBtn.addEventListener("click", async () => {
      const T = side === "desk" ? L.nl : t();
      if (rec && rec.state === "recording") { rec.stop(); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
        const mimeType = types.find(x => MediaRecorder.isTypeSupported(x)) || "";
        rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
        chunks = [];
        rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        rec.onstop = async () => {
          stream.getTracks().forEach(x => x.stop());
          micBtn.classList.remove("mic-recording"); micBtn.innerHTML = ICON_MIC; micBtn.title = T.mic;
          micBtn.disabled = true; statusEl.textContent = T.micBusy; statusEl.className = "sup-photo-status";
          try {
            const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
            const lang = side === "desk" ? "nl" : langCode();
            const res = await fetch(`${TS_API}/transcribe?language=${lang}`, {
              method: "POST", headers: { "Content-Type": blob.type, "X-Auth-Token": authToken }, body: blob,
            });
            const data = await res.json();
            if (!res.ok || !data.text) throw new Error(data.error || res.status);
            ta.value = (ta.value ? ta.value + " " : "") + data.text.trim();
            ta.focus();
            statusEl.textContent = "";
          } catch (e) {
            statusEl.textContent = T.micErr; statusEl.className = "sup-photo-status sup-error";
          } finally { micBtn.disabled = false; }
        };
        rec.start();
        micBtn.classList.add("mic-recording"); micBtn.innerHTML = ICON_STOP; micBtn.title = T.micStop;
      } catch (e) {
        statusEl.textContent = T.micErr; statusEl.className = "sup-photo-status sup-error";
      }
    });

    // Camera: live beeld (pc, tablet, gsm); lukt dat niet → camera-app van het toestel
    el.querySelector("[data-cam]").addEventListener("click", async () => {
      const T = side === "desk" ? L.nl : t();
      const blob = await openCamera(T).catch(() => "fallback");
      if (blob === "fallback") { el.querySelector("[data-photo-capture]").click(); return; }
      if (blob && conv) await sendPhoto(blob, statusEl, side);
    });
  }

  // ── Foto's ─────────────────────────────────────────────────────────────────
  // Verkleinen in de browser (max. 1600 px, JPEG) → opladen
  async function shrink(file) {
    const img = await new Promise((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file);
    });
    const max = 1600, sc = Math.min(1, max / Math.max(img.width, img.height));
    const cv = document.createElement("canvas");
    cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(img.src);
    return await new Promise(res => cv.toBlob(res, "image/jpeg", 0.82));
  }
  async function sendPhoto(file, statusEl, side) {
    const T = side === "desk" ? L.nl : t();
    statusEl.textContent = T.sending; statusEl.className = "sup-photo-status";
    const cid = newCid();
    try {
      const blob = await shrink(file);
      const localUrl = URL.createObjectURL(blob);
      upsertMsg({ id: 0, cid, _local: true, sender: authUsername, text: "", photo: "local", _src: localUrl, ts: Date.now(), tr: {} });
      const res = await fetch(`${TS_API}/support/photo?convId=${encodeURIComponent(conv.id)}&cid=${cid}`, {
        method: "POST", headers: { "Content-Type": "image/jpeg", "X-Auth-Token": authToken }, body: blob,
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || res.status);
      statusEl.textContent = "";
    } catch (e) {
      document.querySelector(`[data-cid="${cid}"]`)?.remove();
      statusEl.textContent = `${T.photoErr} ${e.message || ""}`; statusEl.className = "sup-photo-status sup-error";
    }
  }

  // Cameravenster met live beeld (getUserMedia). Geeft een foto-blob terug, null bij annuleren,
  // of gooit een fout als er geen camera/toestemming is (dan valt de app terug op de camera-app).
  async function openCamera(T) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera api");
    // Gsm/tablet → achtercamera; pc → webcam (anders kiest Windows soms de gekoppelde gsm via "Koppeling met Windows")
    const touch = window.matchMedia("(pointer:coarse)").matches;
    let remembered = null;
    try { remembered = localStorage.getItem("sup_camera") || null; } catch {}
    let stream = null;
    const ov = document.createElement("div");
    ov.className = "sup-camera";
    ov.innerHTML = `<div class="sup-camera-box"><video autoplay playsinline muted></video>
      <div class="sup-camera-bar">
        <button type="button" class="ts-btn secondary ts-btn-sm" data-c="cancel">${esc(T.cancel)}</button>
        <select class="sup-camera-select" data-c="select" title="${esc(T.switchCam)}"></select>
        <button type="button" class="ts-btn primary" data-c="shoot">${ICON_CAM} ${esc(T.shoot)}</button>
      </div></div>`;
    const video = ov.querySelector("video");
    const sel = ov.querySelector('[data-c="select"]');
    const stop = () => stream && stream.getTracks().forEach(tr => tr.stop());
    const start = async deviceId => {
      stop();
      const v = deviceId ? { deviceId: { exact: deviceId } } : { facingMode: touch ? "environment" : "user" };
      stream = await navigator.mediaDevices.getUserMedia({ video: { ...v, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      video.srcObject = stream;
      return stream.getVideoTracks()[0]?.getSettings().deviceId || deviceId || "";
    };
    let current;
    try { current = await start(remembered); }
    catch (e) { if (!remembered) throw e; current = await start(null); }   // onthouden camera weg → standaard
    document.body.appendChild(ov);
    // Keuzelijst met alle camera's (namen zijn pas zichtbaar na toestemming)
    const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput");
    if (cams.length < 2) sel.style.display = "none";
    sel.innerHTML = cams.map((c, i) => `<option value="${esc(c.deviceId)}">${esc(c.label || "Camera " + (i + 1))}</option>`).join("");
    sel.value = current;
    return await new Promise(resolve => {
      const done = v => { stop(); ov.remove(); resolve(v); };
      ov.querySelector('[data-c="cancel"]').onclick = () => done(null);
      sel.onchange = async () => {
        try { current = await start(sel.value); try { localStorage.setItem("sup_camera", sel.value); } catch {} } catch {}
      };
      ov.querySelector('[data-c="shoot"]').onclick = () => {
        const cv = document.createElement("canvas");
        cv.width = video.videoWidth; cv.height = video.videoHeight;
        cv.getContext("2d").drawImage(video, 0, 0);
        cv.toBlob(b => done(b), "image/jpeg", 0.9);
      };
    });
  }

  // Foto ophalen met token in de header (niet in de URL) → lokale blob-URL
  const photoCache = new Map();
  async function photoUrl(key) {
    if (photoCache.has(key)) return photoCache.get(key);
    const res = await fetch(`${TS_API}/support/photo?key=${encodeURIComponent(key)}`, { headers: { "X-Auth-Token": authToken } });
    if (!res.ok) throw new Error(res.status);
    const u = URL.createObjectURL(await res.blob());
    photoCache.set(key, u);
    return u;
  }
  function openPhoto(src) {
    const ov = document.createElement("div");
    ov.className = "sup-lightbox";
    ov.innerHTML = `<img src="${src}" alt="">`;
    ov.addEventListener("click", () => ov.remove());
    document.body.appendChild(ov);
  }
  // Bericht tonen of bijwerken (zelfde id = bijwerken, bv. wanneer de vertaling binnenkomt)
  function upsertMsg(msg) {
    if (!conv) return;
    const side = conv.support.username === authUsername ? "desk" : "chat";
    const box = document.querySelector(`.sup-conv[data-side="${side}"] .sup-msgs`);
    if (!box) return;
    const T = side === "desk" ? L.nl : t();
    const myLang = side === "desk" ? "nl" : langCode();
    const mine = msg.sender === authUsername;
    // Lokale bubbel (nog niet bevestigd door server) → zelfde element hergebruiken zodra het echte id er is
    let wrap = msg.id ? box.querySelector(`[data-mid="${msg.id}"]`) : null;
    if (!wrap && msg.cid) wrap = box.querySelector(`[data-cid="${msg.cid}"]`);
    const isNew = !wrap;
    if (isNew) {
      wrap = document.createElement("div");
      // op volgorde van id invoegen; lokale bubbels altijd onderaan
      const next = msg.id ? [...box.children].find(c => c.dataset.mid && Number(c.dataset.mid) > msg.id) : null;
      box.insertBefore(wrap, next || null);
    }
    if (msg.id) { wrap.dataset.mid = msg.id; delete wrap.dataset.cid; } else if (msg.cid) wrap.dataset.cid = msg.cid;
    wrap.className = `msg ${mine ? "user" : "assistant"}`;
    const time = `<div class="sup-time">${timeStr(msg.ts)}${mine ? " " + ticks(msg) : ""}</div>`;

    if (msg.photo) {
      // Foto al getoond (lokaal voorbeeld of eerder geladen)? Dan enkel tijd/vinkjes bijwerken
      const existing = wrap.querySelector("img.sup-photo");
      if (existing && existing.src) {
        wrap.querySelector(".sup-time").outerHTML = time;
        if (isNew) box.scrollTop = box.scrollHeight;
        return;
      }
      if (msg.photo === "deleted") { wrap.innerHTML = `<div class="bubble"><i>📷</i>${time}</div>`; return; }
      wrap.innerHTML = `<div class="bubble sup-photo-bubble"><img class="sup-photo" alt="${esc(T.photo)}">${time}</div>`;
      const img = wrap.querySelector("img");
      if (msg._src) { img.src = msg._src; img.addEventListener("click", () => openPhoto(msg._src)); if (isNew) box.scrollTop = box.scrollHeight; return; }
      photoUrl(msg.photo).then(u => { img.src = u; img.addEventListener("click", () => openPhoto(u)); })
                         .catch(() => { img.replaceWith(document.createTextNode("📷 " + T.photoErr)); });
    } else {
      // Eigen bericht: zoals getypt. Bericht van de ander: vertaling in mijn taal (indien er een is)
      const trText = !mine && msg.tr && msg.tr[myLang];
      const showOrig = wrap.dataset.orig === "1";
      const body = trText && !showOrig ? trText : msg.text;
      const srcLang = msg.lang && msg.lang !== myLang ? ` (${esc(msg.lang.toUpperCase())})` : "";
      const toggle = trText
        ? `<a href="#" class="sup-toggle">${esc(showOrig ? T.trans : T.orig)}${showOrig ? "" : srcLang}</a>` : "";
      wrap.innerHTML = `<div class="bubble">${esc(body).replace(/\n/g, "<br>")}${toggle ? `<div class="sup-tr">${toggle}</div>` : ""}${time}</div>`;
      const a = wrap.querySelector(".sup-toggle");
      if (a) a.addEventListener("click", e => { e.preventDefault(); wrap.dataset.orig = showOrig ? "" : "1"; upsertMsg(msg); });
    }
    if (isNew) box.scrollTop = box.scrollHeight;
  }

  // Reset-knop (hoort bij SO!Crates) verbergen tijdens live gesprek en in de Support-tab
  function updateToolbar() {
    return; // toolbar is altijd verborgen (Reset zit in de invoerbalk van SO!Crates) → geen verspringen
    const tb = document.querySelector(".toolbar");
    if (!tb) return;
    const live = document.getElementById("tab-chat")?.classList.contains("sup-live") || (!stopped && chatMode === "live");
    const desk = document.getElementById("tab-support")?.classList.contains("active");
    tb.style.display = (live || desk) && !stopped ? "none" : "";
  }

  // ── Start / stop (aangeroepen vanuit index.html) ───────────────────────────
  window.supStart = function (profile) {
    info = profile || {};
    stopped = false; backoff = 1000; downSince = null;
    me = null; conv = null; selGroup = null; lastNotice = ""; lastError = ""; chatMode = "ai";
    histItems = null; histQuery = ""; histOpen = null; lastClosedForNote = null;
    roConv = null; roFrom = null; myHist = null; rendered.ro = null;
    ovLive = null; ovStats = null; ovOpenSup = null; clearInterval(ovTimer); auditData = null; auditMsg = "";
    rendered.chat = rendered.desk = null;
    const old = ws; ws = null;
    if (old) { try { old.close(); } catch {} }
    clearTimeout(reconnectTimer);
    render(); updateAppBadge();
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
    document.getElementById("tab-chat")?.classList.remove("sup-live", "mode-ai", "mode-live");
    const cm = document.getElementById("chat-mode"); if (cm) cm.innerHTML = "";
    badge(false);
    updateAppBadge();
    updateToolbar();
  };

  // Taalwissel → installateurskant opnieuw tekenen (lopend gesprek blijft staan)
  document.getElementById("language")?.addEventListener("change", () => {
    send({ type: "lang", lang: langCode() });
    rendered.chat = null; renderChat();
  });
  // Bij elke tabwissel de Reset-knop juist tonen/verbergen en zichtbare berichten bevestigen
  document.querySelectorAll(".tab-btn").forEach(b => b.addEventListener("click", () => setTimeout(() => { updateToolbar(); ackVisible(); }, 0)));
  document.addEventListener("visibilitychange", ackVisible);
  window.addEventListener("focus", () => {
    if (supportLooking()) { clearInterval(titleTimer); document.title = baseTitle; }
    ackVisible();
  });
  // Support-tab openen → badge weg
  document.getElementById("tab-btn-support")?.addEventListener("click", () => {
    badge(false);
    if (canArchive() && !histOpen) loadHistory();
    if (canStats()) { loadStats(); send({ type: "overviewGet" }); }
    if (authRole === "admin") send({ type: "audit" });
  });
})();

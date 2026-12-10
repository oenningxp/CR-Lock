/* global browser, CRFilter */
"use strict";

const DEFAULTS = { enabled: true, maxHeight: 0 }; // 0 = maior disponível
let settings = { ...DEFAULTS };
const lastByTab = {}; // tabId -> altura escolhida

browser.storage.local.get(DEFAULTS).then((s) => (settings = s));
browser.storage.onChanged.addListener((ch) => {
  for (const k of Object.keys(ch)) settings[k] = ch[k].newValue;
});

function fromCrunchyroll(details) {
  const src = details.documentUrl || details.originUrl || "";
  return /^https?:\/\/([a-z0-9-]+\.)*crunchyroll\.com\//i.test(src);
}

function kindOf(url) {
  const path = url.split("?")[0].toLowerCase();
  if (path.endsWith(".mpd")) return "mpd";
  if (path.endsWith(".m3u8")) return "m3u8";
  return null;
}

function setBadge(tabId, height) {
  if (tabId < 0) return;
  lastByTab[tabId] = height;
  const txt = height ? String(height) : "";
  browser.browserAction.setBadgeText({ tabId, text: txt });
  browser.browserAction.setBadgeBackgroundColor({ tabId, color: "#F47521" });
}

function onRequest(details) {
  if (!settings.enabled) return;
  const kind = kindOf(details.url);
  if (!kind || !fromCrunchyroll(details)) return;

  const filter = browser.webRequest.filterResponseData(details.requestId);
  const chunks = [];

  filter.ondata = (e) => chunks.push(new Uint8Array(e.data));

  filter.onstop = () => {
    let total = 0;
    for (const c of chunks) total += c.length;
    const all = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) { all.set(c, off); off += c.length; }

    try {
      const text = new TextDecoder("utf-8").decode(all);
      const r = kind === "mpd"
        ? CRFilter.filterMpd(text, settings.maxHeight, DOMParser, XMLSerializer)
        : CRFilter.filterM3u8(text, settings.maxHeight);

      if (r.changed) {
        filter.write(new TextEncoder().encode(r.text));
        console.log(`[CR-Lock] ${kind} filtrado → ${r.height}p`, details.url);
      } else {
        filter.write(all);
      }
      if (r.height) setBadge(details.tabId, r.height);
    } catch (err) {
      console.error("[CR-Lock] erro, mandando original:", err);
      filter.write(all);
    }
    filter.close();
  };

  filter.onerror = () => console.warn("[CR-Lock] filtro falhou:", filter.error);
}

browser.webRequest.onBeforeRequest.addListener(
  onRequest,
  { urls: ["<all_urls>"], types: ["xmlhttprequest", "other"] },
  ["blocking"]
);

browser.tabs.onRemoved.addListener((id) => delete lastByTab[id]);

browser.runtime.onMessage.addListener((msg, sender) => {
  if (msg && msg.type === "lastHeight") return Promise.resolve(lastByTab[msg.tabId] || 0);
});

// Quando o Firefox baixar uma versão nova, aplica na hora (sem esperar reiniciar o navegador).
browser.runtime.onUpdateAvailable.addListener((details) => {
  console.log("[CR-Lock] atualizando para", details.version);
  browser.runtime.reload();
});

/* global browser */
"use strict";
const $ = (id) => document.getElementById(id);

browser.storage.local.get({ enabled: true, maxHeight: 0 }).then((s) => {
  $("enabled").checked = s.enabled;
  $("maxHeight").value = String(s.maxHeight);
});

$("enabled").addEventListener("change", (e) => browser.storage.local.set({ enabled: e.target.checked }));
$("maxHeight").addEventListener("change", (e) => browser.storage.local.set({ maxHeight: +e.target.value }));

browser.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
  if (!tab) return;
  browser.runtime.sendMessage({ type: "lastHeight", tabId: tab.id }).then((h) => {
    if (!h) return;
    const b = document.createElement("b");
    b.textContent = h + "p";
    $("status").replaceChildren("Travado em ", b, " nesta aba.");
  });
});

// ---- Atualização ----
const REPO = "oenningxp/CR-Lock";
const LATEST_XPI = `https://github.com/${REPO}/releases/latest/download/CR-Lock.xpi`;
const current = browser.runtime.getManifest().version;
$("ver").textContent = "v" + current;

function newer(a, b) {
  const pa = a.split(".").map(Number), pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d > 0;
  }
  return false;
}

let latestFound = null;

$("update").addEventListener("click", async () => {
  const btn = $("update");
  const msg = $("updMsg");
  if (latestFound) {
    // Abre o .xpi: o Firefox mostra o aviso "Atualizar" da própria extensão.
    browser.tabs.create({ url: LATEST_XPI });
    window.close();
    return;
  }
  btn.disabled = true;
  msg.textContent = "Verificando…";
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { cache: "no-store" });
    if (!r.ok) throw new Error("GitHub respondeu " + r.status);
    const latest = (await r.json()).tag_name.replace(/^v/, "");
    if (newer(latest, current)) {
      latestFound = latest;
      msg.textContent = `Versão ${latest} disponível!`;
      btn.textContent = `Atualizar para ${latest}`;
    } else {
      msg.textContent = "Você já está na versão mais nova.";
    }
  } catch (e) {
    msg.textContent = "Não deu para verificar: " + e.message;
  }
  btn.disabled = false;
});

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
$("ver").textContent = "v" + browser.runtime.getManifest().version;

$("update").addEventListener("click", async () => {
  const btn = $("update");
  const msg = $("updMsg");
  btn.disabled = true;
  msg.textContent = "Verificando…";
  try {
    const r = await browser.runtime.requestUpdateCheck();
    if (r.status === "update_available") {
      msg.textContent = `Versão ${r.version} encontrada! Instalando…`;
      // O background recarrega a extensão assim que o download terminar.
    } else if (r.status === "throttled") {
      msg.textContent = "Muitas verificações seguidas. Tente de novo em alguns minutos.";
      btn.disabled = false;
    } else {
      msg.textContent = "Você já está na versão mais nova.";
      btn.disabled = false;
    }
  } catch (e) {
    msg.textContent = "Não deu para verificar: " + e.message;
    btn.disabled = false;
  }
});

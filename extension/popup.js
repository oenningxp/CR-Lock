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

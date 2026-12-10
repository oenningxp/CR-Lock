/*
 * Lógica pura de filtragem dos manifestos de vídeo.
 * - DASH (.mpd): em cada AdaptationSet de vídeo, mantém só a melhor Representation
 *   (maior altura que não passe do limite escolhido; desempate por bitrate).
 * - HLS (.m3u8 master): mantém só as variantes da melhor resolução.
 */
(function (root) {
  "use strict";

  function isVideoSet(set) {
    const ct = (set.getAttribute("contentType") || "").toLowerCase();
    const mt = (set.getAttribute("mimeType") || "").toLowerCase();
    if (ct === "video" || mt.startsWith("video")) return true;
    if (ct || mt) return false;
    const reps = byLocalName(set, "Representation");
    return reps.some((r) => {
      const m = (r.getAttribute("mimeType") || "").toLowerCase();
      return m.startsWith("video") || r.hasAttribute("height");
    });
  }

  function byLocalName(parent, name) {
    const out = [];
    const kids = parent.childNodes;
    for (let i = 0; i < kids.length; i++) {
      const n = kids[i];
      if (n.nodeType === 1 && (n.localName || n.nodeName.split(":").pop()) === name) out.push(n);
    }
    return out;
  }

  function descendants(doc, name) {
    let list = doc.getElementsByTagNameNS("*", name);
    if (!list || list.length === 0) list = doc.getElementsByTagName(name);
    return Array.from(list);
  }

  /** Escolhe a melhor representação respeitando maxHeight (0 = sem limite). */
  function pickBest(items, maxHeight) {
    let pool = items.filter((it) => !maxHeight || !it.height || it.height <= maxHeight);
    if (pool.length === 0) {
      // Nada abaixo do limite: pega a menor que existir.
      const minH = Math.min(...items.map((it) => it.height || Infinity));
      pool = items.filter((it) => (it.height || Infinity) === minH);
    }
    pool.sort((a, b) => (b.height - a.height) || (b.bandwidth - a.bandwidth));
    return pool[0];
  }

  function filterMpd(text, maxHeight, DOMParserImpl, XMLSerializerImpl) {
    const doc = new DOMParserImpl().parseFromString(text, "application/xml");
    if (descendants(doc, "parsererror").length) return { changed: false, text };

    let changed = false;
    let chosenHeight = 0;

    for (const set of descendants(doc, "AdaptationSet")) {
      if (!isVideoSet(set)) continue;
      const reps = byLocalName(set, "Representation");
      if (reps.length <= 1) {
        if (reps[0]) chosenHeight = Math.max(chosenHeight, +reps[0].getAttribute("height") || 0);
        continue;
      }
      const items = reps.map((el) => ({
        el,
        height: parseInt(el.getAttribute("height") || set.getAttribute("height") || "0", 10),
        bandwidth: parseInt(el.getAttribute("bandwidth") || "0", 10),
      }));
      const best = pickBest(items, maxHeight);
      for (const it of items) {
        if (it !== best) {
          set.removeChild(it.el);
          changed = true;
        }
      }
      chosenHeight = Math.max(chosenHeight, best.height);
      // Ajusta limites declarados no AdaptationSet para não confundir o player.
      ["maxHeight", "minHeight", "maxWidth", "minWidth", "maxBandwidth", "minBandwidth"].forEach((a) => {
        if (set.hasAttribute(a)) set.removeAttribute(a);
      });
    }

    if (!changed) return { changed: false, text, height: chosenHeight };
    return { changed: true, text: new XMLSerializerImpl().serializeToString(doc), height: chosenHeight };
  }

  function filterM3u8(text, maxHeight) {
    if (!/#EXT-X-STREAM-INF/i.test(text)) return { changed: false, text };
    const lines = text.split(/\r?\n/);
    const variants = [];
    for (let i = 0; i < lines.length; i++) {
      if (/^#EXT-X-STREAM-INF/i.test(lines[i])) {
        const res = /RESOLUTION=(\d+)x(\d+)/i.exec(lines[i]);
        const bw = /[:,]BANDWIDTH=(\d+)/i.exec(lines[i]);
        let j = i + 1;
        while (j < lines.length && (lines[j].trim() === "" || lines[j].startsWith("#"))) j++;
        variants.push({ start: i, end: j, height: res ? +res[2] : 0, bandwidth: bw ? +bw[1] : 0 });
        i = j;
      }
    }
    if (variants.length <= 1) return { changed: false, text };
    const best = pickBest(variants, maxHeight);
    const drop = new Set();
    for (const v of variants) {
      if (v.height !== best.height) for (let k = v.start; k <= v.end; k++) drop.add(k);
    }
    if (drop.size === 0) return { changed: false, text, height: best.height };
    return { changed: true, text: lines.filter((_, k) => !drop.has(k)).join("\n"), height: best.height };
  }

  root.CRFilter = { filterMpd, filterM3u8, pickBest };
  if (typeof module !== "undefined") module.exports = root.CRFilter;
})(typeof globalThis !== "undefined" ? globalThis : this);

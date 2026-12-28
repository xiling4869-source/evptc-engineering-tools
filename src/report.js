// Standalone A4 reports. All text is encoded before it enters the PDF streams.
(() => {
  "use strict";
  const W = 595.28, H = 841.89, LEFT = 42, RIGHT = W - LEFT, BODY = RIGHT - LEFT;
  const NAVY = ".049 .126 .228", BLUE = ".045 .349 .847", MUTED = ".289 .368 .46";
  const LINE = ".837 .869 .912", PALE = ".935 .958 .992";
  const number = x => +x.toFixed(3);
  const hex = n => n.toString(16).padStart(2, "0");
  const utf16 = s => s.split("").map(c => c.charCodeAt(0).toString(16).padStart(4, "0")).join("");
  const stream = body => "<< /Length " + body.length + " >>\nstream\n" + body + "\nendstream";

  // Helvetica regular and bold advance widths, 1/1000 em, starting at space.
  const widths = [
    [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,
     1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,
     333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
    [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,
     975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,
     333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]
  ];
  const win = new Map(Array.from("€·‚ƒ„…†‡ˆ‰Š‹Œ·Ž··‘’“”•–—˜™š›œ·žŸ", (c,i) => [c, i + 128]));
  // Symbol font substitutions differ across viewers. Use vector paths for
  // engineering symbols, with Unicode maps for copying and searching.
  const symbols = new Map([
    ["Δ",690,"25 0 m 345 716 l 665 0 l h 154 79 m 536 79 l 345 538 l h f*"],
    ["ρ",570,"65 -199 m 65 240 l 65 414 155 538 306 538 c 445 538 537 427 537 264 c 537 97 444 -11 313 -11 c 235 -11 188 18 150 66 c 150 -199 l h 150 256 m 150 130 211 59 302 59 c 399 59 450 146 450 264 c 450 391 397 469 301 469 c 207 469 150 386 150 256 c h f*"],
    ["−",584,"48 213 488 73 re f"],
    ["→",950,"64 257 760 67 re f 610 36 m 870 291 l 610 546 l 566 499 l 761 291 l 566 81 l h f"],
    ["≈",584,"64 w 38 337 m 228 568 388 154 546 398 c S 38 136 m 228 367 388 -47 546 197 c S"],
    ["≥",584,"66 w 54 593 m 512 391 l 54 183 l S 45 27 491 64 re f"],
    ["≤",584,"66 w 530 593 m 72 391 l 530 183 l S 45 27 491 64 re f"]
  ].map(([c, width, path]) => [c, { width, proc: stream(width + " 0 d0\n" + path) }]));

  function cmap(entries) {
    const pairs = entries.map(([code, c]) => "<" + hex(code) + "> <" + utf16(c) + ">");
    const groups = [];
    while (pairs.length) {
      const part = pairs.splice(0, 100);
      groups.push(part.length + " beginbfchar\n" + part.join("\n") + "\nendbfchar");
    }
    return stream("/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n" +
      "/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n" +
      "/CMapName /EVUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<00> <ff>\nendcodespacerange\n" +
      groups.join("\n") + "\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend");
  }

  // For contact names outside WinAnsi, embed only the required glyph masks.
  // A ToUnicode mapping keeps the original code points available to PDF readers.
  function extraGlyph(c, index) {
    const entry = { c, code: index % 240 + 1, font: "U" + Math.floor(index / 240) };
    if (symbols.has(c)) return { ...entry, ...symbols.get(c) };
    const canvas = document.createElement("canvas");
    const font = '64px Arial, "Microsoft YaHei", sans-serif';
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.font = font;
    const width = Math.round(ctx.measureText(c).width * 1000 / 64);
    const w = canvas.width = Math.ceil((width * .064 + 24) / 8) * 8;
    canvas.height = 96;
    ctx.font = font;
    ctx.fillText(c, 12, 68);
    const pixels = ctx.getImageData(0, 0, w, 96).data;
    let bits = "";
    for (let i = 3; i < pixels.length; i += 32) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = 2 * byte + (pixels[i + 4 * j] > 95 ? 1 : 0);
      bits += hex(byte);
    }
    const proc = stream(width + " 0 d0\nq " + (w * 1000 / 64) + " 0 0 1500 -187.5 -437.5 cm\n" +
      "BI /W " + w + " /H 96 /IM true /BPC 1 /D [1 0] /F /AHx ID\n" + bits + ">\nEI\nQ");
    return { ...entry, width, proc };
  }

  function pdf({title, subtitle, sections = [], notes = []}) {
    const objects = [null, null], extras = new Map();
    const add = obj => objects.push(obj) + " 0 R";
    function glyph(c, bold) {
      const u = c.codePointAt(0);
      const code = u < 127 || (u >= 160 && u <= 255) ? u : win.get(c);
      if (code !== undefined) {
        const plain = c.normalize("NFD").charCodeAt(0) - 32;
        const width = widths[+bold][plain] ?? (code === 176 ? 400 : code === 183 ? 278 : 1000);
        return { font: bold ? "B" : "R", code, width };
      }
      if (!extras.has(c)) extras.set(c, extraGlyph(c, extras.size));
      return extras.get(c);
    }

    const pages = [];
    let page, y;
    const rect = (x, top, w, h, color) =>
      page.push(color + " rg " + number(x) + " " + number(H-top-h) + " " + number(w) + " " + number(h) + " re f");
    function text(str, x, baseline, size, color = NAVY, bold = false, alignRight = false) {
      let font, cmd = "", run = "", width = 0;
      for (const c of str) {
        const g = glyph(c, bold);
        if (g.font !== font) {
          if (run) cmd += "<" + run + "> Tj ";
          font = g.font;
          cmd += "/" + font + " " + size + " Tf ";
          run = "";
        }
        run += hex(g.code);
        width += g.width * size / 1000;
      }
      if (run) page.push("BT " + color + " rg " + number(x - (alignRight ? width : 0)) + " " +
        number(H-baseline) + " Td " + cmd + "<" + run + "> Tj ET");
    }

    function wrap(value, maxWidth, size, bold = false) {
      const paragraphs = String(value ?? "").normalize().replace(/\r\n?/g, "\n")
        .replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/g, " ").trim().split("\n");
      const lines = [], limit = maxWidth * 1000 / size;
      for (const p of paragraphs) {
        let line = "", used = 0;
        for (const word of p.trim().split(/\s+/)) {
          const chars = Array.from(word), advances = chars.map(c => glyph(c, bold).width);
          const length = advances.reduce((a,b) => a + b, 0);
          if (line && used + 278 + length > limit) {
            lines.push(line); line = ""; used = 0;
          }
          if (line) { line += " "; used += 278; }
          chars.forEach((c, i) => {
            if (used + advances[i] > limit && line) { lines.push(line); line = ""; used = 0; }
            line += c;
            used += advances[i];
          });
        }
        lines.push(line);
      }
      return lines;
    }

    const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    function nextPage() {
      page = [];
      pages.push(page);
      rect(LEFT, 30, 4, 19, BLUE);
      text("EVLINK", LEFT+12, 46, 18, NAVY, true);
      rect(LEFT+92, 32, .8, 15, LINE);
      text("Engineering Tools", LEFT+105, 44, 11, MUTED);
      text(date, RIGHT, 44, 9, MUTED, false, true);
      rect(LEFT, 63, BODY, .8, LINE);
      y = 77;
    }
    nextPage();
    const bottom = 774;
    // Use a tighter row gap for reports with two complete coolant loops.
    const dense = sections.reduce((n, s) => n + s.rows.length, 0) >= 19;
    const gap = dense ? 5 : 9;
    const sectionGap = dense ? 10 : 14;
    function paragraph(value, size, leading, color, bold) {
      for (const line of wrap(value, BODY, size, bold)) {
        if (y + leading > bottom) nextPage();
        text(line, LEFT, y + size, size, color, bold);
        y += leading;
      }
    }
    paragraph(title || "Engineering report", 22, 29, NAVY, true);
    if (subtitle) { y += 4; paragraph(subtitle, 10, 14, MUTED, false); }

    function group(name, rows, isNote = false) {
      if (!rows?.length) return;
      const heading = wrap(name, BODY-28, 11, true);
      const headHeight = heading.length * 14 + 10;
      function header(cont) {
        rect(LEFT, y, BODY, headHeight, PALE);
        rect(LEFT, y, 2.5, headHeight, BLUE);
        heading.forEach((line,i) => text(line, LEFT+10, y+16+i*14, 11, NAVY, true));
        y += headHeight;
        if (cont) { text("Continued", LEFT+10, y+12, 8, BLUE, true); y += 17; }
      }
      if (y + sectionGap + headHeight + 35 > bottom) nextPage();
      else y += sectionGap;
      header(false);
      rows.forEach(([key, value], rowIndex) => {
        const label = isNote ? [] : wrap(key, 146, 9.5);
        const valueX = LEFT + (isNote ? 22 : 172);
        const lines = wrap(value, RIGHT - valueX - 9, 10);
        const count = Math.max(label.length, lines.length);
        let start = 0;
        while (start < count) {
          let room = Math.floor((bottom - y - gap) / 13);
          if (room < 1 || (start === 0 && rowIndex > 0 && count > room && count <= 8)) {
            nextPage();
            header(true);
            room = Math.floor((bottom - y - gap) / 13);
            if (room < 1) throw new Error("Use a shorter section heading.");
          }
          const end = Math.min(count, start + room);
          if (isNote && !start) rect(LEFT + 10, y + 10, 3, 3, BLUE);
          for (let i = start; i < end; i++) {
            const base = y + (dense ? 12 : 14) + 13 * (i - start);
            if (label[i]) text(label[i], LEFT + 10, base, 9.5, MUTED);
            if (lines[i]) text(lines[i], valueX, base, 10, isNote ? MUTED : NAVY);
          }
          y += (end - start) * 13 + gap;
          if (!isNote) rect(LEFT, y, BODY, .55, LINE);
          start = end;
        }
      });
    }
    sections.forEach(section => group(section.title, section.rows));
    group("Notes", notes.map(note => ["", note]), true);
    pages.forEach((commands, i) => {
      page = commands;
      rect(LEFT, 788, BODY, .8, LINE);
      text("EVLINK Electronics Co., Ltd.", LEFT, 807, 8.5, MUTED);
      text("www.evptc.com", LEFT+145, 807, 8.5, BLUE);
      text("Page " + (i + 1) + " of " + pages.length, RIGHT, 807, 8.5, MUTED, false, true);
    });

    const fonts = [
      "/R " + add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"),
      "/B " + add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>")
    ];
    const glyphs = Array.from(extras.values());
    for (let i = 0; i < glyphs.length; i += 240) {
      const pack = glyphs.slice(i, i + 240);
      const names = pack.map(g => "/g" + g.code);
      const procs = pack.map((g, j) => names[j] + " " + add(g.proc));
      const map = add(cmap(pack.map(g => [g.code, g.c])));
      fonts.push("/" + pack[0].font + " " + add("<< /Type /Font /Subtype /Type3 /FontBBox [-188 -438 3000 1063]" +
        " /FontMatrix [.001 0 0 .001 0 0] /FirstChar 1 /LastChar " + pack.length +
        " /Widths [" + pack.map(g => g.width).join(" ") + "] /CharProcs << " + procs.join(" ") + " >>" +
        " /Encoding << /Type /Encoding /Differences [1 " + names.join(" ") + "] >> /Resources << >> /ToUnicode " + map + " >>"));
    }
    const kids = pages.map(commands => add("<< /Type /Page /Parent 2 0 R /Contents " +
      add(stream(commands.join("\n"))) + " >>"));
    objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
    objects[1] = "<< /Type /Pages /Count " + pages.length + " /Kids [" + kids.join(" ") +
      "] /MediaBox [0 0 " + W + " " + H + "] /Resources << /Font << " + fonts.join(" ") + " >> >> >>";
    // All streams are ASCII, so byte offsets are identical to string positions.
    let data = "%PDF-1.4\n";
    const xref = ["0000000000 65535 f "];
    objects.forEach((obj,i) => {
      xref.push(String(data.length).padStart(10,"0") + " 00000 n ");
      data += (i+1) + " 0 obj\n" + obj + "\nendobj\n";
    });
    const offset = data.length;
    data += "xref\n0 " + xref.length + "\n" + xref.join("\n") + "\ntrailer\n<< /Size " + xref.length +
      " /Root 1 0 R >>\nstartxref\n" + offset + "\n%%EOF\n";
    return new Blob([data], { type: "application/pdf" });
  }

  window.Report = Object.freeze({ pdf });
})();

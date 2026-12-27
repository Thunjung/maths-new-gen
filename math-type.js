'use strict';
// Shows maths the way a textbook prints it. The text itself stays as typed ("x/14"),
// so answers, the Google Sheet and screen readers still get the same words.
//   x/14  ->  x over 14        x  ->  italic x        12500  ->  12,500
// On the main site (index.html) it only touches questions and answers, and also tidies
// what people type on a keyboard:  - * >= x^2  ->  − × ≥ x²
window.MNGMath = (() => {
  const css = `
mt-t{pointer-events:none}
mt-v{font-family:"Cambria Math","STIX Two Text","Times New Roman",serif;font-style:italic;font-size:1.1em;line-height:1}
mt-f{position:relative;display:inline-flex;flex-direction:column;align-items:stretch;vertical-align:middle;margin:0 .14em;font-size:.92em;line-height:1.2;text-align:center;white-space:nowrap}
mt-f>mt-a,mt-f>mt-b{display:block;padding:0 .22em}
mt-f>mt-b{border-top:.085em solid currentColor}
mt-h{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
mt-n::before{content:","}
mt-t sup{font-size:.68em;line-height:0;vertical-align:super}`;
  const practicePage = /-practice\.html$/.test(location.pathname);
  const mainSite = !!document.getElementById('app');
  // Places on the main site that show questions and answers.
  const places = '.prose,.lesson-body h2,.lesson-body ~ .muted,.choices label,.idea-slide,.idea-options,.idea-bars,.idea-why,.idea-texts,.idea-question h3,.idea-question strong,.idea-student [data-slot="answer"]';
  const skip = 'script,style,textarea,input,option,title,desc,metadata,code,mt-t,.v,.mng-top,[contenteditable]';

  const part = String.raw`\([^()/]{1,24}\)|\d+(?:\.\d+)?[a-z]?|[a-z]`;
  const pattern = new RegExp([
    `(${part})/(${part})`,        // 1, 2: fraction
    String.raw`\d[\d,]*(?:\.\d+)?`, // number, with its decimals
    String.raw`[A-Za-z]+`,         // letters
  ].join('|'), 'g');
  const products = /^(?:[a-z]|mx|xy|ab|ac|bc)$/;
  const yearWord = /(?:ปี|พ\.ศ\.|ค\.ศ\.)\s*$/;
  const unitWord = /^\s*(?:[×÷+−=/]|บาท|เมตร|เซน|มิลลิ|กิโล|กรัม|ลิตร|ม\.|ซม\.|คน|ใบ|แผ่น)/;

  function isFraction(text, start, end, top, bottom) {
    const before = text.slice(0, start), after = text.slice(end);
    if (/[\w./)]$/.test(before) || /^(?:[\w/(]|\.\d)/.test(after)) return false;
    if (/[a-z]/.test(top + bottom)) return !(mainSite && /^(?:m\/s|g\/l|m\/h)$/.test(`${top}/${bottom}`));
    // From here on both parts are plain numbers, which may also be a count (3/5 ข้อ) or a class (ม.1/2).
    if (/^\s*(?:ข้อ|ใบ|คะแนน|คน)/.test(after)) return false;
    if (practicePage) return !/ม\.?\s*$/.test(before);
    if (mainSite) return !/(?:ม\.?|ที่|ห้อง|ข้อ|หน้า|เทอม|ใบงาน|บท|หน่วย|ชุด)\s*$/.test(before);
    return !/(?:^|[(·]|ขั้น|ดีที่สุด)\s*$/.test(before);
  }
  function isLarge(text, start, end, digits) {
    if (mainSite || !/^\d{4,}$/.test(digits) || digits[0] === '0') return false;
    if (/[\w.,#ก-๙]$/.test(text.slice(0, start)) || yearWord.test(text.slice(0, start))) return false;
    const couldBeYear = digits.length === 4 && /^(?:19|20|24|25|26)/.test(digits);
    return !couldBeYear || /[×÷+−=]\s*$/.test(text.slice(0, start)) || unitWord.test(text.slice(end));
  }
  // An English sentence is not maths: "a cat" keeps its plain "a".
  const isVariable = (text, start, end, letters) => products.test(letters) &&
    !/[A-Za-z]{2}\s$|[&#/]$/.test(text.slice(0, start)) && !/^(?:\s[A-Za-z]{2}|[’'/])/.test(text.slice(end));

  const typed = text => text
    .replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/!=/g, '≠')
    .replace(/(\d)\s*\*\s*(?=[\d(])/g, '$1 × ').replace(/(\d)(\s*)[xX](\s*)(?=\d)/g, '$1$2×$3')
    .replace(/(^|[\s(=+×÷,<>≤≥:/])-(?=\d|[a-z](?![A-Za-z]))/g, '$1−')
    .replace(/([\da-z)]) - (?=[\d(]|[a-z](?![A-Za-z]))/g, '$1 − ');

  function build(doc, text) {
    const box = doc.createElement('mt-t');
    const add = (parent, tag, content) => {const el = doc.createElement(tag); el.append(content); parent.append(el); return el;};
    const thousands = (parent, digits) => {
      const groups = digits.replace(/\B(?=(?:\d{3})+$)/g, ',').split(',');
      parent.append(groups[0]);
      groups.slice(1).forEach(group => add(parent, 'mt-n', group));
    };
    const side = (parent, tag, content) => {
      const el = doc.createElement(tag), inner = /^\((.*)\)$/.exec(content);
      if (inner) {add(el, 'mt-h', '('); write(el, inner[1]); add(el, 'mt-h', ')');} else write(el, content);
      parent.append(el);
    };
    let changed = false;
    function write(parent, piece) {
      let done = 0, match;
      const find = new RegExp(pattern);
      while ((match = find.exec(piece))) {
        const [all, top, bottom] = match, start = match.index;
        let end = start + all.length;
        if (top) {
          if (!isFraction(piece, start, end, top, bottom)) {
            // Not a fraction: read its first part again on its own.
            end = start + (/^(?:\d+(?:\.\d+)?|[a-z])/.exec(all)?.[0].length || 1);
            find.lastIndex = end;
            const letter = piece.slice(start, end);
            if (!/^[a-z]$/.test(letter) || !isVariable(piece, start, end, letter)) continue;
            parent.append(piece.slice(done, start)); add(parent, 'mt-v', letter);
          } else {
            parent.append(piece.slice(done, start));
            const fraction = add(parent, 'mt-f', '');
            side(fraction, 'mt-a', top); add(fraction, 'mt-h', '/'); side(fraction, 'mt-b', bottom);
          }
        } else if (/^\d/.test(all)) {
          if (!isLarge(piece, start, end, all)) continue;
          parent.append(piece.slice(done, start)); thousands(parent, all);
        } else {
          if (!isVariable(piece, start, end, all)) continue;
          parent.append(piece.slice(done, start)); add(parent, 'mt-v', all);
        }
        done = end; changed = true;
      }
      parent.append(piece.slice(done));
    }
    if (mainSite) {
      // x^2 and x^(n + 1)
      const power = /([\da-z)])\^(\d+|[a-z](?![A-Za-z])|\([^()]*\))/g;
      let done = 0, match;
      while ((match = power.exec(text))) {
        write(box, text.slice(done, match.index + 1));
        write(add(box, 'sup', ''), match[2].replace(/^\((.*)\)$/, '$1'));
        done = power.lastIndex; changed = true;
      }
      write(box, text.slice(done));
    } else write(box, text);
    return changed ? box : null;
  }

  // Pictures (SVG) cannot hold the elements above: letters become italic and long numbers get commas.
  function drawn(node, text) {
    const doc = node.ownerDocument, box = doc.createDocumentFragment();
    let done = 0, match, changed = false;
    const find = /\d[\d,]*(?:\.\d+)?|[A-Za-z]+/g;
    while ((match = find.exec(text))) {
      const [all] = match, start = match.index, end = start + all.length;
      const letter = isVariable(text, start, end, all);
      if (!letter && !isLarge(text, start, end, all)) continue;
      box.append(text.slice(done, start));
      if (letter) {
        const el = doc.createElementNS('http://www.w3.org/2000/svg', 'tspan');
        el.setAttribute('class', 'v');
        el.setAttribute('style', 'font-family:"Cambria Math","STIX Two Text","Times New Roman",serif;font-style:italic');
        el.append(all); box.append(el);
      } else box.append(all.replace(/\B(?=(?:\d{3})+$)/g, ','));
      done = end; changed = true;
    }
    if (changed) {box.append(text.slice(done)); node.replaceWith(box);}
  }

  function set(node) {
    const parent = node.parentElement;
    if (!parent || !/[a-z*^]|\d{4}|\d\/|[-<>!]/.test(node.data) || parent.closest(skip)) return;
    if (parent.namespaceURI.endsWith('svg')) {if (!mainSite) drawn(node, node.data); return;}
    if (mainSite && (!parent.closest(places) || /https?:/.test(node.data))) return;
    const text = mainSite ? typed(node.data) : node.data;
    const box = build(node.ownerDocument, text);
    if (box) node.replaceWith(box); else if (text !== node.data) node.data = text;
  }
  function setAll(root) {
    if (root.nodeType === 3) return set(root);
    if (root.nodeType !== 1 || !root.isConnected) return;
    const walk = root.ownerDocument.createTreeWalker(root, 4), nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(set);
  }
  function watch(doc) {
    const style = doc.createElement('style');
    style.textContent = css; doc.head.append(style);
    const observer = new MutationObserver(changes => {
      for (const change of changes) {
        if (change.type === 'characterData') set(change.target);
        else change.addedNodes.forEach(node => {if (node.isConnected) setAll(node);});
      }
      observer.takeRecords();
    });
    setAll(doc.body);
    observer.observe(doc.body, {childList: true, subtree: true, characterData: true});
  }
  watch(document);
  return {watch};
})();

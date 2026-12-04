// 结果分享卡：把当前器物画面 + 签文排成一张竖版图片（1080 宽），先在抽屉里预览，再交给系统分享。
// 免费版在器物画面上铺一层淡淡的「来感觉」水印，Pro 无水印。卡片始终用明快的浅色配色，和皮肤无关。
//
// openShareCard(platform, text, { title, image }) → Promise<'shared'|'copied'|'failed'>，与 ctx.share 同形，
// 所以 17 个玩法原有的「分享」按钮不用改。没有器物画布的玩法用 image 传自己的配图（见 share-art.js）。
import { h, button, sheet, toast } from './kit.js';
import { openPaywall } from './paywall.js';

export const CARD_W = 1080;
const PAD = 72;
const FONT = '"PingFang SC", "SF Pro Rounded", "Hiragino Sans GB", system-ui, sans-serif';
const C = { ink: '#2b2240', soft: '#6b6585', red: '#e8463c', redDeep: '#b8302a', gold: '#ffc93c', cream: '#fffaf0', sky: '#eaf6ff', edge: 'rgba(43,34,64,.12)' };
const SIGN_RE = /^\s*——/;
// 行首不放的标点（避头）
const NO_START = new Set('，。、；：？！）」』》〉】,.;:?!)%·…'.split(''));

/** 把分享文字拆成标题、副标题、正文行。第一行「【标题】副标题」，末行「—— 来感觉 …」签名去掉。 */
export function parseShare(text) {
  const rows = String(text || '').split('\n').map((s) => s.trim()).filter(Boolean).filter((s) => !SIGN_RE.test(s));
  if (!rows.length) return { heading: '来感觉', sub: '', lines: [] };
  const m = rows[0].match(/^【(.+?)】\s*(.*)$/);
  if (m) return { heading: m[1], sub: m[2], lines: rows.slice(1) };
  return { heading: rows[0], sub: '', lines: rows.slice(1) };
}

/**
 * 按宽度折行。measure(s) 返回像素宽。中文逐字折，连续的英文单词与数字尽量不拆，行首不放标点。
 * 用空格隔开的短词（黄历宜忌「修饰垣墙 平治道涂」、四柱「乙亥 壬午」）2 到 5 字整词不拆（第 76 轮）。
 * 12 字以内的全角括注（姻缘「（天喜临门 · 夫妻宫逢冲）」）整段不拆，放不下就整段换到下一行，不留「逢冲）」孤字（第 79 轮）。
 */
export function wrapText(text, maxWidth, measure) {
  const tokens = String(text).match(/[A-Za-z0-9'’.\-]+\s*|(?<=^|[\s：:])[㐀-鿿]{2,5}(?=\s|$)\s*|（[^（）\n]{1,12}）|\s+|./gu) || [];
  const out = [];
  let line = '';
  for (const tok of tokens) {
    const next = line + tok;
    if (!line || measure(next.trimEnd()) <= maxWidth) { line = next; continue; }
    // 标点悬挂：允许一个标点伸出行尾（卡片两侧还有 48 像素内边距）
    if (NO_START.has(tok[0]) && tok.length === 1 && measure(line.trimEnd()) <= maxWidth) { line = next; continue; }
    out.push(line.trimEnd());
    line = tok.trimStart();
  }
  if (line.trim()) out.push(line.trimEnd());
  return noWidow(out);
}

// 行尾不放的开括号（避尾）
const NO_END = new Set('「『（《〈【(“‘'.split(''));
const HAN_CH = /[㐀-鿿]/;
/**
 * 末行孤字（第 81 轮）：生肖「今日一句」折出「了」。」一行只剩一个字带两个标点。
 * 末行除标点外只剩 1 个汉字时，从上一行末尾挪一个汉字下来（上一行因此以开括号收尾时连括号一起挪），
 * 上一行至少留 4 个字。挪下来的字比原来少，宽度不会超。
 */
function noWidow(rows) {
  if (rows.length < 2) return rows;
  const last = [...rows[rows.length - 1]], core = last.filter((c) => !NO_START.has(c) && !/\s/.test(c));
  if (core.length !== 1 || !HAN_CH.test(core[0])) return rows;
  const prev = [...rows[rows.length - 2]];
  let k = prev.length;
  while (k > 0 && NO_END.has(prev[k - 1])) k--; // 上一行本来就以开括号收尾的，括号一起挪
  if (!HAN_CH.test(prev[k - 1] || '')) return rows;
  k--;
  while (k > 0 && NO_END.has(prev[k - 1])) k--;
  if (k < 4) return rows;
  return [...rows.slice(0, -2), prev.slice(0, k).join('').trimEnd(), prev.slice(k).join('') + last.join('')];
}

/**
 * 副标题整理（第 79 轮）：「朝向 0°」的 ° 在苹方里是全角字宽、右边空出半格，和后面的「 · 」连成一大段空白，
 * 卡片上改写成「0 度」。只改画在卡片上的字，「只分享文字」仍是原文。
 */
// 第 80 轮：卦符 ☰ 到 ☷ 在苹方里画得像两条短横，卡片上只留卦名「（坎）」，「只分享文字」仍是原文
export const tidySub = (s) => String(s || '').replace(/(\d)\s*°/g, '$1 度').replace(/\s*[\u2630-\u2637]/g, '');

/** 正文行数上限：超出的最后一行以「…」收尾。 */
export function clampLines(lines, max, measure, maxWidth) {
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1];
  while (last && measure(last + '…') > maxWidth) last = [...last].slice(0, -1).join('');
  kept[max - 1] = last + '…';
  return kept;
}

const HAN = /^[㐀-鿿]{3,9}$/;
/**
 * 签诗行（第 73 轮）：御神签的「甲 / 乙 / 丙 / 丁」两句一行、中间全角空格，灵签的「七言，七言。」整句一行。
 * 返回诗句行数组，不是签诗返回 null。只认纯汉字短句，所以风水「坎·文曲 / …」、塔罗关键词不会被当成诗。
 * 诗句单独成行，不再和解读一起逐字折行，免得最后一个字落到下一行。
 */
export function poemRows(line, maxWidth, measure) {
  const s = String(line).trim();
  if (!s.includes('/')) {
    const m = s.match(/^([㐀-鿿]{4,9})[，,]([㐀-鿿]{4,9})[。.]?$/);
    if (!m) return null;
    return measure(s) <= maxWidth ? [s] : [m[1] + '，', m[2] + '。'];
  }
  const segs = s.split('/').map((t) => t.trim());
  if (segs.length < 2 || segs.length > 6 || !segs.every((t) => HAN.test(t))) return null;
  const rows = [];
  for (let i = 0; i < segs.length; i += 2) {
    const pair = segs.slice(i, i + 2), joined = pair.join('　');
    if (measure(joined) <= maxWidth) rows.push(joined); else rows.push(...pair);
  }
  return rows;
}

export const KEY_GAP = 24;
/**
 * 结论行（第 75 轮）：八字「四柱：乙亥 壬午 庚辰」整行深墨粗字，塔罗「指引 · 圣杯三— 庆祝 / 友谊」牌名粗字、关键词灰字跟在同一行，
 * 放不下时关键词折到下一行（cont，不再多空 16）。不是结论行返回 null。
 */
export function keyRows(line, maxWidth, mBody, mPoem) {
  const s = String(line).trim();
  const pillars = s.match(/^四柱[：:]\s*(.+)$/);
  if (pillars) return clampLines(wrapText('四柱　' + pillars[1].trim(), maxWidth, mPoem), 1, mPoem, maxWidth).map((t) => ({ t, poem: true }));
  const card = s.match(/^([^—：:]{1,16}?)\s*—\s*(.+)$/);
  if (!card) return null;
  const head = clampLines(wrapText(card[1], maxWidth, mPoem), 1, mPoem, maxWidth)[0], tail = card[2].trim();
  if (mPoem(head) + KEY_GAP + mBody(tail) <= maxWidth) return [{ t: head, poem: true, tail }];
  return [{ t: head, poem: true }, ...wrapText(tail, maxWidth, mBody).map((t) => ({ t, poem: false, cont: true }))];
}

/**
 * 签名行（第 78 轮）：财运、事业「财运签 · 上签「聚沙成塔」：一粒一粒不嫌少，沙聚成塔水成河」，
 * 签名「财运签 · 上签「聚沙成塔」」单独一行深墨粗字，签句按签诗规则另起（七言两句一行，放不下拆两行），
 * 签句不是诗时按灰字折行（cont，不多空 16）。不是签名行返回 null。
 */
export function signRows(line, maxWidth, mBody, mPoem) {
  const s = String(line).trim();
  const m = s.match(/^([㐀-鿿]{1,4}签\s*·\s*[㐀-鿿]签「[^」]{1,8}」)[：:]\s*(.+)$/);
  if (!m) return null;
  // 签名放不下时在「·」处断开（「财运签」与「上签「聚沙成塔」」各一行），不截成省略号
  const heads = (mPoem(m[1]) <= maxWidth ? [m[1]] : m[1].split(/\s*·\s*/))
    .map((t) => clampLines(wrapText(t, maxWidth, mPoem), 1, mPoem, maxWidth)[0])
    .map((t) => ({ t, poem: true }));
  const verse = poemRows(m[2], maxWidth, mPoem);
  if (verse) return [...heads, ...verse.map((t) => ({ t, poem: true }))];
  return [...heads, ...wrapText(m[2], maxWidth, mBody).map((t) => ({ t, poem: false, cont: true }))];
}

const STAR_RUN = /([★☆]+)/;
/**
 * 星级行（第 77 轮）：星座、生肖「爱情 ★★★☆☆  事业 ★★★★☆」整行都是「标签 + 星串」时算星级行，
 * 标签深墨粗字，星串画成金色描边胖星（见 drawStarText），和配图、页面里的 kit.stars() 一套画法。
 * 第 80 轮：姻缘「今日桃花 ★★★☆☆ · 平和相守」这种「标签 + 星串 · 短评」（短评 6 字以内）也算星级行。
 */
const STAR_ROW = /^(?:[^★☆\s]{1,4}\s*[★☆]{3,}\s*)+(?:·\s*[^★☆·\s]{1,6})?$/;
export function isStarRow(line) {
  const s = String(line).trim();
  return /[★☆]{3,}/.test(s) && STAR_ROW.test(s);
}

/** 星级行放不下时先在两组之间断开，还放不下再把「· 短评」单独放一行，星串始终不拆。 */
function starRows(line, maxWidth, mPoem) {
  const one = line.trim();
  if (mPoem(one) <= maxWidth) return [one];
  return one.split(/\s{2,}/).flatMap((t) => {
    if (mPoem(t) <= maxWidth) return [t];
    const m = t.match(/^(.*[★☆])\s*·\s*(.+)$/);
    return m ? [m[1], m[2]] : [t];
  });
}

/** 正文排版：签诗与结论行标 poem（深墨粗字），其余按宽度折行，总共最多 max 行，超出的最后一行以「…」收尾。 */
export function layoutBody(lines, maxWidth, mBody, mPoem, max = 9) {
  const items = lines.flatMap((l, src) => {
    if (isStarRow(l)) return starRows(l, maxWidth, mPoem).map((t) => ({ t, poem: true }));
    const sg = signRows(l, maxWidth, mBody, mPoem);
    if (sg) return sg;
    const p = poemRows(l, maxWidth, mPoem);
    if (p) return p.map((t) => ({ t, poem: true }));
    return keyRows(l, maxWidth, mBody, mPoem) || wrapText(l, maxWidth, mBody).map((t) => ({ t, poem: false, src }));
  });
  if (items.length <= max) return items.map(({ src, ...it }) => it);
  const cut = sentenceCut(items.slice(0, max));
  if (cut) return cut;
  const kept = items.slice(0, max).map(({ src, ...it }) => it), { tail, ...last } = kept[max - 1];
  const m = last.poem ? mPoem : mBody;
  kept[max - 1] = { ...last, t: clampLines([last.t, ''], 1, m, maxWidth)[0] };
  return kept;
}

/**
 * 超出行数时优先停在句号上（第 81 轮）：生肖卡「冲太岁」建议原来截成「…出行多留…」半句话。
 * 最后一段是普通解读、且最后两行里有「。！？」时，停在最后一个句末标点，后面的行去掉、不加省略号。
 * 找不到句末就返回 null，照旧以「…」收尾。
 */
function sentenceCut(kept) {
  const n = kept.length, src = kept[n - 1].src;
  if (src === undefined) return null;
  for (let i = n - 1; i >= Math.max(0, n - 2) && kept[i].src === src; i--) {
    const at = Math.max(...['。', '！', '？'].map((p) => kept[i].t.lastIndexOf(p)));
    if (at < 0) continue;
    const out = kept.slice(0, i + 1).map(({ src: _s, ...it }) => it);
    out[i] = { ...out[i], t: kept[i].t.slice(0, at + 1) };
    return out;
  }
  return null;
}

/** 两行之间要不要多空 16：诗句或结论行结束、转到普通解读时空一下，结论行自己折下来的关键词不空。 */
export const gapBefore = (items, i) => i > 0 && (items[i - 1].poem || items[i - 1].cont) && !items[i].poem && !items[i].cont;

/** 当前页面上最大的那块可见器物画面（WebGL 舞台或 2D 画布），抽屉里的不算。 */
export function captureStage(root = document) {
  let best = null, area = 0;
  for (const c of root.querySelectorAll('canvas')) {
    if (c.closest('.sheet, [hidden]') || !c.isConnected) continue;
    const r = c.getBoundingClientRect();
    const a = r.width * r.height;
    if (r.width < 120 || r.height < 120 || a <= area) continue;
    best = c; area = a;
  }
  if (!best) return null;
  const host = best.parentElement;
  try {
    if (host?.__stage) return host.__stage.snapshot();
    if (!best.getContext('2d')) return null; // 别的 WebGL 画布读不到像素，不用
    // 2D 画布器物背景透明、构图按页面排的，整张放进卡片（不裁切）
    const copy = document.createElement('canvas');
    copy.width = best.width; copy.height = best.height; copy.dataset.fit = 'contain';
    copy.getContext('2d').drawImage(best, 0, 0);
    return copy;
  } catch { return null; }
}

function roundRect(g, x, y, w, hh, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r);
  g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

const font = (size, weight = 700) => `${weight} ${size}px ${FONT}`;
/**
 * 背景淡金星点（第 79 轮）：原来右上两颗压在日期「2026」上，挪到日期上方和白卡右上角外侧，
 * 都不进品牌行文字区（y 76 到 138）和白卡（y ≥ 196）。
 */
export const BG_DOTS = (H) => [[944, 36, 12], [1012, 170, 8], [110, H - 120, 10], [70, H - 70, 6], [1010, H - 150, 9]];

/** 五角胖星路径：外径 r、内径 r*.5，尖头朝上。 */
function starPath(g, cx, cy, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i & 1 ? r * .5 : r;
    g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath();
}

/**
 * 按当前字体画一行字，其中的 ★ ☆ 换成描边胖星（第 77 轮）：亮星金 #ffc93c、暗星奶油 #fff4d6，
 * 深墨描边、金褐下沉影、白色小高光，和 kit.stars() 同一套。每颗星占一个「★」字宽，排版宽度不变。
 * textBaseline 需为 top，size 是字号。返回画完后的 x。
 */
export function drawStarText(g, text, x, y, size) {
  const color = g.fillStyle;
  for (const seg of String(text).split(STAR_RUN)) {
    if (!seg) continue;
    if (!/^[★☆]+$/.test(seg)) { g.fillStyle = color; g.fillText(seg, x, y); x += g.measureText(seg).width; continue; }
    const adv = g.measureText('★').width, r = size * .44, cy = y + size * .56;
    for (const ch of seg) {
      const cx = x + adv / 2, on = ch === '★';
      g.lineJoin = 'round';
      g.fillStyle = on ? '#b86a12' : 'rgba(43,34,64,.18)'; starPath(g, cx, cy + size * .09, r); g.fill();
      g.fillStyle = on ? '#ffc93c' : '#fff4d6'; starPath(g, cx, cy, r); g.fill();
      g.strokeStyle = on ? C.ink : 'rgba(43,34,64,.55)'; g.lineWidth = Math.max(2.5, size * .08); g.stroke();
      if (on) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(cx - r * .22, cy - r * .3, r * .16, r * .1, -.6, 0, Math.PI * 2); g.fill(); }
      x += adv;
    }
  }
  g.fillStyle = color;
  return x;
}

/** 签册徽章：白底胶囊 + 金色描边圆章（徽章名首字）+「签册 · 名字」，右端对齐到 right。 */
export function drawBadge(g, name, right, cy) {
  g.font = font(30, 800);
  const label = `签册 · ${name}`, tw = g.measureText(label).width;
  const r = 30, w = r * 2 + 16 + tw + 26, x = right - w, top = cy - 36;
  g.fillStyle = 'rgba(184,106,18,.55)'; roundRect(g, x, top + 5, w, 72, 36); g.fill();
  g.fillStyle = '#fff'; roundRect(g, x, top, w, 72, 36); g.fill();
  g.strokeStyle = '#ffc93c'; g.lineWidth = 4; roundRect(g, x, top, w, 72, 36); g.stroke();
  const cx = x + 6 + r, ccy = cy;
  g.fillStyle = '#b86a12'; g.beginPath(); g.arc(cx, ccy + 3, r - 2, 0, Math.PI * 2); g.fill();
  const coin = g.createRadialGradient(cx - 9, ccy - 10, 2, cx, ccy, r); coin.addColorStop(0, '#fff4d6'); coin.addColorStop(.35, '#ffd75a'); coin.addColorStop(1, '#ffb020');
  g.fillStyle = coin; g.beginPath(); g.arc(cx, ccy, r - 3, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#7a4210'; g.lineWidth = 3.5; g.stroke();
  g.fillStyle = '#5a2a00'; g.font = font(30, 800); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText([...name][0], cx, ccy + 1);
  g.textAlign = 'left'; g.fillStyle = C.ink; g.fillText(label, cx + r + 14, cy);
  return w;
}

/** 画分享卡，返回 1080 宽的画布（高度随文字变化，至少 1350，文字行数有上限所以不超过约 2100）。badge 是签册徽章 { name }。 */
export function drawShareCard({ heading, sub = '', lines = [], image = null, watermark = true, badge = null, date = new Date() }, doc = document) {
  const canvas = doc.createElement('canvas');
  const g = canvas.getContext('2d');
  const cardX = 48, cardW = CARD_W - 96, inner = cardW - 96;
  const imgW = inner, imgH = Math.round(inner * .72);
  // 先量好文字，再定高度
  const measureWith = (f) => (s) => { g.font = f; return g.measureText(s).width; };
  const mHead = measureWith(font(64, 800)), mSub = measureWith(font(40, 700)), mBody = measureWith(font(38, 500));
  const headLines = clampLines(wrapText(heading, inner, mHead), 2, mHead, inner);
  const subText = tidySub(sub);
  const subLines = subText ? clampLines(wrapText(subText, inner, mSub), 2, mSub, inner) : [];
  const mPoem = measureWith(font(42, 800));
  const bodyLines = layoutBody(lines, inner, mBody, mPoem, 9);
  // 每行高度：诗句 64、解读 60，诗句结束转到解读时多空 16
  const rowH = (it, i) => (it.poem ? 64 : 60) + (gapBefore(bodyLines, i) ? 16 : 0);
  const bodyH = bodyLines.reduce((s, it, i) => s + rowH(it, i), 0);
  const textH = headLines.length * 84 + (subLines.length ? 18 + subLines.length * 58 : 0) + (bodyLines.length ? 56 + bodyH : 0);
  const cardY = 196, cardH = 48 + imgH + 52 + textH + 56;
  const H = Math.max(1350, cardY + cardH + 10 + 190);
  canvas.width = CARD_W; canvas.height = H;

  // 背景：奶油白到浅天蓝，加几颗淡金星点
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, C.cream); bg.addColorStop(1, '#dff1ff');
  g.fillStyle = bg; g.fillRect(0, 0, CARD_W, H);
  g.fillStyle = 'rgba(255,201,60,.35)';
  for (const [x, y, r] of BG_DOTS(H)) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }

  // 顶部品牌行
  g.font = font(44, 800);
  const brand = '来感觉', bw = g.measureText(brand).width + 64;
  g.fillStyle = C.redDeep; roundRect(g, PAD, 64 + 6, bw, 84, 28); g.fill();
  const btn = g.createLinearGradient(0, 64, 0, 148); btn.addColorStop(0, '#ff6a4d'); btn.addColorStop(1, C.red);
  g.fillStyle = btn; roundRect(g, PAD, 64, bw, 84, 28); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(brand, PAD + 32, 107);
  g.font = font(32, 600); g.fillStyle = C.soft; g.textAlign = 'right';
  const dateText = `${date.getFullYear()}.${date.getMonth() + 1}.${date.getDate()}`;
  g.fillText(dateText, CARD_W - PAD, 107);
  const dateW = g.measureText(dateText).width;
  g.textAlign = 'left';
  if (badge?.name) drawBadge(g, badge.name, CARD_W - PAD - dateW - 28, 107);

  // 白卡 + 厚度边
  g.fillStyle = C.edge; roundRect(g, cardX, cardY + 10, cardW, cardH, 48); g.fill();
  g.fillStyle = '#fff'; roundRect(g, cardX, cardY, cardW, cardH, 48); g.fill();

  // 器物画面（居中裁成 imgW×imgH）
  const ix = cardX + 48, iy = cardY + 48;
  g.save(); roundRect(g, ix, iy, imgW, imgH, 32); g.clip();
  // 先铺晴天底色：2D 画布器物（签筒、筊杯等）背景是透明的
  const sky = g.createLinearGradient(0, iy, 0, iy + imgH); sky.addColorStop(0, '#5ab8ff'); sky.addColorStop(1, '#b4e3ff');
  g.fillStyle = sky; g.fillRect(ix, iy, imgW, imgH);
  if (image && image.width > 1) {
    const contain = image.dataset?.fit === 'contain';
    const s = contain ? Math.min(imgW / image.width, imgH / image.height) * .92 : Math.max(imgW / image.width, imgH / image.height);
    const w = image.width * s, hh = image.height * s;
    g.drawImage(image, ix + (imgW - w) / 2, iy + (imgH - hh) / 2, w, hh);
  } else {
    const cx = ix + imgW / 2, cy = iy + imgH / 2;
    g.fillStyle = '#d8901e'; g.beginPath(); g.arc(cx, cy + 10, 170, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.gold; g.beginPath(); g.arc(cx, cy, 170, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.ink; g.font = font(150, 800); g.textAlign = 'center';
    g.fillText([...heading][0] || '签', cx, cy + 4); g.textAlign = 'left';
  }
  if (watermark) {
    g.translate(ix + imgW / 2, iy + imgH / 2); g.rotate(-Math.PI / 9);
    g.font = font(40, 800); g.fillStyle = 'rgba(255,255,255,.2)'; g.textAlign = 'center';
    for (let row = -6; row <= 6; row++) for (let x = -imgW; x <= imgW; x += 260) g.fillText('来感觉', x + (row & 1 ? 130 : 0), row * 130);
    g.textAlign = 'left';
  }
  g.restore();
  g.strokeStyle = 'rgba(43,34,64,.08)'; g.lineWidth = 3; roundRect(g, ix, iy, imgW, imgH, 32); g.stroke();

  // 文字
  let y = iy + imgH + 52;
  g.textBaseline = 'top';
  g.font = font(64, 800); g.fillStyle = C.ink;
  for (const l of headLines) { g.fillText(l, ix, y); y += 84; }
  if (subLines.length) { y += 18; g.font = font(40, 700); g.fillStyle = C.red; for (const l of subLines) { drawStarText(g, l, ix, y, 40); y += 58; } }
  if (bodyLines.length) {
    y += 22; g.strokeStyle = 'rgba(43,34,64,.14)'; g.lineWidth = 3; g.setLineDash([12, 12]);
    g.beginPath(); g.moveTo(ix, y); g.lineTo(ix + inner, y); g.stroke(); g.setLineDash([]); y += 34;
    bodyLines.forEach((it, i) => {
      if (gapBefore(bodyLines, i)) y += 16;
      g.font = it.poem ? font(42, 800) : font(38, 500); g.fillStyle = it.poem ? C.ink : C.soft;
      drawStarText(g, it.t, ix, y, it.poem ? 42 : 38);
      if (it.tail) {
        // 关键词灰字跟在牌名后面，底边对齐粗字（粗字 42、灰字 38，往下挪 3 像素）
        const tx = ix + g.measureText(it.t).width + KEY_GAP;
        g.font = font(38, 500); g.fillStyle = C.soft; g.fillText(it.tail, tx, y + 3);
      }
      y += it.poem ? 64 : 60;
    });
  }

  // 底部：一句话 + 去哪下载
  const fy = cardY + cardH + 10 + 64;
  g.textAlign = 'center'; g.fillStyle = C.ink; g.font = font(40, 800);
  g.fillText('摇一摇，来点感觉', CARD_W / 2, fy);
  g.fillStyle = C.soft; g.font = font(30, 500);
  g.fillText('App Store 搜索「来感觉」 · 仅供娱乐', CARD_W / 2, fy + 60);
  g.textAlign = 'left';
  return canvas;
}

const RESULT_TEXT = { shared: '已分享', copied: '已复制', saved: '图片已保存', failed: '分享已取消' };

/** 预览抽屉：分享图片 / 只分享文字。免费版有「开通 Pro 去水印」。 */
export function openShareCard(platform, text, { title = '分享', image: art = null, badge = null } = {}) {
  const parsed = parseShare(text);
  // 玩法自带配图（塔罗牌面、黄历宜忌等）优先，没有再拍当前器物画面
  let image = art ? null : captureStage();
  const artP = art ? Promise.resolve().then(() => (typeof art === 'function' ? art() : art)).catch((e) => { console.warn('[share] 配图生成失败', e); return null; }) : null;
  const isPro = () => !!platform.purchases?.pro;
  let url = '';
  const img = h('img', { class: 'share-card-img', attrs: { alt: `分享卡：${parsed.heading}` } });
  const render = () => {
    try { url = drawShareCard({ ...parsed, image, badge, watermark: !isPro() }).toDataURL('image/png'); img.src = url; }
    catch (e) { console.warn('[share] 分享卡生成失败', e); url = ''; }
  };
  render();
  // 配图异步画好（塔罗要等牌面图）后重画一次，之前先显示金色圆章占位
  if (artP) artP.then((c) => { image = c || captureStage(); render(); img.dataset.art = c ? '1' : '0'; });
  return new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (done) return; done = true; resolve(r); };
    const proLink = isPro() ? null : h('button', { type: 'button', class: 'pw-link share-card-pro', onClick: async () => { await openPaywall(platform, { reason: '无水印分享卡' }); if (isPro()) { render(); proLink.remove(); } } }, '开通 Pro 去掉水印');
    const content = h('div', { class: 'share-card' }, img, proLink);
    const textBtn = button('只分享文字', { variant: 'ghost', onClick: async () => { const r = await platform.share(text); s.close(); finish(r === 'saved' ? 'shared' : r); } });
    const imgBtn = button('分享图片', { variant: 'primary', icon: 'share', onClick: async () => {
      if (!url) { const r = await platform.share(text); s.close(); return finish(r); }
      const r = await platform.shareImage(url, { title: parsed.heading });
      if (r === 'failed') return; // 系统面板里取消：留在预览，可以再选
      if (r === 'saved') toast(RESULT_TEXT.saved);
      s.close(); finish(r === 'saved' ? 'shared' : r);
    } });
    const s = sheet({ title, content, actions: [textBtn, imgBtn], onClose: () => finish('failed') });
    s.open();
  });
}

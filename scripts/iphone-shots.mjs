// iPhone 视口截图：构建 dist → 起本地服务器 → 软件 WebGL 的无头 Chromium，按 393×852 与 430×932 两种尺寸截图。
// 用法：node scripts/iphone-shots.mjs [--routes home,m/yinyuan,m/caiyun] [--out docs/claude-plan/screenshots] [--theme paper] [--clean] [--no-webgl] · 动作 @drop @read @read2 @readfull @reveal @full @bottom @chipN-动作 @sheet @sheet2 @sheetend @sheetat-类名 @share @paywall @paywall-priced @nudge
// --no-webgl：关掉 WebGL，玩法页退回 2D 器物。只检查 2D 界面（设置、付费卡、黄历等）时用，Mac 负载高时也能很快截完。
// 每张图同时检查横向溢出，结果写到 <out>/report.json。非宣纸皮肤的文件名前加皮肤名（如 nebula-home-393x852.png）。
import path from 'node:path';
import { mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { buildAll } from './build.mjs';
import { createStaticServer } from './serve.mjs';
import { launchBrowser } from './browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const out = path.resolve(root, opt('--out', 'docs/claude-plan/screenshots'));
const routes = opt('--routes', 'home,m/yinyuan,m/caiyun,m/shiye,m/crystal,m/fengshui').split(',');
const theme = opt('--theme', 'paper');
// --seed '{"streak":{...}}'：截图前写入的本地存储（键名不带 lgj: 前缀），用于连续天数、额度等状态
const seed = JSON.parse(opt('--seed', '{}'));
const VIEWPORTS = [{ name: '393x852', width: 393, height: 852 }, { name: '430x932', width: 430, height: 932 }];

await mkdir(out, { recursive: true });
if (args.includes('--clean')) for (const f of await readdir(out)) if (f.endsWith('.png')) await rm(path.join(out, f));
const dist = path.join(root, 'dist');
await buildAll({ out: dist, min: false });
const server = createStaticServer(dist);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await launchBrowser({ webgl: !args.includes('--no-webgl') });
const report = [];
for (const vp of VIEWPORTS) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await context.addInitScript(({ t, seed }) => {
    try {
      localStorage.setItem('lgj:theme', JSON.stringify(t)); localStorage.setItem('lgj:dev.skins', 'true'); localStorage.setItem('lgj:onboarded', 'true'); localStorage.setItem('lgj:zen.auto', 'false');
      if (!sessionStorage.getItem('lgj-seeded')) { for (const [k, v] of Object.entries(seed)) localStorage.setItem('lgj:' + k, JSON.stringify(v)); sessionStorage.setItem('lgj-seeded', '1'); }
    } catch {}
  }, { t: theme, seed });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  for (const r of routes) {
    // 路由后可跟 @动作：home@paywall 打开付费卡、home@settings 打开设置、m/qian@read 出签后停在结果条
    let [route, action] = r.split('@');
    const hash = route === 'home' ? '#/' : '#/' + route;
    await page.goto(base + hash);
    await page.waitForTimeout(2500);
    // 体感引导抽屉可能晚一点弹出：按两次 Esc 关掉，再等动画结束
    for (let i = 0; i < 2; i++) { await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(600); }
    // m/runes@chip2-readfull：先点模式选项行第 3 项（如卢恩「五符十字」、塔罗「抉择」），再执行后面的动作（第 51 轮）
    const chipM = /^chip(\d)(?:-(.+))?$/.exec(action || '');
    if (chipM) { await page.locator('.view-module .chips .chip').nth(Number(chipM[1])).click().catch(() => {}); await page.waitForTimeout(1500); action = chipM[2]; }
    // m/shiye@tab1：切到第 2 个标签（事业页的青云梯、财运页的财库）再截图，文件名带 -tab1
    // m/yinyuan@tab1-share：先切标签再执行后面的动作（合婚、东方生肖的分享卡，第 81 轮），文件名带 -tab1
    const tabMatch = /^tab(\d)(?:-(.+))?$/.exec(action || '');
    if (tabMatch) { await page.locator('.view-module .tabs .tab').nth(Number(tabMatch[1])).click().catch(() => {}); await page.waitForTimeout(2500); action = tabMatch[2]; }
    if (action === 'paywall') { await page.evaluate(() => { window.__lgj.openPaywall({ reason: '今天的免费深度解读已用完，开通 Pro 不限次数' }); }); await page.waitForTimeout(900); }
    // home@paywall-priced：换上只在截图里用的假商店，价格同 Products.storekit 中国区档位，看取到价格后的方案格（第 61 轮）
    if (action === 'paywall-priced') {
      await page.evaluate(() => {
        const p = (priceString, price, period, trialDays = 0) => ({ priceString, price, currencyCode: 'CNY', period, trialDays });
        const products = { yearly: p('¥98.00', 98, '每年', 3), monthly: p('¥18.00', 18, '每月'), lifetime: p('¥198.00', 198, ''), pack5: p('¥12.00', 12, '') };
        window.__lgj.platform.purchases = { available: true, pro: false, credits: 0, loadProducts: async () => products, purchase: async () => ({ ok: false, cancelled: true }), restore: async () => ({ ok: true, pro: false }) };
        window.__lgj.openPaywall({ reason: '今天的免费深度解读已用完，开通 Pro 不限次数' });
      });
      await page.waitForTimeout(900);
    }
    // m/qian@nudge：装上同 @paywall-priced 的假商店，把连续天数设成「昨天已连续 2 天」，再按 @read 出结果，看第 3 天的试用提示（第 62 轮）
    if (action === 'nudge') {
      await page.evaluate(() => {
        const p = (priceString, price, period, trialDays = 0) => ({ priceString, price, currencyCode: 'CNY', period, trialDays });
        const products = { yearly: p('¥98.00', 98, '每年', 3), monthly: p('¥18.00', 18, '每月'), lifetime: p('¥198.00', 198, ''), pack5: p('¥12.00', 12, '') };
        window.__lgj.platform.purchases = { available: true, pro: false, credits: 0, loadProducts: async () => products, purchase: async () => ({ ok: false, cancelled: true }), restore: async () => ({ ok: true, pro: false }) };
        const d = new Date(Date.now() - 86400000);
        const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        localStorage.setItem('lgj:streak', JSON.stringify({ last: k, count: 2, nudged: null }));
      });
      action = 'read';
    }
    if (action === 'settings' || action === 'settings-end') { await page.click('.app-header [aria-label="设置"]'); await page.waitForTimeout(900); }
    if (action === 'settings-end') { await page.locator('.setting-legal').scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(500); }
    if (action === 'drop') {
      // m/qian@drop：只点一次主按钮，等摇签结束、主按钮换字（签已掉出、签诗卡还没弹）就截图，看掉出的签和下金箍（第 136 轮）
      const primary = page.locator('.view-module [data-action="primary"]').first();
      const before = await primary.textContent().catch(() => '');
      await primary.click({ timeout: 3_000 }).catch(() => {});
      await page.waitForFunction((t) => { const b = document.querySelector('.view-module [data-action="primary"]'); return b && b.textContent !== t; }, before, { timeout: 12_000 }).catch(() => {});
      await page.waitForTimeout(900);
    }
    if (action === 'stars') {
      // 点一次主按钮，舞台一进入揭晓就截图，用来检查揭晓放大与金星
      await page.locator('.view-module [data-action="primary"]').first().click().catch(() => {});
      await page.waitForFunction(() => document.querySelector('.view-module .stage-canvas[data-phase="revealed"]'), null, { timeout: 15_000 }).catch(() => {});
      await page.waitForTimeout(250);
    }
    if (action === 'read' || action === 'read2' || action === 'readfull' || action === 'reveal') {
      // 多步玩法（灵签要先摇再取签）：一直点主按钮，直到结果条出现「展开解读」
      // 六爻要掷六次，卦成后主按钮本身变成「展开解读」
      // 风水本命卦、飞星这类标签页的主按钮直接打开详解抽屉、不出结果条：抽屉一打开就停，
      // 否则抽屉挡住主按钮，每次点击都要等满 30 秒超时，8 次下来像卡住（第 107 轮）。这两页想看详解请用 @tabN-sheet
      const primary = page.locator('.view-module [data-action="primary"]').first();
      for (let i = 0; i < 8 && !(await page.locator('.ritual-receipt [data-read]').count()) && !(await page.locator('.sheet.open').count()) && !/解读/.test(await primary.textContent().catch(() => '')); i++) {
        await primary.click({ timeout: 3_000 }).catch(() => {});
        await page.waitForSelector('.ritual-receipt [data-read]', { timeout: route === 'm/liuyao' ? 2_500 : 8_000 }).catch(() => {});
      }
      await page.waitForTimeout(1200);
      await page.locator('.ritual-receipt').scrollIntoViewIfNeeded({ timeout: 3_000 }).catch(() => {});
      await page.waitForTimeout(500);
      // read2：出结果后再往下滚大半屏，看排在结果条下面的小节（八字「五行分布」「今日与你」等）
      if (action === 'read2') { await page.evaluate(() => window.scrollBy({ top: innerHeight * 0.7, behavior: 'instant' })); await page.waitForTimeout(500); }
      // reveal：出结果后把舞台滚回画面正中，等揭晓动画走完再拍，看揭晓后的器物（青云梯金星、红线「囍」、同心结「缘」章，第 127 轮）
      if (action === 'reveal') {
        // 有标签页的玩法（事业、姻缘）每个标签各有一个舞台，只取当前看得见的那个
        await page.evaluate(() => {
          const s = [...document.querySelectorAll('.view-module .stage')].find((e) => e.getBoundingClientRect().height > 40);
          if (s) { s.scrollIntoView({ block: 'start', behavior: 'instant' }); window.scrollBy({ top: -90, behavior: 'instant' }); }
        });
        await page.waitForTimeout(2500);
      }
    }
    // m/almanac@sheetat-al-chong：打开抽屉后把带这个 class 的元素滚到抽屉可见区顶部（第 114 轮）
    const atM = /^sheetat-([\w-]+)$/.exec(action || '');
    const sheetAt = atM ? atM[1] : null;
    if (atM) action = 'sheet';
    if (action === 'share' || action === 'sheet' || action === 'sheet2' || action === 'sheetend') {
      // share：一直点主按钮直到出现「分享」，点开分享卡预览，并把卡片原图另存为 <路由>-card.png
      // sheet：同样点到结果抽屉（深度解读）打开为止，停在抽屉上截图，不点分享
      const shareBtn = page.locator('.sheet.open .sheet-actions button, .ritual-receipt button', { hasText: /^分享$/ });
      const primary = page.locator('.view-module [data-action="primary"]').first();
      const read = page.locator('.view-module .ritual-receipt [data-read="1"]');
      for (let i = 0; i < 30 && !(await shareBtn.count()); i++) {
        if (await read.count()) await read.first().click({ force: true }).catch(() => {});
        else await primary.click({ force: true }).catch(() => {});
        await page.waitForTimeout(900);
      }
      await page.waitForTimeout(700); // 等结果抽屉滑入完成
    }
    if (sheetAt) {
      await page.evaluate((cls) => {
        const sheet = document.querySelector('.sheet.open');
        const el = sheet && sheet.querySelector('.' + cls);
        const box = sheet && [sheet, ...sheet.querySelectorAll('*')].find((n) => n.scrollHeight > n.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(n).overflowY));
        if (el && box) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 48;
      }, sheetAt);
      await page.waitForTimeout(500);
    }
    if (action === 'sheetend') {
      // sheetend：抽屉打开后滚到抽屉最底，看放在最后的分段（财运、事业、姻缘的流年与年份说明，第 108 轮）
      await page.evaluate(() => {
        const sheet = document.querySelector('.sheet.open');
        const box = sheet && [sheet, ...sheet.querySelectorAll('*')].find((el) => el.scrollHeight > el.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(el).overflowY));
        if (box) box.scrollTop = box.scrollHeight;
      });
      await page.waitForTimeout(500);
    }
    if (action === 'sheet2') {
      // sheet2：抽屉打开后把抽屉里可滚动的那一层往下滚一屏的 60%，看各玩法放在中段的小标签（六爻「象曰」、御神签分项等）
      await page.evaluate(() => {
        const sheet = document.querySelector('.sheet.open');
        const box = sheet && [sheet, ...sheet.querySelectorAll('*')].find((el) => el.scrollHeight > el.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(el).overflowY));
        if (box) box.scrollTop += box.clientHeight * 0.6;
      });
      await page.waitForTimeout(500);
    }
    if (action === 'share') {
      const shareBtn = page.locator('.sheet.open .sheet-actions button, .ritual-receipt button', { hasText: /^分享$/ });
      await shareBtn.first().evaluate((b) => b.click()).catch(() => {});
      await page.waitForSelector('.sheet.open .share-card-img', { timeout: 10_000 }).catch(() => {});
      // 塔罗、黄历、星座的配图是异步画的，画好后图片带 data-art
      await page.waitForSelector('.sheet.open .share-card-img[data-art]', { timeout: 4_000 }).catch(() => {});
      await page.waitForTimeout(700);
      const src = await page.evaluate(() => document.querySelector('.sheet.open .share-card-img')?.src || '');
      if (vp.name === VIEWPORTS[0].name && src.startsWith('data:image/png')) await writeFile(path.join(out, `${route.replace(/\//g, '-')}${tabMatch ? '-tab' + tabMatch[1] : ''}-card.png`), Buffer.from(src.split(',')[1], 'base64'));
    }
    // readfull：整页长图前回到顶部，否则 sticky 顶栏会被画在当时的滚动位置、压住舞台
    if (action === 'readfull') { await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(300); }
    // bottom：不点按钮，真实滚到页面最底再截一屏，检查底部 sticky 操作条有没有盖住最后一段内容（第 50 轮）
    if (action === 'bottom') { await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await page.waitForTimeout(600); }
    // 等平滑滚动停下再截：滚动途中截图，无头 Chromium 会把 sticky 顶栏画到半路、上方露出白带（第 32 轮用 scroll-probe 逐帧确认顶栏本身一直在 0）
    await page.waitForFunction(() => new Promise((ok) => { const y = scrollY; requestAnimationFrame(() => requestAnimationFrame(() => ok(scrollY === y))); }), null, { timeout: 5_000, polling: 100 }).catch(() => {});
    const overflow = await page.evaluate(() => {
      const w = document.documentElement.clientWidth, bad = [];
      for (const el of document.querySelectorAll('body *')) {
        const b = el.getBoundingClientRect();
        if (b.width && (b.right > w + 1 || b.left < -1) && getComputedStyle(el).position !== 'fixed' && !el.closest('[hidden],.sheet,[aria-hidden="true"]')) bad.push((el.className || el.tagName).toString().slice(0, 40));
      }
      return { scrollW: document.documentElement.scrollWidth, w, bad: [...new Set(bad)].slice(0, 8) };
    });
    const file = `${theme === 'paper' ? '' : theme + '-'}${r.replace(/[/@]/g, '-')}-${vp.name}.png`;
    // home@full：整页长图，一次看完 17 张玩法卡的图标。m/<玩法>@readfull：出结果后的整页长图
    await page.screenshot({ path: path.join(out, file), fullPage: action === 'full' || action === 'readfull' });
    report.push({ route: r, viewport: vp.name, file, overflow, errors: [...errors] });
    console.log(file, overflow.scrollW > overflow.w ? 'H-OVERFLOW' : 'ok', overflow.bad.join(' '), errors.length ? 'errors:' + errors.length : '');
    errors.length = 0;
  }
  await context.close();
}
await browser.close();
server.close();
// 只重截部分页面时，与已有报告合并（按文件名覆盖）
let merged = report;
if (!args.includes('--clean')) {
  try { const old = JSON.parse(await readFile(path.join(out, 'report.json'), 'utf8')); merged = [...old.filter((o) => !report.some((r) => r.file === o.file)), ...report]; } catch {}
}
await writeFile(path.join(out, 'report.json'), JSON.stringify(merged, null, 2));

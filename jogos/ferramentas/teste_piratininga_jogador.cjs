const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PIRA_PLAYWRIGHT || 'playwright');

const base = process.env.PIRA_URL || 'http://127.0.0.1:8765/jogos/piratininga.html';
const htmlFile = process.env.PIRA_HTML;
const screenshots = process.env.PIRA_SCREENSHOTS;
const years = [1554, 1830, 1888, 1922];
const buttons = ['btnStart', 'btn1830', 'btn1888', 'btn1922'];

async function instrument(context, scenario) {
  const probe = "list.push({z:player.py+T+.5,f:()=>drawChar('player',PX,PY,player.dir,frame)});";
  await context.route(/https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort());
  await context.route(/\/piratininga\.html(?:\?|$)/, async route => {
    const html = htmlFile ? fs.readFileSync(htmlFile, 'utf8') : await (await route.fetch()).text();
    assert(html.includes(probe), 'A chamada de desenho do jogador mudou. Atualize a sonda.');
    await route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: html.replace(probe, `list.push({z:player.py+T+.5,f:()=>{
        window.__playerTest ||= {
          put(x,y,dir){Object.assign(player,{x,y,px:x*T,py:y*T,dir,moving:false});},
          step(){return Object.entries(DIRS).filter(([,xy])=>walkable(player.x+xy[0],player.y+xy[1]));},
          npc(){const n=npcs.find(n=>n.id==='tibirica');return Object.entries(DIRS)
            .map(([dir,[dx,dy]])=>[n.x-dx,n.y-dy,dir]).find(([x,y])=>walkable(x,y));},
          interactNpc(){
            const n=npcs.find(n=>n.id==='tibirica'&&here(n));
            const target=n&&targetOf(n.x,n.y);
            if(target?.n?.id!=='tibirica')throw new Error('Tibiriçá não está disponível para interação');
            interact(n.x,n.y);
          },
          closeDialog(){for(let i=0;i<16&&dialog;i++)advance();},
          portal(e){({2:startEra2,3:startEra3,4:startEra4})[e]();},
        };
        window.__playerFrame={scene:cur,year:[1554,1830,1888,1922][eraOf(cur)-1],sprites:[],started,x:player.x,y:player.y,moving:player.moving};
        try { drawChar('player',PX,PY,player.dir,frame); }
        finally {
          const f=window.__playerFrame;
          window.__playerFrame=null;
          window.__playerLast=f;
          if (f.started && !document.getElementById('splash')?.hidden) return;
          if (f.started && !document.getElementById('pacTela') && f.sprites.length) {
            for (const s of f.sprites) {
              if (s.year !== f.year) window.__playerWrong ||= f;
              else { window.__playerCorrect ||= f; window.__playerFrames.add(s.frame); }
            }
          }
        }
      }});`)
    });
  });
  await context.addInitScript(({ delay, corrupt, hero, mode, low, hold }) => {
    localStorage.setItem('pira_modo', mode || 'livre');
    localStorage.setItem('pira_teste_semfundo', '1');
    if (hero) localStorage.setItem('pira_extra1', JSON.stringify({ hero }));
    if (low) window.__hdOff = true;
    window.__playerFrames = new Set();
    const original = CanvasRenderingContext2D.prototype.drawImage;
    const ids = new WeakMap();
    const assignments = new WeakMap();
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function () {
      const ready = hold && ids.has(this)
        ? new Promise(resolve => window.addEventListener('pira-test-release', resolve, { once: true }))
        : (assignments.get(this) || Promise.resolve());
      return ready.then(() => decode.call(this));
    };
    const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      ...src,
      set(value) {
        const art = window.__ARTE;
        const year = art && [1554, 1830, 1888, 1922].find(y => art['VIAJ_' + y] === value);
        if (!year) return src.set.call(this, value);
        ids.set(this, year);
        // A versão antiga decodifica outra cópia em loadImages e usa uma
        // instância diferente para o jogador. A falha é na que chega ao canvas.
        if (new Error().stack.includes('loadImages')) return src.set.call(this, value);
        if (corrupt && !sessionStorage.getItem('pira-test-repair')) {
          return src.set.call(this, 'data:image/png;base64,AAAA');
        }
        if (delay) {
          assignments.set(this, new Promise(resolve => setTimeout(() => {
            src.set.call(this, value);
            resolve();
          }, delay)));
          return;
        }
        return src.set.call(this, value);
      },
    });
    CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
      const result = original.call(this, source, ...args);
      if (this.canvas.id === 'cv' && window.__playerFrame && source && args.length === 8) {
        const year = ids.get(source);
        // A saca de café é um adereço desenhado com o atlas de itens.
        if (year || !(args[0] === 176 && args[2] === 16 && args[3] === 16)) {
          window.__playerFrame.sprites.push({ year: year || 'legado', frame: args[0], row: args[1], source: [args[2], args[3]], size: args.slice(6) });
        }
      }
      return result;
    };
  }, scenario);
}

async function start(page, index, modeName = 'Modo livre', restart = false) {
  await page.locator('#btnSplash').click({ timeout: 45000 });
  const mode = page.locator('#modoBox .mr button').filter({ hasText: modeName });
  await mode.click({ timeout: 12000 });
  await page.locator('#' + buttons[index]).click({ timeout: 30000 });
  if (restart) await page.getByRole('button', { name: 'Sim, começar do zero' }).click();
  await waitAuto(page, index, restart);
}

async function prove(page, label, year = null) {
  await page.waitForFunction(year => {
    if (window.__playerWrong) return true;
    if (!year) return !!window.__playerCorrect;
    const frame = window.__playerLast;
    return frame?.started && frame.year === year && frame.sprites.length > 0 && !document.getElementById('pacTela');
  }, year, { timeout: 45000 });
  const observed = await page.evaluate(year => ({
    correct: year ? window.__playerLast : window.__playerCorrect,
    wrong: window.__playerWrong,
  }), year);
  if (screenshots && (observed.wrong || /atraso|corrompido|normal|movimento/.test(label))) {
    await page.screenshot({ path: `${screenshots}/${label}.png` });
  }
  assert.equal(observed.wrong, undefined, JSON.stringify(observed));
  if (year) assert.equal(observed.correct.year, year);
  let row = 0;
  const frame = observed.correct.sprites[0].frame;
  for (const sprite of observed.correct.sprites.toSorted((a, b) => a.row - b.row)) {
    assert.equal(sprite.year, observed.correct.year);
    assert.equal(sprite.frame, frame);
    assert.equal(sprite.row, row);
    assert.equal(sprite.source[0], 32);
    assert.equal(sprite.size[0], 16);
    row += sprite.source[1];
  }
  assert.equal(row, 64, JSON.stringify(observed));
  console.log(label, JSON.stringify(observed.correct));
}

async function waitAuto(page, index, restart = false) {
  await page.waitForFunction(({ year, restart }) => {
    const intro = document.getElementById('ovIntro');
    if (intro && !intro.hidden) document.getElementById('introSkip')?.click();
    if (restart) {
      const confirm = [...document.querySelectorAll('#ovConf:not([hidden]) button')]
        .find(button => button.textContent.trim() === 'Sim, começar do zero');
      confirm?.click();
    }
    return window.__playerLast?.started && window.__playerLast.year === year;
  }, { year: years[index], restart }, { polling: 150, timeout: 90000 });
}

function auto(index) {
  return base + '?pb=' + encodeURIComponent(JSON.stringify({ era: index + 1, auto: buttons[index] }));
}

async function matrix(browser) {
  const scenarios = [
    { name: 'normal', viewport: { width: 1280, height: 800 } },
    { name: 'atraso', delay: 2200, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    { name: 'cpu-rede-lenta', slow: true, viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
    { name: 'corrompido-retry', corrupt: true, viewport: { width: 1024, height: 768 } },
    { name: 'preferencia-antiga-hd-off', hero: 'h3', low: true, viewport: { width: 1024, height: 700 } },
  ];
  const filter = process.env.PIRA_SCENARIOS?.split(',');
  let cycles = 0;
  const failures = [];
  for (const { name, viewport, isMobile, hasTouch, ...scenario } of scenarios) {
    if (filter && !filter.includes(name)) continue;
    for (const [index, year] of years.entries()) {
      const context = await browser.newContext({ serviceWorkers: 'block', viewport, isMobile, hasTouch });
      await instrument(context, scenario);
      const page = await context.newPage();
      const errors = [];
      const label = name + '-' + year;
      page.on('pageerror', error => errors.push(error.message));
      try {
        if (scenario.slow) {
          const cdp = await context.newCDPSession(page);
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: 2 });
          await cdp.send('Network.emulateNetworkConditions', {
            offline: false, latency: 240, downloadThroughput: 2300000, uploadThroughput: 750000, connectionType: 'cellular3g',
          });
        }
        await page.goto(auto(index), { waitUntil: 'commit', timeout: 90000 });
        if (scenario.corrupt) {
          const retry = page.locator('#carregando').getByRole('button', { name: 'Tentar de novo' });
          await retry.waitFor({ timeout: 30000 });
          assert.equal(await page.evaluate(() => window.__playerLast?.started), undefined);
          if (screenshots && index === 0) await page.screenshot({ path: `${screenshots}/falha-controlada.png` });
          await page.evaluate(() => sessionStorage.setItem('pira-test-repair', '1'));
          await retry.click();
        }
        await waitAuto(page, index);
        await prove(page, label);
        if (scenario.hero) assert.equal(await page.evaluate(() => window.HERO), scenario.hero);
        if (scenario.low) assert.equal(await page.evaluate(() => window.__hd().ligado), false);
        assert.deepEqual(errors, []);
        cycles++;
      } catch (error) {
        failures.push(label);
        console.error(label, error.message, errors, await state(page));
      } finally {
        await context.close();
      }
    }
  }
  console.log('Ciclos aprovados', cycles, 'Falhas', failures);
  assert.deepEqual(failures, []);
}

async function navigation(browser) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await instrument(context, { mode: 'missao' });
  const page = await context.newPage();
  page.on('pageerror', error => console.error(error.stack));
  page.on('console', msg => { if (msg.text().includes('carregar o viajante')) console.error(msg.text()); });
  try {
    await page.goto(base, { waitUntil: 'commit' });
    await start(page, 0, 'Modo Missão');
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => window.__playerTest.closeDialog());
      const welcome = page.getByRole('button', { name: 'Vamos lá!' });
      if (await welcome.isVisible()) await welcome.click();
      const chapter = page.locator('#ovCap button').first();
      if (await chapter.isVisible()) await chapter.click();
      await page.waitForTimeout(300);
    }
    const keys = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
    const initial = await page.evaluate(() => window.__playerLast);
    const way = await page.evaluate(() => window.__playerTest.step()[0][0]);
    await page.keyboard.down(keys[way]);
    await page.waitForFunction(({x,y}) => window.__playerLast.x !== x || window.__playerLast.y !== y, initial);
    await page.waitForFunction(() => window.__playerFrames.size >= 2);
    await page.keyboard.up(keys[way]);
    assert((await page.evaluate(() => window.__playerFrames.size)) >= 2);
    await prove(page, 'movimento-1554');
    const target = await page.evaluate(() => {
      const t = window.__playerTest.npc();
      window.__playerTest.put(...t);
      return t;
    });
    await page.keyboard.press(keys[target[2]]);
    await page.waitForTimeout(300);
    const blocked = await page.evaluate(() => [window.__playerLast.x, window.__playerLast.y]);
    assert.deepEqual(blocked, target.slice(0,2));
    await page.evaluate(() => window.__playerTest.interactNpc());
    await page.locator('#dlgWho').filter({ hasText: 'Tibiriçá' }).waitFor({ timeout: 12000 });
    await page.evaluate(() => window.__playerTest.closeDialog());
    const quiz = page.locator('#ovQuiz');
    await quiz.getByRole('button', { name: /No alto de uma colina, entre dois rios/ }).click({ timeout: 12000 });
    await quiz.getByRole('button', { name: 'Continuar' }).click({ timeout: 12000 });
    await page.waitForFunction(() => window.__MM?.()?.j > 0);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /Sair para a tela inicial/ }).click();
    await page.locator('#btnSplash').click({ timeout: 30000 });
    await page.locator('#modoBox .mr button').filter({ hasText: 'Modo livre' }).click();
    await page.locator('#btnCont').click();
    await page.waitForFunction(() => window.__playerLast?.started);
    await prove(page, 'retomada-1554');
    await page.reload({ waitUntil: 'commit' });
    await start(page, 0, 'Modo livre', true);
    await prove(page, 'reinicio-1554');
    for (const i of [1, 2, 3]) {
      await page.evaluate(era => window.__playerTest.portal(era), i+1);
      await waitAuto(page, i);
      await prove(page, 'portal-' + years[i], years[i]);
    }
    console.log('Movimentação, animação, colisão com NPC, diálogo, primeira missão, saída, retomada, reinício e três portais');
  } catch (error) {
    console.error(await state(page));
    throw error;
  } finally {
    await context.close();
  }
}

async function recoverBlockedPackage(browser) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await instrument(context, {});
  const page = await context.newPage();
  const packageUrl = /\/pac_e1234\.js\?/;
  try {
    await context.route(packageUrl, route => route.abort());
    await page.goto(auto(0), { waitUntil: 'commit' });
    const retry = page.locator('#carregando').getByRole('button', { name: 'Tentar de novo' });
    await retry.waitFor({ timeout: 20000 });
    assert.equal(await page.evaluate(() => window.__playerLast?.started), undefined);
    await context.unroute(packageUrl);
    await retry.click();
    await waitAuto(page, 0);
    await prove(page, 'pacote-bloqueado-recuperado');
  } catch (error) {
    console.error(await state(page));
    throw error;
  } finally {
    await context.close();
  }
}

async function reloadDuringBoot(browser) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await instrument(context, { hold: true });
  const page = await context.newPage();
  try {
    await page.goto(auto(2), { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__viajantePendente === true);
    assert.equal(await page.evaluate(() => window.__playerLast?.started), undefined);
    await page.reload({ waitUntil: 'commit' });
    await page.waitForFunction(() => window.__viajantePendente === true && document.readyState !== 'loading');
    await page.evaluate(() => dispatchEvent(new Event('pira-test-release')));
    await waitAuto(page, 2);
    await prove(page, 'recarregado-na-inicializacao-1888');
  } finally {
    await context.close();
  }
}

async function cache(browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.clearBrowserCache');
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(async () => {
      const c = await caches.open('piratininga-1');
      return navigator.serviceWorker.controller && !!(await c.match(new URL('piratininga.html', location.href)));
    }, null, { timeout: 90000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#btnSplash').waitFor();
    await page.waitForFunction(() => !document.getElementById('btnSplash').disabled);
    assert.equal(await page.evaluate(() => window.__viajantePendente), false);
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !document.getElementById('btnSplash').disabled);
    assert.equal(await page.evaluate(() => window.__viajantePendente), false);
    await context.setOffline(false);
    await Promise.all([page.waitForEvent('domcontentloaded'), cdp.send('Page.reload', { ignoreCache: true })]);
    await page.waitForFunction(() => !document.getElementById('btnSplash').disabled);
    console.log('Cache limpo, cache aquecido, recarregamento normal, offline e forçado');
    if (process.env.PIRA_PREVIOUS_HTML) {
      await page.evaluate(async oldHtml => {
        const c = await caches.open('piratininga-1');
        const html = new URL('piratininga.html', location.href);
        await c.put(html, new Response(oldHtml, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
        await c.put(new URL('piratininga-sw-meta', html), new Response(String(Date.now())));
      }, fs.readFileSync(process.env.PIRA_PREVIOUS_HTML, 'utf8'));
      const stale = await page.reload({ waitUntil: 'domcontentloaded' });
      assert(stale.fromServiceWorker());
      assert.equal(await page.evaluate(() => window.__viajantePendente), undefined);
      await page.evaluate(async () => {
        const c = await caches.open('piratininga-1');
        await c.put(new URL('piratininga-sw-meta', location.href), new Response('0'));
      });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(async () => {
        const c = await caches.open('piratininga-1');
        const response = await c.match(new URL('piratininga.html', location.href));
        return (await response?.text())?.includes('const viajantePronto=');
      }, null, { polling: 500, timeout: 60000 });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__viajantePendente === false);
      console.log('Cache antigo reproduzido, atualizado pelo service worker e conferido por recarga');
    }
  } finally {
    await context.close();
  }
}

async function state(page) {
  return page.evaluate(() => ({
    url: location.href,
    loading: document.querySelector('#carregandoTxt')?.textContent,
    pending: window.__viajantePendente,
    pac: window.__PAC?.falhou,
    transition: window.__PAC?.pend,
    latest: window.__playerLast,
    overlays: [...document.querySelectorAll('.ov:not([hidden]),#ovIntro:not([hidden]),#splash:not([hidden]),#pacTela')].map(el => el.id),
  })).catch(error => error.message);
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.PIRA_CHROME,
    args: process.env.PIRA_SOFTWARE ? ['--disable-gpu', '--disable-accelerated-2d-canvas'] : ['--enable-gpu'],
  });
  try {
    const cdp = await browser.newBrowserCDPSession();
    const { gpu } = await cdp.send('SystemInfo.getInfo');
    console.log('Composição gráfica', gpu.featureStatus?.gpu_compositing, 'Canvas 2D', gpu.featureStatus?.['2d_canvas']);
    await cdp.detach();
    switch (process.env.PIRA_RUN) {
      case 'matrix': return await matrix(browser);
      case 'navigation': return await navigation(browser);
      case 'blocked': return await recoverBlockedPackage(browser);
      case 'cache': return await cache(browser);
      case 'reload': return await reloadDuringBoot(browser);
    }
    const context = await browser.newContext({ serviceWorkers: 'block' });
    await instrument(context, { delay: 8000 });
    const page = await context.newPage();
    page.on('pageerror', e => console.error(e.stack));
    await page.goto(base, { waitUntil: 'commit', timeout: 60000 });
    try { await start(page, 0); } catch (error) {
      console.log(await page.evaluate(() => ({ frame:window.__playerLast, url:location.href, pac:__PAC?.falhou, loading:document.querySelector('#loading')?.hidden,
        visible:[...document.querySelectorAll('.ov:not([hidden]),#ovIntro:not([hidden])')].map(el=>el.id) })));
      throw error;
    }
    await prove(page, process.env.PIRA_LABEL || 'atraso');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });

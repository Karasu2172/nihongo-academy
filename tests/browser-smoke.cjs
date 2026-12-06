#!/usr/bin/env node
'use strict';

// End-to-end browser smoke test for progression boundaries and representative lessons.
// Full 147-lesson / 2,024-question data coverage is handled by curriculum-integrity.js.
// Run after: npm install --no-save playwright && npx playwright install chromium
// Start a local HTTP server at http://127.0.0.1:8080 before running this file.

const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const BASE = 'http://127.0.0.1:8080/';
const beginnerIds = Array.from({ length: 15 }, (_, i) => 'b' + String(i + 1).padStart(2, '0'));
const n5Ids = Array.from({ length: 23 }, (_, i) => 'g' + String(i + 1).padStart(2, '0'));
const n4Ids = Array.from({ length: 37 }, (_, i) => 'n4_' + String(i + 1).padStart(2, '0'));
const n3Ids = Array.from({ length: 24 }, (_, i) => 'n3_' + String(i + 1).padStart(2, '0'));
const n2Ids = Array.from({ length: 24 }, (_, i) => 'n2_' + String(i + 1).padStart(2, '0'));
const n1Ids = Array.from({ length: 24 }, (_, i) => 'n1_' + String(i + 1).padStart(2, '0'));
const smokeIds = ['b01', 'g01', 'g23', 'n4_37', 'n3_24', 'n2_24', 'n1_24'];

async function clickTile(page, token) {
  await page.evaluate((value) => {
    const el = Array.from(document.querySelectorAll('button[data-act="tile"]'))
      .find((node) => node.dataset.t === value);
    if (!el) throw new Error('找不到排列題字塊：' + value);
    el.click();
  }, token);
}

async function assertUiSurface(page, selector, label, expectedBackground = 'rgb(36, 43, 45)') {
  const style = await page.locator(selector).first().evaluate((el) => {
    const css = getComputedStyle(el);
    return {
      background: css.backgroundColor,
      color: css.color,
      radius: css.borderRadius,
      width: el.clientWidth,
      scrollWidth: el.scrollWidth
    };
  });
  assert.equal(style.background, expectedBackground, label + ' 應使用統一石墨面板底色');
  assert.equal(style.color, 'rgb(242, 244, 241)', label + ' 文字應使用主要文字色');
  assert.equal(style.radius, '3px', label + ' 圓角應符合共用元件規格');
  assert.ok(style.scrollWidth <= style.width + 1, label + ' 不應有面板內部水平溢位');
}

async function answerQuestion(page, lessonId, index, forceWrong = false) {
  const q = await page.evaluate(({ id, i }) => window.DATA.lessons[id].quiz[i], { id: lessonId, i: index });

  if (q.t === 'mc' || q.t === 'listen') {
    await page.locator('button[data-act="pick"][data-k="' + (forceWrong ? (q.a + 1) % q.opts.length : q.a) + '"]').click();
  } else if (q.t === 'tf') {
    await page.locator('button[data-act="pick"][data-k="' + String(q.a) + '"]').click();
  } else if (q.t === 'multi') {
    for (const answer of q.a) {
      await page.locator('button[data-act="pick"][data-k="' + answer + '"]').click();
    }
  } else if (q.t === 'input') {
    await page.locator('#qi').fill(q.ok[0]);
  } else if (q.t === 'order') {
    for (const token of q.a) await clickTile(page, token);
  } else if (q.t === 'match') {
    for (let i = 0; i < q.pairs.length; i++) {
      await page.locator('select[data-m="' + i + '"]').selectOption({ label: q.pairs[i][1] });
    }
  } else {
    throw new Error('未支援的題型：' + q.t + ' (' + lessonId + ' #' + (index + 1) + ')');
  }

  await page.locator('button[data-act="qnext"]').click();
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block'
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));

  // First verify the real first-time unlock state without touching real user data.
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.locator('#app').waitFor();
  const homeProgress = await page.locator('[data-progress-level]').evaluateAll((nodes) =>
    nodes.map((node) => ({ level: node.dataset.progressLevel, value: node.querySelector('.ef-record-top b').innerText }))
  );
  assert.deepEqual(homeProgress, [
    { level: 'beginner', value: '0 / 15' },
    { level: 'n5', value: '0 / 23' },
    { level: 'n4', value: '0 / 37' },
    { level: 'n3', value: '0 / 24' },
    { level: 'n2', value: '0 / 24' },
    { level: 'n1', value: '0 / 24' },
    { level: 'overall', value: '0 / 147' }
  ], '首頁應分開顯示入門與 JLPT N5～N1 課程進度');
  await page.locator('button[data-act="tab"][data-t="course"]').click();
  const courseOverview = await page.locator('#app').innerText();
  assert.ok(courseOverview.includes('BEGINNER + JLPT PROGRAM'), '課程總覽標題應涵蓋入門與 JLPT');
  assert.ok(courseOverview.includes('N2 與完整 N1 課程'), '課程總覽應標示 N2、N1 均已開放');
  await page.locator('details').evaluateAll((nodes) => nodes.forEach((node) => { node.open = true; }));
  assert.equal(await page.locator('button[data-act="start"][data-id="b01"]').count(), 1, '入門課程應可獨立開始');
  assert.equal(await page.locator('button[data-act="start"][data-id="g01"]').count(), 1, 'G01 應可開始');
  assert.equal(await page.locator('button[data-act="start"][data-id="g02"]').count(), 0, '未通過 G01 前 G02 不應解鎖');
  assert.equal(await page.locator('button[data-act="start"][data-id="n4_01"]').count(), 0, '完成 N5 前 N4 不應解鎖');
  assert.equal(await page.locator('button[data-act="start"][data-id="n3_01"]').count(), 0, '完成 N4 前 N3 不應解鎖');
  assert.equal(await page.locator('button[data-act="start"][data-id="n3_24"]').count(), 0, '完成前 23 堂 N3 前最後一堂不應解鎖');
  assert.equal(await page.locator('button[data-act="start"][data-id="n2_01"]').count(), 0, '完成 N3 前 N2 不應解鎖');
  assert.equal(await page.locator('button[data-act="start"][data-id="n1_01"]').count(), 0, '完成 N2 前 N1 不應解鎖');

  // Use isolated browser storage populated only with test data; never read or alter a learner's real device.
  const seed = {
    v: 1, xp: 0, awards: {}, days: {}, done: Object.fromEntries([...n5Ids.slice(1, 22), ...n4Ids.slice(0, 36), ...n3Ids.slice(0, 23), ...n2Ids.slice(0, 23), ...n1Ids.slice(0, 23)].map((id) => [id, '2026-01-01'])),
    results: {}, srs: {}, stats: {}, errs: {}, ach: {}, hist: [], last: null,
    rate: 0.85, best: {}, rev: {}, shadow: {}
  };
  await context.addInitScript((value) => {
    if (!localStorage.getItem('nihongo-academy-v1')) {
      localStorage.setItem('nihongo-academy-v1', JSON.stringify(value));
    }
  }, seed);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.locator('#app').waitFor();

  const navCount = await page.locator('#nav button').count();
  assert.equal(navCount, 6, '底部導覽應有六個分頁');
  const navLabelStyle = await page.locator('#nav button span').first().evaluate((el) => getComputedStyle(el).textOverflow);
  assert.equal(navLabelStyle, 'clip', '底部導覽標籤不應被省略號截斷');

  // Verify the shared material and typography on all six primary screens.
  await assertUiSurface(page, '.ef-home .ef-hero', '首頁主面板');
  await page.locator('button[data-act="tab"][data-t="course"]').click();
  await assertUiSurface(page, '.ef-course .ef-course-overview', '課程總覽');
  await page.locator('button[data-act="kana"]').click();
  await assertUiSurface(page, '.ef-field-screen .kg', '假名資料庫');
  await page.locator('button[data-act="back"]').click();
  await page.locator('button[data-act="tab"][data-t="grammar"]').click();
  await assertUiSurface(page, '.gg-page .gg-search', '文法搜尋面板');
  await page.locator('button[data-act="tab"][data-t="review"]').click();
  await assertUiSurface(page, '.ef-review .ef-review-main', '複習主面板');
  await page.locator('button[data-act="tab"][data-t="profile"]').click();
  await assertUiSurface(page, '.ef-profile .ef-profile-identity', '個人檔案主面板');

  // Listening and scenario practice must work without prior course completion.
  await page.locator('button[data-act="tab"][data-t="challenge"]').click();
  assert.equal(await page.locator('button[data-act="listen10"]').count(), 1, '聽力挑戰應可直接開始');
  await page.locator('button[data-act="listen10"]').click();
  assert.equal(await page.locator('.qtype').innerText(), '聽力選擇', '聽力挑戰應進入聽力題型');
  for (let i = 0; i < 10; i++) {
    await page.locator('button[data-act="pick"]').first().click();
    await page.locator('button[data-act="qnext"]').click();
  }
  assert.ok((await page.locator('#app').innerText()).includes('LISTENING RESULT'), '聽力挑戰應顯示成績摘要');
  await page.locator('button[data-act="resdone"]').click();
  const mixedSample = await page.evaluate(() => window.__NA.buildComprehensiveQuiz());
  assert.equal(mixedSample.length, 20, '跨課程抽題應提供 20 題');
  const sampledLessonIds = mixedSample.map((q) => q._id.split(':')[1]);
  assert.equal(new Set(sampledLessonIds).size, 20, '跨課程測驗不可在同一回合重複抽到同一堂課');
  assert.equal(sampledLessonIds.filter((id) => id.startsWith('b')).length, 3, '跨課程測驗應包含 3 題入門課程');
  assert.equal(sampledLessonIds.filter((id) => id.startsWith('g')).length, 4, '跨課程測驗應包含 4 題 N5 課程');
  assert.equal(sampledLessonIds.filter((id) => id.startsWith('n4_')).length, 4, '跨課程測驗應包含 4 題 N4 課程');
  assert.equal(sampledLessonIds.filter((id) => id.startsWith('n3_')).length, 3, '跨課程測驗應包含 3 題 N3 課程');
  assert.equal(sampledLessonIds.filter((id) => id.startsWith('n2_')).length, 3, '跨課程測驗應包含 3 題 N2 課程');
  assert.equal(sampledLessonIds.filter((id) => id.startsWith('n1_')).length, 3, '跨課程測驗應包含 3 題 N1 課程');
  await page.locator('button[data-act="comprehensive"]').click();
  assert.ok((await page.locator('#app').innerText()).includes('1/20'), '跨課程綜合測驗應混合 20 題並可開始');
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('button[data-act="qquit"]').click();
  await page.locator('button[data-act="scene"]').click();
  assert.equal(await page.locator('button[data-act="sceneOpen"]').count(), 18, '情境資料庫應提供 18 種可選場景');
  await page.locator('button[data-act="sceneOpen"][data-id="self-intro"]').click();
  await assertUiSurface(page, '.ef-challenge .ef-challenge-card', '實戰對話面板', 'rgb(48, 56, 58)');
  await assertUiSurface(page, '.ef-challenge-scene', '實戰理解測驗面板');
  const dialogueStyle = await page.locator('.bub .jp').first().evaluate((el) => ({
    size: parseFloat(getComputedStyle(el).fontSize),
    color: getComputedStyle(el).color
  }));
  assert.ok(dialogueStyle.size >= 18, '實戰日文主句字級至少 18px');
  assert.equal(dialogueStyle.color, 'rgb(242, 244, 241)', '實戰日文主句應使用高對比文字色');
  assert.equal(await page.locator('.bub').count(), 4, '自我介紹情境應顯示四句對話');
  assert.equal(await page.locator('button[data-act="sceneSpeakAll"]').count(), 1, '情境應提供整段語音播放');
  assert.equal(await page.locator('button[data-say]').count(), 4, '每句對話應提供獨立語音播放');
  await page.locator('button[data-act="skana"]').click();
  await page.locator('button[data-act="szh2"]').click();
  await page.locator('button[data-act="sceneQuiz"]').click();
  await assertUiSurface(page, '.ef-assessment .card', '實戰測驗題目');
  const scenarioQuestions = await page.evaluate(() => window.DATA.scenarios.find((s) => s.id === 'self-intro').quiz);
  for (const q of scenarioQuestions) {
    await page.locator('button[data-act="pick"][data-k="' + q.a + '"]').click();
    await page.locator('button[data-act="qnext"]').click();
  }
  assert.ok((await page.locator('#app').innerText()).includes('100%'), '情境理解測驗應能正確評分');
  await page.locator('button[data-act="resdone"]').click();
  const scenarioProgress = await page.evaluate(() => JSON.parse(localStorage.getItem('nihongo-academy-v1')).practice.scenes['self-intro']);
  assert.equal(scenarioProgress.completed, true, '通過情境後應保存完成狀態');
  assert.equal(scenarioProgress.best, 100, '情境最佳成績應正確保存');
  await page.locator('button[data-act="sceneList"]').click();
  assert.ok((await page.locator('#app').innerText()).includes('CLEARED'), '情境列表應顯示已通過狀態');
  await page.locator('button[data-act="back"]').click();

  await page.locator('button[data-act="tab"][data-t="course"]').click();
  await page.locator('details').evaluateAll((nodes) => nodes.forEach((node) => { node.open = true; }));
  assert.equal(await page.locator('.ef-course-item:not(.is-planned)').count(), 147, '課程列表應有 147 堂實際課程');
  assert.equal(await page.locator('.ef-course-item.is-planned').count(), 0, '已完成的 N5～N1 課程不應殘留規劃項目');

  const smokeQuestionTypes = await page.evaluate((ids) =>
    Array.from(new Set(ids.flatMap((id) => window.DATA.lessons[id].quiz.map((question) => question.t)))).sort(),
    smokeIds
  );
  assert.deepEqual(smokeQuestionTypes, ['input', 'listen', 'match', 'mc', 'multi', 'order', 'tf'],
    '代表課程必須涵蓋所有七種測驗題型');

  let totalQuestions = 0;
  const expectedQuestions = await page.evaluate((ids) => ids.reduce((sum, id) => sum + window.DATA.lessons[id].quiz.length, 0), smokeIds);
  for (const id of smokeIds) {
    await page.locator('details').evaluateAll((nodes) => nodes.forEach((node) => { node.open = true; }));
    await page.locator('button[data-act="start"][data-id="' + id + '"]').click();
    if (id === 'b01') await assertUiSurface(page, '.ef-learning .card', '課程教學卡片');
    assert.equal(await page.locator('.steps .step').count(), 5, id + ' 應有五個教學階段');

    // Stage 1: scenario input.
    await page.locator('button[data-act="next"]').click();
    const vocabCount = await page.evaluate((lessonId) => window.DATA.lessons[lessonId].vocab.length, id);
    assert.equal(await page.locator('.vc').count(), vocabCount, id + ' 單字卡數量不符');
    await page.locator('.vc').evaluateAll((nodes) => nodes.forEach((node) => node.click()));

    // Stage 2: grammar and sentence teaching.
    await page.locator('button[data-act="next"]').click();
    const formCount = await page.evaluate((lessonId) => window.DATA.lessons[lessonId].forms.length, id);
    assert.equal(await page.locator('.fc').count(), formCount, id + ' 文法卡片數量不符');
    if (id.startsWith('n3_') && Number(id.slice(4)) >= 5) assert.ok((await page.locator('#app').innerText()).includes('易混淆觀念'), id + ' 應顯示易混淆觀念區塊');
    if (id.startsWith('n2_')) assert.ok((await page.locator('#app').innerText()).includes('易混淆用法辨析'), id + ' 應以易混淆用法辨析呈現 N2 語用對比');
    if (id === 'n3_24') {
      const readingView = await page.locator('#app').innerText();
      assert.ok(readingView.includes('短文：言葉を学ぶことと地域の交流'), 'N3-24 文法階段應顯示整合閱讀短文');
      assert.ok(readingView.includes('外国から来た人が増えています'), 'N3-24 閱讀短文應顯示日文原文');
    }

    // Stage 3: shadowing and output.
    await page.locator('button[data-act="next"]').click();
    assert.ok(await page.locator('.jp').count() > 0, id + ' 跟讀階段沒有日文內容');

    // Stage 4: test and summary.
    await page.locator('button[data-act="next"]').click();
    await page.locator('button[data-act="startq"]').click();
    if (id === 'b01') await assertUiSurface(page, '.ef-assessment .card', '課程測驗題目');
    const count = await page.evaluate((lessonId) => window.DATA.lessons[lessonId].quiz.length, id);
    totalQuestions += count;

    for (let i = 0; i < count; i++) await answerQuestion(page, id, i);

    assert.ok((await page.locator('#app').innerText()).includes('100%'), id + ' 全答對後應顯示 100%');
    if (id === 'b01') await assertUiSurface(page, '.ef-results .card', '課程測驗結果');
    if (id === 'g23') assert.ok((await page.locator('#app').innerText()).includes('已完成目前所有 N5 課程'), '完成 G23 後應顯示正確級別的完成訊息');
    if (id === 'n4_37') assert.ok((await page.locator('#app').innerText()).includes('已完成目前所有 N4 課程'), '完成 N4-37 後應顯示正確級別的完成訊息');
    if (id === 'n3_24') assert.ok((await page.locator('#app').innerText()).includes('已完成目前所有 N3 課程'), '完成 N3-24 後應顯示正確級別的完成訊息');
    if (id === 'n2_24') assert.ok((await page.locator('#app').innerText()).includes('已完成目前所有 N2 課程'), '完成 N2-24 後應顯示正確級別的完成訊息');
    if (id === 'n1_24') assert.ok((await page.locator('#app').innerText()).includes('已完成目前所有 N1 課程'), '完成 N1-24 後應顯示正確級別的完成訊息');
    await page.locator('button[data-act="resdone"]').click();
    const nextLevel = { g23: 'n4_01', n4_37: 'n3_01', n3_24: 'n2_01', n2_24: 'n1_01' }[id];
    if (nextLevel) {
      await page.locator('button[data-act="tab"][data-t="course"]').click();
      await page.locator('details').evaluateAll((nodes) => nodes.forEach((node) => { node.open = true; }));
      assert.equal(await page.locator('button[data-act="start"][data-id="' + nextLevel + '"]').count(), 1,
        id + ' 完成後必須正確解鎖下一級第一堂：' + nextLevel);
    }
  }

  console.log('Browser checkpoint: progression lessons and quiz types completed');

  // Retake one completed N1 lesson with a single intentional error:
  // the missed item must enter SRS, while one-time XP rewards must not be duplicated.
  const xpBeforeRetake = await page.evaluate(() => JSON.parse(localStorage.getItem('nihongo-academy-v1')).xp);
  await page.locator('details').evaluateAll((nodes) => nodes.forEach((node) => { node.open = true; }));
  await page.locator('button[data-act="start"][data-id="n1_24"]').click();
  for (let stage = 0; stage < 4; stage++) await page.locator('button[data-act="next"]').click();
  await page.locator('button[data-act="startq"]').click();
  const retakeCount = await page.evaluate(() => window.DATA.lessons.n1_24.quiz.length);
  for (let i = 0; i < retakeCount; i++) await answerQuestion(page, 'n1_24', i, i === 0);
  assert.ok((await page.locator('#app').innerText()).includes('93%'), '重考答錯一題時應正確計算成績');
  await page.locator('button[data-act="resdone"]').click();
  const retakeState = await page.evaluate(() => JSON.parse(localStorage.getItem('nihongo-academy-v1')));
  const dueBeforeReview = retakeState.srs['q:n1_24:0']?.due;
  assert.equal(retakeState.xp, xpBeforeRetake, '重考已完成課程不可重複發放 XP');
  assert.ok(retakeState.srs['q:n1_24:0'] && retakeState.srs['q:n1_24:0'].due, '重考答錯的題目必須加入間隔複習');

  console.log('Browser checkpoint: retake XP idempotence and wrong-answer capture verified');

  // Isolate the missed question to make the review-session assertion deterministic.
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('nihongo-academy-v1'));
    state.srs = { 'q:n1_24:0': state.srs['q:n1_24:0'] };
    localStorage.setItem('nihongo-academy-v1', JSON.stringify(state));
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('button[data-act="tab"][data-t="review"]').click();
  assert.ok((await page.locator('#app').innerText()).includes('複習中心'), '複習分頁應正常開啟');
  await page.locator('button[data-act="review"]').click();
  await answerQuestion(page, 'n1_24', 0);
  assert.ok((await page.locator('#app').innerText()).includes('100%'), '複習題應能正常批改');
  await page.locator('button[data-act="resdone"]').click();
  const reviewedState = await page.evaluate(() => JSON.parse(localStorage.getItem('nihongo-academy-v1')));
  console.log('Browser checkpoint: spaced-repetition review completed');
  const reviewedQuestion = reviewedState.srs['q:n1_24:0'];
  assert.equal(reviewedQuestion.n, 1, '複習答對後應增加記憶練習次數');
  assert.equal(reviewedQuestion.box, 1, '複習答對後應提升一級記憶盒');
  assert.ok(reviewedQuestion.due > dueBeforeReview, '複習答對後下次到期日應延後');
  assert.equal(Object.values(reviewedState.rev).reduce((sum, value) => sum + value, 0), 1, '完成複習後應保存複習紀錄');
  assert.equal(reviewedState.xp, xpBeforeRetake + 10, '完成每日複習應只發放一次 10 XP');

  assert.equal(totalQuestions, expectedQuestions, '代表性課程的測驗題數應全部實際完成');

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('nihongo-academy-v1')));
  assert.equal(Object.keys(stored.done).filter((id) => id.startsWith('b')).length, 1, '入門代表課程應完成');
  assert.equal(Object.keys(stored.done).filter((id) => id.startsWith('g')).length, 23, 'N5 課程應全部完成');
  assert.equal(Object.keys(stored.done).filter((id) => id.startsWith('n4_')).length, 37, 'N4 課程應全部完成');
  assert.equal(Object.keys(stored.done).filter((id) => id.startsWith('n3_')).length, 24, 'N3 課程應全部完成');
  assert.equal(Object.keys(stored.done).filter((id) => id.startsWith('n2_')).length, 24, 'N2 課程應全部完成');
  assert.equal(Object.keys(stored.done).filter((id) => id.startsWith('n1_')).length, 24, 'N1 課程應全部完成');
  assert.equal(Object.keys(stored.results).length, smokeIds.length, '所有代表課程都應保存測驗紀錄');
  assert.ok(stored.xp >= smokeIds.length * 70, 'XP 獎勵應正常累計');

  await page.locator('button[data-act="tab"][data-t="profile"]').click();
  assert.ok((await page.locator('#app').innerText()).includes('完成 N5 全部課程'), 'N5 全課程成就應顯示');
  await page.reload({ waitUntil: 'networkidle' });
  const afterReload = await page.evaluate(() => JSON.parse(localStorage.getItem('nihongo-academy-v1')));
  assert.equal(afterReload.xp, stored.xp, '重新載入後 XP 不應遺失');
  assert.equal(Object.keys(afterReload.results).length, smokeIds.length, '重新載入後代表課程測驗紀錄不應遺失');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  assert.equal(overflow, false, '390px 行動版畫面不應出現水平溢位');

  await page.setViewportSize({ width: 1365, height: 900 });
  const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  assert.equal(desktopOverflow, false, '桌面版畫面不應出現水平溢位');
  assert.deepEqual(errors, [], '瀏覽器執行期間不應有未捕捉的 JavaScript 錯誤');

  await context.close();

  // Verify the real Service Worker cache and offline shell in a separate isolated context.
  const pwaContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'allow'
  });
  const pwaPage = await pwaContext.newPage();
  pwaPage.setDefaultTimeout(10000);
  pwaPage.setDefaultNavigationTimeout(15000);
  pwaPage.on('pageerror', (error) => errors.push(error.message));
  await pwaPage.goto(BASE, { waitUntil: 'networkidle' });
  await pwaPage.evaluate(async () => Promise.race([
    navigator.serviceWorker.ready.then(() => true),
    new Promise((_, reject) => setTimeout(() => reject(new Error('Service Worker readiness timed out after 15 seconds')), 15000))
  ]));
  console.log('Browser checkpoint: Service Worker activated');
  const cacheReport = await pwaPage.evaluate(async () => {
    const workerSource = await fetch('service-worker.js').then((response) => response.text());
    const version = workerSource.match(/const V=['"](nihongo-[^'"]+)['"]/)?.[1];
    if (!version) throw new Error('無法從 Service Worker 讀取快取版本');
    const names = await caches.keys();
    const cache = await caches.open(version);
    const keys = (await cache.keys()).map((request) => new URL(request.url).pathname);
    return {
      version,
      versionPresent: names.includes(version),
      requiredAssets: ['index.html', 'css/style.css', 'manifest.json', 'js/data.js', 'js/n5b.js', 'js/n5c.js', 'js/n5d.js', 'js/n4.js', 'js/n4b.js', 'js/n4c.js', 'js/n4d.js', 'js/n4e.js', 'js/n4f.js', 'js/n4g.js', 'js/n4h.js', 'js/n3.js', 'js/n3b.js', 'js/n2.js', 'js/n1.js', 'js/basics.js', 'js/practice.js', 'js/grammar.js', 'js/app.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'],
      cachedAssets: keys
    };
  });
  assert.equal(cacheReport.versionPresent, true, 'Service Worker 應建立與程式碼版本一致的快取');
  for (const asset of cacheReport.requiredAssets) {
    assert.ok(cacheReport.cachedAssets.some((url) => url.endsWith('/' + asset)), '離線快取缺少 ' + asset);
  }
  console.log('Browser checkpoint: required offline assets are cached');
  await pwaContext.setOffline(true);
  await pwaPage.reload({ waitUntil: 'domcontentloaded' });
  assert.ok((await pwaPage.locator('#app').innerText()).includes('日本語學院'), '離線重新載入後應顯示 App');
  await pwaPage.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('nihongo-academy-v1')) || { v: 1, done: {} };
    state.done = Object.fromEntries([
      ...window.DATA.order,
      ...window.DATA.orderN4,
      ...window.DATA.orderN3,
      ...window.DATA.orderN2
    ].map((id) => [id, '2026-01-01']));
    localStorage.setItem('nihongo-academy-v1', JSON.stringify(state));
  });
  await pwaPage.reload({ waitUntil: 'domcontentloaded' });
  await pwaPage.locator('button[data-act="tab"][data-t="course"]').click();
  await pwaPage.locator('details').evaluateAll((nodes) => nodes.forEach((node) => { node.open = true; }));
  await pwaPage.locator('button[data-act="start"][data-id="n1_01"]').click();
  assert.ok((await pwaPage.locator('#app').innerText()).includes('N1 文法 01'), '完全離線時仍應能開啟 N1 正式課程');
  console.log('Browser checkpoint: N1 lesson opened while offline');
  await pwaContext.close();
  await browser.close();

  console.log('Browser smoke test: PASS');
  console.log('Viewports: 390 × 844 mobile emulation and 1365 × 900 desktop Chromium (not iPhone Safari)');
  console.log('Lessons opened and completed: ' + smokeIds.length + ' progression-boundary lessons');
  console.log('Quiz questions answered through UI: ' + totalQuestions);
  console.log('Level unlock boundaries, five lesson stages, all quiz types, grading, XP, achievements, LocalStorage persistence, mobile/desktop overflow and PWA offline shell: PASS');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

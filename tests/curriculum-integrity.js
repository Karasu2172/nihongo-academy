'use strict';

// Browser-independent integrity checks for Nihongo Academy lesson data.
// Run from the repository root: node tests/curriculum-integrity.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const sandbox = {};
sandbox.window = sandbox;
vm.createContext(sandbox);

[
  'js/data.js',
  'js/n5b.js',
  'js/n5c.js',
  'js/n5d.js',
  'js/n4.js',
  'js/n4b.js',
  'js/n4c.js',
  'js/n4d.js',
  'js/n4e.js',
  'js/n4f.js',
  'js/n4g.js',
  'js/n4h.js',
  'js/n3.js',
  'js/n3b.js',
  'js/n2.js',
  'js/n1.js',
  'js/basics.js',
  'js/practice.js',
  'js/grammar.js'
].forEach((file) => {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  vm.runInContext(source, sandbox, { filename: file });
});

const D = sandbox.DATA;
const G = sandbox.GRAMMAR_GRAPH;
assert.ok(G && Array.isArray(G.levels) && Array.isArray(G.nodes), '文法知識圖譜未正確載入');
assert.equal(G.counts.n5, 23, '知識圖譜必須完整連結 23 個 N5 課程');
assert.equal(G.counts.n4, 37, '知識圖譜必須完整連結 37 個 N4 課程');
assert.equal(G.counts.n3, 24, '知識圖譜必須完整連結 24 個 N3 課程');
assert.equal(G.counts.n2, 24, '知識圖譜必須連結已建立的 24 個 N2 課程');
assert.equal(G.counts.n1, 24, '知識圖譜必須完整連結 24 個 N1 課程');
assert.equal(G.nodes.length, 132, '目前知識圖譜應有 132 個已建立節點');
assert.deepEqual(Array.from(G.levels.map((level) => level.id)), ['n5', 'n4', 'n3', 'n2', 'n1'], '知識圖譜必須保留 N5～N1 五級架構');
assert.equal(G.levels.find((level) => level.id === 'n3').status, 'available', 'N3 已有正式課程內容，應標示為開放');
assert.equal(G.levels.find((level) => level.id === 'n2').status, 'available', 'N2 已有正式課程，應標示為開放');
assert.equal(G.levels.find((level) => level.id === 'n1').status, 'available', 'N1 已有正式課程，應標示為開放');
assert.ok(G.levels.every((level) => level.status === 'available'), 'N5～N1 五級教材均已建立正式課程，應標示為開放');
G.nodes.forEach((node) => {
  assert.ok(node.lessonId && D.lessons[node.lessonId], node.id + ' 未連結有效課程');
  assert.ok(node.title && node.goals.length && node.summary.length, node.id + ' 缺少文法節點教學資料');
});
assert.ok(D && D.lessons && D.curriculum, 'DATA、lessons 或 curriculum 未正確載入');

assert.ok(Array.isArray(D.scenarios) && D.scenarios.length === 18, '情境練習應提供 18 種場景');
const scenarioIds = new Set();
D.scenarios.forEach((scenario) => {
  assert.ok(scenario.id && !scenarioIds.has(scenario.id), '情境 ID 缺漏或重複');
  scenarioIds.add(scenario.id);
  assert.ok(scenario.title && scenario.level && scenario.category && scenario.objective, scenario.id + ' 情境基本資料不完整');
  assert.ok(Array.isArray(scenario.lines) && scenario.lines.length >= 4, scenario.id + ' 對話至少需要四句');
  scenario.lines.forEach((line, i) => {
    assert.ok(line.speaker && line.jp && line.kana && line.zh, scenario.id + ' 對話第 ' + (i + 1) + ' 句缺少欄位');
  });
  assert.ok(Array.isArray(scenario.quiz) && scenario.quiz.length >= 2, scenario.id + ' 缺少理解測驗');
  scenario.quiz.forEach((q, i) => {
    const label = scenario.id + ' 理解測驗第 ' + (i + 1) + ' 題';
    assert.equal(q.t, 'mc', label + ' 必須使用單選題');
    assert.ok(q.q && q.why && q.skill === 'listen', label + ' 題幹、解析或能力分類不完整');
    assert.ok(Array.isArray(q.opts) && q.opts.length >= 2, label + ' 選項不足');
    assert.equal(new Set(q.opts).size, q.opts.length, label + ' 選項不可重複');
    assert.ok(Number.isInteger(q.a) && q.a >= 0 && q.a < q.opts.length, label + ' 正確答案索引無效');
  });
});
assert.ok(D.vocab.length >= 5, '聽力訓練需要至少五個可用單字');

const lessonIds = Object.keys(D.lessons);
const beginnerIds = Array.from({ length: 15 }, (_, i) => 'b' + String(i + 1).padStart(2, '0'));
const n5Ids = Array.from({ length: 23 }, (_, i) => 'g' + String(i + 1).padStart(2, '0'));
const n4Ids = Array.from({ length: 37 }, (_, i) => 'n4_' + String(i + 1).padStart(2, '0'));
const n3Ids = Array.from({ length: 24 }, (_, i) => 'n3_' + String(i + 1).padStart(2, '0'));
const n2Ids = Array.from({ length: 24 }, (_, i) => 'n2_' + String(i + 1).padStart(2, '0'));
const n1Ids = Array.from({ length: 24 }, (_, i) => 'n1_' + String(i + 1).padStart(2, '0'));

assert.equal(lessonIds.length, 147, '課程總數應為 147 堂');
assert.deepEqual(Array.from(D.order), n5Ids, 'N5 D.order 必須維持 G01～G23');
beginnerIds.forEach((id) => assert.ok(D.lessons[id], '缺少入門課程 ' + id));
n5Ids.forEach((id) => assert.ok(D.lessons[id], '缺少 N5 課程 ' + id));
assert.deepEqual(Array.from(D.orderN4), n4Ids, 'N4 課程順序必須維持 N4-01～N4-37');

n4Ids.forEach((id) => assert.ok(D.lessons[id], '缺少 N4 課程 ' + id));
assert.deepEqual(Array.from(D.orderN3), n3Ids, 'N3 課程順序必須維持 N3-01～N3-24');
n3Ids.forEach((id) => assert.ok(D.lessons[id], '缺少 N3 課程 ' + id));
assert.deepEqual(Array.from(D.orderN2), n2Ids, 'N2 課程順序必須維持 N2-01～N2-24');
n2Ids.forEach((id) => assert.ok(D.lessons[id], '缺少 N2 課程 ' + id));
assert.deepEqual(Array.from(D.orderN1), n1Ids, 'N1 課程順序必須維持 N1-01～N1-24');
n1Ids.forEach((id) => assert.ok(D.lessons[id], '缺少 N1 課程 ' + id));
const n1Curriculum = D.curriculum.find((section) => section.name === 'JLPT N1');
assert.ok(n1Curriculum && n1Curriculum.units.length === 12, 'N1 課程目錄應分為 12 個單元');
assert.equal(n1Curriculum.units.reduce((sum, unit) => sum + unit.lessons.length, 0), 24, 'N1 十二個單元必須完整收錄 24 堂課');
n1Ids.forEach((id) => {
  const lesson = D.lessons[id];
  assert.equal(lesson.quiz.length, 14, id + ' 應有 14 題完整測驗');
  assert.equal(lesson.vocab.length, 5, id + ' 應有五個專屬單字');
  assert.equal(lesson.forms.length, 4, id + ' 應有四組核心句型');
  assert.equal(lesson.scene.length, 4, id + ' 應有四句情境對話');
  assert.equal(lesson.sentences.length, 4, id + ' 應有四句拆解例句');
  assert.ok(lesson.wrong.length >= 3, id + ' 常見錯誤示範不足');
  assert.equal(new Set(lesson.wrong.map((row) => row[0])).size, lesson.wrong.length, id + ' 常見錯誤示範不可重複');
  const normalizeWrongExample = (value) => String(value).normalize('NFKC').replace(/[\s、。，．,.！？!?　]/gu, '');
  assert.ok(lesson.wrong.every((row) => row[0] !== row[1]), id + ' 錯誤示範不可把正確句子標成錯誤');
  assert.ok(lesson.wrong.every((row) => normalizeWrongExample(row[0]) !== normalizeWrongExample(row[1])), id + ' 易混淆示例不可只有標點或空白差異');
  assert.ok(lesson.classes.length >= 3, id + ' 規則整理不足');
  assert.ok(lesson.summary.length >= 3, id + ' 課程總結不足');
  assert.ok(lesson.quiz.every((question) => question && question.q && question.why && question.form && question.form.length), id + ' 每題都必須有題幹、解析與考核分類');
  assert.ok(lesson.quiz.every((question) => ['mc', 'tf', 'listen', 'input', 'match'].includes(question.t)), id + ' 含有未支援的測驗題型');
  assert.equal(lesson.quiz[0].opts[lesson.quiz[0].a], lesson.forms[0].zh, id + ' 第一題正解必須對應第一組句型翻譯');
  assert.equal(lesson.quiz[1].opts[lesson.quiz[1].a], lesson.forms[1].zh, id + ' 第二題正解必須對應第二組句型翻譯');
  assert.equal(lesson.quiz[2].opts[lesson.quiz[2].a], lesson.classes[0][2], id + ' 第三題正解必須對應第一組句型功能');
  assert.equal(lesson.quiz[3].opts[lesson.quiz[3].a], lesson.classes[1][2], id + ' 第四題正解必須對應第二組句型功能');
  if (id === 'n1_07') {
    assert.equal(lesson.classes[1][1], '過去のある時点で、感情を抑えられなかったことを述べる', 'N1-07 過去形必須明確標示時間範圍');
    assert.notEqual(lesson.classes[0][1], lesson.classes[1][1], 'N1-07 現在／一般表現與過去表現必須區分');
  }
  if (id === 'n1_08') {
    assert.equal(lesson.classes[1][1], '「ずにはおかない」とほぼ同じ意味を持つ別形式', 'N1-08 必須將「ないではおかない」標示為近義變體，而非虛構語意差異');
    assert.equal(lesson.classes[1][2], '「ないではおかない」是另一種形式，語意與「ずにはおかない」幾乎相同', 'N1-08 中文說明必須如實呈現近義變體關係');
  }
  if (id === 'n1_03') {
    assert.equal(lesson.classes[1][1], '複数の要素を主語にして、共に結果へ作用する', 'N1-03「が相まって」必須明確說明多個因素作為主語的構造');
    assert.equal(lesson.classes[1][2], '將多個因素作為主語，說明它們共同促成結果', 'N1-03「が相まって」中文功能必須與「と相まって」區分');
    assert.notEqual(lesson.classes[0][2], lesson.classes[1][2], 'N1-03 前兩組句型功能不可使用相同解釋');
  }
  assert.equal(lesson.quiz[8].say, lesson.forms[0].kana, id + ' 第一題聽辨必須播放第一組句型的完整假名例句');
  assert.equal(lesson.quiz[9].say, lesson.forms[1].kana, id + ' 第二題聽辨必須播放第二組句型的完整假名例句');
  assert.equal(lesson.quiz[8].opts[lesson.quiz[8].a], lesson.forms[0].zh, id + ' 第一題聽辨正解必須對應實際播放例句');
  assert.equal(lesson.quiz[9].opts[lesson.quiz[9].a], lesson.forms[1].zh, id + ' 第二題聽辨正解必須對應實際播放例句');
  assert.equal(new Set([0, 1, 2, 3, 8, 9].map((index) => lesson.quiz[index].a)).size, 4, id + ' 六題選擇與聽辨題的正解位置必須涵蓋四個選項');
  [0, 1, 2, 3, 8, 9].forEach((index) => {
    assert.equal(lesson.quiz[index].opts.length, 4, id + ' 第 ' + (index + 1) + ' 題必須提供四個辨析選項');
    assert.equal(new Set(lesson.quiz[index].opts).size, 4, id + ' 第 ' + (index + 1) + ' 題四個選項不可重複');
  });
  assert.notEqual(lesson.quiz[4].a, lesson.quiz[5].a, id + ' 兩題句意是非題必須各有一題正確與錯誤');
  assert.notEqual(lesson.quiz[6].a, lesson.quiz[7].a, id + ' 兩題句型功能是非題必須各有一題正確與錯誤');
  assert.equal(lesson.quiz[4].a, lesson.quiz[4].q.endsWith('「' + lesson.forms[0].zh + '」。'), id + ' 第五題是非答案必須與句型語意一致');
  assert.equal(lesson.quiz[5].a, lesson.quiz[5].q.endsWith('「' + lesson.forms[1].zh + '」。'), id + ' 第六題是非答案必須與句型語意一致');
  assert.equal(lesson.quiz[6].a, lesson.quiz[6].q.endsWith('「' + lesson.classes[0][2] + '」。'), id + ' 第七題是非答案必須與第一組句型功能一致');
  assert.equal(lesson.quiz[7].a, lesson.quiz[7].q.endsWith('「' + lesson.classes[1][2] + '」。'), id + ' 第八題是非答案必須與第二組句型功能一致');
  assert.deepEqual(Array.from(lesson.quiz[12].pairs, (pair) => Array.from(pair)), Array.from(lesson.classes, (row) => [row[0], row[2]]), id + ' 配對題必須對應本課全部核心句型');
  assert.equal(lesson.quiz[13].opts[lesson.quiz[13].a], lesson.summary[0], id + ' 總結題正解必須對應本課第一項重點');
  assert.ok(lesson.quiz[13].q.includes(lesson.forms[0].k), id + ' 總結題必須明確指定第一個核心句型');
  assert.equal(lesson.quiz[13].opts.length, 4, id + ' 總結題必須提供四個選項');
  assert.equal(new Set(lesson.quiz[13].opts).size, 4, id + ' 總結題選項不可重複');
  lesson.forms.slice(0, 2).forEach((form, index) => {
    const question = lesson.quiz[10 + index];
    assert.ok(Array.isArray(question.ok) && question.ok.length > 0, id + ' 第 ' + (index + 1) + ' 題必須有有效填空答案');
    assert.ok(question.q.includes('＿＿'), id + ' 填空題必須保留空格');
    assert.ok(form.jp.includes(question.ok[0]), id + ' 第 ' + (index + 1) + ' 題填空答案必須存在於原始例句');
    assert.equal(form.jp.split(question.ok[0]).length - 1, 1, id + ' 第 ' + (index + 1) + ' 題填空句型必須在例句中唯一出現');
    assert.equal(question.q, '補上句型：' + form.jp.replace(question.ok[0], '＿＿'), id + ' 填空位置必須精確對應原始例句');
    assert.ok(question.why.includes(form.k), id + ' 填空解析必須指出考查的核心句型');
    assert.equal(question.ok.length, 1, id + ' 自動填空題答案必須明確且唯一');
  });
  lesson.quiz.forEach((question, index) => {
    if (question.t === 'mc' || question.t === 'listen') {
      assert.ok(Array.isArray(question.opts) && question.opts.length >= 2, id + ' 第 ' + (index + 1) + ' 題選項不足');
      assert.equal(new Set(question.opts).size, question.opts.length, id + ' 第 ' + (index + 1) + ' 題不可有重複選項');
      assert.ok(Number.isInteger(question.a) && question.a >= 0 && question.a < question.opts.length, id + ' 第 ' + (index + 1) + ' 題正解索引無效');
    }
    if (question.t === 'input') {
      assert.ok(Array.isArray(question.ok) && question.ok.length > 0, id + ' 第 ' + (index + 1) + ' 題缺少可接受答案');
      assert.ok(question.q.includes('＿＿'), id + ' 第 ' + (index + 1) + ' 題必須明確顯示填空位置');
    }
    if (question.t === 'match') {
      assert.ok(Array.isArray(question.pairs) && question.pairs.length >= 3, id + ' 配對題資料不足');
      assert.equal(new Set(question.pairs.map((pair) => pair[1])).size, question.pairs.length, id + ' 配對題右側答案不可重複');
    assert.equal(new Set(question.pairs.map((pair) => pair[0])).size, question.pairs.length, id + ' 配對題左側句型不可重複');
    assert.deepEqual(Array.from(question.pairs, (pair) => Array.from(pair)), Array.from(lesson.classes, (row) => [row[0], row[2]]), id + ' 配對題必須逐組對應本課句型與功能');
    }
  });
  const noKanji = (value) => !Array.from(value || '').some((char) => char.codePointAt(0) >= 0x3400 && char.codePointAt(0) <= 0x9fff);
  lesson.scene.forEach((line, index) => assert.ok(noKanji(line.kana), id + ' 情境 ' + (index + 1) + ' 假名欄不可混入漢字'));
  lesson.forms.forEach((form, index) => assert.ok(noKanji(form.kana), id + ' 文法例句 ' + (index + 1) + ' 假名欄不可混入漢字'));
  lesson.sentences.forEach((sentence, index) => {
    assert.ok(noKanji(sentence.kana), id + ' 句子 ' + (index + 1) + ' 假名欄不可混入漢字');
    assert.equal(sentence.parts.map((part) => part[0]).join(''), sentence.jp, id + ' 例句拆解必須完整對應原句');
    assert.ok(sentence.parts.some((part) => part[1] === '本課核心句型'), id + ' 例句拆解必須明確標示實際出現的核心句型');
    assert.ok(sentence.parts.every((part) => part[0].length > 0), id + ' 例句拆解不可產生空白片段');
  });
  [0, 1].forEach((formIndex) => {
    const question = lesson.quiz[8 + formIndex];
    assert.equal(question.t, 'listen', id + ' 聽力題型索引錯誤');
    assert.equal(question.say, lesson.forms[formIndex].kana, id + ' 聽力文字必須對應本課假名例句');
    assert.equal(question.opts[question.a], lesson.forms[formIndex].zh, id + ' 聽力正解必須對應本課例句翻譯');
  });
  [10, 11].forEach((index) => {
    const question = lesson.quiz[index];
    assert.equal(question.t, 'input', id + ' 句型填空題型錯誤');
    assert.ok(question.q.includes('＿＿') && question.ok.length, id + ' 句型填空題缺少空格或答案');
  });
});
const n1ChoiceAnswerPositions = new Set(n1Ids.flatMap((id) => [0, 1, 2, 3, 8, 9].map((index) => D.lessons[id].quiz[index].a)));
assert.ok(n1ChoiceAnswerPositions.size >= 3, 'N1 選擇題與聽辨題的正解位置必須分散，避免固定答案位置');
assert.ok(n1Ids.some((id) => D.lessons[id].quiz[0].a > 0), 'N1 第一組句意選擇題不可全部固定第一個選項為正解');
assert.ok(n1Ids.some((id) => D.lessons[id].quiz[8].a > 0), 'N1 聽辨題不可全部固定第一個選項為正解');

n2Ids.forEach((id) => {
  const lesson = D.lessons[id];
  assert.equal(lesson.quiz.length, 14, id + ' 應有 14 題完整測驗');
  assert.equal(lesson.forms.length, 4, id + ' 應有四組核心句型');
  assert.equal(lesson.scene.length, 4, id + ' 應有四句情境對話');
  assert.equal(lesson.sentences.length, 4, id + ' 應有四句拆解例句');
  assert.equal(lesson.vocab.length, 5, id + ' 應有五個專屬單字');
  assert.ok(lesson.quiz.every(q => q.q && q.why), id + ' 題目需有題幹與解析');
  assert.ok(lesson.wrong.every((row) => row[0] !== row[1]), id + ' 錯誤示範不可把正確句子標成錯誤');
  const normalizeExample = (value) => String(value).normalize('NFKC').replace(/[\s、。，．,.！？!?　]/gu, '');
  assert.ok(lesson.wrong.every((row) => normalizeExample(row[0]) !== normalizeExample(row[1])), id + ' 易混淆示例不可只有標點或空白差異');
  assert.equal(lesson.wrongTitle, '易混淆用法辨析', id + ' 應以易混淆用法辨析呈現語用對比與真正錯誤');
});
const generatedN2Ids = n2Ids.slice(12);
generatedN2Ids.forEach((id) => {
  const lesson = D.lessons[id];
  const noKanji = (value) => !Array.from(value || '').some((char) => char.codePointAt(0) >= 0x3400 && char.codePointAt(0) <= 0x9fff);
  lesson.scene.forEach((line, index) => assert.ok(noKanji(line.kana), id + ' 情境 ' + (index + 1) + ' 假名欄不可混入漢字'));
  lesson.forms.forEach((form, index) => assert.ok(noKanji(form.kana), id + ' 文法例句 ' + (index + 1) + ' 假名欄不可混入漢字'));
  lesson.sentences.forEach((sentence, index) => {
    assert.ok(noKanji(sentence.kana), id + ' 句子 ' + (index + 1) + ' 假名欄不可混入漢字');
    assert.ok(Array.isArray(sentence.parts) && sentence.parts.length > 0, id + ' 句子拆解不可為空');
    assert.equal(sentence.parts.map((part) => part[0]).join(''), sentence.jp, id + ' 句子拆解必須逐字完整對應原句');
    assert.ok(sentence.parts.every((part) => !['前半句', '核心部分', '句尾'].includes(part[0])), id + ' 不可使用無內容的通用句子拆解標籤');
  });
  [0, 1].forEach((formIndex) => {
    const inputQuestion = lesson.quiz[10 + formIndex];
    assert.equal(inputQuestion.t, 'input', id + ' 第 ' + (formIndex + 1) + ' 題必須為句型填空');
    assert.ok(inputQuestion.q.includes('＿＿'), id + ' 第 ' + (formIndex + 1) + ' 題必須明確標示填空位置');
    assert.ok(Array.isArray(inputQuestion.ok) && inputQuestion.ok.length > 0, id + ' 第 ' + (formIndex + 1) + ' 題必須有可接受答案');
    inputQuestion.ok.forEach((answer) => {
      assert.ok(lesson.forms.some((form) => form.jp.includes(answer)), id + ' 第 ' + (formIndex + 1) + ' 題答案必須出現在本課至少一個對應句型例句中：' + answer);
    });
  });
  [0, 1].forEach((formIndex) => {
    const question = lesson.quiz[8 + formIndex];
    assert.equal(question.t, 'listen', id + ' 聽力題型索引錯誤');
    assert.equal(question.say, lesson.forms[formIndex].kana, id + ' 聽力文字必須對應本課假名例句');
    assert.equal(question.opts[question.a], lesson.forms[formIndex].zh, id + ' 聽力正解必須對應本課例句翻譯');
  });
});
assert.ok(generatedN2Ids.some((id) => D.lessons[id].quiz.slice(0, 4).some((question) => question.a !== 0)), 'N2 後 12 堂選擇題不可全部固定第一個選項為正解');
assert.ok(generatedN2Ids.some((id) => D.lessons[id].quiz.slice(8, 10).some((question) => question.a !== 0)), 'N2 後 12 堂聽力題不可全部固定第一個選項為正解');
const n2Thirteen = D.lessons.n2_13;
assert.equal(n2Thirteen.quiz[0].opts[n2Thirteen.quiz[0].a], '契約に先立ち、条件を確認する。', 'N2-13 第一題正解必須對應「に先立ち」');
assert.ok(!n2Thirteen.quiz[0].opts.includes('契約に先駆けて条件を確認する。'), 'N2-13 第一題不可把語意可成立的「に先駆けて」當成唯一錯誤干擾項');
assert.equal(n2Thirteen.quiz[1].opts[n2Thirteen.quiz[1].a], '他社に先駆けてサービスを始めた。', 'N2-13 第二題正解必須對應「に先駆けて」');
assert.ok(!n2Thirteen.quiz[1].opts.includes('他社に先立ってサービスを始めた。'), 'N2-13 第二題不可把語意相近的「に先立って」當成唯一錯誤干擾項');

assert.ok(D.lessons.n2_19.wrong.some((row) => row[0] === '一年に通して気温が高い。' && row[1] === '一年を通して気温が高い。'), 'N2-19 不可把「を通じて／を通して」的可互換用法標成錯誤，應檢查真正的助詞錯誤');
assert.ok(D.lessons.n2_19.wrong.some((row) => row[0] === 'インターネットに通じて情報を得る。' && row[1] === 'インターネットを通じて情報を得る。'), 'N2-19 媒介用法應檢查を助詞，不可將兩種正確形式互相標錯');

assert.ok(D.lessons.n2_21.wrong.some((row) => row[0] === '日本の歴史をかけては詳しい' && row[1] === '日本の歴史にかけては詳しい'), 'N2-21 不可把「にかけては」與「に関しては」的正確語境差異誤標為文法錯誤');
assert.ok(D.lessons.n2_21.wrong.some((row) => row[0] === '彼は交渉を関しては非常に優秀だ。' && row[1] === '彼は交渉に関しては非常に優秀だ。'), 'N2-21 話題範圍「に関しては」必須保留正確助詞');
assert.ok(D.lessons.n2_22.wrong.some((row) => row[0] === '彼は遅刻したばかりが連絡もしなかった' && row[1] === '彼は遅刻したばかりか連絡もしなかった'), 'N2-22 不可把「のみならず」與「ばかりか」的可成立表達互相標錯');
assert.ok(D.lessons.n2_22.wrong.some((row) => row[0] === '彼は学生のみならず社会人を人気がある' && row[1] === '彼は学生のみならず社会人にも人気がある'), 'N2-22 追加對象應使用にも');
assert.ok(D.lessons.n2_23.wrong.some((row) => row[0] === '影響は国内をとどまらず海外にも広がった' && row[1] === '影響は国内にとどまらず海外にも広がった'), 'N2-23 にとどまらず必須使用に');
assert.ok(D.lessons.n2_23.wrong.some((row) => row[0] === 'この問題を都市部に限らず、地方でも起きている。' && row[1] === 'この問題は都市部に限らず、地方でも起きている。'), 'N2-23 主題助詞は不可誤用為を');

assert.ok(D.lessons.n2_24.wrong.some((row) => row[0] === '状況をすると計画を変更すべきだ' && row[1] === '状況からすると計画を変更すべきだ'), 'N2-24 からすると的判斷依據不可省略から');
assert.ok(D.lessons.n2_24.wrong.some((row) => row[0] === '彼は態度からしで失礼だ' && row[1] === '彼は態度からして失礼だ'), 'N2-24 からして必須保留固定形式');

assert.ok(D.lessons.n2_17.wrong.some((row) => row[0] === '実情を即して法律を説明する。' && row[1] === '実情に即して法律を説明する。'), 'N2-17 に即して必須使用に，不可將可成立的に沿って誤標為錯誤');
assert.ok(D.lessons.n2_02.wrong.some((row) => row[0] === '人口の増加に伴いして、住宅が不足している。' && row[1] === '人口の増加に伴い、住宅が不足している。'), 'N2-02 に伴い不可重複接續して');
assert.ok(D.lessons.n2_01.wrong.some((row) => row[0] === '旅行するあたって、計画を立てた。' && row[1] === '旅行するにあたって、計画を立てた。'), 'N2-01 にあたって前面不可省略助詞に');
assert.ok(D.lessons.n2_01.wrong.some((row) => row[0] === '雨のに際して、傘を持っていく。' && row[1] === '雨のときは、傘を持っていく。'), 'N2-01 不可使用錯誤的名詞＋のに際して接續');
assert.ok(D.lessons.n2_02.wrong.some((row) => row[0] === '人口の増加に伴う、住宅が不足している。' && row[1] === '人口の増加に伴って、住宅が不足している。'), 'N2-02 に伴う連體形式不可直接接述語');
assert.ok(D.lessons.n2_03.wrong.some((row) => row[0] === '契約を関して、必要書類を送ります。' && row[1] === '契約に関して、必要書類を送ります。'), 'N2-03 に関して必須使用助詞に');
assert.ok(D.lessons.n2_03.wrong.some((row) => row[0] === '環境問題にめぐって議論が続いている。' && row[1] === '環境問題をめぐって議論が続いている。'), 'N2-03 をめぐって必須使用助詞を');
assert.ok(D.lessons.n2_04.wrong.some((row) => row[0] === '肉が嫌いわけではない。' && row[1] === '肉が嫌いなわけではない。'), 'N2-04 な形容詞嫌い接續わけではない必須保留な');
assert.ok(D.lessons.n2_05.wrong.some((row) => row[0] === '天気を応じて傘を持つ。' && row[1] === '天気に応じて傘を持つ。'), 'N2-05 に応じて必須使用助詞に');
assert.ok(D.lessons.n2_06.wrong.some((row) => row[0] === '経験を基づいて小説を書いた。' && row[1] === '経験をもとに小説を書いた。'), 'N2-06 基づく與もとに不可混用助詞');
assert.ok(D.lessons.n2_06.wrong.some((row) => row[0] === '資料に基づくて判断した。' && row[1] === '資料に基づいて判断した。'), 'N2-06 基づく的て形必須為基づいて');
assert.ok(D.lessons.n2_04.wrong[2][2].includes('本身是正確句型'), 'N2-04 語意辨析必須說明わけがない本身文法正確但語意較強');
assert.ok(D.lessons.n2_05.wrong[1][2].includes('原句本身可成立'), 'N2-05 必須區分原句文法正確與指定修飾目標的差別');
assert.ok(D.lessons.n2_15.wrong[1][2].includes('本身正確'), 'N2-15 にすぎない須標示為語意差異而非文法錯誤');
assert.ok(D.lessons.n2_16.wrong[2][2].includes('原句文法可成立'), 'N2-16 第一人稱用法辨析須標示語境自然度而非文法錯誤');
assert.ok(D.lessons.n2_18.wrong[1][2].includes('本身可作副詞修飾'), 'N2-18 必須標示に反して的副詞用法可成立');
assert.ok(D.lessons.n2_19.wrong[1][2].includes('熟悉、精通'), 'N2-19 必須區分に通じる的精通義與を通じて的媒介義');
assert.ok(D.lessons.n2_20.wrong[1][2].includes('不限於某事'), 'N2-20 必須區分に限らない與表示最佳選擇的に限る');
assert.notEqual(D.lessons.n2_19.classes[0][2], D.lessons.n2_19.classes[1][2], 'N2-19 兩個近義句型必須提供可區分的功能說明');
assert.ok(D.lessons.n2_19.classes[1][2].includes('可與「を通じて」互換'), 'N2-19 必須保留を通じて與を通して可互換的語意提醒');
assert.equal(D.lessons.n2_22.wrong.length, 3, 'N2-22 必須提供三組彼此不同的錯誤辨析');
const normalizeAdvancedWrong = (value) => String(value).normalize('NFKC').replace(/[\s、。，．,.！？!?　]/gu, '');
['n2_18', 'n2_19', 'n2_21'].forEach((id) => {
  assert.equal(D.lessons[id].wrong.length, 3, id + ' 必須提供三組錯誤辨析，不能依賴重複的自動範例');
  assert.equal(new Set(D.lessons[id].wrong.map((row) => normalizeAdvancedWrong(row[0]))).size, 3, id + ' 自動生成的第三組辨析不可與前兩組重複');
});
assert.ok(D.lessons.n2_22.wrong[2][0] !== D.lessons.n2_22.wrong[2][1], 'N2-22 第三組錯誤辨析不得由自動產生器複製正確句');


const n2AdvancedInputChecks = [
  ['n2_21', ['にかけては', 'に関しては']],
  ['n2_22', ['のみならず', 'ばかりか']],
  ['n2_23', ['に限らず', 'にとどまらず']],
  ['n2_24', ['からして', 'からすると']]
];
n2AdvancedInputChecks.forEach(([id, expected]) => {
  const lesson = D.lessons[id];
  expected.forEach((pattern, index) => {
    const question = lesson.quiz[10 + index];
    assert.equal(question.t, 'input', id + ' 第 ' + (index + 1) + ' 題必須為句型填空');
    assert.ok(question.q.includes('＿＿'), id + ' 填空題必須保留明確空格');
    assert.ok(question.ok.includes(pattern), id + ' 填空答案必須對應本課句型 ' + pattern);
  });
});
const advancedVocabIds = new Set();
[...n2Ids, ...n1Ids].forEach((id) => {
  const lesson = D.lessons[id];
  assert.equal(lesson.classes.length, 4, id + ' 應有四組核心句型功能辨析');
  assert.ok(lesson.summary.length >= 3, id + ' 課程總結至少需要三項');
  assert.ok(lesson.wrong.length >= 2, id + ' 至少需要兩組易混淆用法辨析');
  assert.equal(new Set(lesson.classes.map((row) => row[2])).size, 4, id + ' 四組核心句型功能說明不可重複，避免選擇題出現多個相同答案');
  assert.equal(new Set(lesson.vocab).size, 5, id + ' 五個專屬單字 ID 不可重複');
  lesson.vocab.forEach((vocabId) => {
    assert.ok(vocabId.startsWith('v_' + id + '_'), id + ' 必須使用本課專屬單字 ID：' + vocabId);
    assert.ok(!advancedVocabIds.has(vocabId), id + ' 單字 ID 不可跨課重複：' + vocabId);
    advancedVocabIds.add(vocabId);
    const word = D.vocab.find((item) => item.id === vocabId);
    assert.ok(word && word.jp && word.kana && word.zh, id + ' 單字必須連結完整詞彙資料：' + vocabId);
    assert.ok(!Array.from(word.kana).some((char) => char.codePointAt(0) >= 0x3400 && char.codePointAt(0) <= 0x9fff), id + ' 單字假名不可混入漢字：' + vocabId);
  });
  const noKanji = (value) => !Array.from(value || '').some((char) => char.codePointAt(0) >= 0x3400 && char.codePointAt(0) <= 0x9fff);
  lesson.scene.forEach((line, index) => assert.ok(noKanji(line.kana), id + ' 情境假名不可混入漢字：' + (index + 1)));
  lesson.forms.forEach((form, index) => assert.ok(noKanji(form.kana), id + ' 文法例句假名不可混入漢字：' + (index + 1)));
  lesson.sentences.forEach((sentence, index) => {
    assert.ok(noKanji(sentence.kana), id + ' 拆解例句假名不可混入漢字：' + (index + 1));
    assert.ok(Array.isArray(sentence.parts) && sentence.parts.length > 0, id + ' 每句都必須有拆解片段：' + (index + 1));
    assert.equal(sentence.parts.map((part) => part[0]).join('').replace(/[、。，．！？!?]/gu, ''), sentence.jp.replace(/[、。，．！？!?]/gu, ''), id + ' 拆解片段必須依序還原原句（允許標點由片段省略）：' + (index + 1));
    assert.ok(sentence.parts.every((part) => part[0].length > 0 && part[1]), id + ' 拆解片段不可空白或缺少語法標籤：' + (index + 1));
  });
  assert.equal(lesson.quiz.length, 14, id + ' 必須完整提供 14 題測驗');
  lesson.quiz.forEach((question, index) => {
    assert.ok(question.q && question.why && Array.isArray(question.form) && question.form.length, id + ' 第 ' + (index + 1) + ' 題缺少題幹、解析或考核分類');
    if (question.t === 'mc' || question.t === 'listen') {
      assert.ok(Array.isArray(question.opts) && question.opts.length === 4, id + ' 第 ' + (index + 1) + ' 題必須有四個選項');
      assert.equal(new Set(question.opts).size, 4, id + ' 第 ' + (index + 1) + ' 題選項不可重複');
      assert.ok(Number.isInteger(question.a) && question.a >= 0 && question.a < question.opts.length, id + ' 第 ' + (index + 1) + ' 題正解索引無效');
    }
    if (question.t === 'tf') assert.equal(typeof question.a, 'boolean', id + ' 第 ' + (index + 1) + ' 題是非答案必須為布林值');
    if (question.t === 'listen') assert.ok(question.say && noKanji(question.say), id + ' 第 ' + (index + 1) + ' 題聽辨必須提供純假名播放文字');
  });
  assert.deepEqual(Array.from(lesson.quiz.slice(0, 4), (question) => question.t), ['mc', 'mc', 'mc', 'mc'], id + ' 前四題必須為句意與功能選擇題');
  assert.deepEqual(Array.from(lesson.quiz.slice(4, 8), (question) => question.t), ['tf', 'tf', 'tf', 'tf'], id + ' 第五至八題必須為是非辨析');
  assert.deepEqual(Array.from(lesson.quiz.slice(8, 10), (question) => question.t), ['listen', 'listen'], id + ' 第九、十題必須為聽辨題');
  assert.deepEqual(Array.from(lesson.quiz.slice(10, 12), (question) => question.t), ['input', 'input'], id + ' 第十一、十二題必須為句型填空');
  assert.equal(lesson.quiz[12].t, 'match', id + ' 第十三題必須為句型配對');
  assert.equal(lesson.quiz[13].t, 'mc', id + ' 第十四題必須為課程總結選擇題');
  assert.ok(lesson.quiz.slice(4, 8).some((question) => question.a === true), id + ' 是非題至少需要一題正確敘述');
  assert.ok(lesson.quiz.slice(4, 8).some((question) => question.a === false), id + ' 是非題至少需要一題錯誤敘述');
  const pairs = lesson.quiz[12].pairs;
  [0, 1].forEach((index) => {
    const inputQuestion = lesson.quiz[10 + index];
    assert.ok(Array.isArray(inputQuestion.ok) && inputQuestion.ok.length > 0, id + ' 填空題必須有可接受答案');
    inputQuestion.ok.forEach((answer) => assert.ok(lesson.forms.some((form) => form.jp.includes(answer)), id + ' 填空答案必須出現在本課例句中：' + answer));
  });
  if (id.startsWith('n2_')) {
    [0, 1].forEach((formIndex) => {
      if (Number(id.slice(-2)) >= 13) {
        const listening = lesson.quiz[8 + formIndex];
        assert.equal(listening.say, lesson.forms[formIndex].kana, id + ' 自動生成聽辨題播放內容必須對應同一組核心句型假名');
        assert.equal(listening.opts[listening.a], lesson.forms[formIndex].zh, id + ' 自動生成聽辨題正解必須對應實際播放句型翻譯');
      }
    });
  }
  assert.equal(new Set(pairs.map((pair) => pair[0])).size, pairs.length, id + ' 配對題左側句型不可重複');
  assert.equal(new Set(pairs.map((pair) => pair[1])).size, pairs.length, id + ' 配對題右側功能不可重複');
  assert.equal(lesson.quiz[13].opts.length, 4, id + ' 總結題必須提供四個選項');
  assert.equal(new Set(lesson.quiz[13].opts).size, 4, id + ' 總結題四個選項不可重複');
});
generatedN2Ids.slice(8).forEach((id) => {
  const lesson = D.lessons[id];
  [0, 1, 2, 3, 8, 9].forEach((index) => {
    assert.equal(lesson.quiz[index].opts.length, 4, id + ' 自動生成選擇題與聽辨題必須提供四個選項');
  });
  [0, 1].forEach((index) => {
    assert.equal(lesson.quiz[index].opts[lesson.quiz[index].a], lesson.forms[index].zh,
      id + ' 第 ' + (index + 1) + ' 題正解必須對應相同句型的中文例句');
    assert.equal(lesson.quiz[index + 2].opts[lesson.quiz[index + 2].a], lesson.classes[index][2],
      id + ' 第 ' + (index + 3) + ' 題正解必須對應相同句型的功能說明');
  });
  assert.equal(lesson.quiz[13].opts[lesson.quiz[13].a], lesson.summary[0],
    id + ' 最後一題正解必須對應本課第一項總結');
});
assert.equal(D.lessons.n3_03.sentences[1].parts[0][0], '彼は', 'N3-03 第二句拆解不可遺漏主語「彼は」');

n3Ids.forEach((id) => {
  const lesson = D.lessons[id];
  const noKanji = (value) => !Array.from(value || '').some((char) => char.codePointAt(0) >= 0x3400 && char.codePointAt(0) <= 0x9fff);
  lesson.scene.forEach((line, index) => assert.ok(noKanji(line.kana), id + ' 情境 ' + (index + 1) + ' 假名欄不可混入漢字'));
  lesson.forms.forEach((form, index) => assert.ok(noKanji(form.kana), id + ' 文法例句 ' + (index + 1) + ' 假名欄不可混入漢字'));
  lesson.sentences.forEach((sentence, index) => {
    assert.ok(noKanji(sentence.kana), id + ' 例句 ' + (index + 1) + ' 假名欄不可混入漢字');
    const joined = sentence.parts.map((part) => part[0]).join('').replace(/[、。，．！？!?]/gu, '');
    const original = sentence.jp.replace(/[、。，．！？!?]/gu, '');
    assert.equal(joined, original, id + ' 例句 ' + (index + 1) + ' 拆解片段必須依序完整對應原句');
  });
  lesson.vocab.forEach((vocabId) => {
    const word = D.vocab.find((item) => item.id === vocabId);
    assert.ok(word && noKanji(word.kana), id + ' 單字假名欄不可混入漢字：' + vocabId);
  });
});


const reviewedN3Vocab = new Set();
n3Ids.slice(4).forEach((id) => {
  const lesson = D.lessons[id];
  assert.equal(lesson.vocab.length, 5, id + ' 應配置五個本課專屬單字');
  lesson.vocab.forEach((vocabId) => {
    assert.ok(vocabId.startsWith('v_' + id + '_'), id + ' 不可引用其他課程的通用單字：' + vocabId);
    assert.ok(!reviewedN3Vocab.has(vocabId), id + ' 的單字 ID 不可與其他 N3 課程重複：' + vocabId);
    reviewedN3Vocab.add(vocabId);
    const word = D.vocab.find((item) => item.id === vocabId);
    assert.ok(word && !Array.from(word.kana).some((char) => char.codePointAt(0) >= 0x3400 && char.codePointAt(0) <= 0x9fff), id + ' 單字假名欄不可混入漢字：' + vocabId);
  });
  assert.equal(lesson.wrongTitle, '易混淆觀念', id + ' 的概念辨析不可誤標為錯誤句');
  assert.equal(new Set(lesson.classes.map((item) => item[2])).size, lesson.classes.length, id + ' 的例句功能標籤不可重複，避免干擾選項出現第二個正解');
  assert.ok(lesson.forms.every((form) => !Array.from(form.kana).some((char) => char.codePointAt(0) >= 0x3400 && char.codePointAt(0) <= 0x9fff)), id + ' 文法例句的假名欄不可混入漢字');
  assert.ok(lesson.sentences.every((sentence) => sentence.parts.every((part) => !['前半句', '核心表現', '後半句'].includes(part[0]))), id + ' 不可使用無內容的通用句子拆解標籤');
  assert.ok(lesson.sentences.every((sentence) => sentence.parts.map((part) => part[0]).join('') === sentence.jp.replace(/[。！？]$/u, '')), id + ' 句子拆解片段必須逐字對應原句，不可加入額外語意文字');
  assert.equal(lesson.quiz.length, 14, id + ' 應有 14 題完整測驗');
  assert.ok(lesson.quiz.every((question) => question.q && question.why), id + ' 有題幹或解析缺漏');
  const summaryQuestion = lesson.quiz.find((question) => question.q === '下列哪個說明最符合本課重點？');
  assert.ok(summaryQuestion && summaryQuestion.opts[summaryQuestion.a] === lesson.summary[0], id + ' 缺少課程總結題正解');
  assert.ok(!lesson.summary.slice(1).some((item) => summaryQuestion.opts.includes(item)), id + ' 總結題不可把其他正確總結當成干擾選項');
});

const moraQuestion = D.lessons.b09.quiz.find((q) => q.q === '「きって」共有幾拍？');
assert.ok(moraQuestion, '入門 B03 缺少促音拍數題');
assert.equal(moraQuestion.opts[moraQuestion.a], '三拍', 'きって必須計為三拍（き・っ・て）');
assert.ok(D.lessons.n4_36.forms.some((form) => form.jp.includes('買う→買われる')), 'N4-36 必須教到う結尾動詞的受身形');
assert.ok(D.lessons.n4_37.forms.some((form) => form.jp.includes('買う→買わせる')), 'N4-37 必須教到う結尾動詞的使役形');

assert.ok(D.lessons.n3_04.wrong.some((item) => item[0] === '学生だわけではありません'), 'N3-04 名詞接續錯誤示例應使用真正不成立的「だわけではない」');
assert.ok(!D.lessons.n3_04.wrong.some((item) => item[0].includes('学生というわけではありません（此句本身正確）')), 'N3-04 不可把正確的「というわけではない」例句列為錯誤');
assert.ok(D.lessons.n3_04.quiz.some((q) => q.q === '排列句子：難怪他很忙。' && q.why.includes('い形容詞') && q.why.includes('不加な')), 'N3-04 忙しい＋わけです解析應清楚區分い形容詞與な形容詞');

assert.ok(D.lessons.n3_15.forms.some((form) => form.jp === '学生のみならず、社会人もこの制度を利用できます'), 'N3-15 のみならず例句應明確呈現學生與社會人士都是使用者');
assert.ok(D.lessons.n3_10.forms.some((form) => form.jp === '日本語の勉強を始めたばかりです'), 'N3-10 たばかり例句應使用自然的「日本語の勉強」表達');
assert.ok(D.lessons.n3_12.forms.some((form) => form.jp === '三日ごとに予定を確認します'), 'N3-12 ごとに例句應使用一般生活情境，不暗示藥物服用頻率');
assert.ok(D.lessons.n3_19.forms.some((form) => form.jp === 'この方法は便利に違いない'), 'N3-19 に違いない例句應採自然主題句');
const generatedN3Lessons = n3Ids.slice(4).map((id) => D.lessons[id]);
assert.ok(generatedN3Lessons.some((lesson) => lesson.quiz.slice(0, 4).some((question) => question.a !== 0)), 'N3 後 20 堂選擇題不可全部固定第一個選項為正解');
assert.ok(generatedN3Lessons.some((lesson) => lesson.quiz.slice(8, 10).some((question) => question.a !== 0)), 'N3 後 20 堂聽力題不可全部固定第一個選項為正解');
assert.ok(generatedN3Lessons.some((lesson) => lesson.quiz[13].a !== 0), 'N3 後 20 堂總結題不可全部固定第一個選項為正解');
assert.ok(generatedN3Lessons.some((lesson) => lesson.quiz.filter((question) => question.t === 'tf' && question.a === true).length >= 2), 'N3 是非題答案分布不可一律只有一題為正確');
generatedN3Lessons.forEach((lesson) => {
  if (lesson.id !== 'n3_24') {
    lesson.forms.forEach((form, index) => {
      const question = lesson.quiz[index];
      assert.equal(question.t, 'mc', lesson.id + ' 第 ' + (index + 1) + ' 題必須對應一組文法例句');
      assert.equal(question.opts[question.a], lesson.classes[index][2], lesson.id + ' 第 ' + (index + 1) + ' 題正解必須對應該句型功能');
    });
  }
  [0, 1].forEach((formIndex) => {
    const question = lesson.quiz[8 + formIndex];
    assert.equal(question.t, 'listen', lesson.id + ' 聽力題型索引錯誤');
    assert.equal(question.say, lesson.forms[formIndex].kana, lesson.id + ' 聽力音檔文字必須對應本課假名');
    assert.equal(question.opts[question.a], lesson.forms[formIndex].zh, lesson.id + ' 聽力正解必須對應例句翻譯');
    const input = lesson.quiz[10 + formIndex];
    assert.equal(input.t, 'input', lesson.id + ' 造句題型索引錯誤');
    assert.ok(input.ok.includes(lesson.forms[formIndex].jp), lesson.id + ' 造句題可接受答案必須包含本課示範句');
  });
  assert.equal(
    JSON.stringify(lesson.quiz[12].pairs),
    JSON.stringify(lesson.forms.map((form, index) => [form.k, lesson.classes[index][2]])),
    lesson.id + ' 配對題必須完整對應四組文法功能'
  );
});


const n3AttachmentChecks = [
  [D.lessons.n3_13, '普通形＋のに対して', 'N3-13 對比句型必須區分動詞／い形容詞與な形容詞接續'],
  [D.lessons.n3_18, '語幹＋そうだ', 'N3-18 樣態そうだ必須明確列出い形容詞去い的接續'],
  [D.lessons.n3_20, '普通形＋一方で', 'N3-20 一方で必須明確列出な形容詞＋な的接續'],
  [D.lessons.n3_23, '普通形＋わりに', 'N3-23 わりに必須明確列出な形容詞＋な的接續']
];
n3AttachmentChecks.forEach(([lesson, oldForm, message]) => {
  assert.ok(lesson.forms.every((form) => form.how !== oldForm), message);
});
assert.ok(D.lessons.n3_13.forms.some((form) => form.how.includes('な形容詞語幹＋なのに対して')), 'N3-13 必須提供な形容詞對比接續');
assert.ok(D.lessons.n3_17.forms.some((form) => form.how.includes('な形容詞＋な／名詞＋の＋ようだ')), 'N3-17 ようだ必須列出な形容詞與名詞接續');
assert.ok(D.lessons.n3_17.forms.some((form) => form.how.includes('な形容詞語幹／名詞＋みたいだ')), 'N3-17 みたいだ必須列出な形容詞與名詞接續');
assert.ok(D.lessons.n3_17.forms.some((form) => form.how.includes('な形容詞語幹／名詞＋らしい')), 'N3-17 傳聞らしい必須列出な形容詞與名詞接續');
assert.ok(D.lessons.n3_06.forms.some((form) => form.how.includes('な形容詞語幹／名詞＋なら')), 'N3-06 なら必須列出名詞與な形容詞接續');
assert.ok(D.lessons.n3_07.forms.some((form) => form.how.includes('な形容詞語幹＋なくせに；名詞＋のくせに')), 'N3-07 くせに必須分開な形容詞與名詞接續');
assert.ok(!D.lessons.n3_07.forms.some((form) => form.how.includes('名詞＋なくせに')), 'N3-07 不可把名詞誤寫為直接接なくせに');
assert.ok(D.lessons.n3_07.forms.some((form) => form.how.includes('な形容詞語幹／名詞＋なのに')), 'N3-07 のに必須列出な形容詞與名詞接續');
assert.ok(D.lessons.n3_11.forms.some((form) => form.how.includes('な形容詞語幹＋な／名詞＋の＋うちに')), 'N3-11 うちに必須列出な形容詞與名詞接續');
assert.ok(D.lessons.n3_16.forms.some((form) => form.how.includes('動詞辭書形＋わけにはいかない') && form.how.includes('ない形＋わけにはいかない')), 'N3-16 わけにはいかない必須區分不能做與不能不做');
assert.ok(D.lessons.n3_19.forms.some((form) => form.how.includes('な形容詞語幹／名詞＋に決まっている')), 'N3-19 に決まっている必須列出な形容詞與名詞接續');
assert.ok(D.lessons.n3_18.forms.some((form) => form.how.includes('な形容詞語幹／名詞＋だそうだ')), 'N3-18 傳聞そうだ必須列出名詞與な形容詞的だ接續');
assert.ok(D.lessons.n3_18.forms.some((form) => form.how.includes('い形容詞去い＋そうだ')), 'N3-18 必須提供樣態そうだ的形容詞接續');
assert.ok(D.lessons.n3_20.forms.some((form) => form.how.includes('な形容詞語幹＋な一方で')), 'N3-20 必須提供な形容詞＋な一方で');
assert.ok(D.lessons.n3_23.forms.some((form) => form.how.includes('な形容詞語幹＋なわりに')), 'N3-23 必須提供な形容詞＋なわりに');

const n3IntegratedReading = D.lessons.n3_24.reading;
assert.ok(n3IntegratedReading && n3IntegratedReading.jp && n3IntegratedReading.kana && n3IntegratedReading.zh, 'N3-24 必須提供完整日文、假名與中文短文');
assert.ok(!Array.from(n3IntegratedReading.kana).some((char) => char.codePointAt(0) >= 0x3400 && char.codePointAt(0) <= 0x9fff), 'N3-24 閱讀短文假名欄不可混入漢字');
assert.ok(D.lessons.n3_24.quiz.slice(0, 4).every((question) => question.q.startsWith('閱讀短文：')), 'N3-24 前四題必須檢查篇章理解，不可只有句型辨識');
const readingAnswers = [
  '語言與生活習慣的差異',
  '居民開設日語教室',
  '隨著學習進展而逐漸發生變化',
  '存在差異也不代表無法互相理解'
];
D.lessons.n3_24.quiz.slice(0, 4).forEach((question, index) => {
  assert.equal(question.opts[question.a], readingAnswers[index], 'N3-24 閱讀題 ' + (index + 1) + ' 正解必須與短文內容一致');
});


const n3EighteenAppearance = D.lessons.n3_18.forms.find((form) => form.k === '樣態辨析');
assert.ok(n3EighteenAppearance && n3EighteenAppearance.kana === 'このけーきはおいしそうです', 'N3-18 樣態そうだ例句必須提供正確假名讀音');

const teFormTrueFalse = D.lessons.g06.quiz.find((q) => q.t === 'tf' && q.q === '「行って」是動詞「行く」的て形。');
assert.ok(teFormTrueFalse && teFormTrueFalse.a === true, 'N5 G06 て形是非題必須是明確敘述句');
const shikaTimeQuestion = D.lessons.n4_32.quiz.find((q) => q.q.includes('しか～ない') && q.q.includes('三十分鐘'));
assert.ok(shikaTimeQuestion && shikaTimeQuestion.opts[shikaTimeQuestion.a] === '三十分しか勉強できません', 'N4-32 必須指定しか～ない句型，避免だけ形成第二個答案');

const invalidDistractorRegressions = [
  ['g08', '田中さんは来ます'],
  ['g08', '私が学生です（單純自我介紹）'],
  ['g09', '駅まで学校から歩きます'],
  ['g11', 'これは何円ですか'],
  ['g23', '忙しいですから'],
  ['n4_03', '日本語を話せます'],
  ['n4_05', '出発する予定だ（表示禮貌）'],
  ['n4_09', '行ってみる＝用眼睛看'],
  ['n4_08', '勉強しながら音楽を聞きます'],
  ['n4_17', '会社の規則で休むことにした（非個人決定）'],
  ['n4_18', '早く寝るほうがいい'],
  ['n4_24', '忘れないために'],
  ['n4_24', '試験に合格するように（主動準備考試的目的）'],
  ['n4_31', 'ゲームをしてばかり（單純名詞限定）'],
  ['n4_32', '水だけ飲まない（想表達只有喝水）'],
  ['n4_34', '雨のおかげで試合が中止になった（抱怨語境）'],
  ['n4_37', '先生は学生に立たせました']
];
invalidDistractorRegressions.forEach(([id, phrase]) => {
  assert.ok(
    !D.lessons[id].wrong.some((item) => item[0].includes(phrase)),
    id + ' 不可將語法上可成立或僅有語用差異的表達列為錯誤選項：' + phrase
  );
});


const curriculumIds = [];
D.curriculum.forEach((section) => {
  assert.ok(Array.isArray(section.units), '課程區段缺少 units：' + section.name);
  section.units.forEach((unit) => {
    assert.ok(Array.isArray(unit.lessons), '課程單元缺少 lessons：' + unit.name);
    unit.lessons.forEach((item) => {
      if (typeof item === 'string') return;
      assert.ok(item && item.id && D.lessons[item.id], '課程目錄引用不存在的課程');
      curriculumIds.push(item.id);
    });
  });
});
assert.equal(new Set(curriculumIds).size, curriculumIds.length, '課程目錄有重複課程');
assert.deepEqual(
  [...curriculumIds].sort(),
  [...lessonIds].sort(),
  '課程目錄與實際課程資料不一致'
);

const vocabIds = new Set(D.vocab.map((item) => item.id));
assert.equal(vocabIds.size, D.vocab.length, '共用單字 ID 不可重複');
const supportedTypes = new Set(['mc', 'listen', 'tf', 'multi', 'input', 'order', 'match']);
const questionCounts = { beginner: 0, n5: 0, n4: 0, n3: 0, n2: 0, n1: 0, total: 0 };
const questionFingerprints = new Map();

function normalize(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[\s、。，．,.！？!?　]/g, '')
    .toLowerCase();
}

function sameMultiset(a, b) {
  if (a.length !== b.length) return false;
  const counts = new Map();
  a.forEach((value) => counts.set(value, (counts.get(value) || 0) + 1));
  for (const value of b) {
    const count = counts.get(value) || 0;
    if (!count) return false;
    counts.set(value, count - 1);
  }
  return [...counts.values()].every((count) => count === 0);
}

for (const vocab of D.vocab) {
  assert.ok(vocab.id && vocab.jp && vocab.kana && vocab.zh && vocab.ex && vocab.exzh, '共用單字資料有缺漏');
}

for (const lesson of Object.values(D.lessons)) {
  assert.ok(lesson.title && Array.isArray(lesson.goals) && lesson.goals.length >= 3, lesson.id + ' 課程目標不完整');
  assert.ok(Array.isArray(lesson.quiz) && lesson.quiz.length > 0, lesson.id + ' 缺少測驗');
  assert.ok(Array.isArray(lesson.vocab) && lesson.vocab.length >= 5, lesson.id + ' 缺少足夠的 vocab');
  assert.equal(new Set(lesson.vocab).size, lesson.vocab.length, lesson.id + ' 單字引用不可重複');
  lesson.vocab.forEach((id) => assert.ok(vocabIds.has(id), lesson.id + ' 引用不存在的單字：' + id));

  assert.ok(Array.isArray(lesson.scene) && lesson.scene.length >= 3, lesson.id + ' 情境對話不足');
  lesson.scene.forEach((line, i) => {
    assert.ok(line.jp && line.kana && line.zh, lesson.id + ' 情境 ' + (i + 1) + ' 缺少日文、假名或翻譯');
  });

  assert.ok(Array.isArray(lesson.forms) && lesson.forms.length >= 4, lesson.id + ' 文法教學表格不足');
  lesson.forms.forEach((form, i) => {
    assert.ok(form.k && form.jp && form.kana && form.zh && form.how, lesson.id + ' 文法表格 ' + (i + 1) + ' 欄位不完整');
  });

  assert.ok(lesson.sceneTitle && lesson.formTitle && lesson.formNote && lesson.tblTitle && lesson.classNote && lesson.timeNote, lesson.id + ' 教學區塊標題或說明不完整');

  assert.ok(Array.isArray(lesson.sentences) && lesson.sentences.length >= 3, lesson.id + ' 教學例句不足');
  lesson.sentences.forEach((sentence, i) => {
    assert.ok(sentence.jp && sentence.kana && sentence.zh, lesson.id + ' 例句 ' + (i + 1) + ' 缺少日文、假名或翻譯');
    assert.ok(Array.isArray(sentence.parts) && sentence.parts.length > 0, lesson.id + ' 例句 ' + (i + 1) + ' 缺少句子拆解');
    sentence.parts.forEach((part) => {
      assert.ok(Array.isArray(part) && part.length === 3 && part.every(Boolean), lesson.id + ' 例句拆解欄位不完整');
    });
  });

  (lesson.extra || []).forEach((extra, i) => {
    assert.ok(Array.isArray(extra) && extra.length >= 2 && extra[0] && Array.isArray(extra[1]), lesson.id + ' 延伸教學 ' + (i + 1) + ' 格式錯誤');
    extra[1].forEach((row) => {
      assert.ok(Array.isArray(row) && row.length >= 3 && row.every(Boolean), lesson.id + ' 延伸教學 ' + (i + 1) + ' 的例子不完整');
    });
  });

  assert.ok(Array.isArray(lesson.wrong) && lesson.wrong.length >= 3, lesson.id + ' 常見錯誤示範不足');
  lesson.wrong.forEach((item, i) => {
    assert.ok(Array.isArray(item) && item.length >= 3 && item.every(Boolean), lesson.id + ' 常見錯誤 ' + (i + 1) + ' 欄位不完整');
    assert.notEqual(normalize(item[0]), normalize(item[1]), lesson.id + ' 辨析示例 ' + (i + 1) + ' 不可只靠標點或空白區分');
  });
  assert.equal(new Set(lesson.wrong.map((item) => normalize(item[0]))).size, lesson.wrong.length, lesson.id + ' 辨析示例不可重複');

  assert.ok(Array.isArray(lesson.classes) && lesson.classes.length >= 3, lesson.id + ' 規則整理不足');
  lesson.classes.forEach((item, i) => {
    assert.ok(Array.isArray(item) && item.length >= 3 && item.every(Boolean), lesson.id + ' 規則整理 ' + (i + 1) + ' 欄位不完整');
  });

  assert.ok(Array.isArray(lesson.summary) && lesson.summary.length >= 3, lesson.id + ' 課程總結不足');

  const categories = new Map();
  lesson.quiz.forEach((q, index) => {
    const label = lesson.id + ' 第 ' + (index + 1) + ' 題';
    const fingerprint = JSON.stringify({
      type: q.t,
      question: normalize(q.q),
      say: normalize(q.say || ''),
      options: (q.opts || []).map(normalize),
      accepted: (q.ok || []).map(normalize),
      tiles: (q.tiles || []).map(normalize),
      answer: q.a,
      pairs: (q.pairs || []).map((pair) => pair.map(normalize))
    });
    assert.ok(!questionFingerprints.has(fingerprint),
      label + ' 與 ' + questionFingerprints.get(fingerprint) + ' 的完整題目資料重複');
    questionFingerprints.set(fingerprint, label);
    assert.ok(supportedTypes.has(q.t), label + ' 使用不支援的題型：' + q.t);
    assert.ok(q.q && q.why, label + ' 缺少題幹或解析');
    assert.ok(Array.isArray(q.form) && q.form.length, label + ' 缺少考核分類');
    q.form.forEach((category) => categories.set(category, (categories.get(category) || 0) + 1));

    if (q.t === 'mc' || q.t === 'listen') {
      assert.ok(Array.isArray(q.opts) && q.opts.length >= 2, label + ' 缺少選項');
      q.opts.forEach((option) => assert.ok(typeof option === 'string' && option.trim(), label + ' 有空白選項'));
      assert.ok(Number.isInteger(q.a) && q.a >= 0 && q.a < q.opts.length, label + ' 答案索引無效');
      const normalizedOptions = q.opts.map(normalize);
      assert.equal(new Set(normalizedOptions).size, normalizedOptions.length, label + ' 有重複選項');
    } else if (q.t === 'tf') {
      assert.equal(typeof q.a, 'boolean', label + ' 是非題答案必須是 boolean');
    } else if (q.t === 'multi') {
      assert.ok(Array.isArray(q.opts) && q.opts.length >= 2, label + ' 多選題缺少選項');
      assert.ok(Array.isArray(q.a) && q.a.length > 0, label + ' 多選題缺少答案');
      assert.equal(new Set(q.a).size, q.a.length, label + ' 多選答案索引重複');
      q.a.forEach((answer) => assert.ok(Number.isInteger(answer) && answer >= 0 && answer < q.opts.length, label + ' 多選答案索引無效'));
    } else if (q.t === 'input') {
      assert.ok(Array.isArray(q.ok) && q.ok.length > 0, label + ' 缺少可接受答案');
      q.ok.forEach((answer) => assert.ok(typeof answer === 'string' && normalize(answer), label + ' 有空白可接受答案'));
      const normalized = q.ok.map(normalize);
      assert.equal(new Set(normalized).size, normalized.length, label + ' 有正規化後重複的可接受答案');
    } else if (q.t === 'order') {
      assert.ok(Array.isArray(q.tiles) && Array.isArray(q.a), label + ' 排列題資料格式錯誤');
      assert.ok(q.tiles.every((tile) => typeof tile === 'string' && tile.trim()), label + ' 排列題有空白字塊');
      assert.equal(new Set(q.tiles.map(normalize)).size, q.tiles.length, label + ' 排列題不可使用完全相同的字塊，避免介面無法分別選取');
      assert.ok(sameMultiset(q.tiles, q.a), label + ' 正解與可用字塊不一致');
      (q.alts || []).forEach((alt) => assert.ok(sameMultiset(q.tiles, alt), label + ' 合理替代答案與字塊不一致'));
    } else if (q.t === 'match') {
      assert.ok(Array.isArray(q.pairs) && q.pairs.length >= 2, label + ' 配對題資料不足');
      q.pairs.forEach((pair) => {
        assert.ok(Array.isArray(pair) && pair.length === 2, label + ' 配對項目格式錯誤');
        pair.forEach((value) => assert.ok(typeof value === 'string' && value.trim(), label + ' 配對項目為空'));
      });
      assert.equal(new Set(q.pairs.map((pair) => normalize(pair[0]))).size, q.pairs.length, label + ' 配對題左側項目不可重複');
      assert.equal(new Set(q.pairs.map((pair) => normalize(pair[1]))).size, q.pairs.length, label + ' 配對題右側選項不可重複');
    }
  });

  categories.forEach((count, category) => {
    assert.ok(count >= 2, lesson.id + ' 考核分類「' + category + '」少於兩題');
  });

  questionCounts.total += lesson.quiz.length;
  if (lesson.id.startsWith('b')) questionCounts.beginner += lesson.quiz.length;
  if (lesson.id.startsWith('g')) questionCounts.n5 += lesson.quiz.length;
  if (lesson.id.startsWith('n4_')) questionCounts.n4 += lesson.quiz.length;
  if (lesson.id.startsWith('n3_')) questionCounts.n3 += lesson.quiz.length;
  if (lesson.id.startsWith('n2_')) questionCounts.n2 += lesson.quiz.length;
  if (lesson.id.startsWith('n1_')) questionCounts.n1 += lesson.quiz.length;
}

assert.equal(questionCounts.beginner, 150, '入門測驗題數應為 150 題');
assert.equal(questionCounts.n5, 319, 'N5 測驗題數應為 319 題');
assert.equal(questionCounts.n4, 555, 'N4 測驗題數應為 555 題');
assert.equal(questionCounts.n3, 328, 'N3 測驗題數應為 328 題');
assert.equal(questionCounts.n2, 336, 'N2 測驗題數應為 336 題');
assert.equal(questionCounts.n1, 336, 'N1 測驗題數應為 336 題');
assert.equal(questionCounts.total, 2024, '總測驗題數應為 2024 題');

console.log('Nihongo Academy curriculum integrity: PASS');
console.log('Lessons: 147 (beginner 15, N5 23, N4 37, N3 24, N2 24, N1 24)');
console.log('Quiz items: 2024 (beginner 150, N5 319, N4 555, N3 328, N2 336, N1 336)');
console.log('Scenarios: 18 (dialogue lines and comprehension questions validated)');
console.log('All course references, vocabulary links, question structures, answer keys, explanations, scenario data and category minimums: PASS');

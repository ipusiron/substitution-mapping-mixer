'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Japanese and English READMEs use the correct related repository', () => {
  for (const file of ['README.md', 'README.en.md']) {
    const content = read(file);
    assert.match(content, /https:\/\/github\.com\/ipusiron\/semantic-candidate-ranker/);
    assert.doesNotMatch(content, /Semantic Candidate Ranker[^\n]*gematria-cipherlab/);
  }
});

test('HTML loads the testable core before the UI script', () => {
  const html = read('index.html');
  assert.ok(html.indexOf('logic.js') < html.indexOf('script.js'));
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /id="languageBtn"/);
});

test('tracked documentation describes the 200-branch safety limit', () => {
  assert.match(read('README.md'), /200/);
  assert.match(read('README.en.md'), /200/);
  assert.match(read('SPEC.md'), /200/);
});

test('phase 2 controls and bilingual documentation are present', () => {
  const html = read('index.html');
  const script = read('script.js');
  for (const id of ['saveJsonBtn', 'saveCsvBtn', 'loadMappingBtn', 'mappingFileInput', 'contributionList']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(script, /candidateFix/);
  assert.match(script, /candidateExclude/);
  assert.match(read('README.md'), /JSON/);
  assert.match(read('README.en.md'), /JSON/);
});

test('an older import cannot overwrite a newer selection or its message', async () => {
  const script = read('script.js');
  const snippets = script.slice(script.indexOf('async function loadMappingFile'), script.indexOf('function formatBranches'));
  const state = {};
  const notices = [];
  const load = require('node:vm').runInNewContext('let importVersion = 0;' + snippets + 'loadMappingFile', {
    state, Logic: { parseMappingJSON: JSON.parse }, cipherInput: {},
    buildMappingGrid() {}, updateAll() {}, showImportStatus(key) { notices.push(key); }
  });
  let finish;
  const pending = load({ name: 'old.json', text: () => new Promise(resolve => { finish = resolve; }) });
  await load({ name: 'new.json', text: async () => JSON.stringify({ inputText: 'new', mappings: {} }) });
  finish(JSON.stringify({ inputText: 'old', mappings: {} }));
  await pending;
  assert.equal(state.inputText, 'new');
  assert.deepEqual(notices, ['loadedJson']);
  assert.doesNotMatch(read('index.html'), /frame-ancestors/);
});

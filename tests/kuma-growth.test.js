const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parse } = require('@vue/compiler-sfc');

const kumaDataPath = path.join(__dirname, '../src/data/kuma-growth.json');
const kumaData = require(kumaDataPath);
const kumaUtils = require('../src/utils/kumaGrowth');
const componentPath = path.join(__dirname, '../src/views/KumaGrowth.vue');
const routerPath = path.join(__dirname, '../src/router/index.js');
const homePath = path.join(__dirname, '../src/views/Home.vue');
const agentsPath = path.join(__dirname, '../AGENTS.md');

function loadVueComponent(filePath, overrides = {}) {
  const source = fs.readFileSync(filePath, 'utf8');
  const { descriptor } = parse(source);

  if (!descriptor.script || !descriptor.script.content) {
    throw new Error(`Missing script block in ${filePath}`);
  }

  const script = descriptor.script.content
    .replace(
      /import\s+\{([\s\S]*?)\}\s+from\s+['"](.+?)['"];?/g,
      'const { $1 } = require("$2");'
    )
    .replace(/import\s+([A-Za-z0-9_$]+)\s+from\s+['"](.+?)['"];?/g, 'const $1 = require("$2");')
    .replace(/export default/, 'module.exports =');

  const module = { exports: {} };
  const dirname = path.dirname(filePath);

  const context = {
    module,
    exports: module.exports,
    require(request) {
      if (Object.prototype.hasOwnProperty.call(overrides, request)) {
        return overrides[request];
      }

      if (request.startsWith('.')) {
        return require(path.resolve(dirname, request));
      }

      return require(request);
    },
    fetch: overrides.fetch,
    window: overrides.window || {
      addEventListener() {},
      removeEventListener() {},
      confirm() { return true; },
      open() {}
    },
    navigator: overrides.navigator,
    process: overrides.process || { env: { BASE_URL: '/github-tools/' } },
    console
  };

  vm.runInNewContext(script, context, { filename: filePath });

  return module.exports;
}

function mountOptionsComponent(component, extraState = {}) {
  const state = {
    ...(component.data ? component.data() : {}),
    ...extraState
  };

  for (const [name, method] of Object.entries(component.methods || {})) {
    state[name] = method.bind(state);
  }

  for (const [name, getter] of Object.entries(component.computed || {})) {
    Object.defineProperty(state, name, {
      enumerable: true,
      get() {
        return getter.call(state);
      }
    });
  }

  return state;
}

test('initial kuma-growth.json contains valid profile, seeded events, and existing portrait asset', () => {
  const normalized = kumaUtils.normalizeKumaData(kumaData);

  assert.equal(normalized.profile.name, 'kuma');
  assert.equal(normalized.profile.title, 'kuma の 成长记录');
  assert.equal(normalized.profile.birthdayApprox, '2026-08-20');
  assert.equal(normalized.profile.adoptionDate, '2026-12-27');

  const avatarFullPath = path.join(__dirname, '../public', normalized.profile.avatar);
  assert.equal(fs.existsSync(avatarFullPath), true);

  const summary = kumaUtils.computeCareSummary(normalized.profile, normalized.events, '2026-12-27');
  assert.equal(summary.trivalent.count, 3);
  assert.equal(summary.trivalent.completed, true);
  assert.deepEqual(summary.trivalent.dates, ['2026-10-30', '2026-11-22', '2026-12-18']);
  assert.equal(summary.trivalent.nextDate, '2027-12-18');
  assert.equal(summary.internalDeworming.completed, true);
  assert.equal(summary.internalDeworming.lastDate, '2026-12-27');
  assert.equal(summary.internalDeworming.nextDate, '2027-03-27');
  assert.equal(summary.rabies.completed, false);
  assert.equal(
    summary.weight.records.some((item) => item.date === '2026-12-27' && item.weightKg === 1.9),
    true
  );
  assert.equal(
    summary.weight.records.some((item) => item.date === '2027-01-02' && item.weightKg === 2),
    true
  );
});

test('kumaGrowth utilities validate dates, times, weights, tags, and photos', () => {
  assert.equal(kumaUtils.isValidDateString('2026-12-27'), true);
  assert.equal(kumaUtils.isValidDateString('2026-02-30'), false);
  assert.equal(kumaUtils.isValidDateString('26-12-27'), false);
  assert.equal(kumaUtils.isValidTimeString(''), true);
  assert.equal(kumaUtils.isValidTimeString('14:30'), true);
  assert.equal(kumaUtils.isValidTimeString('25:00'), false);

  const event = kumaUtils.normalizeKumaEvent({
    date: '2027-01-10',
    time: '09:30',
    category: 'weight',
    title: '  第一次体检称重  ',
    detail: '精神良好',
    weightKg: '1.856',
    photo: '/images/kuma/checkup.jpg',
    tags: '体检, 称重，体检'
  }, []);

  assert.equal(event.title, '第一次体检称重');
  assert.equal(event.weightKg, 1.86);
  assert.equal(event.photo, 'images/kuma/checkup.jpg');
  assert.deepEqual(event.tags, ['体检', '称重']);

  assert.throws(() => kumaUtils.normalizeKumaEvent({
    date: '2027-01-10',
    category: 'invalid',
    title: '无效分类'
  }), /分类/);

  assert.throws(() => kumaUtils.normalizeKumaEvent({
    date: '2027-01-10',
    category: 'weight',
    title: '无效体重',
    weightKg: -2
  }), /体重/);
});

test('kumaGrowth calculates age, days home, sorting, filtering, and care summaries accurately', () => {
  const age = kumaUtils.calculateAgeSummary('2026-08-20', '2026-12-27');
  assert.equal(age.months, 4);
  assert.equal(age.days, 7);
  assert.equal(age.label, '4 个月 7 天');

  assert.equal(kumaUtils.calculateDaysHome('2026-12-27', '2026-12-27'), 1);
  assert.equal(kumaUtils.calculateDaysHome('2026-12-27', '2026-12-29'), 3);
  assert.equal(kumaUtils.calculateDaysHome('2026-12-27', '2026-12-26'), 0);

  const sortedDesc = kumaUtils.sortKumaEvents([
    { id: 'early-day', date: '2026-10-30', time: '' },
    { id: 'same-day-morning', date: '2026-12-27', time: '09:00' },
    { id: 'same-day-afternoon', date: '2026-12-27', time: '16:00' },
    { id: 'later-day', date: '2027-01-02', time: '' }
  ], 'desc');
  assert.equal(sortedDesc[0].id, 'later-day');
  assert.equal(sortedDesc[1].id, 'same-day-afternoon');
  assert.equal(sortedDesc[2].id, 'same-day-morning');
  assert.equal(sortedDesc[sortedDesc.length - 1].id, 'early-day');

  const vaccineOnly = kumaUtils.filterKumaEvents(kumaData.events, { category: 'vaccine' });
  assert.equal(vaccineOnly.length, 3);

  const searched = kumaUtils.filterKumaEvents(kumaData.events, { query: '猫屋' });
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, '2026-12-27-kuma-arrived-home');

  const fixtureEvents = [
    {
      id: '2027-01-15-rabies',
      date: '2027-01-15',
      time: '',
      category: 'vaccine',
      title: '狂犬疫苗接种',
      detail: '',
      weightKg: 2.1,
      photo: '',
      tags: ['狂犬']
    },
    {
      id: '2027-02-20-neuter',
      date: '2027-02-20',
      time: '',
      category: 'medical',
      title: '完成绝育手术',
      detail: '体外驱虫同步完成',
      weightKg: 2.65,
      photo: '',
      tags: ['绝育', '体外驱虫']
    }
  ];
  const initialWeightCount = kumaUtils.computeCareSummary(kumaData.profile, kumaData.events, '2027-02-20').weight.records.length;
  const care = kumaUtils.computeCareSummary(
    kumaData.profile,
    kumaData.events.concat(fixtureEvents),
    '2027-02-20'
  );

  assert.equal(care.rabies.completed, true);
  assert.equal(care.externalDeworming.completed, true);
  assert.equal(care.externalDeworming.nextDate, '2027-03-20');
  assert.equal(care.neuter.completed, true);
  assert.equal(care.weight.records.length, initialWeightCount + 2);
  assert.equal(care.weight.latest.weightKg, 2.65);
});

test('KumaGrowth view supports adding, editing, deleting, filtering, discarding, and saving to GitHub', async () => {
  const calls = [];
  const savedConfigs = [];
  const component = loadVueComponent(componentPath, {
    '../utils/kumaGrowth': kumaUtils,
    '../utils/githubConfigStorage': {
      loadGithubConfig() {
        return {
          token: 'ghp_kuma',
          repository: 'Ethan8996/github-tools',
          branch: 'main'
        };
      },
      saveGithubConfig(_storage, config) {
        savedConfigs.push(config);
      },
      clearGithubConfig() {}
    },
    '../utils/githubContents': {
      async fetchRepositoryFile(_fetchImpl, options) {
        calls.push(['fetch', options]);
        return { sha: 'sha-kuma-1' };
      },
      async updateRepositoryFile(_fetchImpl, options) {
        calls.push(['update', options]);
        return { commitSha: 'commit-kuma-1' };
      }
    },
    fetch: async function fetchStub() {}
  });

  const vmState = mountOptionsComponent(component);
  assert.equal(vmState.hasLocalChanges, false);
  assert.equal(vmState.resolveAssetUrl('images/kuma/kuma-profile.jpg'), '/github-tools/images/kuma/kuma-profile.jpg');
  assert.equal(vmState.resolveAssetUrl('https://example.com/cat.jpg'), 'https://example.com/cat.jpg');

  // Add event
  vmState.openCreateForm();
  vmState.eventForm.date = '2099-01-05';
  vmState.eventForm.category = 'weight';
  vmState.eventForm.title = '首次称重';
  vmState.eventForm.weightKg = '1.92';
  vmState.eventForm.tagsInput = '称重, 体检';
  vmState.submitEventForm();

  assert.equal(vmState.formError, '');
  assert.equal(vmState.hasLocalChanges, true);
  assert.equal(vmState.events.length, kumaData.events.length + 1);
  assert.equal(vmState.careSummary.weight.latest.weightKg, 1.92);

  // Edit newly added event
  const added = vmState.events.find((item) => item.title === '首次称重');
  vmState.openEditForm(added);
  vmState.eventForm.title = '第一次正式体检称重';
  vmState.eventForm.weightKg = '1.98';
  vmState.submitEventForm();
  assert.equal(vmState.careSummary.weight.latest.weightKg, 1.98);

  // Save to GitHub
  await vmState.saveToGithub();
  assert.equal(vmState.saveError, '');
  assert.equal(vmState.hasLocalChanges, false);
  assert.equal(calls.length, 2);
  assert.equal(calls[0][1].path, 'src/data/kuma-growth.json');
  assert.equal(calls[1][1].message, 'feat(kuma): update growth records');
  assert.equal(savedConfigs.length, 1);

  // Delete and discard back to baseline
  vmState.deleteEvent(added.id);
  assert.equal(vmState.hasLocalChanges, true);
  vmState.discardChanges();
  assert.equal(vmState.hasLocalChanges, false);
  assert.equal(vmState.events.some((item) => item.id === added.id), true);
});

test('router, home view, and AGENTS.md expose Kuma growth page and logging guide', () => {
  const routerSource = fs.readFileSync(routerPath, 'utf8');
  const homeSource = fs.readFileSync(homePath, 'utf8');
  const agentsSource = fs.readFileSync(agentsPath, 'utf8');

  assert.match(routerSource, /path:\s*'\/kuma'/);
  assert.match(routerSource, /name:\s*'KumaGrowth'/);
  assert.match(routerSource, /KumaGrowth\.vue/);

  assert.match(homeSource, /path:\s*'\/kuma'/);
  assert.match(homeSource, /kuma の 成长记录/);

  assert.match(agentsSource, /src\/data\/kuma-growth\.json/);
  assert.match(agentsSource, /public\/images\/kuma\//);
  assert.match(agentsSource, /milestone/);
  assert.match(agentsSource, /vaccine/);
  assert.match(agentsSource, /deworming/);
  assert.match(agentsSource, /猫三联/);
  assert.match(agentsSource, /体内驱虫/);

  const componentSource = fs.readFileSync(componentPath, 'utf8');
  assert.doesNotMatch(componentSource, /typeof\s+process/);
  assert.match(componentSource, /process\.env\.BASE_URL/);
});

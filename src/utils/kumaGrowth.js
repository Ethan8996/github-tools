const KUMA_CATEGORIES = [
  { key: 'milestone', label: '里程碑', shortLabel: '里程碑' },
  { key: 'vaccine', label: '疫苗', shortLabel: '疫苗' },
  { key: 'deworming', label: '驱虫', shortLabel: '驱虫' },
  { key: 'medical', label: '体检就医', shortLabel: '体检' },
  { key: 'weight', label: '体重', shortLabel: '体重' },
  { key: 'daily', label: '日常趣事', shortLabel: '日常' }
];

const CATEGORY_MAP = {};
for (let index = 0; index < KUMA_CATEGORIES.length; index += 1) {
  const item = KUMA_CATEGORIES[index];
  CATEGORY_MAP[item.key] = item;
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

function isValidDateString(value) {
  const text = String(value || '').trim();
  const match = text.match(DATE_PATTERN);

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isValidTimeString(value) {
  const text = String(value || '').trim();

  if (!text) {
    return true;
  }

  return TIME_PATTERN.test(text);
}

function parseUtcDate(dateString) {
  if (!isValidDateString(dateString)) {
    return null;
  }

  const parts = String(dateString).trim().split('-');
  return new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
}

function formatUtcDate(date) {
  const year = String(date.getUTCFullYear());
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toReferenceUtcDate(referenceDate) {
  if (typeof referenceDate === 'string' && isValidDateString(referenceDate)) {
    return parseUtcDate(referenceDate);
  }

  const source = referenceDate instanceof Date ? referenceDate : new Date();
  return new Date(Date.UTC(source.getFullYear(), source.getMonth(), source.getDate()));
}

function getTodayDateString(referenceDate) {
  return formatUtcDate(toReferenceUtcDate(referenceDate));
}

function addMonthsToDate(dateString, months) {
  const baseDate = parseUtcDate(dateString);

  if (!baseDate || !Number.isFinite(months)) {
    return '';
  }

  const targetMonthIndex = baseDate.getUTCFullYear() * 12 + baseDate.getUTCMonth() + Math.round(months);
  const targetYear = Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const targetDay = Math.min(baseDate.getUTCDate(), maxDay);

  return formatUtcDate(new Date(Date.UTC(targetYear, targetMonth, targetDay)));
}

function diffDaysUtc(startDate, endDate) {
  const msPerDay = 86400000;
  return Math.floor((endDate.getTime() - startDate.getTime()) / msPerDay);
}

function slugifyAscii(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

function hashText(value) {
  const text = String(value || '');
  let hash = 2166136261;

  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(16).padStart(8, '0').slice(0, 6);
}

function createEventId(date, title, existingIds) {
  const normalizedDate = String(date || '').trim();
  const asciiSlug = slugifyAscii(title);
  const base = asciiSlug
    ? `${normalizedDate}-${asciiSlug}`
    : `${normalizedDate}-${hashText(`${normalizedDate}:${title}`)}`;
  const idSet = existingIds instanceof Set
    ? existingIds
    : new Set(Array.isArray(existingIds) ? existingIds : []);

  if (!idSet.has(base)) {
    return base;
  }

  let counter = 2;
  while (idSet.has(`${base}-${counter}`)) {
    counter += 1;
  }

  return `${base}-${counter}`;
}

function normalizeTags(rawTags) {
  const source = Array.isArray(rawTags)
    ? rawTags
    : String(rawTags || '').split(/[,，]/);
  const seen = new Set();
  const result = [];

  for (let index = 0; index < source.length; index += 1) {
    const tag = String(source[index] || '').trim();

    if (!tag || seen.has(tag)) {
      continue;
    }

    seen.add(tag);
    result.push(tag);
  }

  return result;
}

function normalizeWeight(rawWeight) {
  if (rawWeight === null || rawWeight === undefined || String(rawWeight).trim() === '') {
    return null;
  }

  const parsed = Number(rawWeight);

  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 30) {
    throw new Error('体重必须是 0 到 30 之间的数字（单位 kg）');
  }

  return Math.round(parsed * 100) / 100;
}

function normalizePhotoPath(rawPhoto) {
  const text = String(rawPhoto || '').trim();

  if (!text) {
    return '';
  }

  if (/^https?:\/\//i.test(text)) {
    return text;
  }

  return text.replace(/^\/+/, '');
}

function normalizeKumaEvent(rawEvent, existingIds) {
  const input = rawEvent && typeof rawEvent === 'object' ? rawEvent : {};
  const date = String(input.date || '').trim();
  const time = String(input.time || '').trim();
  const category = String(input.category || '').trim();
  const title = String(input.title || '').trim();
  const detail = String(input.detail || '').trim();

  if (!isValidDateString(date)) {
    throw new Error('日期格式需为 YYYY-MM-DD');
  }

  if (!isValidTimeString(time)) {
    throw new Error('时间格式需为 HH:mm（例如 14:30）');
  }

  if (!CATEGORY_MAP[category]) {
    throw new Error('请选择有效的事件分类');
  }

  if (!title) {
    throw new Error('事件标题不能为空');
  }

  const weightKg = normalizeWeight(input.weightKg);
  const photo = normalizePhotoPath(input.photo);
  const tags = normalizeTags(input.tags);
  const rawId = String(input.id || '').trim();
  const id = rawId || createEventId(date, title, existingIds);

  return {
    id,
    date,
    time,
    category,
    title,
    detail,
    weightKg,
    photo,
    tags
  };
}

function normalizeKumaData(rawData) {
  const input = rawData && typeof rawData === 'object' ? rawData : {};
  const rawProfile = input.profile && typeof input.profile === 'object' ? input.profile : {};
  const rawEvents = Array.isArray(input.events) ? input.events : [];
  const usedIds = new Set();
  const events = [];

  for (let index = 0; index < rawEvents.length; index += 1) {
    const normalized = normalizeKumaEvent(rawEvents[index], usedIds);
    usedIds.add(normalized.id);
    events.push(normalized);
  }

  return {
    profile: {
      name: String(rawProfile.name || 'kuma').trim() || 'kuma',
      title: String(rawProfile.title || 'kuma の 成长记录').trim() || 'kuma の 成长记录',
      nameMeaning: String(rawProfile.nameMeaning || '').trim(),
      breed: String(rawProfile.breed || '').trim(),
      gender: String(rawProfile.gender || '').trim(),
      birthdayApprox: String(rawProfile.birthdayApprox || '').trim(),
      adoptionDate: String(rawProfile.adoptionDate || '').trim(),
      avatar: normalizePhotoPath(rawProfile.avatar)
    },
    events
  };
}

function compareEventsAscending(left, right) {
  const leftDate = String(left.date || '');
  const rightDate = String(right.date || '');

  if (leftDate !== rightDate) {
    return leftDate.localeCompare(rightDate);
  }

  const leftTime = String(left.time || '');
  const rightTime = String(right.time || '');

  if (leftTime !== rightTime) {
    return leftTime.localeCompare(rightTime);
  }

  return String(left.id || '').localeCompare(String(right.id || ''));
}

function sortKumaEvents(events, order) {
  const list = Array.isArray(events) ? events.slice() : [];
  const direction = order === 'asc' ? 1 : -1;

  return list.sort((left, right) => compareEventsAscending(left, right) * direction);
}

function filterKumaEvents(events, options) {
  const list = Array.isArray(events) ? events : [];
  const filterOptions = options && typeof options === 'object' ? options : {};
  const category = String(filterOptions.category || 'all').trim();
  const query = String(filterOptions.query || '').trim().toLowerCase();

  return list.filter((event) => {
    if (category && category !== 'all' && event.category !== category) {
      return false;
    }

    if (!query) {
      return true;
    }

    const haystack = [
      event.title,
      event.detail,
      event.date,
      CATEGORY_MAP[event.category] ? CATEGORY_MAP[event.category].label : '',
      Array.isArray(event.tags) ? event.tags.join(' ') : ''
    ].join(' ').toLowerCase();

    return haystack.includes(query);
  });
}

function getEventSearchText(event) {
  const tagsText = Array.isArray(event.tags) ? event.tags.join(' ') : '';
  return `${event.title || ''} ${event.detail || ''} ${tagsText}`.toLowerCase();
}

function calculateAgeSummary(birthdayApprox, referenceDate) {
  const birth = parseUtcDate(birthdayApprox);
  const now = toReferenceUtcDate(referenceDate);

  if (!birth) {
    return { months: 0, days: 0, totalDays: 0, label: '待补充' };
  }

  const totalDays = Math.max(0, diffDaysUtc(birth, now));
  let months = (now.getUTCFullYear() - birth.getUTCFullYear()) * 12 + (now.getUTCMonth() - birth.getUTCMonth());
  let anchor = new Date(Date.UTC(birth.getUTCFullYear(), birth.getUTCMonth() + months, birth.getUTCDate()));

  if (anchor.getTime() > now.getTime()) {
    months -= 1;
    const targetMonthIndex = birth.getUTCFullYear() * 12 + birth.getUTCMonth() + months;
    const targetYear = Math.floor(targetMonthIndex / 12);
    const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
    const maxDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
    anchor = new Date(Date.UTC(targetYear, targetMonth, Math.min(birth.getUTCDate(), maxDay)));
  }

  const days = Math.max(0, diffDaysUtc(anchor, now));
  const safeMonths = Math.max(0, months);
  const label = safeMonths > 0
    ? (days > 0 ? `${safeMonths} 个月 ${days} 天` : `${safeMonths} 个月`)
    : `${totalDays} 天`;

  return {
    months: safeMonths,
    days,
    totalDays,
    label
  };
}

function calculateDaysHome(adoptionDate, referenceDate) {
  const adoption = parseUtcDate(adoptionDate);
  const now = toReferenceUtcDate(referenceDate);

  if (!adoption) {
    return 0;
  }

  const diff = diffDaysUtc(adoption, now);

  if (diff < 0) {
    return 0;
  }

  return diff + 1;
}

function formatYearMonth(dateString) {
  if (!isValidDateString(dateString)) {
    return '';
  }

  return String(dateString).slice(0, 7);
}

function computeCareSummary(profile, events, referenceDate) {
  const safeProfile = profile && typeof profile === 'object' ? profile : {};
  const ascendingEvents = sortKumaEvents(events, 'asc');
  const todayStr = getTodayDateString(referenceDate);

  const trivalentEvents = ascendingEvents.filter((event) => {
    const text = getEventSearchText(event);
    return text.includes('猫三联') || text.includes('三联');
  });
  const trivalentCount = trivalentEvents.length;
  const lastTrivalent = trivalentCount > 0 ? trivalentEvents[trivalentCount - 1] : null;
  const trivalentBoosterDate = lastTrivalent ? addMonthsToDate(lastTrivalent.date, 12) : '';

  const rabiesEvents = ascendingEvents.filter((event) => getEventSearchText(event).includes('狂犬'));
  const lastRabies = rabiesEvents.length > 0 ? rabiesEvents[rabiesEvents.length - 1] : null;

  const internalDewormEvents = ascendingEvents.filter((event) => getEventSearchText(event).includes('体内驱虫'));
  const lastInternalDeworm = internalDewormEvents.length > 0
    ? internalDewormEvents[internalDewormEvents.length - 1]
    : null;
  const nextInternalDewormDate = lastInternalDeworm ? addMonthsToDate(lastInternalDeworm.date, 3) : '';

  const externalDewormEvents = ascendingEvents.filter((event) => getEventSearchText(event).includes('体外驱虫'));
  const lastExternalDeworm = externalDewormEvents.length > 0
    ? externalDewormEvents[externalDewormEvents.length - 1]
    : null;
  const nextExternalDewormDate = lastExternalDeworm ? addMonthsToDate(lastExternalDeworm.date, 1) : '';

  const neuterEvents = ascendingEvents.filter((event) => getEventSearchText(event).includes('绝育'));
  const lastNeuter = neuterEvents.length > 0 ? neuterEvents[neuterEvents.length - 1] : null;
  const neuterWindowStart = safeProfile.birthdayApprox
    ? formatYearMonth(addMonthsToDate(safeProfile.birthdayApprox, 6))
    : '';
  const neuterWindowEnd = safeProfile.birthdayApprox
    ? formatYearMonth(addMonthsToDate(safeProfile.birthdayApprox, 8))
    : '';

  const weightRecords = ascendingEvents
    .filter((event) => typeof event.weightKg === 'number' && Number.isFinite(event.weightKg) && event.weightKg > 0)
    .map((event) => ({
      id: event.id,
      date: event.date,
      title: event.title,
      weightKg: event.weightKg
    }));
  const latestWeight = weightRecords.length > 0 ? weightRecords[weightRecords.length - 1] : null;

  const trivalentCompleted = trivalentCount >= 3;
  const ageSummary = calculateAgeSummary(safeProfile.birthdayApprox, todayStr);

  return {
    trivalent: {
      count: trivalentCount,
      target: 3,
      completed: trivalentCompleted,
      dates: trivalentEvents.map((event) => event.date),
      nextDate: trivalentCompleted ? trivalentBoosterDate : '',
      summary: trivalentCompleted ? '3/3 已完成' : `${trivalentCount}/3 进行中`
    },
    rabies: {
      completed: Boolean(lastRabies),
      lastDate: lastRabies ? lastRabies.date : '',
      nextDate: lastRabies ? addMonthsToDate(lastRabies.date, 12) : '',
      summary: lastRabies ? `已接种 ${lastRabies.date}` : '待接种',
      hint: lastRabies
        ? `建议年加强 ${addMonthsToDate(lastRabies.date, 12)}`
        : (ageSummary.months >= 3 ? '已满 3 月龄，深圳委托点免费' : '满 3 月龄后可接种')
    },
    internalDeworming: {
      completed: Boolean(lastInternalDeworm),
      lastDate: lastInternalDeworm ? lastInternalDeworm.date : '',
      nextDate: nextInternalDewormDate,
      summary: lastInternalDeworm ? `最近 ${lastInternalDeworm.date}` : '待记录',
      hint: nextInternalDewormDate ? `下次约 ${nextInternalDewormDate}（+3 月）` : '常规每 3 个月 1 次'
    },
    externalDeworming: {
      completed: Boolean(lastExternalDeworm),
      lastDate: lastExternalDeworm ? lastExternalDeworm.date : '',
      nextDate: nextExternalDewormDate,
      summary: lastExternalDeworm ? `最近 ${lastExternalDeworm.date}` : '待记录',
      hint: nextExternalDewormDate ? `下次约 ${nextExternalDewormDate}（+1 月）` : '常规每月 1 次（滴剂）'
    },
    neuter: {
      completed: Boolean(lastNeuter),
      date: lastNeuter ? lastNeuter.date : '',
      window: neuterWindowStart && neuterWindowEnd ? `${neuterWindowStart} ~ ${neuterWindowEnd}` : '',
      summary: lastNeuter ? `已完成 ${lastNeuter.date}` : '未记录',
      hint: lastNeuter
        ? '已完成绝育手术'
        : (neuterWindowStart && neuterWindowEnd
          ? `建议 6 到 8 月龄（${neuterWindowStart} ~ ${neuterWindowEnd}）`
          : '建议 6 到 8 月龄评估')
    },
    weight: {
      records: weightRecords,
      latest: latestWeight,
      summary: latestWeight ? `${latestWeight.weightKg} kg` : '待称重',
      hint: latestWeight ? `记录于 ${latestWeight.date}` : '记录时填入体重即可生成曲线'
    }
  };
}

function getCategoryMeta(category) {
  return CATEGORY_MAP[category] || { key: category, label: category || '其他', shortLabel: category || '其他' };
}

function serializeKumaData(data) {
  return `${JSON.stringify(data, null, 2)}\n`;
}

module.exports = {
  KUMA_CATEGORIES,
  isValidDateString,
  isValidTimeString,
  getTodayDateString,
  addMonthsToDate,
  createEventId,
  normalizeTags,
  normalizeWeight,
  normalizePhotoPath,
  normalizeKumaEvent,
  normalizeKumaData,
  sortKumaEvents,
  filterKumaEvents,
  calculateAgeSummary,
  calculateDaysHome,
  computeCareSummary,
  getCategoryMeta,
  serializeKumaData
};

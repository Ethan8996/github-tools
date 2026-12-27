<template>
  <main class="kuma-page" lang="zh-CN">
    <div class="page-shell">
      <header class="top-bar">
        <button class="nav-back" type="button" @click="goToHome">
          <span aria-hidden="true">←</span>
          <span>返回首页</span>
        </button>

        <div class="top-actions">
          <button
            type="button"
            class="action-btn secondary"
            :aria-expanded="String(showGithubPanel)"
            @click="toggleGithubPanel"
          >
            <span
              v-if="hasLocalChanges"
              class="dirty-dot"
              aria-hidden="true"
            ></span>
            <span>{{ hasLocalChanges ? '待同步' : '保存到 GitHub' }}</span>
          </button>

          <button
            type="button"
            class="action-btn primary"
            :aria-expanded="String(showEventForm)"
            @click="openCreateForm"
          >
            <span>{{ showEventForm && !editingEventId ? '收起表单' : '+ 记录关键事件' }}</span>
          </button>
        </div>
      </header>

      <section class="hero" aria-labelledby="kuma-title">
        <figure class="portrait-frame">
          <img
            class="portrait-img"
            :src="resolveAssetUrl(profile.avatar)"
            :alt="`${profile.name} 的肖像照片，黑鼻子狸花加白小猫`"
            width="692"
            height="924"
          >
        </figure>

        <div class="hero-content">
          <p class="hero-kicker">成长档案 · Cat Growth Journal</p>
          <h1 id="kuma-title">{{ profile.title }}</h1>
          <p class="hero-story">
            kuma，{{ profile.nameMeaning }}。
          </p>

          <dl class="profile-facts">
            <div>
              <dt>花色</dt>
              <dd>{{ profile.breed || '狸花加白' }}</dd>
            </div>
            <div>
              <dt>性别</dt>
              <dd>{{ profile.gender || '公猫' }}</dd>
            </div>
            <div>
              <dt>生日约</dt>
              <dd class="tabular">{{ profile.birthdayApprox || '待补充' }}</dd>
            </div>
            <div>
              <dt>到家日</dt>
              <dd class="tabular">{{ profile.adoptionDate || '待补充' }}</dd>
            </div>
          </dl>

          <div class="stats-row" aria-label="成长统计">
            <div class="stat-item">
              <span class="stat-value tabular">{{ ageSummary.label }}</span>
              <span class="stat-label">当前月龄</span>
            </div>
            <div class="stat-item">
              <span class="stat-value tabular">第 {{ daysHome }} 天</span>
              <span class="stat-label">来到我家</span>
            </div>
            <div class="stat-item">
              <span class="stat-value tabular">{{ careSummary.trivalent.count }}/{{ careSummary.trivalent.target }}</span>
              <span class="stat-label">猫三联基础针</span>
            </div>
            <div class="stat-item">
              <span class="stat-value tabular">{{ events.length }} 条</span>
              <span class="stat-label">关键记录</span>
            </div>
          </div>
        </div>
      </section>

      <section
        v-if="showEventForm"
        ref="eventFormSection"
        class="inline-panel form-panel"
        aria-labelledby="event-form-title"
      >
        <div class="panel-head">
          <div>
            <h2 id="event-form-title">{{ editingEventId ? '编辑关键事件' : '记录关键事件' }}</h2>
            <p class="panel-subtitle">先暂存在当前页面，确认无误后通过「保存到 GitHub」写回仓库。</p>
          </div>
          <button class="quiet-btn" type="button" @click="closeEventForm">取消</button>
        </div>

        <form class="event-form" @submit.prevent="submitEventForm">
          <div class="form-grid">
            <div class="field">
              <label for="kuma-event-date">日期</label>
              <input
                id="kuma-event-date"
                v-model="eventForm.date"
                class="input"
                type="date"
                required
              >
            </div>

            <div class="field">
              <label for="kuma-event-time">时间（可选）</label>
              <input
                id="kuma-event-time"
                v-model="eventForm.time"
                class="input"
                type="time"
              >
            </div>

            <div class="field">
              <label for="kuma-event-category">分类</label>
              <select
                id="kuma-event-category"
                v-model="eventForm.category"
                class="input"
                required
              >
                <option
                  v-for="item in categories"
                  :key="item.key"
                  :value="item.key"
                >
                  {{ item.label }}
                </option>
              </select>
            </div>

            <div class="field">
              <label for="kuma-event-weight">体重 kg（可选）</label>
              <input
                id="kuma-event-weight"
                v-model="eventForm.weightKg"
                class="input tabular"
                type="number"
                step="0.01"
                min="0.01"
                max="30"
                placeholder="例如：1.85"
              >
            </div>
          </div>

          <div class="form-grid single-col">
            <div class="field">
              <label for="kuma-event-title">标题</label>
              <input
                id="kuma-event-title"
                v-model="eventForm.title"
                class="input"
                type="text"
                maxlength="80"
                placeholder="例如：第一次体检与耳道检查"
                required
              >
            </div>

            <div class="field">
              <label for="kuma-event-detail">详细记录（可选）</label>
              <textarea
                id="kuma-event-detail"
                v-model="eventForm.detail"
                class="input textarea"
                rows="3"
                placeholder="记录医院、药品、反应或当时的小细节"
              ></textarea>
            </div>
          </div>

          <div class="form-grid two-col">
            <div class="field">
              <label for="kuma-event-tags">标签（逗号分隔，可选）</label>
              <input
                id="kuma-event-tags"
                v-model="eventForm.tagsInput"
                class="input"
                type="text"
                placeholder="例如：体检, 狂犬, 驱虫"
              >
            </div>

            <div class="field">
              <label for="kuma-event-photo">照片路径（可选）</label>
              <input
                id="kuma-event-photo"
                v-model="eventForm.photo"
                class="input"
                type="text"
                placeholder="images/kuma/xxx.jpg 或 https://..."
              >
            </div>
          </div>

          <p v-if="formError" class="feedback error" role="alert">{{ formError }}</p>

          <div class="form-footer">
            <button class="action-btn primary" type="submit">
              {{ editingEventId ? '更新事件' : '添加到时间线' }}
            </button>
            <button class="action-btn secondary" type="button" @click="closeEventForm">
              取消
            </button>
          </div>
        </form>
      </section>

      <section
        v-if="showGithubPanel"
        class="inline-panel sync-panel"
        aria-labelledby="sync-panel-title"
      >
        <div class="panel-head">
          <div>
            <h2 id="sync-panel-title">同步到 GitHub 仓库</h2>
            <p class="panel-subtitle">目标文件：<code>src/data/kuma-growth.json</code></p>
          </div>
          <button class="quiet-btn" type="button" @click="showGithubPanel = false">收起</button>
        </div>

        <div class="sync-status" :class="{ dirty: hasLocalChanges }" aria-live="polite">
          <span class="status-indicator" aria-hidden="true"></span>
          <span>
            {{ hasLocalChanges ? '当前有未保存的本地修改，刷新前请先同步或复制 JSON。' : '当前内容与仓库已同步。' }}
          </span>
        </div>

        <div class="form-grid three-col">
          <div class="field">
            <label for="kuma-gh-repo">仓库</label>
            <input
              id="kuma-gh-repo"
              v-model="github.repository"
              class="input"
              type="text"
              placeholder="owner/repo"
            >
          </div>

          <div class="field">
            <label for="kuma-gh-branch">分支</label>
            <input
              id="kuma-gh-branch"
              v-model="github.branch"
              class="input"
              type="text"
              placeholder="main"
            >
          </div>

          <div class="field">
            <label for="kuma-gh-token">Token</label>
            <div class="token-row">
              <input
                id="kuma-gh-token"
                v-model="github.token"
                class="input"
                :type="showToken ? 'text' : 'password'"
                placeholder="GitHub Personal Access Token"
                autocomplete="off"
              >
              <button class="action-btn secondary token-toggle" type="button" @click="toggleTokenVisibility">
                {{ showToken ? '隐藏' : '显示' }}
              </button>
            </div>
          </div>
        </div>

        <label class="checkbox-row">
          <input v-model="rememberConfig" type="checkbox">
          <span>在当前浏览器记住仓库、分支和 Token</span>
        </label>

        <div class="sync-actions">
          <button
            class="action-btn primary"
            type="button"
            :disabled="isSaving"
            @click="saveToGithub"
          >
            {{ isSaving ? '保存中...' : '保存到 GitHub' }}
          </button>
          <button class="action-btn secondary" type="button" @click="copyJson">
            复制最新 JSON
          </button>
          <button class="action-btn secondary" type="button" @click="openGithubTarget">
            打开仓库文件
          </button>
          <button
            class="action-btn secondary"
            type="button"
            :disabled="!hasLocalChanges"
            @click="discardChanges"
          >
            放弃本地修改
          </button>
          <button class="quiet-btn" type="button" @click="clearStoredConfig">
            清除已保存配置
          </button>
        </div>

        <p v-if="saveMessage" class="feedback success" aria-live="polite">{{ saveMessage }}</p>
        <p v-if="saveError" class="feedback error" role="alert">{{ saveError }}</p>
      </section>

      <section class="care-section" aria-labelledby="care-title">
        <div class="section-header">
          <h2 id="care-title">健康与照护进度</h2>
          <p>根据下方关键事件自动计算，新增疫苗、驱虫、体检或体重记录后会实时更新。</p>
        </div>

        <div class="care-grid">
          <div class="care-cell" :class="{ done: careSummary.trivalent.completed }">
            <div class="care-top">
              <span class="care-name">猫三联疫苗</span>
              <span class="care-badge">{{ careSummary.trivalent.summary }}</span>
            </div>
            <p class="care-meta tabular">
              <template v-if="careSummary.trivalent.dates.length">
                {{ careSummary.trivalent.dates.join(' / ') }}
              </template>
              <template v-else>尚未记录接种日期</template>
            </p>
            <p v-if="careSummary.trivalent.nextDate" class="care-hint tabular">
              下次年加强约 {{ careSummary.trivalent.nextDate }}
            </p>
          </div>

          <div class="care-cell" :class="{ done: careSummary.rabies.completed }">
            <div class="care-top">
              <span class="care-name">狂犬疫苗</span>
              <span class="care-badge">{{ careSummary.rabies.summary }}</span>
            </div>
            <p class="care-hint">{{ careSummary.rabies.hint }}</p>
          </div>

          <div class="care-cell" :class="{ done: careSummary.internalDeworming.completed }">
            <div class="care-top">
              <span class="care-name">体内驱虫</span>
              <span class="care-badge tabular">{{ careSummary.internalDeworming.summary }}</span>
            </div>
            <p class="care-hint tabular">{{ careSummary.internalDeworming.hint }}</p>
          </div>

          <div class="care-cell" :class="{ done: careSummary.externalDeworming.completed }">
            <div class="care-top">
              <span class="care-name">体外驱虫</span>
              <span class="care-badge tabular">{{ careSummary.externalDeworming.summary }}</span>
            </div>
            <p class="care-hint tabular">{{ careSummary.externalDeworming.hint }}</p>
          </div>

          <div class="care-cell" :class="{ done: careSummary.neuter.completed }">
            <div class="care-top">
              <span class="care-name">绝育计划</span>
              <span class="care-badge tabular">{{ careSummary.neuter.summary }}</span>
            </div>
            <p class="care-hint tabular">{{ careSummary.neuter.hint }}</p>
          </div>

          <div class="care-cell" :class="{ done: Boolean(careSummary.weight.latest) }">
            <div class="care-top">
              <span class="care-name">最新体重</span>
              <span class="care-badge tabular">{{ careSummary.weight.summary }}</span>
            </div>
            <p class="care-hint tabular">{{ careSummary.weight.hint }}</p>
          </div>
        </div>

        <div v-if="careSummary.weight.records.length >= 2" class="weight-strip" aria-label="体重变化轨迹">
          <div class="weight-strip-head">
            <span>体重轨迹</span>
            <span class="tabular">{{ weightDeltaText }}</span>
          </div>
          <ol class="weight-bars">
            <li
              v-for="record in weightBars"
              :key="record.id"
              class="weight-bar-item"
            >
              <span class="weight-bar-track">
                <span class="weight-bar-fill" :style="{ height: record.heightPercent + '%' }"></span>
              </span>
              <span class="weight-bar-value tabular">{{ record.weightKg }}kg</span>
              <span class="weight-bar-date tabular">{{ record.shortDate }}</span>
            </li>
          </ol>
        </div>
      </section>

      <section class="timeline-section" aria-labelledby="timeline-title">
        <div class="section-header">
          <h2 id="timeline-title">成长轨迹</h2>
          <p class="tabular">共 {{ filteredEvents.length }} / {{ events.length }} 条记录</p>
        </div>

        <div class="filter-bar">
          <div class="filter-pills" role="tablist" aria-label="按分类筛选">
            <button
              type="button"
              role="tab"
              class="filter-pill"
              :aria-selected="String(activeCategory === 'all')"
              :class="{ active: activeCategory === 'all' }"
              @click="activeCategory = 'all'"
            >
              全部
            </button>
            <button
              v-for="item in categories"
              :key="item.key"
              type="button"
              role="tab"
              class="filter-pill"
              :aria-selected="String(activeCategory === item.key)"
              :class="{ active: activeCategory === item.key }"
              @click="activeCategory = item.key"
            >
              {{ item.label }}
            </button>
          </div>

          <div class="filter-tools">
            <input
              v-model="searchQuery"
              class="input search-input"
              type="search"
              placeholder="搜索标题、详情或标签"
              aria-label="搜索成长记录"
            >
            <button
              type="button"
              class="action-btn secondary sort-btn"
              @click="toggleSortOrder"
            >
              {{ sortOrder === 'desc' ? '最新在前' : '最早在前' }}
            </button>
          </div>
        </div>

        <ol v-if="filteredEvents.length" class="timeline-list">
          <li
            v-for="event in filteredEvents"
            :key="event.id"
            class="timeline-item"
          >
            <div class="timeline-date-col">
              <time class="timeline-date tabular" :datetime="event.date">{{ event.date }}</time>
              <span v-if="event.time" class="timeline-time tabular">{{ event.time }}</span>
            </div>

            <div class="timeline-rail" aria-hidden="true">
              <span class="timeline-node" :class="`cat-${event.category}`"></span>
            </div>

            <article class="timeline-entry">
              <div class="entry-head">
                <div class="entry-meta">
                  <span class="cat-tag" :class="`cat-${event.category}`">
                    {{ categoryLabel(event.category) }}
                  </span>
                  <span v-if="event.weightKg !== null" class="weight-pill tabular">
                    {{ event.weightKg }} kg
                  </span>
                </div>

                <div class="entry-actions">
                  <button
                    type="button"
                    class="entry-action-btn"
                    @click="openEditForm(event)"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    class="entry-action-btn danger"
                    @click="deleteEvent(event.id)"
                  >
                    删除
                  </button>
                </div>
              </div>

              <h3 class="entry-title">{{ event.title }}</h3>
              <p v-if="event.detail" class="entry-detail">{{ event.detail }}</p>

              <figure v-if="event.photo" class="entry-photo-wrap">
                <img
                  class="entry-photo"
                  :src="resolveAssetUrl(event.photo)"
                  :alt="`${event.title} 配图`"
                  loading="lazy"
                  width="320"
                  height="240"
                >
              </figure>

              <ul v-if="event.tags && event.tags.length" class="entry-tags">
                <li v-for="tag in event.tags" :key="tag">{{ tag }}</li>
              </ul>
            </article>
          </li>
        </ol>

        <div v-else class="empty-state">
          <p>当前筛选条件下还没有成长记录。</p>
          <button
            type="button"
            class="action-btn secondary"
            @click="resetFilters"
          >
            重置筛选条件
          </button>
        </div>
      </section>
    </div>
  </main>
</template>

<script>
import initialKumaData from '../data/kuma-growth.json'
import {
  KUMA_CATEGORIES,
  getTodayDateString,
  normalizeKumaData,
  normalizeKumaEvent,
  sortKumaEvents,
  filterKumaEvents,
  calculateAgeSummary,
  calculateDaysHome,
  computeCareSummary,
  getCategoryMeta,
  serializeKumaData
} from '../utils/kumaGrowth'
import { loadGithubConfig, saveGithubConfig, clearGithubConfig } from '../utils/githubConfigStorage'
import { fetchRepositoryFile, updateRepositoryFile } from '../utils/githubContents'
import { normalizeGithubRepository, buildGithubFileUrl } from '../utils/githubRepository'

const DEFAULT_GITHUB_REPOSITORY = 'https://github.com/Ethan8996/github-tools'
const DEFAULT_GITHUB_BRANCH = 'main'
const KUMA_DATA_PATH = 'src/data/kuma-growth.json'

function createGithubState() {
  const savedConfig = loadGithubConfig()
  const hasSavedConfig = Boolean(savedConfig.repository || savedConfig.branch || savedConfig.token)

  return {
    github: {
      repository: savedConfig.repository || DEFAULT_GITHUB_REPOSITORY,
      branch: savedConfig.branch || DEFAULT_GITHUB_BRANCH,
      token: savedConfig.token || ''
    },
    hasSavedConfig
  }
}

function createEmptyEventForm() {
  return {
    date: getTodayDateString(),
    time: '',
    category: 'daily',
    title: '',
    detail: '',
    weightKg: '',
    tagsInput: '',
    photo: ''
  }
}

export default {
  name: 'KumaGrowth',
  data() {
    const normalized = normalizeKumaData(initialKumaData)
    const { github, hasSavedConfig } = createGithubState()

    return {
      profile: normalized.profile,
      events: normalized.events,
      baselineJson: serializeKumaData(normalized),
      categories: KUMA_CATEGORIES,
      activeCategory: 'all',
      searchQuery: '',
      sortOrder: 'desc',
      showEventForm: false,
      editingEventId: '',
      eventForm: createEmptyEventForm(),
      formError: '',
      showGithubPanel: false,
      github,
      rememberConfig: hasSavedConfig,
      showToken: false,
      isSaving: false,
      saveMessage: '',
      saveError: '',
      referenceDate: getTodayDateString()
    }
  },
  computed: {
    currentData() {
      return {
        profile: this.profile,
        events: sortKumaEvents(this.events, 'asc')
      }
    },
    currentJson() {
      return serializeKumaData(this.currentData)
    },
    hasLocalChanges() {
      return this.currentJson !== this.baselineJson
    },
    ageSummary() {
      return calculateAgeSummary(this.profile.birthdayApprox, this.referenceDate)
    },
    daysHome() {
      return calculateDaysHome(this.profile.adoptionDate, this.referenceDate)
    },
    careSummary() {
      return computeCareSummary(this.profile, this.events, this.referenceDate)
    },
    filteredEvents() {
      const matched = filterKumaEvents(this.events, {
        category: this.activeCategory,
        query: this.searchQuery
      })
      return sortKumaEvents(matched, this.sortOrder)
    },
    weightBars() {
      const records = this.careSummary.weight.records
      if (!records.length) {
        return []
      }
      const maxWeight = Math.max.apply(null, records.map((item) => item.weightKg))
      const safeMax = maxWeight > 0 ? maxWeight : 1

      return records.map((item) => ({
        id: item.id,
        weightKg: item.weightKg,
        shortDate: String(item.date || '').slice(5),
        heightPercent: Math.max(18, Math.round((item.weightKg / safeMax) * 100))
      }))
    },
    weightDeltaText() {
      const records = this.careSummary.weight.records
      if (records.length < 2) {
        return ''
      }
      const first = records[0].weightKg
      const latest = records[records.length - 1].weightKg
      const delta = Math.round((latest - first) * 100) / 100
      const sign = delta > 0 ? '+' : ''
      return `${first}kg -> ${latest}kg (${sign}${delta}kg)`
    }
  },
  mounted() {
    window.addEventListener('beforeunload', this.handleBeforeUnload)
  },
  beforeUnmount() {
    window.removeEventListener('beforeunload', this.handleBeforeUnload)
  },
  beforeRouteLeave(to, from, next) {
    if (!this.hasLocalChanges || window.confirm('存在尚未同步到 GitHub 的 kuma 成长记录修改，确定离开吗？')) {
      next()
      return
    }
    next(false)
  },
  methods: {
    goToHome() {
      this.$router.push('/')
    },
    resolveAssetUrl(relativePath) {
      const text = String(relativePath || '').trim()
      if (!text) {
        return ''
      }
      if (/^https?:\/\//i.test(text)) {
        return text
      }
      const baseUrl = (typeof process !== 'undefined' && process.env && process.env.BASE_URL)
        ? process.env.BASE_URL
        : '/'
      const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
      return `${normalizedBase}${text.replace(/^\/+/, '')}`
    },
    categoryLabel(category) {
      return getCategoryMeta(category).label
    },
    toggleSortOrder() {
      this.sortOrder = this.sortOrder === 'desc' ? 'asc' : 'desc'
    },
    resetFilters() {
      this.activeCategory = 'all'
      this.searchQuery = ''
    },
    toggleGithubPanel() {
      this.showGithubPanel = !this.showGithubPanel
    },
    toggleTokenVisibility() {
      this.showToken = !this.showToken
    },
    openCreateForm() {
      if (this.showEventForm && !this.editingEventId) {
        this.showEventForm = false
        this.formError = ''
        return
      }
      this.editingEventId = ''
      this.eventForm = createEmptyEventForm()
      this.formError = ''
      this.showEventForm = true
      this.scrollFormIntoView()
    },
    openEditForm(event) {
      this.editingEventId = event.id
      this.eventForm = {
        date: event.date || getTodayDateString(),
        time: event.time || '',
        category: event.category || 'daily',
        title: event.title || '',
        detail: event.detail || '',
        weightKg: event.weightKg !== null && event.weightKg !== undefined ? String(event.weightKg) : '',
        tagsInput: Array.isArray(event.tags) ? event.tags.join(', ') : '',
        photo: event.photo || ''
      }
      this.formError = ''
      this.showEventForm = true
      this.scrollFormIntoView()
    },
    closeEventForm() {
      this.showEventForm = false
      this.editingEventId = ''
      this.formError = ''
    },
    scrollFormIntoView() {
      if (this && this.$refs) {
        this.$nextTick(() => {
          const el = this.$refs.eventFormSection
          if (el && typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
          }
        })
      }
    },
    submitEventForm() {
      this.formError = ''
      const otherIds = this.events
        .filter((item) => item.id !== this.editingEventId)
        .map((item) => item.id)

      let normalizedEvent
      try {
        normalizedEvent = normalizeKumaEvent(
          {
            id: this.editingEventId || '',
            date: this.eventForm.date,
            time: this.eventForm.time,
            category: this.eventForm.category,
            title: this.eventForm.title,
            detail: this.eventForm.detail,
            weightKg: this.eventForm.weightKg,
            photo: this.eventForm.photo,
            tags: this.eventForm.tagsInput
          },
          otherIds
        )
      } catch (error) {
        this.formError = error && error.message ? error.message : '事件格式有误，请检查后重试'
        return
      }

      if (this.editingEventId) {
        this.events = this.events.map((item) => (item.id === this.editingEventId ? normalizedEvent : item))
      } else {
        this.events = this.events.concat([normalizedEvent])
      }

      this.saveMessage = ''
      this.saveError = ''
      this.closeEventForm()
    },
    deleteEvent(eventId) {
      if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        if (!window.confirm('确定删除这条成长记录吗？')) {
          return
        }
      }
      this.events = this.events.filter((item) => item.id !== eventId)
      if (this.editingEventId === eventId) {
        this.closeEventForm()
      }
      this.saveMessage = ''
      this.saveError = ''
    },
    discardChanges() {
      if (!this.hasLocalChanges) {
        return
      }
      if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        if (!window.confirm('确定放弃尚未同步到 GitHub 的修改吗？')) {
          return
        }
      }
      const restored = normalizeKumaData(JSON.parse(this.baselineJson))
      this.profile = restored.profile
      this.events = restored.events
      this.saveMessage = '已放弃本地修改'
      this.saveError = ''
      this.closeEventForm()
    },
    async copyJson() {
      this.saveMessage = ''
      this.saveError = ''

      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(this.currentJson)
          this.saveMessage = '已复制最新 JSON 到剪贴板'
          return
        }
        throw new Error('当前浏览器不支持自动复制')
      } catch (error) {
        this.saveError = error && error.message ? error.message : '复制失败，请手动查看仓库文件'
      }
    },
    openGithubTarget() {
      const repository = normalizeGithubRepository(this.github.repository)
      if (!repository) {
        this.saveMessage = ''
        this.saveError = 'repository 不能为空，无法跳转到 GitHub'
        return
      }
      const url = buildGithubFileUrl({
        repository,
        branch: this.github.branch,
        path: KUMA_DATA_PATH
      })
      this.saveMessage = ''
      this.saveError = ''
      window.open(url, '_blank', 'noopener')
    },
    clearStoredConfig() {
      clearGithubConfig()
      this.github.repository = ''
      this.github.branch = ''
      this.github.token = ''
      this.rememberConfig = false
      this.saveMessage = '已清除已保存的 GitHub 配置'
      this.saveError = ''
    },
    async saveToGithub() {
      const repository = normalizeGithubRepository(this.github.repository)
      const branch = String(this.github.branch || '').trim()
      const token = String(this.github.token || '').trim()

      if (!repository) {
        this.saveMessage = ''
        this.saveError = 'repository 不能为空'
        return
      }

      if (!token) {
        this.saveMessage = ''
        this.saveError = 'token 不能为空'
        return
      }

      this.isSaving = true
      this.saveMessage = ''
      this.saveError = ''

      try {
        const fileInfo = await fetchRepositoryFile(fetch, {
          token,
          repository,
          branch,
          path: KUMA_DATA_PATH
        })

        const payload = this.currentJson
        await updateRepositoryFile(fetch, {
          token,
          repository,
          branch,
          path: KUMA_DATA_PATH,
          sha: fileInfo.sha,
          message: 'feat(kuma): update growth records',
          content: payload
        })

        if (this.rememberConfig) {
          saveGithubConfig(null, {
            token,
            repository,
            branch
          })
        } else {
          clearGithubConfig()
        }

        this.baselineJson = payload
        this.saveMessage = '已成功保存到 GitHub'
      } catch (error) {
        this.saveError = error && error.message ? error.message : '保存失败，请稍后重试'
      } finally {
        this.isSaving = false
      }
    },
    handleBeforeUnload(event) {
      if (!this.hasLocalChanges) {
        return
      }
      event.preventDefault()
      event.returnValue = ''
    }
  }
}
</script>

<style scoped>
.kuma-page {
  --kuma-canvas: #f2f4ef;
  --kuma-paper: #fbfaf6;
  --kuma-subtle: #e9ece4;
  --kuma-ink: #17201a;
  --kuma-ink-muted: #566158;
  --kuma-ink-soft: #6c766d;
  --kuma-line: rgba(23, 32, 26, 0.12);
  --kuma-line-strong: rgba(23, 32, 26, 0.22);
  --kuma-moss: #5d764d;
  --kuma-moss-dark: #485e3a;
  --kuma-warm: #b66838;
  --kuma-warm-soft: rgba(182, 104, 56, 0.12);
  --kuma-danger: #a33c32;
  --kuma-r-sm: 4px;
  --kuma-r-md: 8px;
  --kuma-r-lg: 12px;
  --kuma-r-pill: 999px;

  min-height: 100vh;
  padding: 20px 24px 72px;
  background: var(--kuma-canvas);
  color: var(--kuma-ink);
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Noto Sans SC', sans-serif;
  text-align: left;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.page-shell {
  max-width: 1040px;
  margin: 0 auto;
}

.tabular {
  font-variant-numeric: tabular-nums;
}

/* Top navigation bar */
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--kuma-line);
}

.top-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}

.nav-back,
.action-btn,
.quiet-btn,
.filter-pill,
.entry-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 40px;
  padding: 8px 14px;
  border-radius: var(--kuma-r-sm);
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  cursor: pointer;
  touch-action: manipulation;
  transition-property: transform, background-color, border-color, color, box-shadow;
  transition-duration: 140ms;
  transition-timing-function: ease-out;
}

.nav-back {
  border: 1px solid var(--kuma-line-strong);
  background: var(--kuma-paper);
  color: var(--kuma-ink);
}

.action-btn.primary {
  border: 1px solid var(--kuma-moss-dark);
  background: var(--kuma-moss);
  color: #ffffff;
  box-shadow: 0 1px 2px rgba(23, 32, 26, 0.14);
}

.action-btn.secondary {
  border: 1px solid var(--kuma-line-strong);
  background: var(--kuma-paper);
  color: var(--kuma-ink);
}

.quiet-btn {
  border: 1px solid transparent;
  background: transparent;
  color: var(--kuma-ink-muted);
}

.nav-back:active,
.action-btn:active,
.quiet-btn:active,
.filter-pill:active,
.entry-action-btn:active {
  transform: scale(0.96);
}

.nav-back:focus-visible,
.action-btn:focus-visible,
.quiet-btn:focus-visible,
.filter-pill:focus-visible,
.entry-action-btn:focus-visible,
.input:focus-visible {
  outline: 2px solid var(--kuma-moss);
  outline-offset: 2px;
}

.action-btn:disabled,
.quiet-btn:disabled {
  opacity: 0.48;
  cursor: not-allowed;
  transform: none;
}

.dirty-dot {
  width: 8px;
  height: 8px;
  border-radius: var(--kuma-r-pill);
  background: var(--kuma-warm);
}

@media (hover: hover) {
  .nav-back:hover,
  .action-btn.secondary:hover {
    border-color: var(--kuma-moss);
    background: #ffffff;
  }

  .action-btn.primary:hover:not(:disabled) {
    background: var(--kuma-moss-dark);
  }

  .quiet-btn:hover:not(:disabled) {
    color: var(--kuma-ink);
    background: rgba(23, 32, 26, 0.05);
  }

  .filter-pill:hover:not(.active) {
    background: var(--kuma-paper);
    color: var(--kuma-ink);
  }

  .entry-action-btn:hover {
    background: rgba(23, 32, 26, 0.06);
  }
}

/* Asymmetric editorial hero */
.hero {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  gap: 36px;
  align-items: end;
  padding: 32px 0 36px;
  border-bottom: 1px solid var(--kuma-line);
}

.portrait-frame {
  margin: 0;
  border-radius: var(--kuma-r-lg);
  overflow: hidden;
  background: var(--kuma-subtle);
  aspect-ratio: 3 / 4;
  box-shadow: 0 12px 28px -20px rgba(23, 32, 26, 0.45);
}

.portrait-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  outline: 1px solid rgba(23, 32, 26, 0.1);
  outline-offset: -1px;
  border-radius: var(--kuma-r-lg);
}

.hero-content {
  min-width: 0;
}

.hero-kicker {
  margin: 0 0 10px;
  color: var(--kuma-moss);
  font-size: 13px;
  font-weight: 700;
}

.hero-content h1 {
  margin: 0;
  color: #101712;
  font-family: Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: clamp(32px, 4.6vw, 46px);
  font-weight: 700;
  line-height: 1.18;
  text-wrap: balance;
}

.hero-story {
  max-width: 60ch;
  margin: 14px 0 0;
  color: var(--kuma-ink-muted);
  font-size: 15px;
  line-height: 1.75;
  text-wrap: pretty;
}

.profile-facts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, max-content));
  gap: 14px 28px;
  margin: 24px 0 0;
  padding: 16px 0;
  border-top: 1px solid var(--kuma-line);
  border-bottom: 1px solid var(--kuma-line);
}

.profile-facts dt {
  margin: 0 0 4px;
  color: var(--kuma-ink-soft);
  font-size: 12px;
  font-weight: 600;
}

.profile-facts dd {
  margin: 0;
  color: var(--kuma-ink);
  font-size: 14px;
  font-weight: 700;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-top: 22px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-value {
  color: #101712;
  font-family: Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.25;
}

.stat-label {
  color: var(--kuma-ink-soft);
  font-size: 13px;
}

/* Inline panels (event form & GitHub sync) */
.inline-panel {
  margin-top: 24px;
  padding: 22px 24px;
  border: 1px solid var(--kuma-line);
  border-radius: var(--kuma-r-md);
  background: var(--kuma-paper);
  box-shadow: 0 1px 3px rgba(23, 32, 26, 0.08);
  animation: panel-enter 180ms ease-out;
}

@keyframes panel-enter {
  from {
    opacity: 0;
    transform: translateY(-6px) scale(0.99);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.panel-head h2 {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
}

.panel-subtitle {
  margin: 4px 0 0;
  color: var(--kuma-ink-muted);
  font-size: 13px;
}

.panel-subtitle code {
  font-family: 'SF Mono', ui-monospace, Menlo, Consolas, monospace;
  font-size: 12px;
  padding: 2px 6px;
  border-radius: var(--kuma-r-sm);
  background: var(--kuma-subtle);
}

.event-form {
  display: grid;
  gap: 16px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.form-grid.three-col {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.form-grid.two-col {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.form-grid.single-col {
  grid-template-columns: 1fr;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.field label {
  color: var(--kuma-ink);
  font-size: 13px;
  font-weight: 600;
}

.input {
  width: 100%;
  min-width: 0;
  min-height: 40px;
  padding: 8px 11px;
  box-sizing: border-box;
  border: 1px solid rgba(23, 32, 26, 0.2);
  border-radius: var(--kuma-r-sm);
  background: #ffffff;
  color: var(--kuma-ink);
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;
}

.textarea {
  resize: vertical;
  min-height: 88px;
}

.form-footer,
.sync-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.sync-status {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  margin-bottom: 16px;
  border-radius: var(--kuma-r-sm);
  background: var(--kuma-subtle);
  color: var(--kuma-ink);
  font-size: 13px;
}

.sync-status.dirty {
  background: var(--kuma-warm-soft);
  color: #7c421d;
}

.status-indicator {
  flex: 0 0 auto;
  width: 8px;
  height: 8px;
  border-radius: var(--kuma-r-pill);
  background: var(--kuma-moss);
}

.sync-status.dirty .status-indicator {
  background: var(--kuma-warm);
}

.token-row {
  display: flex;
  gap: 8px;
}

.token-toggle {
  flex: 0 0 auto;
  min-width: 60px;
}

.checkbox-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 14px 0 16px;
  color: var(--kuma-ink-muted);
  font-size: 13px;
  cursor: pointer;
}

.checkbox-row input {
  width: 16px;
  height: 16px;
  accent-color: var(--kuma-moss);
}

.feedback {
  margin: 12px 0 0;
  font-size: 13px;
  font-weight: 600;
}

.feedback.success {
  color: var(--kuma-moss-dark);
}

.feedback.error {
  color: var(--kuma-danger);
}

/* Section headers */
.care-section,
.timeline-section {
  padding: 36px 0 0;
}

.section-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.section-header h2 {
  margin: 0;
  color: #101712;
  font-family: Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 24px;
  font-weight: 700;
}

.section-header p {
  margin: 0;
  color: var(--kuma-ink-soft);
  font-size: 13px;
}

/* Care strip: hairline grid without heavy cards */
.care-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--kuma-line);
  border-left: 1px solid var(--kuma-line);
  background: var(--kuma-paper);
  border-radius: var(--kuma-r-md);
  overflow: hidden;
}

.care-cell {
  padding: 16px 18px;
  border-right: 1px solid var(--kuma-line);
  border-bottom: 1px solid var(--kuma-line);
}

.care-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.care-name {
  color: var(--kuma-ink);
  font-size: 14px;
  font-weight: 700;
}

.care-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: var(--kuma-r-pill);
  background: var(--kuma-warm-soft);
  color: #844520;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.care-cell.done .care-badge {
  background: rgba(93, 118, 77, 0.14);
  color: var(--kuma-moss-dark);
}

.care-meta,
.care-hint {
  margin: 8px 0 0;
  color: var(--kuma-ink-muted);
  font-size: 13px;
  line-height: 1.55;
}

/* Weight trajectory bar strip */
.weight-strip {
  margin-top: 18px;
  padding: 16px 18px;
  border: 1px solid var(--kuma-line);
  border-radius: var(--kuma-r-md);
  background: var(--kuma-paper);
}

.weight-strip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  color: var(--kuma-ink);
  font-size: 13px;
  font-weight: 700;
}

.weight-bars {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-x: auto;
}

.weight-bar-item {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  min-width: 56px;
}

.weight-bar-track {
  display: flex;
  align-items: flex-end;
  width: 24px;
  height: 76px;
  border-radius: var(--kuma-r-sm);
  background: var(--kuma-subtle);
  overflow: hidden;
}

.weight-bar-fill {
  display: block;
  width: 100%;
  background: var(--kuma-moss);
  border-radius: var(--kuma-r-sm) var(--kuma-r-sm) 0 0;
}

.weight-bar-value {
  font-size: 12px;
  font-weight: 700;
  color: var(--kuma-ink);
}

.weight-bar-date {
  font-size: 11px;
  color: var(--kuma-ink-soft);
}

/* Filter bar */
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0 22px;
  border-bottom: 1px solid var(--kuma-line);
}

.filter-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.filter-pill {
  padding: 6px 14px;
  border: 1px solid var(--kuma-line);
  border-radius: var(--kuma-r-pill);
  background: transparent;
  color: var(--kuma-ink-muted);
  font-size: 13px;
}

.filter-pill.active {
  border-color: var(--kuma-ink);
  background: var(--kuma-ink);
  color: #fbfaf6;
}

.filter-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

.search-input {
  width: 210px;
}

.sort-btn {
  white-space: nowrap;
}

/* Timeline */
.timeline-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline-item {
  display: grid;
  grid-template-columns: 118px 28px minmax(0, 1fr);
  gap: 0 14px;
}

.timeline-date-col {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  padding-top: 24px;
  text-align: right;
}

.timeline-date {
  color: var(--kuma-ink);
  font-size: 13px;
  font-weight: 700;
}

.timeline-time {
  margin-top: 2px;
  color: var(--kuma-ink-soft);
  font-size: 12px;
}

.timeline-rail {
  position: relative;
  display: flex;
  justify-content: center;
}

.timeline-rail::before {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--kuma-line-strong);
  content: '';
}

.timeline-item:first-child .timeline-rail::before {
  top: 28px;
}

.timeline-item:last-child .timeline-rail::before {
  bottom: calc(100% - 34px);
}

.timeline-node {
  position: relative;
  z-index: 1;
  width: 11px;
  height: 11px;
  margin-top: 26px;
  border-radius: var(--kuma-r-pill);
  border: 2px solid var(--kuma-canvas);
  background: var(--kuma-moss);
}

.timeline-node.cat-milestone {
  background: var(--kuma-warm);
}

.timeline-node.cat-vaccine {
  background: #3d6d5f;
}

.timeline-node.cat-deworming {
  background: #7c6f46;
}

.timeline-node.cat-medical {
  background: #9f463a;
}

.timeline-node.cat-weight {
  background: #3f6378;
}

.timeline-node.cat-daily {
  background: var(--kuma-moss);
}

.timeline-entry {
  padding: 20px 0 24px;
  border-bottom: 1px solid var(--kuma-line);
  min-width: 0;
}

.timeline-item:last-child .timeline-entry {
  border-bottom: 0;
}

.entry-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.entry-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.cat-tag,
.weight-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: var(--kuma-r-sm);
  font-size: 12px;
  font-weight: 700;
}

.cat-tag.cat-milestone {
  background: rgba(182, 104, 56, 0.14);
  color: #844520;
}

.cat-tag.cat-vaccine {
  background: rgba(61, 109, 95, 0.14);
  color: #274f44;
}

.cat-tag.cat-deworming {
  background: rgba(124, 111, 70, 0.14);
  color: #5a4f2d;
}

.cat-tag.cat-medical {
  background: rgba(159, 70, 58, 0.13);
  color: #7e2e24;
}

.cat-tag.cat-weight {
  background: rgba(63, 99, 120, 0.14);
  color: #284658;
}

.cat-tag.cat-daily {
  background: rgba(93, 118, 77, 0.14);
  color: var(--kuma-moss-dark);
}

.weight-pill {
  background: var(--kuma-subtle);
  color: var(--kuma-ink);
}

.entry-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.entry-action-btn {
  min-height: 40px;
  padding: 6px 10px;
  border: 0;
  background: transparent;
  color: var(--kuma-ink-soft);
  font-size: 13px;
  font-weight: 600;
}

.entry-action-btn.danger {
  color: var(--kuma-danger);
}

.entry-title {
  margin: 10px 0 0;
  color: #101712;
  font-size: 19px;
  font-weight: 700;
  line-height: 1.4;
}

.entry-detail {
  max-width: 65ch;
  margin: 8px 0 0;
  color: var(--kuma-ink-muted);
  font-size: 15px;
  line-height: 1.75;
  text-wrap: pretty;
}

.entry-photo-wrap {
  margin: 14px 0 0;
  max-width: 240px;
}

.entry-photo {
  display: block;
  width: 100%;
  height: auto;
  border-radius: var(--kuma-r-md);
  outline: 1px solid rgba(23, 32, 26, 0.1);
  outline-offset: -1px;
}

.entry-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.entry-tags li {
  padding: 2px 8px;
  border-radius: var(--kuma-r-sm);
  background: var(--kuma-subtle);
  color: var(--kuma-ink-muted);
  font-size: 12px;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
  color: var(--kuma-ink-muted);
}

.empty-state p {
  margin: 0 0 14px;
}

/* Responsive */
@media (max-width: 860px) {
  .hero {
    grid-template-columns: 180px minmax(0, 1fr);
    gap: 24px;
  }

  .profile-facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .stats-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .care-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .form-grid,
  .form-grid.three-col {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .kuma-page {
    padding: 14px 16px 56px;
  }

  .top-bar {
    flex-wrap: wrap;
  }

  .top-actions {
    width: 100%;
    justify-content: flex-start;
  }

  .hero {
    grid-template-columns: 1fr;
    align-items: start;
    gap: 20px;
    padding: 22px 0 26px;
  }

  .portrait-frame {
    max-width: 220px;
  }

  .section-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .care-grid,
  .form-grid,
  .form-grid.three-col,
  .form-grid.two-col {
    grid-template-columns: 1fr;
  }

  .filter-tools {
    width: 100%;
  }

  .search-input {
    flex: 1 1 auto;
    width: auto;
  }

  .timeline-item {
    grid-template-columns: 20px minmax(0, 1fr);
    gap: 0 10px;
  }

  .timeline-date-col {
    grid-column: 2;
    flex-direction: row;
    align-items: baseline;
    gap: 8px;
    padding: 18px 0 0;
    text-align: left;
  }

  .timeline-rail {
    grid-column: 1;
    grid-row: 1 / span 2;
  }

  .timeline-item:first-child .timeline-rail::before {
    top: 22px;
  }

  .timeline-node {
    margin-top: 22px;
  }

  .timeline-entry {
    grid-column: 2;
    padding: 8px 0 20px;
  }

  .entry-head {
    flex-wrap: wrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .inline-panel {
    animation: none;
  }

  .nav-back,
  .action-btn,
  .quiet-btn,
  .filter-pill,
  .entry-action-btn {
    transition: none;
  }
}
</style>

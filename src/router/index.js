import { createRouter, createWebHashHistory } from 'vue-router'
import Home from '../views/Home.vue'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/SqlTools',
    name: 'SqlTools',
    component: () => import('../views/SqlTools.vue')
  },
  {
    path: '/tool2',
    name: 'Tool2',
    component: () => import('../views/Tool2.vue')
  },
  {
    path: '/tool3',
    name: 'Tool3',
    component: () => import('../views/Tool3.vue')
  },
  {
    path: '/json-compare',
    name: 'JsonCompare',
    component: () => import('../views/JsonCompare.vue')
  },
  {
    path: '/properties-to-json',
    name: 'PropertiesToJson',
    component: () => import('../views/PropertiesToJson.vue')
  },
  {
    path: '/docx-to-markdown',
    name: 'DocxToMarkdown',
    component: () => import('../views/DocxToMarkdown.vue')
  },
  {
    path: '/markdown-editor',
    name: 'MarkdownEditor',
    component: () => import('../views/MarkdownEditor.vue')
  },
  {
    path: '/mermaid-canvas',
    name: 'MermaidCanvas',
    component: () => import('../views/MermaidCanvas.vue')
  },
  {
    path: '/base-converter',
    name: 'BaseConverter',
    component: () => import('../views/BaseConverter.vue')
  },
  {
    path: '/bookmarks',
    name: 'Bookmarks',
    component: () => import('../views/Bookmarks.vue')
  },
  {
    path: '/chinese-converter',
    name: 'ChineseConverter',
    component: () => import('../views/ChineseConverter.vue')
  },
  {
    path: '/commands',
    name: 'ToolCommands',
    component: () => import('../views/ToolCommands.vue')
  },
  {
    path: '/kuma',
    name: 'KumaGrowth',
    component: () => import('../views/KumaGrowth.vue')
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

export default router

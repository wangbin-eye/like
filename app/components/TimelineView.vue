<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch, computed } from 'vue'
import { Bookmark, CalendarDays, Camera, Edit3, Heart, ImagePlus, LoaderCircle, MapPin, MessageCircle, MoreHorizontal, Plus, Send, Trash2, X } from '@lucide/vue'
import type { Memory, MemoryPhoto } from '~/composables/useMemories'
import { refreshMediaElement } from '~/composables/useMediaUrls'
import { useAnniversaries } from '../composables/useAnniversaries'
import { useTheme } from '../composables/useTheme'
import { useAsset } from '../composables/useAsset'

const { memories, memoriesLoading, memoriesLoadingMore, memoriesHasMore, loadMemories, loadMoreMemories, createMemory, updateMemory, deleteMemory, toggleFavorite, toggleReaction, addComment } = useMemories()
const { $supabase } = useNuxtApp()
const { loveDays, relationshipStart, loadAnniversaries } = useAnniversaries()
const { current } = useTheme()
const asset = useAsset()

const editorOpen = ref(false)
const editingId = ref<string | null>(null)
const content = ref('')
const memoryDate = ref(new Date().toISOString().slice(0, 10))
const location = ref('')
const keptPhotos = ref<MemoryPhoto[]>([])
const selectedFiles = ref<File[]>([])
const previews = ref<string[]>([])
const saving = ref(false)
const errorMessage = ref('')
const menuId = ref<string | null>(null)
const commentOpenId = ref<string | null>(null)
const commentDrafts = reactive<Record<string, string>>({})
const reactionEmojis = ['❤️', '😂', '🥹']

const months = computed(() => {
  const s = new Date(`${relationshipStart.value || '2025-10-06'}T00:00:00`)
  const n = new Date()
  let diff = (n.getFullYear() - s.getFullYear()) * 12 + (n.getMonth() - s.getMonth())
  if (n.getDate() < s.getDate()) diff--
  return Math.max(0, diff)
})
const photoCount = computed(() => memories.value.reduce((sum, item) => sum + item.photos.length, 0))

const quote = computed(() => {
  const map: Record<string, [string, string]> = {
    starry: ['有你在，', '每一天都是星光。'],
    winter: ['把这一年的雪，', '都写进我们的故事。'],
    sakura: ['花开的时候，', '想起的都是你。'],
    dream: ['梦里牵着的手，', '醒来也还在。'],
    cream: ['把普通的日子，', '过成甜甜的。'],
  }
  return map[current.value] || map.sakura!
})

const filters = [
  { id: 'all', label: '全部' },
  { id: 'photo', label: '照片' },
  { id: 'place', label: '地点' },
  { id: 'fav', label: '收藏' },
] as const
const activeFilter = ref<(typeof filters)[number]['id']>('all')
const shownMemories = computed(() => {
  const list = memories.value
  if (activeFilter.value === 'photo') return list.filter(item => item.photos.length)
  if (activeFilter.value === 'place') return list.filter(item => !!item.location)
  if (activeFilter.value === 'fav') return list.filter(item => item.isFavorite)
  return list
})

function splitContent(text: string) {
  const value = (text || '').trim()
  if (!value) return { lead: '', rest: '' }
  const match = value.match(/^([\s\S]{1,46}?[。！？!?\n])/)
  if (match && match[1].trim().length < value.length) {
    return { lead: match[1].trim(), rest: value.slice(match[1].length).trim() }
  }
  return { lead: value, rest: '' }
}
function scriptDate(date: string) {
  return (date || '').slice(0, 10).replace(/-/g, ' · ')
}
function displayAuthor(name: string) {
  return !name || name === 'wbcjq' ? '王彬' : name
}

const litId = ref<string | null>(null)
let observer: IntersectionObserver | null = null
function observeEntries() {
  observer?.disconnect()
  if (!import.meta.client) return
  const nodes = document.querySelectorAll('.tl-entry')
  if (!nodes.length) return
  observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) litId.value = (entry.target as HTMLElement).dataset.id || null
    }
  }, { rootMargin: '-42% 0px -46% 0px', threshold: 0 })
  nodes.forEach(node => observer!.observe(node))
}
watch([shownMemories, memoriesLoading], async () => {
  await nextTick()
  observeEntries()
})

async function handleTimelineScroll() {
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 500) await loadMoreMemories()
}
onMounted(async () => {
  await Promise.all([loadMemories(), loadAnniversaries()])
  window.addEventListener('scroll', handleTimelineScroll, { passive: true })
  await nextTick()
  observeEntries()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleTimelineScroll)
  observer?.disconnect()
})

function openCreate() { resetEditor(); editorOpen.value = true }
function openEdit(memory: Memory) {
  editingId.value = memory.id; content.value = memory.content; memoryDate.value = memory.memoryDate; location.value = memory.location; keptPhotos.value = [...memory.photos]; selectedFiles.value = []; previews.value = []; editorOpen.value = true; menuId.value = null
}
function resetEditor() { editingId.value = null; content.value = ''; memoryDate.value = new Date().toISOString().slice(0, 10); location.value = ''; keptPhotos.value = []; selectedFiles.value = []; previews.value.forEach(URL.revokeObjectURL); previews.value = []; errorMessage.value = '' }
function closeEditor() { editorOpen.value = false; resetEditor() }
function selectFiles(event: Event) {
  const files = Array.from((event.target as HTMLInputElement).files || []).filter(file => file.type.startsWith('image/'))
  if (files.some(file => file.size > 8 * 1024 * 1024)) { errorMessage.value = '单张图片不能超过 8 MB'; return }
  if (files.length + keptPhotos.value.length > 6) { errorMessage.value = '每条回忆最多上传 6 张图片'; return }
  previews.value.forEach(URL.revokeObjectURL); selectedFiles.value = files; previews.value = files.map(URL.createObjectURL); errorMessage.value = ''
}
async function save() {
  if (!content.value.trim()) { errorMessage.value = '写一点这天发生的故事吧'; return }
  saving.value = true; errorMessage.value = ''
  try {
    const input = { content: content.value.trim(), memoryDate: memoryDate.value, location: location.value.trim(), photos: keptPhotos.value }
    editingId.value ? await updateMemory(editingId.value, input, selectedFiles.value) : await createMemory(input, selectedFiles.value)
    closeEditor()
  } catch (error: any) { errorMessage.value = error.message || '保存失败，请稍后再试' } finally { saving.value = false }
}
async function remove(memory: Memory) { if (confirm('确定删除这条共同回忆吗？')) await deleteMemory(memory); menuId.value = null }
async function favorite(memory: Memory) { try { await toggleFavorite(memory) } catch (error: any) { errorMessage.value = error.message || '收藏失败' } }
async function react(memory: Memory, emoji: string) { try { await toggleReaction(memory, emoji) } catch (error: any) { errorMessage.value = error.message || '回应失败' } }
async function submitComment(memory: Memory) { const draft = commentDrafts[memory.id] || ''; if (!draft.trim()) return; try { await addComment(memory, draft); commentDrafts[memory.id] = '' } catch (error: any) { errorMessage.value = error.message || '评论发送失败' } }
function formatDate(date: string) { return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }).format(new Date(`${date}T12:00:00`)) }
async function refreshMemoryPhoto(event: Event, photo: MemoryPhoto) { const path = photo.thumbPath || photo.path; await refreshMediaElement(event, $supabase, path, path.includes('/album-media/') ? 'album-media' : 'memory-photos', photo.thumbPath ? undefined : { width: 640, height: 640, resize: 'contain', quality: 68 }) }

defineExpose({ openCreate })
</script>

<template>
  <section class="timeline-view">
    <header class="tl-head">
      <div class="tl-title">
        <h1>时光<span>·</span>我们的故事</h1>
        <p>记录相遇的每一天</p>
      </div>
    </header>

    <section class="tl-cover">
      <img :src="asset('/cover-timeline.jpg')" alt="" aria-hidden="true" fetchpriority="high">
      <div class="tl-stats">
        <span class="tl-stat"><b>{{ loveDays }}</b><small>天</small><Heart :size="9" fill="currentColor" class="tl-stat-heart" /></span>
        <span class="tl-stat"><b>{{ months }}</b><small>个月</small></span>
        <span class="tl-stat"><b>{{ memories.length }}</b><small>段回忆</small></span>
      </div>
      <p class="tl-quote">{{ quote[0] }}<br>{{ quote[1] }}</p>
    </section>

    <nav class="tl-filters" aria-label="筛选回忆">
      <button
        v-for="item in filters"
        :key="item.id"
        type="button"
        :class="{ active: activeFilter === item.id }"
        @click="activeFilter = item.id"
      >
        {{ item.label }}
      </button>
    </nav>

    <div v-if="memoriesLoading" class="timeline-state"><LoaderCircle class="spin" :size="22" /> 正在打开时光册</div>
    <div v-else-if="!shownMemories.length" class="timeline-state empty">
      <ImagePlus :size="30" />
      <h3>{{ memories.length ? '这一类还没有回忆' : '第一条回忆，从今天开始' }}</h3>
      <p>{{ memories.length ? '换个筛选，或再记录一段新的时光。' : '写下故事，也可以加上照片和地点。' }}</p>
      <button type="button" @click="openCreate">记录此刻</button>
    </div>
    <div v-else class="tl-list">
      <article
        v-for="memory in shownMemories"
        :key="memory.id"
        class="tl-entry"
        :class="{ lit: litId === memory.id }"
        :data-id="memory.id"
      >
        <span class="tl-node" aria-hidden="true" />
        <div class="memory-card">
          <div class="tl-card-head">
            <span v-if="!memory.photos.length" class="tl-script">{{ scriptDate(memory.memoryDate) }}</span>
            <span v-else class="tl-badge">{{ displayAuthor(memory.authorName) }} 记录</span>
            <div class="entry-menu">
              <button type="button" aria-label="更多操作" @click="menuId = menuId === memory.id ? null : memory.id"><MoreHorizontal :size="18" /></button>
              <div v-if="menuId === memory.id">
                <button type="button" @click="openEdit(memory)"><Edit3 :size="15" /> 编辑</button>
                <button class="danger" type="button" @click="remove(memory)"><Trash2 :size="15" /> 删除</button>
              </div>
            </div>
          </div>

          <div v-if="memory.photos.length" class="tl-photo">
            <img
              v-if="memory.photos[0]?.url"
              :src="memory.photos[0].url"
              alt="共同回忆照片"
              loading="eager"
              fetchpriority="high"
              decoding="async"
              @error="refreshMemoryPhoto($event, memory.photos[0]!)"
            >
            <div v-else class="photo-placeholder"><LoaderCircle class="spin" :size="18" /></div>
            <span class="tl-photo-date">{{ scriptDate(memory.memoryDate) }}</span>
          </div>
          <div v-if="memory.photos.length > 1" class="tl-thumbs">
            <div v-for="photo in memory.photos.slice(1)" :key="photo.path || photo.url">
              <img v-if="photo.url" :src="photo.url" alt="共同回忆照片" loading="lazy" decoding="async" @error="refreshMemoryPhoto($event, photo)">
              <div v-else class="photo-placeholder small"><LoaderCircle class="spin" :size="13" /></div>
            </div>
          </div>

          <p class="tl-lead">{{ splitContent(memory.content).lead }}</p>
          <p v-if="splitContent(memory.content).rest" class="tl-body">{{ splitContent(memory.content).rest }}</p>

          <span v-if="memory.location" class="tl-loc"><MapPin :size="12" /> {{ memory.location }}</span>

          <div class="tl-acts">
            <button type="button" :class="{ active: memory.isFavorite }" @click="favorite(memory)">
              <Bookmark :size="13" :fill="memory.isFavorite ? 'currentColor' : 'none'" /> 收藏 <small v-if="memory.favoriteCount">{{ memory.favoriteCount }}</small>
            </button>
            <button v-for="emoji in reactionEmojis" :key="emoji" type="button" :class="{ active: memory.reactions?.[emoji]?.reacted }" @click="react(memory, emoji)">
              {{ emoji }} <small v-if="memory.reactions?.[emoji]?.count">{{ memory.reactions[emoji].count }}</small>
            </button>
            <button type="button" @click="commentOpenId = commentOpenId === memory.id ? null : memory.id">
              <MessageCircle :size="13" /> 评论 <small v-if="memory.comments?.length">{{ memory.comments.length }}</small>
            </button>
          </div>

          <div v-if="commentOpenId === memory.id" class="memory-comments">
            <div v-if="memory.comments?.length" class="comment-list">
              <p v-for="comment in memory.comments.slice(0, 3)" :key="comment.id"><strong>{{ comment.authorName }}</strong><span>{{ comment.content }}</span></p>
            </div>
            <div class="comment-compose">
              <input v-model="commentDrafts[memory.id]" maxlength="240" placeholder="写一句回应…" @keyup.enter="submitComment(memory)">
              <button type="button" aria-label="发送评论" title="发送评论" @click="submitComment(memory)"><Send :size="15" /></button>
            </div>
          </div>
        </div>
      </article>
    </div>

    <div v-if="memoriesLoadingMore" class="timeline-loading-more"><LoaderCircle class="spin" :size="15" /> 正在加载更早的回忆</div>
    <div v-else-if="!memoriesHasMore && memories.length" class="timeline-end">已经看到最早的一页回忆</div>

    <Teleport to="body">
      <button v-if="!editorOpen" class="tl-add" type="button" aria-label="记录此刻" title="记录此刻" @click="openCreate"><Plus :size="22" /><span class="sr-only">记录此刻</span></button>
    </Teleport>

    <Teleport to="body">
      <div v-if="editorOpen" class="editor-overlay" @click.self="closeEditor">
      <section class="memory-editor" role="dialog" aria-modal="true" aria-labelledby="editor-title">
        <header><div><p class="eyebrow">NEW STORY</p><h2 id="editor-title">{{ editingId ? '编辑这段时光' : '记录此刻' }}</h2></div><button type="button" aria-label="关闭" @click="closeEditor"><X :size="20" /></button></header>
        <label class="story-field"><span>这天发生了什么？</span><textarea v-model="content" maxlength="1000" rows="6" placeholder="把想记住的细节写下来……" /><small>{{ content.length }}/1000</small></label>
        <div class="field-row"><label><span>日期</span><div><CalendarDays :size="17" /><input v-model="memoryDate" type="date"></div></label><label><span>地点</span><div><MapPin :size="17" /><input v-model="location" maxlength="80" placeholder="在哪里留下的回忆"></div></label></div>
        <div class="photo-field"><div><span>照片</span><small>最多 6 张，单张不超过 8 MB</small></div><div v-if="keptPhotos.length || previews.length" class="preview-grid"><div v-for="(photo, index) in keptPhotos" :key="photo.url"><img :src="photo.url" alt="已上传照片"><button type="button" aria-label="移除照片" @click="keptPhotos.splice(index, 1)"><X :size="13" /></button></div><div v-for="preview in previews" :key="preview"><img :src="preview" alt="待上传照片"></div></div><label class="upload-button"><ImagePlus :size="18" /> 选择照片<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden @change="selectFiles"></label></div>
        <p v-if="errorMessage" class="editor-error">{{ errorMessage }}</p>
        <footer><button type="button" @click="closeEditor">取消</button><button class="save-button" type="button" :disabled="saving" @click="save"><LoaderCircle v-if="saving" class="spin" :size="17" /> {{ editingId ? '保存修改' : '保存回忆' }}</button></footer>
      </section>
      </div>
    </Teleport>
  </section>
</template>

<style scoped>
.timeline-view{
  --script: 'STXingkai','Xingkai SC','KaiTi','STKaiti','Kaiti SC',serif;
  width:min(100%,1000px);margin:0 auto;padding-bottom:96px;
}
.tl-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;padding:4px 2px 14px}
.tl-title h1{margin:0;font-family:var(--script);font-size:30px;line-height:1.2;font-weight:400;letter-spacing:1.5px;color:var(--ink)}
.tl-title h1 span{color:var(--pink);margin:0 3px}
.tl-title p{margin:5px 0 0;font-size:10.5px;letter-spacing:2.4px;color:var(--muted)}
.tl-new{display:grid;place-items:center;width:40px;height:40px;border:1px solid var(--line);border-radius:50%;background:var(--pink-soft);color:var(--pink);cursor:pointer}

.tl-cover{position:relative;overflow:hidden;border-radius:26px;aspect-ratio:2/1.02;box-shadow:0 20px 44px rgba(18,26,52,.3);background:#0b1530}
.tl-cover>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.tl-cover::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,14,32,.24),rgba(8,14,32,.02) 42%,rgba(8,14,32,.5))}
.tl-stats{position:absolute;z-index:2;left:12px;top:12px;display:flex;flex-direction:column;align-items:flex-start;gap:7px}
.tl-stat{display:inline-flex;align-items:baseline;gap:3px;padding:6px 11px;border:1px solid rgba(255,255,255,.3);border-radius:13px;background:rgba(12,22,44,.42);backdrop-filter:blur(12px);color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.35)}
.tl-stat b{font-size:18px;font-weight:900;letter-spacing:-.4px;font-variant-numeric:tabular-nums}
.tl-stat small{font-size:9px;opacity:.88}
.tl-stat-heart{color:#ffb4d4;margin-left:1px;transform:translateY(-2px)}
.tl-quote{position:absolute;z-index:2;right:16px;bottom:14px;margin:0;text-align:right;font-family:var(--script);font-size:15px;line-height:1.55;letter-spacing:.5px;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.55)}

.tl-filters{display:flex;gap:8px;padding:14px 2px 2px;overflow-x:auto;scrollbar-width:none}
.tl-filters::-webkit-scrollbar{display:none}
.tl-filters button{flex:none;height:35px;padding:0 15px;border:1px solid var(--line);border-radius:999px;background:var(--pink-soft);color:var(--muted);font-size:11.5px;font-weight:700;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease}
.tl-filters button.active{border-color:transparent;background:linear-gradient(135deg,var(--lavender),var(--pink));color:#fff;box-shadow:0 8px 18px rgba(150,90,180,.26);transform:translateY(-1px)}

.tl-list{position:relative;margin-top:16px}
.tl-list::before{content:'';position:absolute;left:5px;top:8px;bottom:8px;width:2px;border-radius:2px;background:linear-gradient(180deg,transparent,var(--lavender) 10%,var(--pink) 58%,rgba(255,255,255,0) 100%);opacity:.75}
.tl-entry{position:relative;padding-left:24px;margin-bottom:16px;content-visibility:auto;contain-intrinsic-size:260px 320px}
.tl-node{position:absolute;left:0;top:22px;width:11px;height:11px;border-radius:50%;background:var(--pink);box-shadow:0 0 0 3px var(--surface-solid),0 0 14px var(--pink);animation:tlPulse 2.8s ease-in-out infinite}
.tl-entry.lit .tl-node{box-shadow:0 0 0 3px var(--surface-solid),0 0 22px var(--pink)}
.tl-entry.lit .memory-card{transform:translateY(-2px);box-shadow:0 26px 56px rgba(90,60,120,.18)}
@keyframes tlPulse{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.25);opacity:1}}

.memory-card{padding:13px;border:1px solid var(--line);border-radius:20px;background:var(--surface);backdrop-filter:blur(14px);box-shadow:0 16px 40px rgba(90,60,120,.1);transition:transform .3s ease,box-shadow .3s ease}
.tl-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px}
.tl-script{font-family:var(--script);font-size:18px;letter-spacing:1px;color:var(--pink)}
.tl-badge{font-size:9.5px;letter-spacing:.3px;color:var(--muted)}
.entry-menu{position:relative;flex:none}
.entry-menu>button{display:grid;place-items:center;width:30px;height:26px;border:0;border-radius:9px;background:transparent;color:var(--muted);cursor:pointer}
.entry-menu>div{position:absolute;z-index:3;right:0;top:30px;min-width:106px;padding:6px;border:1px solid var(--line);border-radius:12px;background:var(--surface-solid);box-shadow:0 14px 32px rgba(40,30,60,.16)}
.entry-menu>div button{display:flex;align-items:center;gap:7px;width:100%;padding:8px;border:0;border-radius:8px;background:transparent;color:var(--ink);font-size:11px;cursor:pointer}
.entry-menu .danger{color:#bd5776}

.tl-photo{position:relative;overflow:hidden;margin-bottom:10px;border-radius:15px;aspect-ratio:16/10;background:var(--pink-soft)}
.tl-photo>img{width:100%;height:100%;object-fit:cover;display:block}
.tl-photo::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,transparent 48%,rgba(10,14,26,.58))}
.tl-photo-date{position:absolute;z-index:2;left:12px;bottom:9px;font-family:var(--script);font-size:16px;letter-spacing:1px;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.5)}
.tl-thumbs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}
.tl-thumbs>div{aspect-ratio:1;overflow:hidden;border-radius:9px;background:var(--pink-soft)}
.tl-thumbs img{width:100%;height:100%;object-fit:cover;display:block}

.tl-lead{margin:0;font-size:13.5px;font-weight:800;line-height:1.75;color:var(--ink)}
.tl-body{margin:5px 0 0;font-size:12.5px;line-height:1.9;color:var(--muted);white-space:pre-wrap}
.tl-loc{display:inline-flex;align-items:center;gap:5px;margin-top:10px;padding:4px 9px;border-radius:999px;background:var(--pink-soft);color:var(--muted);font-size:10px}
.tl-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:11px;padding-top:10px;border-top:1px solid var(--line)}
.tl-acts button{display:inline-flex;align-items:center;gap:4px;height:30px;padding:0 10px;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--muted);font-size:10.5px;cursor:pointer}
.tl-acts button.active{border-color:var(--pink);background:var(--pink-soft);color:var(--ink)}
.tl-acts small{font-size:9px;opacity:.8}

.memory-comments{margin-top:9px;padding:10px;border-radius:12px;background:var(--pink-soft)}
.comment-list{display:grid;gap:7px;margin-bottom:9px}
.comment-list p{display:flex;gap:6px;margin:0;color:var(--muted);font-size:10px;line-height:1.5}
.comment-list strong{flex:none;color:var(--pink)}
.comment-list span{min-width:0;overflow-wrap:anywhere}
.comment-compose{display:flex;gap:6px}
.comment-compose input{min-width:0;flex:1;height:32px;padding:0 9px;border:1px solid var(--line);border-radius:9px;outline:none;background:var(--surface-solid);color:var(--ink);font:inherit;font-size:10.5px}
.comment-compose button{display:grid;place-items:center;width:33px;height:32px;border:0;border-radius:9px;background:linear-gradient(135deg,var(--lavender),var(--pink));color:#fff;cursor:pointer}

.timeline-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:280px;margin-top:14px;color:var(--muted);font-size:12px;text-align:center}
.timeline-state h3{margin:4px 0 0;color:var(--ink);font-size:16px}
.timeline-state p{margin:0;font-size:11.5px}
.timeline-state button{margin-top:8px;padding:10px 16px;border:0;border-radius:13px;background:linear-gradient(135deg,var(--lavender),var(--pink));color:#fff;font-size:11.5px;font-weight:800;cursor:pointer}
.timeline-loading-more,.timeline-end{display:flex;align-items:center;justify-content:center;gap:7px;padding:16px;color:var(--muted);font-size:10px}

.tl-add{position:fixed;right:16px;bottom:calc(94px + env(safe-area-inset-bottom));z-index:31;display:grid;place-items:center;width:54px;height:54px;padding:0;border:0;border-radius:50%;background:linear-gradient(135deg,var(--lavender),var(--pink));color:#fff;box-shadow:0 16px 34px rgba(150,90,180,.42),0 0 0 1px rgba(255,255,255,.22) inset;cursor:pointer}
.tl-add::after{content:'';position:absolute;inset:-5px;border:1px solid var(--pink);border-radius:50%;opacity:.5;animation:tlRing 3.2s ease-out infinite;pointer-events:none}
@keyframes tlRing{0%{transform:scale(.94);opacity:.5}70%{transform:scale(1.2);opacity:0}100%{transform:scale(1.2);opacity:0}}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@keyframes tlFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}

.photo-placeholder{display:grid;place-items:center;width:100%;height:100%;background:var(--pink-soft);color:var(--pink)}
.photo-placeholder.small{min-height:0}

.editor-overlay{position:fixed;z-index:60;inset:0;display:grid;place-items:center;padding:20px;background:rgba(20,16,30,.42);backdrop-filter:blur(10px)}
.memory-editor{overflow:auto;width:min(100%,620px);max-height:calc(100vh - 40px);padding:26px;border:1px solid var(--line);border-radius:26px;background:var(--surface-solid);color:var(--ink);box-shadow:0 30px 80px rgba(20,16,30,.3)}
.memory-editor>header{display:flex;justify-content:space-between}
.memory-editor .eyebrow{margin:0 0 4px;font-size:9px;letter-spacing:2px;color:var(--muted)}
.memory-editor h2{margin:0;font-size:22px;font-weight:800}
.memory-editor>header button{display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:12px;background:var(--pink-soft);color:var(--ink);cursor:pointer}
.story-field,.field-row label{display:block}
.story-field{position:relative;margin-top:22px}
.story-field>span,.field-row label>span,.photo-field>div:first-child>span{display:block;margin-bottom:8px;color:var(--ink);font-size:11px;font-weight:700;opacity:.85}
.story-field textarea{width:100%;resize:vertical;padding:14px;border:1px solid var(--line);border-radius:16px;outline:0;background:var(--surface);color:var(--ink);font:inherit;font-size:13px;line-height:1.7}
.story-field textarea:focus{border-color:var(--pink)}
.story-field>small{position:absolute;right:12px;bottom:10px;color:var(--muted);font-size:9px}
.field-row{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px}
.field-row label>div{display:flex;align-items:center;gap:9px;height:46px;padding:0 13px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--muted)}
.field-row input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:inherit;font-size:11px}
.photo-field{margin-top:18px}
.photo-field>div:first-child{display:flex;justify-content:space-between;align-items:baseline}
.photo-field>div:first-child small{color:var(--muted);font-size:9px}
.preview-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin:10px 0}
.preview-grid>div{position:relative;aspect-ratio:1}
.preview-grid img{width:100%;height:100%;border-radius:11px;object-fit:cover}
.preview-grid button{position:absolute;top:4px;right:4px;display:grid;place-items:center;width:22px;height:22px;border:0;border-radius:8px;background:rgba(20,16,26,.72);color:#fff;cursor:pointer}
.upload-button{display:flex;align-items:center;justify-content:center;gap:8px;height:44px;border:1px dashed var(--line);border-radius:13px;background:var(--pink-soft);color:var(--ink);font-size:11px;font-weight:700;cursor:pointer}
.editor-error{margin:12px 0 0;color:#d6668a;font-size:11px}
.memory-editor>footer{display:flex;justify-content:flex-end;gap:10px;margin-top:22px}
.memory-editor>footer>button{min-height:44px;padding:0 18px;border:0;border-radius:14px;background:var(--pink-soft);color:var(--ink);font-size:11px;font-weight:700;cursor:pointer}
.memory-editor>footer>.save-button{background:linear-gradient(135deg,var(--lavender),var(--pink));color:#fff}
.spin{animation:spin 1s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}

@media(min-width:720px){
  .tl-head{padding-bottom:18px}
  .tl-title h1{font-size:36px}
  .tl-cover{aspect-ratio:2.6/1}
  .tl-stats{flex-direction:row;gap:8px;left:16px;top:16px}
  .tl-quote{font-size:18px;right:22px;bottom:20px}
  .tl-entry{padding-left:28px}
  .tl-add{right:32px;bottom:32px}
}
@media(max-width:650px){
  .tl-title h1{font-size:26px}
  .editor-overlay{padding:0;align-items:end}
  .memory-editor{width:100%;max-height:92dvh;padding:20px 16px 0;border-radius:24px 24px 0 0}
  .memory-editor>footer{position:sticky;z-index:6;bottom:0;margin:18px -16px 0;padding:12px 16px max(14px,env(safe-area-inset-bottom));background:var(--surface-solid);box-shadow:0 -10px 28px rgba(40,30,60,.12)}
  .memory-editor>footer>.save-button{flex:1;justify-content:center}
  .field-row{grid-template-columns:1fr}
  .preview-grid{grid-template-columns:repeat(3,1fr)}
}
</style>

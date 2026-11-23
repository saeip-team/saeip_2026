/*
  커뮤니티 (11/7 회의): 100자 + 그림이나 사진 1장. 닉네임만, 워크숍 참여자 배지. 공감·숨김·신고
  서버(Supabase)가 있으면 posts / post_empathy / reports 표와 뷰 posts_feed, Storage 버킷 community(<uid>/<id>.jpg|png) 를 직접 부름.
  서버가 없으면 목 데이터(MOCK_POSTS) + 기기 저장(saeip.posts = 내 글, saeip.empathy = 내가 공감한 글 id)으로 흉내.
  모든 함수는 실패해도 throw 하지 않음: 콘솔 경고 + 기본값.
*/
import { ensureSession, supabase } from '../lib/supabase'
import { MOCK_POSTS } from './mockData'
import { getUser } from './store'
import { logEvent } from './sync'
import type { Post } from './types'

const LS_POSTS = 'saeip.posts'
const LS_EMPATHY = 'saeip.empathy'
/** 서버 없을 때 내 글의 authorId */
const LOCAL_ME = 'local'
const MAX_TEXT = 100
const PHOTO_MAX = 640

type Attach = { dataUrl: string; kind: 'draw' | 'photo' } | null

// store.ts 의 newId 와 같은 모양 (store 에서 export 하지 않아 여기 둠)
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

async function uid(): Promise<string | null> {
  const s = await ensureSession()
  return s?.user.id ?? null
}

/** 내 글인지 판단할 id: 서버면 auth uid, 아니면 'local' */
export async function myAuthorId(): Promise<string | null> {
  if (!supabase) return LOCAL_ME
  return uid()
}

interface FeedRow {
  id: string
  author: string
  nickname: string
  text: string
  image_path: string | null
  image_kind: 'draw' | 'photo' | null
  is_participant: boolean
  created_at: string
  edited_at?: string | null
  empathy_count: number
  empathized_by_me: boolean
}

function listLocal(): Post[] {
  const mine = read<Post[]>(LS_POSTS, [])
  const liked = new Set(read<string[]>(LS_EMPATHY, []))
  const mocks: Post[] = MOCK_POSTS.map((p) => ({ ...p, empathyCount: p.empathyCount + (liked.has(p.id) ? 1 : 0), empathizedByMe: liked.has(p.id) }))
  const own = mine.map((p) => ({ ...p, empathyCount: liked.has(p.id) ? 1 : 0, empathizedByMe: liked.has(p.id) }))
  return [...own, ...mocks].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

/** 최신 글 50개 (숨긴 글 빼고). 실패하면 throw 대신 null → 화면이 "못 불러왔어" */
export async function listPosts(): Promise<Post[] | null> {
  if (!supabase) return listLocal()
  try {
    await ensureSession()
    const { data, error } = await supabase.from('posts_feed').select('*').order('created_at', { ascending: false }).limit(50)
    if (error) throw error
    const bucket = supabase.storage.from('community')
    return (data as FeedRow[]).map((r) => ({
      id: r.id,
      authorId: r.author,
      author: r.nickname,
      text: r.text,
      image: r.image_path ? bucket.getPublicUrl(r.image_path).data.publicUrl : null,
      imageKind: r.image_kind,
      isParticipant: r.is_participant,
      createdAt: r.created_at,
      editedAt: r.edited_at ?? null,
      empathyCount: r.empathy_count ?? 0,
      empathizedByMe: !!r.empathized_by_me,
    }))
  } catch (e) {
    console.warn('[saeip] 커뮤니티 목록 실패', e)
    return null
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('image'))
    img.src = src
  })
}

/** data URL → 올릴 Blob. 사진은 긴 변 640px·JPEG 0.8 로 줄이고, 그림은 PNG 그대로 */
async function toUploadBlob(a: NonNullable<Attach>): Promise<Blob> {
  if (a.kind === 'draw') return (await fetch(a.dataUrl)).blob()
  const img = await loadImage(a.dataUrl)
  const s = Math.min(1, PHOTO_MAX / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * s)
  c.height = Math.round(img.height * s)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/jpeg', 0.8))
}

/** 글 올리기. 글은 앞뒤 공백 빼고 1~100자. 실패하면 null */
export async function addPost(text: string, image: Attach): Promise<Post | null> {
  const body = text.trim()
  if (body.length < 1 || body.length > MAX_TEXT) return null
  const user = getUser()
  const id = newId('p')
  const base = {
    id,
    author: user?.nickname ?? '새싹',
    text: body,
    imageKind: image?.kind ?? null,
    isParticipant: user?.isParticipant ?? false,
    createdAt: new Date().toISOString(),
    empathyCount: 0,
    empathizedByMe: false,
  }

  if (!supabase) {
    const post: Post = { ...base, authorId: LOCAL_ME, image: image?.dataUrl ?? null }
    const mine = read<Post[]>(LS_POSTS, [])
    // 기기 저장이 꽉 차면 그림 없이라도 남김
    if (!write(LS_POSTS, [post, ...mine]) && !write(LS_POSTS, [{ ...post, image: null, imageKind: null }, ...mine])) return null
    logEvent('post_add', { image: image?.kind ?? null })
    return post
  }

  try {
    const me = await uid()
    if (!me) throw new Error('no session')
    let imagePath: string | null = null
    let imageUrl: string | null = null
    if (image) {
      const blob = await toUploadBlob(image)
      imagePath = `${me}/${id}.${image.kind === 'draw' ? 'png' : 'jpg'}`
      const { error: upErr } = await supabase.storage
        .from('community')
        .upload(imagePath, blob, { contentType: image.kind === 'draw' ? 'image/png' : 'image/jpeg', upsert: false })
      if (upErr) throw upErr
      imageUrl = supabase.storage.from('community').getPublicUrl(imagePath).data.publicUrl
    }
    const { error } = await supabase.from('posts').insert({
      id,
      author: me,
      nickname: base.author,
      text: body,
      image_path: imagePath,
      image_kind: image?.kind ?? null,
      is_participant: base.isParticipant,
    })
    if (error) throw error
    logEvent('post_add', { image: image?.kind ?? null })
    return { ...base, authorId: me, image: imageUrl }
  } catch (e) {
    console.warn('[saeip] 커뮤니티 글 올리기 실패', e)
    return null
  }
}

/** 공감 누르기/풀기 (이미 했으면 풀고, 안 했으면 함) */
export async function toggleEmpathy(postId: string): Promise<void> {
  if (!supabase) {
    const liked = read<string[]>(LS_EMPATHY, [])
    const on = !liked.includes(postId)
    write(LS_EMPATHY, on ? [...liked, postId] : liked.filter((x) => x !== postId))
    if (on) logEvent('post_empathy')
    return
  }
  try {
    const me = await uid()
    if (!me) throw new Error('no session')
    const { data, error } = await supabase.from('post_empathy').delete().eq('post_id', postId).eq('user_id', me).select('post_id')
    if (error) throw error
    if (data && data.length > 0) return
    const { error: insErr } = await supabase.from('post_empathy').insert({ post_id: postId, user_id: me })
    if (insErr) throw insErr
    logEvent('post_empathy')
  } catch (e) {
    console.warn('[saeip] 공감 실패', e)
  }
}

/** 내 글 고치기 (글만, 그림·사진은 그대로). 1~100자. 서버에선 트리거가 한 번 더 검열하고 edited_at 을 찍음. 성공하면 true */
export async function updateMyPost(postId: string, text: string): Promise<boolean> {
  const body = text.trim()
  if (body.length < 1 || body.length > MAX_TEXT) return false
  if (!supabase) {
    const mine = read<Post[]>(LS_POSTS, [])
    if (!mine.some((p) => p.id === postId)) return false
    return write(LS_POSTS, mine.map((p) => (p.id === postId ? { ...p, text: body, editedAt: new Date().toISOString() } : p)))
  }
  try {
    const me = await uid()
    if (!me) throw new Error('no session')
    const { error } = await supabase.from('posts').update({ text: body }).eq('id', postId).eq('author', me)
    if (error) throw error
    logEvent('post_edit')
    return true
  } catch (e) {
    console.warn('[saeip] 글 고치기 실패', e)
    return false
  }
}

/** 내 글 숨기기 (서버에선 status = 'hidden', 기기에선 지움) */
export async function hideMyPost(postId: string): Promise<void> {
  if (!supabase) {
    write(LS_POSTS, read<Post[]>(LS_POSTS, []).filter((p) => p.id !== postId))
    return
  }
  try {
    const me = await uid()
    if (!me) throw new Error('no session')
    const { error } = await supabase.from('posts').update({ status: 'hidden' }).eq('id', postId).eq('author', me)
    if (error) throw error
  } catch (e) {
    console.warn('[saeip] 글 숨기기 실패', e)
  }
}

/** 신고 (운영자 화면으로). 서버 없으면 아무것도 안 함 */
export async function reportPost(postId: string, reason: string | null): Promise<void> {
  if (!supabase) return
  try {
    const me = await uid()
    if (!me) throw new Error('no session')
    const { error } = await supabase.from('reports').insert({ target_type: 'post', target_id: postId, reporter: me, reason })
    if (error) throw error
  } catch (e) {
    console.warn('[saeip] 신고 실패', e)
  }
}

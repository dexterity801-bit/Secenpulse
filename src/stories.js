
import { supabase } from './supabaseClient.js'
import { stories as starter } from './starterStories.js'

export const img = (photo, w = 800) =>
  /^https?:/.test(photo)
    ? photo
    : `https://images.unsplash.com/photo-${photo}?w=${w}&q=80&auto=format`

// Format publication dates consistently
export function formatDate(value) {
  if (!value) return ''

  // Handle date-only values without timezone shifting
  const dateString = String(value).slice(0, 10)
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateString)
    ? new Date(`${dateString}T12:00:00`)
    : new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export async function fetchStories() {
  const { data, error } = await supabase
    .from('stories')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id', { ascending: true })

  if (error) throw error

  return data.map((s) => ({
    ...s,
    date: formatDate(s.date || s.created_at),
  }))
}

export let stories = starter
export let articles = {}

// Refresh articles from Supabase
export async function refresh() {
  try {
    const rows = await fetchStories()
    stories = rows.length ? rows : starter
  } catch (error) {
    console.error('Could not refresh stories:', error)
  }

  articles = Object.fromEntries(
    stories.map((s) => [
      String(s.id),
      { ...s, image: img(s.photo, 1400) },
    ])
  )
}

// Create clean article slugs
export function slugify(title) {
  return String(title || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// Build permanent article URL
export function articlePath(story) {
  if (!story) return '/'

  return `/article/${slugify(story.title)}-${encodeURIComponent(story.id)}`
}

// Find an article by old ID or new slug
export function findArticle(slugOrId) {
  const key = String(slugOrId || '')

  // Support existing ID links
  if (articles[key]) return articles[key]

  // Support readable slug links
  return (
    Object.values(articles).find((article) =>
      key.endsWith(`-${article.id}`)
    ) || null
  )
}

await refresh()

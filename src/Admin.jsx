
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchStories, refresh, img } from './stories.js'
import { stories as starter } from './starterStories.js'
import { supabase } from './supabaseClient.js'
import './scene.css'
import './admin.css'

const categories = ['Celebrity', 'Music', 'Movies', 'Lifestyle', 'Viral']

function todayDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function normalizeDate(value) {
  if (!value) return todayDate()

  const direct = String(value).slice(0, 10)

  if (/^\d{4}-\d{2}-\d{2}$/.test(direct)) {
    return direct
  }

  const parsed = new Date(value)

  if (Number.isNaN(parsed.getTime())) return todayDate()

  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const blank = {
  id: null,
  title: '',
  category: 'Music',
  author: '',
  excerpt: '',
  photo: '',
  body: '',
  mins: 3,
  date: todayDate(),
  breaking_news: false,
  hashtags: '',
  video_url: '',
}

function formatHashtags(value) {
  if (Array.isArray(value)) return value.join(', ')
  return value || ''
}

function cleanHashtags(value) {
  return [...new Set(
    String(value || '')
      .split(/[,\n]+/)
      .map((tag) => tag.trim().replace(/^#+/, '').replace(/\s+/g, ''))
      .filter(Boolean)
      .map((tag) => tag.replace(/[^a-zA-Z0-9_]/g, ''))
      .filter(Boolean)
  )]
}

function detectVideoType(url) {
  if (!url) return ''
  if (/youtube\.com|youtu\.be/i.test(url)) return 'YouTube'
  if (/tiktok\.com/i.test(url)) return 'TikTok'
  if (/instagram\.com/i.test(url)) return 'Instagram'
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return 'MP4'
  return 'External video'
}

// Shrinks an image before uploading
async function shrink(file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')

  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)

  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => blob
        ? resolve(blob)
        : reject(new Error('Image failed')),
      'image/jpeg',
      0.8
    )
  )
}

function Login() {
  const [error, setError] = useState('')

  async function signIn(e) {
    e.preventDefault()

    const { email, password } = Object.fromEntries(new FormData(e.target))

    const result = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (result.error) setError(result.error.message)
  }

  return (
    <div className="sp">
      <main className="sp-wrap sp-admin">
        <form onSubmit={signIn}>
          <h2>Admin sign in</h2>

          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="username"
              required
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>

          <button className="sp-btn">Sign in</button>
          <p role="alert">{error}</p>
        </form>
      </main>
    </div>
  )
}

export default function Admin() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setSession(data.session)
    })

    const { data } = supabase.auth.onAuthStateChange(
      (_event, next) => setSession(next)
    )

    return () => {
      mounted = false
      data.subscription.unsubscribe()
    }
  }, [])

  if (session === undefined) return null

  return session ? <Editor /> : <Login />
}

function Editor() {
  const [list, setList] = useState([])
  const [form, setForm] = useState(blank)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      const result = await fetchStories()
      setList(result)
    } catch (error) {
      setStatus(error.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const field = (name) => ({
    value: form[name] ?? '',
    required: true,
    onChange: (e) => {
      setForm((current) => ({
        ...current,
        [name]: e.target.value,
      }))
      setStatus('')
    },
  })

  // Upload story image
  async function uploadImage(e) {
    const input = e.target
    const file = input.files?.[0]

    if (!file) return

    setBusy(true)
    setStatus('Uploading image...')

    try {
      const path = `${crypto.randomUUID()}.jpg`
      const bucket = supabase.storage.from('story-images')

      const { error } = await bucket.upload(
        path,
        await shrink(file),
        { contentType: 'image/jpeg' }
      )

      if (error) throw error

      const photo = bucket.getPublicUrl(path).data.publicUrl

      setForm((current) => ({
        ...current,
        photo,
      }))

      setStatus('Image uploaded successfully.')
    } catch (error) {
      setStatus(`Image upload failed: ${error.message}`)
    } finally {
      setBusy(false)
      input.value = ''
    }
  }

  // Upload MP4 video
  async function uploadVideo(e) {
    const input = e.target
    const file = input.files?.[0]

    if (!file) return

    if (!file.type.startsWith('video/')) {
      setStatus('Please select a valid video file.')
      input.value = ''
      return
    }

    if (file.size > 100 * 1024 * 1024) {
      setStatus('Video is too large. Maximum upload size is 100MB.')
      input.value = ''
      return
    }

    setBusy(true)
    setStatus('Uploading video... Please wait.')

    try {
      const extension = file.name.split('.').pop()?.toLowerCase() || 'mp4'
      const path = `${crypto.randomUUID()}.${extension}`
      const bucket = supabase.storage.from('story-videos')

      const { error } = await bucket.upload(path, file, {
        contentType: file.type,
        upsert: false,
      })

      if (error) throw error

      const videoUrl = bucket.getPublicUrl(path).data.publicUrl

      setForm((current) => ({
        ...current,
        video_url: videoUrl,
      }))

      setStatus('Video uploaded successfully.')
    } catch (error) {
      setStatus(`Video upload failed: ${error.message}`)
    } finally {
      setBusy(false)
      input.value = ''
    }
  }

  // Save changes and reload website data
  async function commit(query, message) {
    setBusy(true)
    setStatus('Saving...')

    try {
      const { data, error } = await query.select()

      if (error) throw error

      if (!data || data.length === 0) {
        setStatus('Nothing changed. Check your admin permissions.')
        return false
      }

      await refresh()
      await load()

      setStatus(message)
      return true
    } catch (error) {
      setStatus(`Error: ${error.message}`)
      return false
    } finally {
      setBusy(false)
    }
  }

  function edit(story) {
    setForm({
      ...blank,
      ...story,
      body: (story.paragraphs || []).join('\n\n'),
      date: normalizeDate(story.date || story.created_at),
      hashtags: formatHashtags(story.hashtags),
      breaking_news: Boolean(story.breaking_news),
      video_url: story.video_url || '',
    })

    setStatus('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Convert the form into a Supabase database row
  const toRow = (story) => ({
    title: story.title,
    category: story.category,
    author: story.author,
    excerpt: story.excerpt,
    photo: story.photo,
    paragraphs: story.paragraphs,
    mins: story.mins,
    date: normalizeDate(story.date),
    breaking_news: Boolean(story.breaking_news),
    hashtags: cleanHashtags(story.hashtags),
    video_url: story.video_url?.trim() || null,
  })

  async function submit(e) {
    e.preventDefault()

    if (!form.photo.trim()) {
      setStatus('Add a featured image before publishing.')
      return
    }

    if (!form.date) {
      setStatus('Please select a publication date.')
      return
    }

    const paragraphs = form.body
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean)

    if (!paragraphs.length) {
      setStatus('Please enter the story content.')
      return
    }

    const row = toRow({
      ...form,
      photo: form.photo.trim(),
      paragraphs,
      mins: Math.max(
        1,
        Math.ceil(form.body.split(/\s+/).filter(Boolean).length / 200)
      ),
    })

    const table = supabase.from('stories')

    const query = form.id
      ? table.update(row).eq('id', form.id)
      : table.insert(row)

    if (await commit(
      query,
      form.id ? 'Changes saved successfully.' : 'Story published successfully.'
    )) {
      setForm({
        ...blank,
        date: todayDate(),
      })
    }
  }

  async function remove(story) {
    if (!window.confirm(`Delete "${story.title}"?`)) return

    const query = supabase
      .from('stories')
      .delete()
      .eq('id', story.id)

    if (await commit(query, 'Story deleted successfully.')) {
      if (form.id === story.id) setForm({
        ...blank,
        date: todayDate(),
      })
    }
  }

  async function importSamples() {
    const rows = starter.map((story) => toRow({
      ...story,
      paragraphs: story.paragraphs || [],
      date: normalizeDate(story.date),
      breaking_news: false,
      hashtags: [],
      video_url: '',
    }))

    await commit(
      supabase.from('stories').insert(rows),
      'Sample stories imported.'
    )
  }

  return (
    <div className="sp">
      <header className="sp-header">
        <div className="sp-wrap sp-bar">
          <strong>ScenePulse Admin</strong>

          <Link to="/" className="sp-item">
            View site
          </Link>

          <button
            type="button"
            className="sp-item"
            onClick={() => supabase.auth.signOut()}
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="sp-wrap sp-admin">
        <form onSubmit={submit}>
          <h2>{form.id ? 'Edit story' : 'New story'}</h2>

          <label>
            Headline
            <input {...field('title')} />
          </label>

          <label>
            Category
            <select {...field('category')}>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label>
            Author
            <input {...field('author')} />
          </label>

          <label>
            Summary
            <textarea rows="2" {...field('excerpt')} />
          </label>

          <label>
            Publication date
            <input
              type="date"
              value={form.date || todayDate()}
              required
              onChange={(e) => {
                setForm((current) => ({
                  ...current,
                  date: e.target.value,
                }))
                setStatus('')
              }}
            />
            <small>
              Choose the date this story should display as its publication date.
            </small>
          </label>

          <label>
            Upload featured image
            <input
              type="file"
              accept="image/*"
              onChange={uploadImage}
              disabled={busy}
            />
          </label>

          <label>
            Or paste an image link
            <input
              {...field('photo')}
              required={false}
            />
          </label>

          {form.photo && (
            <img
              className="sp-preview"
              src={img(form.photo, 600)}
              alt="Selected story preview"
            />
          )}

          <label>
            Story content (leave a blank line between paragraphs)
            <textarea
              rows="12"
              {...field('body')}
            />
          </label>

          <hr />

          <h3>News settings</h3>

          <label className="sp-admin-option">
            <input
              type="checkbox"
              checked={Boolean(form.breaking_news)}
              onChange={(e) => setForm((current) => ({
                ...current,
                breaking_news: e.target.checked,
              }))}
            />

            <span>
              <strong style={{ color: '#e04444' }}>
                BREAKING NEWS
              </strong>
              <small>
                Enable this only for urgent or developing news.
              </small>
            </span>
          </label>

          <label>
            Hashtags
            <textarea
              rows="3"
              value={form.hashtags}
              placeholder="MrEazi, Afrobeats, NigerianMusic, NewMusic"
              onChange={(e) => setForm((current) => ({
                ...current,
                hashtags: e.target.value,
              }))}
            />
            <small>
              Separate hashtags with commas. The # symbol is optional.
            </small>
          </label>

          <div className="sp-hashtag-preview">
            {cleanHashtags(form.hashtags).map((tag) => (
              <span key={tag}>#{tag}</span>
            ))}
          </div>

          <hr />

          <h3>Video highlights</h3>

          <p>
            Add a YouTube video, TikTok, Instagram Reel or direct MP4 link.
          </p>

          <label>
            Video URL
            <input
              type="url"
              value={form.video_url}
              placeholder="Paste YouTube, TikTok or Instagram link"
              onChange={(e) => setForm((current) => ({
                ...current,
                video_url: e.target.value,
              }))}
            />
          </label>

          {form.video_url && (
            <p className="sp-video-status">
              Video source detected: <strong>{detectVideoType(form.video_url)}</strong>
            </p>
          )}

          <label>
            Or upload an MP4 video (maximum 100MB)
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              onChange={uploadVideo}
              disabled={busy}
            />
          </label>

          {form.video_url && (
            <div className="sp-video-preview">
              {detectVideoType(form.video_url) === 'MP4' ? (
                <video
                  src={form.video_url}
                  controls
                  playsInline
                  style={{ width: '100%', maxWidth: '420px' }}
                />
              ) : (
                <a
                  href={form.video_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open video to preview
                </a>
              )}

              <button
                type="button"
                className="sp-item"
                onClick={() => setForm((current) => ({
                  ...current,
                  video_url: '',
                }))}
              >
                Remove video
              </button>
            </div>
          )}

          <hr />

          <div>
            <button className="sp-btn" disabled={busy}>
              {busy
                ? 'Please wait...'
                : form.id
                  ? 'Save changes'
                  : 'Publish story'}
            </button>

            {form.id && (
              <button
                type="button"
                className="sp-item"
                disabled={busy}
                onClick={() => {
                  setForm({
                    ...blank,
                    date: todayDate(),
                  })
                  setStatus('')
                }}
              >
                Cancel editing
              </button>
            )}
          </div>

          <p role="status">{status}</p>
        </form>

        <section>
          <h2>Stories ({list.length})</h2>

          {list.length === 0 && (
            <button
              className="sp-btn"
              disabled={busy}
              onClick={importSamples}
            >
              Import sample stories
            </button>
          )}

          {list.map((story) => (
            <div className="sp-row" key={story.id}>
              <span>
                {story.breaking_news && (
                  <em
                    className="sp-tag"
                    style={{
                      background: '#d93645',
                      color: '#fff',
                      marginRight: '7px',
                    }}
                  >
                    BREAKING
                  </em>
                )}

                <em className="sp-tag">{story.category}</em>
                {story.title}

                <small style={{ display: 'block', marginTop: 5 }}>
                  Publication date: {normalizeDate(story.date || story.created_at)}
                </small>

                {story.video_url && (
                  <small style={{ display: 'block' }}>
                    <span>Video attached</span>
                  </small>
                )}

                {cleanHashtags(story.hashtags).length > 0 && (
                  <small style={{ display: 'block' }}>
                    {cleanHashtags(story.hashtags)
                      .map((tag) => `#${tag}`)
                      .join(' ')}
                  </small>
                )}
              </span>

              <button
                className="sp-item"
                disabled={busy}
                onClick={() => edit(story)}
              >
                Edit
              </button>

              <button
                className="sp-item"
                disabled={busy}
                onClick={() => remove(story)}
              >
                Delete
              </button>
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}


import { useEffect, useRef, useState } from 'react'
import {
  Link,
  Routes,
  Route,
  useLocation,
  useSearchParams
} from 'react-router-dom'
import Article from './Article.jsx'
import Admin from './Admin.jsx'
import { stories, img, articlePath, formatDate } from './stories.js'
import { Logo, Reveal } from './shared.jsx'
import { supabase } from './supabaseClient.js'
import { Footer, About } from './Pages.jsx'
import './scene.css'

const sections = ['Celebrity', 'Music', 'Movies', 'Lifestyle', 'Viral']

const scrollToId = (id) => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({
    behavior: reduce ? 'auto' : 'smooth',
  })
}

function getHashtags(value) {
  if (!value) return []

  const values = Array.isArray(value) ? value : String(value).split(',')

  return [...new Set(
    values
      .map((tag) => String(tag).trim().replace(/^#+/, '').replace(/\s+/g, ''))
      .filter(Boolean)
  )]
}

function getVideoDetails(url) {
  if (!url) return null

  try {
    const parsed = new URL(url)
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase()

    if (host === 'youtu.be') {
      return { type: 'youtube', id: parsed.pathname.slice(1).split('/')[0] }
    }

    if (host.includes('youtube.com')) {
      const id = parsed.searchParams.get('v') ||
        parsed.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/)?.[1]

      return id ? { type: 'youtube', id } : { type: 'link' }
    }

    if (host.includes('tiktok.com')) {
      const id = parsed.pathname.match(/\/video\/(\d+)/)?.[1]
      return id ? { type: 'tiktok', id } : { type: 'link' }
    }

    if (host.includes('instagram.com')) {
      const match = parsed.pathname.match(/\/(?:reel|p|tv)\/([^/]+)/)
      return match ? {
        type: 'instagram',
        id: match[1],
        path: parsed.pathname.split('/')[1]
      } : { type: 'link' }
    }

    if (/\.(mp4|webm|mov)(?:$|\?)/i.test(url)) {
      return { type: 'file' }
    }

    return { type: 'link' }
  } catch {
    return { type: 'link' }
  }
}

function VideoFrame({ url, compact = false }) {
  const video = getVideoDetails(url)

  if (!video) return null

  const vertical = video.type === 'tiktok' || video.type === 'instagram'

  const frameStyle = {
    width: '100%',
    aspectRatio: vertical ? '9 / 16' : '16 / 9',
    maxHeight: compact ? 430 : 520,
    overflow: 'hidden',
    background: '#101014',
    borderRadius: 10
  }

  if (video.type === 'file') {
    return (
      <video
        src={url}
        controls
        playsInline
        preload="metadata"
        style={{ ...frameStyle, objectFit: 'contain' }}
      />
    )
  }

  if (video.type === 'youtube') {
    return (
      <div style={frameStyle}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}`}
          title="SCENEPULSE video"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          style={{ width: '100%', height: '100%', border: 0 }}
        />
      </div>
    )
  }

  if (video.type === 'tiktok') {
    return (
      <div style={frameStyle}>
        <iframe
          src={`https://www.tiktok.com/embed/v2/${encodeURIComponent(video.id)}`}
          title="TikTok video"
          allow="encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          loading="lazy"
          style={{ width: '100%', height: '100%', border: 0 }}
        />
      </div>
    )
  }

  if (video.type === 'instagram') {
    return (
      <div style={frameStyle}>
        <iframe
          src={`https://www.instagram.com/${video.path}/${encodeURIComponent(video.id)}/embed`}
          title="Instagram video"
          allowFullScreen
          loading="lazy"
          style={{ width: '100%', height: '100%', border: 0 }}
        />
      </div>
    )
  }

  return (
    <div style={{
      ...frameStyle,
      display: 'grid',
      placeItems: 'center',
      padding: 20,
      boxSizing: 'border-box'
    }}>
      <a href={url} target="_blank" rel="noopener noreferrer">
        Watch video on its original platform
      </a>
    </div>
  )
}

function Header({ category, onSelect, query, setQuery }) {
  const [open, setOpen] = useState(null)
  const ref = useRef(null)
  const input = useRef(null)

  const toggle = (name) => setOpen(open === name ? null : name)

  useEffect(() => {
    const close = (e) => {
      if (
        e.key === 'Escape' ||
        (e.type === 'pointerdown' &&
          ref.current &&
          !ref.current.contains(e.target))
      ) {
        setOpen(null)
      }
    }

    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)

    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [])

  useEffect(() => {
    if (open === 'search') input.current?.focus()
  }, [open])

  const choose = (name) => {
    onSelect(name)
    setOpen(null)
    scrollToId('latest')
  }

  const items = ['All', ...sections].map((name) => (
    <button
      key={name}
      className="sp-item"
      aria-pressed={category === name}
      onClick={() => choose(name)}
    >
      {name === 'All' ? 'All stories' : name}
    </button>
  ))

  return (
    <header className="sp-header" ref={ref}>
      <div className="sp-wrap sp-bar">
        <Logo />

        <nav className="sp-nav" aria-label="Main">
          <button
            className="sp-item"
            onClick={() => {
              onSelect('All')
              window.scrollTo(0, 0)
            }}
          >
            Home
          </button>

          {sections.slice(0, 3).map((name) => (
            <button
              key={name}
              className="sp-item"
              aria-pressed={category === name}
              onClick={() => choose(name)}
            >
              {name}
            </button>
          ))}

          <div className="sp-drop">
            <button
              className="sp-item"
              aria-expanded={open === 'sections'}
              onClick={() => toggle('sections')}
            >
              All sections <i className="sp-caret" />
            </button>

            <div className={`sp-panel ${open === 'sections' ? 'is-open' : ''}`}>
              {items}
            </div>
          </div>
        </nav>

        <div className="sp-actions">
          <button
            className="sp-item"
            aria-expanded={open === 'search'}
            onClick={() => toggle('search')}
          >
            Search
          </button>

          <button
            className={`sp-burger ${open === 'menu' ? 'is-open' : ''}`}
            aria-label="Menu"
            aria-expanded={open === 'menu'}
            onClick={() => toggle('menu')}
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      <div className={`sp-collapse ${open === 'search' ? 'is-open' : ''}`}>
        <div>
          <form
            className="sp-wrap sp-form"
            onSubmit={(e) => {
              e.preventDefault()
              setOpen(null)
              scrollToId('latest')
            }}
          >
            <input
              ref={input}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stories"
              aria-label="Search stories"
            />
            <button className="sp-btn">Search</button>
          </form>
        </div>
      </div>

      <div className={`sp-collapse sp-mobile ${open === 'menu' ? 'is-open' : ''}`}>
        <div>
          <nav className="sp-wrap">{items}</nav>
        </div>
      </div>
    </header>
  )
}

function Card({ story }) {
  const hashtags = getHashtags(story.hashtags)
  const date = formatDate(story.date) || story.date

  return (
    <div className="sp-card">
      <Link to={articlePath(story)} style={{ color: 'inherit', textDecoration: 'none' }}>
        <div className="sp-media">
          <img src={img(story.photo)} alt="" loading="lazy" />
        </div>

        {story.breaking_news && (
          <span style={{
            display: 'inline-block',
            background: '#d93645',
            color: '#fff',
            padding: '5px 9px',
            borderRadius: 3,
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: '0.08em',
            marginTop: 10
          }}>
            BREAKING NEWS
          </span>
        )}

        <p className="sp-tag">{story.category}</p>
        <h3><span>{story.title}</span></h3>
        <p>{story.excerpt}</p>

        <small>
          {story.author} · {date} · {story.mins} min read
        </small>
      </Link>

      {hashtags.length > 0 && (
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 7,
          marginTop: 12
        }}>
          {hashtags.slice(0, 4).map((tag) => (
            <Link
              key={tag}
              to={`/?tag=${encodeURIComponent(tag)}`}
              style={{
                color: '#D9B66F',
                fontSize: 12,
                textDecoration: 'none'
              }}
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function ShortsSection({ videos }) {
  if (!videos.length) return null

  return (
    <section
      id="scene-pulse-shorts"
      style={{
        margin: '55px 0',
        padding: '30px 0',
        borderTop: '1px solid rgba(217,182,111,0.3)',
        borderBottom: '1px solid rgba(217,182,111,0.3)'
      }}
    >
      <Reveal>
        <p className="sp-tag">WATCH · DISCOVER · SHARE</p>
        <h2 style={{ marginBottom: 8 }}>SCENEPULSE SHORTS</h2>
        <p style={{ marginTop: 0, marginBottom: 24 }}>
          The moments making headlines, in motion.
        </p>
      </Reveal>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
        gap: 22,
        alignItems: 'start'
      }}>
        {videos.map((story, index) => (
          <Reveal key={story.id} delay={(index % 3) * 70}>
            <div>
              <VideoFrame url={story.video_url} compact />

              <p className="sp-tag" style={{ marginTop: 12 }}>
                {story.category}
              </p>

              <h3 style={{ marginTop: 5 }}>
                <Link
                  to={articlePath(story)}
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  {story.title}
                </Link>
              </h3>

              <Link to={articlePath(story)} className="sp-btn">
                Read story
              </Link>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Newsletter() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function subscribe(e) {
    e.preventDefault()
    setBusy(true)

    const { error } = await supabase
      .from('subscribers')
      .insert({ email: email.trim().toLowerCase() })

    if (!error || error.code === '23505') {
      setMessage('You’re on the list. Thanks for subscribing.')
      setEmail('')
    } else {
      console.error(error)
      setMessage('We couldn’t save your email. Please try again.')
    }

    setBusy(false)
  }

  return (
    <section className="sp-news" id="newsletter">
      <Reveal className="sp-wrap">
        <h2>Get the Pulse</h2>
        <p>Entertainment stories and cultural moments, delivered to your inbox.</p>

        <form className="sp-form" onSubmit={subscribe}>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setMessage('')
            }}
            placeholder="Your email address"
            aria-label="Email address"
          />

          <button className="sp-btn" disabled={busy}>
            {busy ? 'Saving…' : 'Subscribe'}
          </button>
        </form>

        <p role="status" className={`sp-status ${message ? 'is-in' : ''}`}>
          {message}
        </p>
      </Reveal>
    </section>
  )
}

function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')

  const tagFilter = searchParams.get('tag') || ''
  const lead = stories[0]
  const term = query.trim().toLowerCase()

  const results = stories.filter((story) => {
    const storyTags = getHashtags(story.hashtags).map((tag) => tag.toLowerCase())

    const matchesCategory =
      category === 'All' || story.category === category

    const matchesSearch =
      `${story.title} ${story.excerpt} ${story.category}`.toLowerCase().includes(term)

    const matchesTag =
      !tagFilter || storyTags.includes(tagFilter.toLowerCase())

    return matchesCategory && matchesSearch && matchesTag
  })

  const videos = stories.filter((story) => story.video_url).slice(0, 8)

  function clearTag() {
    setSearchParams({})
    setCategory('All')
    setQuery('')
  }

  return (
    <div className="sp">
      <Header
        category={category}
        onSelect={(c) => {
          setCategory(c)
          setQuery('')
          setSearchParams({})
        }}
        query={query}
        setQuery={(q) => {
          setQuery(q)
          setCategory('All')
          setSearchParams({})
        }}
      />

      <main className="sp-wrap">
        {lead && !tagFilter && (
          <section className="sp-hero">
            <Link to={articlePath(lead)} className="sp-lead">
              <img src={img(lead.photo, 1400)} alt="" />

              <div>
                {lead.breaking_news && (
                  <span style={{
                    display: 'inline-block',
                    background: '#d93645',
                    color: '#fff',
                    padding: '6px 10px',
                    borderRadius: 3,
                    fontSize: 11,
                    fontWeight: 800,
                    marginBottom: 8
                  }}>
                    BREAKING NEWS
                  </span>
                )}

                <p className="sp-tag">{lead.category}</p>
                <h1>{lead.title}</h1>
                <p>{lead.excerpt}</p>

                <small style={{ display: 'block', marginBottom: 14 }}>
                  {lead.author} · {formatDate(lead.date) || lead.date}
                </small>

                <span className="sp-btn">Read the story</span>
              </div>
            </Link>

            <aside>
              <h2>Editor’s picks</h2>

              {stories.slice(1, 5).map((story) => (
                <Link
                  key={story.id}
                  to={articlePath(story)}
                  className="sp-pick"
                >
                  <img src={img(story.photo, 200)} alt="" />

                  <span>
                    <em className="sp-tag">{story.category}</em>
                    {story.title}
                    <small style={{ display: 'block', marginTop: 5 }}>
                      {formatDate(story.date) || story.date}
                    </small>
                  </span>
                </Link>
              ))}
            </aside>
          </section>
        )}

        {tagFilter && (
          <div style={{
            margin: '30px 0',
            padding: 18,
            border: '1px solid rgba(217,182,111,0.35)',
            borderRadius: 8
          }}>
            <p className="sp-tag">HASHTAG RESULTS</p>
            <h2 style={{ margin: '5px 0 12px' }}>#{tagFilter}</h2>

            <button className="sp-btn" onClick={clearTag}>
              Show all stories
            </button>
          </div>
        )}

        <section id="latest" className="sp-latest">
          <Reveal>
            <h2>
              {tagFilter
                ? `Stories tagged #${tagFilter}`
                : category === 'All'
                  ? 'Latest stories'
                  : category}
            </h2>
          </Reveal>

          {!tagFilter && (
            <div className="sp-chips">
              {['All', ...sections].map((c) => (
                <button
                  key={c}
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          <div className="sp-grid" key={`${category}-${tagFilter}`}>
            {results.map((story, index) => (
              <Reveal key={story.id} delay={(index % 3) * 70}>
                <Card story={story} />
              </Reveal>
            ))}
          </div>

          {results.length === 0 && (
            <p>
              No stories match this selection.{' '}
              <button className="sp-btn" onClick={clearTag}>
                Show all stories
              </button>
            </p>
          )}
        </section>

        <ShortsSection videos={videos} />
      </main>

      <Newsletter />
      <Footer />
    </div>
  )
}

export default function App() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) scrollToId(hash.slice(1))
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <div className="sp-page" key={pathname}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/article/:id" element={<Article />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/about" element={<About />} />
      </Routes>
    </div>
  )
}

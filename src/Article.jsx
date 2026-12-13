
import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { Logo } from './shared.jsx'
import {
  findArticle,
  articlePath,
  articles,
  formatDate,
} from './stories.js'
import './scene.css'
import './newspaper.css'

function paginate(paragraphs) {
  const pages = []
  let size = 0

  for (const text of paragraphs || []) {
    if (!pages.length || size + text.length > 700) {
      pages.push([])
      size = 0
    }

    pages[pages.length - 1].push(text)
    size += text.length
  }

  return pages
}

function getHashtags(value) {
  if (!value) return []

  const values = Array.isArray(value) ? value : String(value).split(',')

  return [...new Set(
    values
      .map((tag) =>
        String(tag).trim().replace(/^#+/, '').replace(/\s+/g, '')
      )
      .filter(Boolean)
  )]
}

function getVideoDetails(url) {
  if (!url) return null

  try {
    const parsed = new URL(url)
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase()

    if (host === 'youtu.be') {
      return {
        type: 'youtube',
        id: parsed.pathname.slice(1).split('/')[0],
      }
    }

    if (host.includes('youtube.com')) {
      const id =
        parsed.searchParams.get('v') ||
        parsed.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/)?.[1]

      return id ? { type: 'youtube', id } : { type: 'link' }
    }

    if (host.includes('tiktok.com')) {
      const id = parsed.pathname.match(/\/video\/(\d+)/)?.[1]
      return id ? { type: 'tiktok', id } : { type: 'link' }
    }

    if (host.includes('instagram.com')) {
      const match = parsed.pathname.match(/\/(?:reel|p|tv)\/([^/]+)/)

      return match
        ? {
            type: 'instagram',
            id: match[1],
            path: parsed.pathname.split('/')[1],
          }
        : { type: 'link' }
    }

    if (/\.(mp4|webm|mov)(?:$|\?)/i.test(url)) {
      return { type: 'file' }
    }

    return { type: 'link' }
  } catch {
    return { type: 'link' }
  }
}

function VideoPlayer({ url }) {
  const video = getVideoDetails(url)

  if (!video || !url) return null

  return (
    <section className="sp-article-video" style={{ margin: '28px 0' }}>
      <h2 style={{ marginBottom: 12 }}>Watch the video</h2>

      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio:
            video.type === 'tiktok' || video.type === 'instagram'
              ? '9 / 16'
              : '16 / 9',
          maxWidth:
            video.type === 'tiktok' || video.type === 'instagram'
              ? 430
              : '100%',
          margin: '0 auto',
          overflow: 'hidden',
          borderRadius: 12,
          background: '#101014',
        }}
      >
        {video.type === 'file' && (
          <video
            src={url}
            controls
            playsInline
            preload="metadata"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
            }}
          />
        )}

        {video.type === 'youtube' && (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}`}
            title="SCENEPULSE video"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            style={{ width: '100%', height: '100%', border: 0 }}
          />
        )}

        {video.type === 'tiktok' && (
          <iframe
            src={`https://www.tiktok.com/embed/v2/${encodeURIComponent(video.id)}`}
            title="TikTok video"
            allow="encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            loading="lazy"
            style={{ width: '100%', height: '100%', border: 0 }}
          />
        )}

        {video.type === 'instagram' && (
          <iframe
            src={`https://www.instagram.com/${video.path}/${encodeURIComponent(video.id)}/embed`}
            title="Instagram video"
            allowFullScreen
            loading="lazy"
            style={{ width: '100%', height: '100%', border: 0 }}
          />
        )}
      </div>

      {(video.type === 'link' ||
        video.type === 'tiktok' ||
        video.type === 'instagram') && (
        <p style={{ textAlign: 'center', marginTop: 10 }}>
          <a href={url} target="_blank" rel="noopener noreferrer">
            Open video on its original platform
          </a>
        </p>
      )}
    </section>
  )
}

export default function Article() {
  const { id } = useParams()
  const navigate = useNavigate()

  const article = findArticle(id)

  const [turn, setTurn] = useState({ page: 0, from: null })
  const [paper, setPaper] = useState(true)
  const [size, setSize] = useState(1.15)
  const [status, setStatus] = useState('')
  const [shareOpen, setShareOpen] = useState(false)

  const touch = useRef(0)

  const pages = article ? paginate(article.paragraphs) : []
  const total = pages.length + 1

  // Always display the publication date from the article record
  const publicationDate = article
    ? formatDate(article.date) || article.date || ''
    : ''

  useEffect(() => {
    if (article) {
      const canonicalPath = articlePath(article)

      if (window.location.pathname !== canonicalPath) {
        navigate(canonicalPath, { replace: true })
      }
    }
  }, [article, navigate])

  function go(step) {
    const next = turn.page + step

    if (turn.from !== null || next < 0 || next >= total) return

    const still = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    setTurn({
      page: next,
      from: still ? null : turn.page,
    })
  }

  useEffect(() => {
    if (!paper) return

    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }

    window.addEventListener('keydown', onKey)

    return () => window.removeEventListener('keydown', onKey)
  })

  const articleUrl = article
    ? `${window.location.origin}${articlePath(article)}`
    : window.location.href

  const shareText = article
    ? `${article.title} | SCENEPULSE`
    : 'SCENEPULSE'

  async function copyArticleLink() {
    try {
      await navigator.clipboard.writeText(articleUrl)
      setStatus('Article link copied!')
      setShareOpen(false)
    } catch {
      setStatus('Copy failed. Please copy the address from your browser.')
    }
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: article.title,
          text: 'Read this story on SCENEPULSE',
          url: articleUrl,
        })
      } else {
        await copyArticleLink()
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        setStatus('Unable to share. Please copy the link.')
      }
    }
  }

  const header = (
    <header className="sp-header">
      <div className="sp-wrap sp-bar">
        <Logo />
        <Link to="/" className="sp-item">
          All stories
        </Link>
      </div>
    </header>
  )

  if (!article) {
    return (
      <div className="sp">
        {header}
        <main className="sp-wrap sp-missing">
          <h1>Story not found</h1>
          <Link to="/" className="sp-btn">
            Back to all stories
          </Link>
        </main>
      </div>
    )
  }

  const hashtags = getHashtags(article.hashtags)

  const front = (
    <>
      {article.breaking_news && (
        <p
          className="sp-breaking-label"
          style={{
            display: 'inline-block',
            background: '#d93645',
            color: '#fff',
            padding: '7px 12px',
            borderRadius: 4,
            fontWeight: 800,
            letterSpacing: '0.08em',
            fontSize: 12,
            marginBottom: 14,
          }}
        >
          BREAKING NEWS
        </p>
      )}

      <p className="sp-tag">{article.category}</p>

      <h1>{article.title}</h1>

      <p className="np-stand">{article.excerpt}</p>

      <p className="np-byline">
        By {article.author}. {publicationDate}. {article.mins} min read.
      </p>

      <img src={article.image} alt="" />

      {article.video_url && <VideoPlayer url={article.video_url} />}
    </>
  )

  const sheet = (n) => (
    <>
      <div className="np-masthead">
        <span>The ScenePulse</span>
        <small>
          Page {n + 1} of {total}
        </small>
      </div>

      {n === 0 ? (
        front
      ) : (
        <div className="np-text">
          {pages[n - 1]?.map((text, index) => (
            <p key={`${index}-${text}`}>{text}</p>
          ))}
        </div>
      )}
    </>
  )

  const more = Object.values(articles)
    .filter((item) => String(item.id) !== String(article.id))
    .sort(
      (a, b) =>
        (b.category === article.category) -
        (a.category === article.category)
    )
    .slice(0, 3)

  const { page, from } = turn
  const forward = from !== null && page > from

  return (
    <div className="sp np-desk">
      {header}

      <main className="np-main" style={{ '--size': `${size}rem` }}>
        <div className="np-tools">
          <button onClick={() => setPaper(!paper)}>
            {paper ? 'Scroll view' : 'Newspaper view'}
          </button>

          <button
            aria-label="Smaller text"
            onClick={() => setSize(Math.max(1, size - 0.1))}
          >
            A−
          </button>

          <button
            aria-label="Larger text"
            onClick={() => setSize(Math.min(1.5, size + 0.1))}
          >
            A+
          </button>

          <button
            onClick={() => setShareOpen(!shareOpen)}
            aria-expanded={shareOpen}
          >
            Share
          </button>

          <span role="status">{status}</span>
        </div>

        {shareOpen && (
          <div className="np-share-options">
            <button onClick={copyArticleLink}>Copy Link</button>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${articleUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>

            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(articleUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Facebook
            </a>

            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(articleUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              X
            </a>

            <button onClick={share}>More sharing options</button>
          </div>
        )}

        {paper ? (
          <>
            <div
              className="np-book"
              onTouchStart={(e) => {
                touch.current = e.touches[0].clientX
              }}
              onTouchEnd={(e) => {
                const moved =
                  e.changedTouches[0].clientX - touch.current

                if (Math.abs(moved) > 60) {
                  go(moved < 0 ? 1 : -1)
                }
              }}
            >
              <article className="np-page">
                {sheet(forward || from === null ? page : from)}
              </article>

              {from !== null && (
                <div
                  key={`${from}-${page}`}
                  className={`np-page np-leaf ${
                    forward ? 'np-out' : 'np-in'
                  }`}
                  aria-hidden="true"
                  onAnimationEnd={() =>
                    setTurn({ page, from: null })
                  }
                >
                  {sheet(forward ? from : page)}
                </div>
              )}
            </div>

            <div className="np-pager">
              <button
                className="sp-btn"
                onClick={() => go(-1)}
                disabled={page === 0}
              >
                Previous page
              </button>

              <button
                className="sp-btn"
                onClick={() => go(1)}
                disabled={page === total - 1}
              >
                Next page
              </button>
            </div>
          </>
        ) : (
          <article className="np-page">
            {front}

            <div className="np-text">
              {(article.paragraphs || []).map((text, index) => (
                <p key={`${index}-${text}`}>{text}</p>
              ))}
            </div>
          </article>
        )}

        {hashtags.length > 0 && (
          <section
            className="sp-article-hashtags"
            style={{ margin: '30px 0' }}
          >
            <h3>Explore the conversation</h3>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 9,
              }}
            >
              {hashtags.map((tag) => (
                <Link
                  key={tag}
                  to={`/?tag=${encodeURIComponent(tag)}`}
                  style={{
                    color: '#D9B66F',
                    border: '1px solid currentColor',
                    borderRadius: 20,
                    padding: '6px 12px',
                    textDecoration: 'none',
                    fontSize: 13,
                  }}
                >
                  #{tag}
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="np-more">
          <h2>More stories</h2>

          <div>
            {more.map((item) => (
              <Link
                key={item.id}
                to={articlePath(item)}
                className="sp-card"
              >
                <div className="sp-media">
                  <img
                    src={item.image}
                    alt=""
                    loading="lazy"
                  />
                </div>

                <p className="sp-tag">{item.category}</p>

                <h3>
                  <span>{item.title}</span>
                </h3>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

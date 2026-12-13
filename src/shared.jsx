import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

export function Reveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return setShown(true)
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShown(true)
        io.disconnect()
      }
    }, { threshold: 0.1 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={`sp-reveal ${shown ? 'is-in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  )
}

export function Logo() {
  return (
    <Link to="/" className="sp-logo" aria-label="ScenePulse home">
      <svg viewBox="0 0 48 48" width="42" height="42" aria-hidden="true">
        <path className="sp-frame" d="M4 15V4h11M33 4h11v11M44 33v11H33M15 44H4V33" />
        <path className="sp-wave" pathLength="1" d="M7 26h9l5-13 7 24 5-15 3 4h5" />
      </svg>
      <span>Scene<b>Pulse</b></span>
    </Link>
  )
}

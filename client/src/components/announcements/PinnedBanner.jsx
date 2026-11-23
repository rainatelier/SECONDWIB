function PinnedBanner({ post, mode, onPrimary }) {
  return (
    <section className="pinb" aria-label="Pinned announcement">
      <span className="c1" />
      <span className="c2" />
      <span className="c3" />
      <svg className="pm2" viewBox="0 0 80 90" aria-hidden="true">
        <path
          d="M8 84 C22 84 30 52 40 8 C50 52 58 84 72 84"
          fill="none"
          stroke="#fff"
          strokeWidth="14"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <small>Pinned announcement</small>
      <h2>{post.title}</h2>
      <p>{post.body}</p>
      {mode === 'vol' ? (
        <button type="button" className="pbtn" onClick={onPrimary}>
          Join as volunteer
        </button>
      ) : (
        <button type="button" className="pbtn ic1" onClick={onPrimary}>
          Report a Need
          <i>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </i>
        </button>
      )}
    </section>
  )
}

export default PinnedBanner
import { timeAgo } from '../../utils/announcementHelpers'
import PostArt from './PostArt'

function Heart() {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  )
}

function PostCard({ post, onLike }) {
  return (
    <article className="pc">
      <div className="pci">
        {post.photos[0] ? <img src={post.photos[0]} alt="" /> : <div className="ann-noimg" />}
        <span className={`tag ${post.category}`}>{post.category}</span>
      </div>
      <h4>{post.title}</h4>
      <p>{post.body}</p>
      <div className="pf">
        <span className="sw">SW</span>
        <div>
          <b>{post.author}</b>
          <small>{timeAgo(post.createdAt)}</small>
        </div>
        <button
          type="button"
          className={`lk ${post.liked ? 'on' : ''}`}
          aria-pressed={post.liked}
          aria-label={`Like (${post.likes})`}
          onClick={() => onLike(post.id)}
        >
          <Heart />
          {post.likes}
        </button>
      </div>
    </article>
  )
}

export default PostCard
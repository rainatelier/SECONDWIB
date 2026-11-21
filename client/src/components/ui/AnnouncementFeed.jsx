import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { formatDate } from '../../utils/format'
import './AnnouncementFeed.css'

function AnnouncementFeed() {
  const [posts, setPosts] = useState([])

  useEffect(() => {
    api
      .get('/announcements/feed')
      .then((data) => setPosts(data.posts))
      .catch(() => setPosts([]))
  }, [])

  if (!posts.length) return null

  return (
    <section className="card feed-card">
      <div className="card-head">
        <h3>Latest from the Second Wave team</h3>
      </div>

      {posts.slice(0, 4).map((post) => (
        <article className="feed-post" key={post.id}>
          <div className="feed-meta">
            <span className="feed-tag">{post.category}</span>
            {post.pinned && <span className="feed-pin">Pinned</span>}
            <small>{formatDate(post.createdAt)}</small>
          </div>
          <b>{post.title}</b>
          <p>{post.body}</p>
        </article>
      ))}
    </section>
  )
}

export default AnnouncementFeed
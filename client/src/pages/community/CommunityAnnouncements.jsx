import { useEffect, useState } from 'react'
import { announcementsApi as api } from '../../services/announcementsApi'
import PostCard from '../../components/announcements/PostCard'
import '../../styles/announcements.css'

function CommunityAnnouncements() {
  const [posts, setPosts] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    api
      .listPosts()
      .then((p) => {
        if (!active) return
        setPosts(p)
        setLoading(false)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message)
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function like(id) {
    try {
      const { liked, likes } = await api.likePost(id)
      setPosts((list) => list.map((p) => (p.id === id ? { ...p, liked, likes } : p)))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="ann-page">
      <div className="ph">
        <div>
          <div className="crumb">
            Community Member<span>/</span>
            <b>Announcements</b>
          </div>
          <h1 className="pt">Announcements</h1>
          <p className="ps">News and schedules from the SECOND WAVE team.</p>
        </div>
      </div>
      {error && (
        <div className="er2" role="alert">
          {error}
        </div>
      )}
      <div className="lpw">
        {posts.map((p) => (
          <PostCard key={p.id} post={p} onLike={like} />
        ))}
        {!loading && posts.length === 0 && <p className="sm2">No posts yet.</p>}
      </div>
    </div>
  )
}

export default CommunityAnnouncements
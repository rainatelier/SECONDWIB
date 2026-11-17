import { useEffect, useState } from 'react'
import { api } from '../services/api'

export function useMyNeeds() {
  const [needs, setNeeds] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/needs/mine')
      .then((data) => setNeeds(data.needs))
      .catch(() => setNeeds([]))
      .finally(() => setLoading(false))
  }, [])

  return { needs, setNeeds, loading }
}
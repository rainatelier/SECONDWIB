import { useEffect, useState } from 'react'
import { api } from '../services/api'

export function useMyOffers() {
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/offers/mine')
      .then((data) => setOffers(data.offers))
      .catch(() => setOffers([]))
      .finally(() => setLoading(false))
  }, [])

  return { offers, setOffers, loading }
}
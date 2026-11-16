import express from 'express'

const app = express()
const PORT = 3001

app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'SECOND WAVE API' })
})

app.listen(PORT, () => {
  console.log(`SECOND WAVE API running at http://localhost:${PORT}`)
})
import express from 'express'
import cookieParser from 'cookie-parser'
import authRoutes from './routes/auth.js'

const app = express()
const PORT = 3001

app.use(express.json())
app.use(cookieParser())

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'SECOND WAVE API' })
})

app.use('/api/auth', authRoutes)

app.listen(PORT, () => {
  console.log(`SECOND WAVE API running at http://localhost:${PORT}`)
})
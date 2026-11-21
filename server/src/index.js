import express from 'express'
import cookieParser from 'cookie-parser'
import authRoutes from './routes/auth.js'
import needsRoutes from './routes/needs.js'
import dashboardRoutes from './routes/dashboard.js'
import usersRoutes from './routes/users.js'
import offersRoutes from './routes/offers.js'
import inventoryRoutes from './routes/inventory.js'
import donationsRoutes from './routes/donations.js'
import distributionsRoutes from './routes/distributions.js'
import announcementsRoutes from './routes/announcements.js'
import profileRoutes from './routes/profile.js'

const app = express()
const PORT = 3001

app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'SECOND WAVE API' })
})

app.use('/api/auth', authRoutes)
app.use('/api/needs', needsRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/offers', offersRoutes)
app.use('/api/inventory', inventoryRoutes)
app.use('/api/donations', donationsRoutes)
app.use('/api/distributions', distributionsRoutes)
app.use('/api/announcements', announcementsRoutes)
app.use('/api/profile', profileRoutes)

app.listen(PORT, () => {
  console.log(`SECOND WAVE API running at http://localhost:${PORT}`)
})
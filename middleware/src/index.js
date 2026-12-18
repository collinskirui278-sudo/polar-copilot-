// Polar Copilot Middleware - Main Entry
// KRA Validation + Digicust Classification
// Client files MANUALLY in iCMS

const express = require('express')
const cors = require('cors')
require('dotenv').config()

const validateRoute = require('./routes/validate')
const digicustRoute = require('./routes/digicust')
const packRoute = require('./routes/pack')
const pesapalRoute = require('./routes/pesapal')

const app = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

app.get('/', (req, res) => {
  res.json({
    status: 'Polar Copilot Middleware Running',
    version: '1.0.0',
    mode: 'Manual Filing - Client files in iCMS',
    endpoints: [
      'POST /api/validate',
      'GET /api/validate/test',
      'POST /api/digicust/upload',
      'GET /api/digicust/result/:id',
      'POST /api/digicust/webhook',
      'POST /api/pack/generate',
      'POST /api/pesapal/topup',
      'POST /api/pesapal/ipn'
    ]
  })
})

app.use('/api/validate', validateRoute)
app.use('/api/digicust', digicustRoute)
app.use('/api/pack', packRoute)
app.use('/api/pesapal', pesapalRoute)

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

app.use((err, req, res, next) => {
  console.error('Middleware error:', err)
  res.status(500).json({ error: 'Internal server error', details: err.message })
})

const PORT = process.env.PORT || 8080
app.listen(PORT, () => console.log(`Middleware running on port ${PORT}`))
module.exports = app

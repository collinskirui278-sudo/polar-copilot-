// src/routes/digicust.js - Digicust Routes (Import / Export / Upload / Result / Webhook)
const express = require('express');
const multer = require('multer');
const { processWithDigicust } = require('../services/digicust');
const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// ------------------------------------------------------------------
// EAC constants - single source of truth for Partner States
// ------------------------------------------------------------------
const EAC_CODE_MAP = {
  KE: 'Kenya',
  UG: 'Uganda',
  TZ: 'Tanzania',
  RW: 'Rwanda',
  BI: 'Burundi',
  CD: 'Democratic Republic of Congo (DRC)',
  SO: 'Somalia',
  SS: 'South Sudan'
};

const EAC_PARTNER_STATES = [
  'Burundi',
  'Democratic Republic of Congo (DRC)',
  'Kenya',
  'Rwanda',
  'Somalia',
  'South Sudan',
  'Tanzania',
  'Uganda'
];

const EAC_VAT_RATES = {
  Kenya: 0.16,
  Uganda: 0.18,
  Tanzania: 0.18,
  Rwanda: 0.18,
  Burundi: 0.18,
  'Democratic Republic of Congo (DRC)': 0.16,
  Somalia: 0.0,
  'South Sudan': 0.18
};

// ------------------------------------------------------------------
// NEW: Expose EAC partners to the frontend (Lovable)
// Without this, EAC_PARTNER_STATES exists in code but Lovable can never see it.
// ------------------------------------------------------------------
router.get('/eac-partners', (req, res) => {
  return res.json({
    success: true,
    partners: EAC_PARTNER_STATES,
    countries: EAC_PARTNER_STATES,
    data: EAC_PARTNER_STATES,
    vatRates: EAC_VAT_RATES,
    codeMap: EAC_CODE_MAP
  });
});

router.get('/eac-countries', (req, res) => {
  return res.json({
    success: true,
    partners: EAC_PARTNER_STATES,
    countries: EAC_PARTNER_STATES,
    data: EAC_PARTNER_STATES,
    vatRates: EAC_VAT_RATES,
    codeMap: EAC_CODE_MAP
  });
});

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------
function normalizeCountryForEac(input) {
  if (!input) return null;
  const s = String(input).trim();
  if (EAC_CODE_MAP[s.toUpperCase()]) return EAC_CODE_MAP[s.toUpperCase()];
  const found = EAC_PARTNER_STATES.find(
    (c) => c.toLowerCase() === s.toLowerCase() || c.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(c.toLowerCase())
  );
  return found || s;
}

function buildDigicustPayload({ tradeType, origin, destination, declaredValue, goods, currency, declarationId }) {
  const normalizedOrigin = normalizeCountryForEac(origin);
  const normalizedDestination = normalizeCountryForEac(destination);
  const bothEac = EAC_PARTNER_STATES.includes(normalizedOrigin) && EAC_PARTNER_STATES.includes(normalizedDestination);
  const isImport = tradeType === 'import' || normalizedDestination === 'Kenya';
  const originCode = Object.keys(EAC_CODE_MAP).find((k) => EAC_CODE_MAP[k] === normalizedOrigin) || normalizedOrigin;
  const destinationCode = Object.keys(EAC_CODE_MAP).find((k) => EAC_CODE_MAP[k] === normalizedDestination) || normalizedDestination;

  const payload = {
    type: bothEac ? 'eac' : tradeType,
    from_country: originCode,
    fromCountry: normalizedOrigin,
    to_country: destinationCode,
    toCountry: normalizedDestination,
    origin: normalizedOrigin,
    destination: normalizedDestination,
    declaredValue: declaredValue || 0,
    value: declaredValue || 0,
    goods: goods || [],
    currency: currency || 'USD',
    declarationId: declarationId || null,
    declaration_id: declarationId || null,
    isEac: bothEac,
    vatRate: EAC_VAT_RATES[normalizedDestination] ?? null
  };
  return payload;
}

// ------------------------------------------------------------------
// POST /api/digicust/import
// ------------------------------------------------------------------
router.post('/import', upload.array('files', 10), async (req, res) => {
  try {
    const files = req.files || [];
    const { origin, destination, declaredValue, goods, currency, declarationId } = req.body;
    const payload = buildDigicustPayload({
      tradeType: 'import',
      origin,
      destination: destination || 'Kenya',
      declaredValue,
      goods,
      currency,
      declarationId
    });

    const results = [];
    for (const file of files) {
      const result = await processWithDigicust(file.buffer, file.originalname, payload);
      const id = result.declaration_id || result.id || declarationId || Date.now().toString();
      results.push({
        fieldname: file.fieldname,
        originalname: file.originalname,
        declaration_id: id,
        declarationId: id,
        id,
        resultId: id,
        result_id: id,
        status: result.status || 'open',
        case: result.case,
        raw: result.raw
      });
    }

    const firstId = results[0]?.declaration_id || declarationId || Date.now().toString();
    return res.json({
      success: true,
      fileId: Date.now().toString(),
      tradeType: 'import',
      origin: payload.origin,
      destination: payload.destination,
      declaration_id: firstId,
      declarationId: firstId,
      id: firstId,
      resultId: firstId,
      result_id: firstId,
      files: results,
      results,
      payload,
      message: 'Import processed successfully'
    });
  } catch (error) {
    console.error('[DIGICUST Import] Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Import failed', error: error.message });
  }
});

// ------------------------------------------------------------------
// POST /api/digicust/export
// ------------------------------------------------------------------
router.post('/export', upload.array('files', 10), async (req, res) => {
  try {
    const files = req.files || [];
    const { origin, destination, declaredValue, goods, currency, declarationId } = req.body;
    const payload = buildDigicustPayload({
      tradeType: 'export',
      origin: origin || 'Kenya',
      destination,
      declaredValue,
      goods,
      currency,
      declarationId
    });

    const results = [];
    for (const file of files) {
      const result = await processWithDigicust(file.buffer, file.originalname, payload);
      const id = result.declaration_id || result.id || declarationId || Date.now().toString();
      results.push({
        fieldname: file.fieldname,
        originalname: file.originalname,
        declaration_id: id,
        declarationId: id,
        id,
        resultId: id,
        result_id: id,
        status: result.status || 'open',
        case: result.case,
        raw: result.raw
      });
    }

    const firstId = results[0]?.declaration_id || declarationId || Date.now().toString();
    return res.json({
      success: true,
      fileId: Date.now().toString(),
      tradeType: 'export',
      origin: payload.origin,
      destination: payload.destination,
      declaration_id: firstId,
      declarationId: firstId,
      id: firstId,
      resultId: firstId,
      result_id: firstId,
      files: results,
      results,
      payload,
      message: 'Export processed successfully'
    });
  } catch (error) {
    console.error('[DIGICUST Export] Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Export failed', error: error.message });
  }
});

// ------------------------------------------------------------------
// POST /api/digicust/upload - generic upload
// ------------------------------------------------------------------
router.post('/upload', upload.array('files', 10), async (req, res) => {
  try {
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded' });
    }
    const { tradeType, origin, destination, declarationId } = req.body;
    const results = [];
    for (const file of files) {
      const result = await processWithDigicust(file.buffer, file.originalname);
      const id = result.declaration_id || result.id || declarationId || Date.now().toString();
      results.push({
        fieldname: file.fieldname,
        originalname: file.originalname,
        declaration_id: id,
        declarationId: id,
        id,
        resultId: id,
        result_id: id,
        status: result.status || 'open',
        case: result.case,
        raw: result.raw
      });
    }
    const firstId = results[0]?.declaration_id || Date.now().toString();
    return res.json({
      success: true,
      fileId: Date.now().toString(),
      tradeType,
      origin,
      destination,
      declaration_id: firstId,
      declarationId: firstId,
      id: firstId,
      resultId: firstId,
      result_id: firstId,
      files: results,
      results,
      message: 'Files processed successfully'
    });
  } catch (error) {
    console.error('[DIGICUST Upload] Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Upload failed', error: error.message });
  }
});

// ------------------------------------------------------------------
// GET /api/digicust/result/:resultId
// ------------------------------------------------------------------
router.get('/result/:resultId', async (req, res) => {
  try {
    const { resultId } = req.params;
    return res.json({
      success: true,
      id: resultId,
      resultId,
      declaration_id: resultId,
      declarationId: resultId,
      status: 'open',
      message: 'Result lookup - check Digicust dashboard for full case details'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// ------------------------------------------------------------------
// GET /api/digicust/status/:id
// ------------------------------------------------------------------
router.get('/status/:id', async (req, res) => {
  try {
    const { id } = req.params;
    return res.json({
      success: true,
      id,
      resultId: id,
      declaration_id: id,
      declarationId: id,
      status: 'open'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// ------------------------------------------------------------------
// POST /api/digicust/webhook - Digicust callbacks
// ------------------------------------------------------------------
router.post('/webhook', async (req, res) => {
  try {
    console.log('[DIGICUST Webhook]', JSON.stringify(req.body).slice(0, 1000));
    return res.json({ success: true, received: true });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;

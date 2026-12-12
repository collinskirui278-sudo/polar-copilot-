const axios = require('axios');
const FormData = require('form-data');

const STRATEGIES = {
  'kenya-import': '6b1892cca5892e940777fff3',
  'kenya-export': 'strategy-kenya-export-6b1890-6b1892ea',
  'uganda-import': 'strategy-uganda-import-6b1890-6b189301',
  'uganda-export': 'strategy-uganda-export-6b1890-6b189313',
  'tanzania-import': 'strategy-tanzania-import-6b1890-6b189324',
  'tanzania-export': 'strategy-tanzania-export-6b1890-6b189335',
  'rwanda-import': 'strategy-rwanda-import-6b1890-6b189345',
  'rwanda-export': 'strategy-rwanda-export-6b1890-6b189355',
  'burundi-import': 'strategy-burundi-import-6b1890-6b189365',
  'burundi-export': 'strategy-burundi-export-6b1890-6b189376',
  'dr-congo-import': 'strategy-dr-congo-import-6b1890-6b189386',
  'dr-congo-export': 'strategy-dr-congo-export-6b1890-6b189397',
  'somalia-import': 'strategy-somalia-import-6b1890-6b1893a7',
  'somalia-export': 'strategy-somalia-export-6b1890-6b1893b8',
  'south-sudan-import': 'strategy-south-sudan-import-6b1890-6b1893c8',
  'south-sudan-export': 'strategy-south-sudan-export-6b1890-6b1893dc',
};

async function processWithDigicust(fileBuffer, fileName, country, direction) {
  let safeCountry = (country || 'kenya').toString().toLowerCase().trim();
let safeDirection = (direction || 'import').toString().toLowerCase().trim();
// Lovable bug: it sometimes sends "import" as country
if (safeCountry === 'import' || safeCountry === 'export') {
  safeDirection = safeCountry;
  safeCountry = 'kenya';
}
  const key = `${safeCountry}-${safeDirection}`;
  const strategyId = STRATEGIES[key];
  if (!strategyId) throw new Error('Unknown strategy: ' + key);

  
  const form = new FormData();
  form.append('files', fileBuffer, fileName);
  form.append('strategyId', strategyId);
  form.append('caseData', JSON.stringify({ reference: fileName }));

  console.log('[DIGICUST] Sending to:', process.env.DIGICUST_API_URL);
  console.log('[DIGICUST] StrategyId:', strategyId, 'File:', fileName, 'Size:', fileBuffer.length);

  try {
    const response = await axios.post(
      process.env.DIGICUST_API_URL,
      form,
      {
        headers: {
          Authorization: `Bearer ${process.env.DIGICUST_API_KEY}`,
          ...form.getHeaders()
        },
        timeout: 30000
      }
    );
    console.log('[DIGICUST] Got response status:', response.status);
    console.log('[DIGICUST] Case keys:', Object.keys(response.data?.case || {}));
console.log('[DIGICUST] Full case:', JSON.stringify(response.data?.case || {}));
    return {
  success: true,
  declaration_id: response.data?.case?.id || response.data?.case?.caseId || response.data?.case?.reference || fileName,
  status: response.data?.case?.status || 'open',
  case: response.data?.case || response.data,
  raw: response.data
};
  } catch (err) {
    console.log('DIGICUST ERROR MESSAGE:', err.message);
    console.log('DIGICUST ERROR CODE:', err.code);
    console.log('DIGICUST 400 REASON:', JSON.stringify(err.response?.data));
    throw err;
  }
}
module.exports = { sendToDigicust: processWithDigicust, processWithDigicust };

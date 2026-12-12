const axios = require('axios');
const FormData = require('form-data');

const STRATEGIES = {
  'kenya-import': '6b1892cca5892e940777fff3',
  'kenya-export': '6b1892eaa5892e940777fff8',
  'uganda-import': '6b189301a5892e940777fffc',
  'uganda-export': '6b189313a5892e9407780000',
  'tanzania-import': '6b189324a5892e9407780004',
  'tanzania-export': '6b189335a5892e9407780008',
  'rwanda-import': '6b189345a5892e940778000c',
  'rwanda-export': '6b189355a5892e9407780010',
  'burundi-import': '6b189365a5892e9407780014',
  'burundi-export': '6b189376a5892e9407780018',
  'dr-congo-import': '6b189386a5892e940778001c',
  'dr-congo-export': '6b189397a5892e9407780020',
  'somalia-import': '6b1893a7a5892e9407780024',
  'somalia-export': '6b1893b8a5892e9407780028',
  'south-sudan-import': '6b1893c8a5892e940778002c',
  'south-sudan-export': '6b1893dca5892e9407780030',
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

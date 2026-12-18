// src/routes/pesapal.js - Pesapal API v3 Routes
const express = require('express');
const axios = require('axios');
const router = express.Router();

const PESAPAL_BASE = process.env.PESAPAL_BASE || "https://cybqa.pesapal.com/pesapalv3";

async function getToken() {
  const res = await axios.post(`${PESAPAL_BASE}/api/Auth/RequestToken`, {
    consumer_key: process.env.PESAPAL_CONSUMER_KEY,
    consumer_secret: process.env.PESAPAL_CONSUMER_SECRET,
  }, { headers: { Accept: "application/json", "Content-Type": "application/json" } });
  return res.data.token;
}

// POST /api/pesapal/topup - Frontend calls this
router.post('/topup', async (req, res) => {
  try {
    const { amount, currency = "KES", email, phone, first_name, last_name, user_id } = req.body;
    const token = await getToken();
    const orderId = `POLAR-${Date.now()}`;

    const orderRes = await axios.post(`${PESAPAL_BASE}/api/Transactions/SubmitOrderRequest`, {
      id: orderId,
      currency,
      amount: Number(amount),
      description: "Polar Copilot Wallet Top Up",
      callback_url: `${process.env.FRONTEND_URL}/payment-callback`,
      notification_id: process.env.PESAPAL_IPN_ID,
      billing_address: { email_address: email, phone_number: phone, first_name, last_name }
    }, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "Content-Type": "application/json" } });

    // TODO: Save to DB here - order_tracking_id = orderRes.data.order_tracking_id
    console.log("PESAPAL ORDER:", orderId, orderRes.data.order_tracking_id);

    res.json(orderRes.data);
  } catch (e) {
    console.log(e.response?.data || e.message);
    res.status(500).json({ error: "Topup failed" });
  }
});

// POST /api/pesapal/ipn - Pesapal calls this automatically
router.post('/ipn', async (req, res) => {
  try {
    const trackingId = req.body.OrderTrackingId;
    const token = await getToken();
    const statusRes = await axios.get(`${PESAPAL_BASE}/api/Transactions/GetTransactionStatus?orderTrackingId=${trackingId}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }
    });
    console.log("PESAPAL IPN:", trackingId, statusRes.data.payment_status_description);
    // TODO: If Completed, credit wallet in DB here
    res.json({ ok: true });
  } catch (e) { console.log(e.message); res.json({ ok: true }); }
});

router.get('/register-ipn', async (req, res) => {
  try {
    const token = await getToken();
    const r = await axios.post(`${PESAPAL_BASE}/api/URLSetup/RegisterIPN`, {
      url: "https://polar-copilot-production.up.railway.app/api/pesapal/ipn",
      ipn_notification_type: "GET"
    }, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "Content-Type": "application/json" } });
    res.json(r.data);
  } catch (e) { res.status(500).json(e.response?.data || e.message); }
})
  router.get('/test-token', async (req, res) => {
  try {
    const r = await axios.post(`${PESAPAL_BASE}/api/Auth/RequestToken`, {
          consumer_key: process.env.PESAPAL_CONSUMER_KEY,
      consumer_secret: process.env.PESAPAL_CONSUMER_SECRET  
    }, { headers: { Accept: "application/json", "Content-Type": "application/json" } });
    res.json({ raw: r.data });
  } catch (e) { res.status(500).json({ raw_error: e.response?.data || e.message }); }
});
module.exports = router;

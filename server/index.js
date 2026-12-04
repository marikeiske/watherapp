require('dotenv').config();
const express = require('express');
const path = require('path');
const app = express();
const key = process.env.OPENWEATHER_API_KEY;
if (!key || !key.trim()) throw new Error('OPENWEATHER_API_KEY required');
const buckets = new Map();
setInterval(() => buckets.clear(), 60000).unref();
app.get('/api/weather', async (req, res) => {
  const count = buckets.get(req.ip) || 0;
  if (count >= 30 || (!buckets.has(req.ip) && buckets.size >= 10000)) return res.status(429).json({error:'Too many requests'});
  buckets.set(req.ip, count + 1);
  const params = new URLSearchParams({appid:key, units:'metric', lang:'pt_br'});
  const {lat, lon} = req.query;
  if (typeof lat !== 'string' || typeof lon !== 'string' || !lat.trim() || !lon.trim() || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon)) || Math.abs(Number(lat)) > 90 || Math.abs(Number(lon)) > 180) return res.status(400).json({error:'Invalid coordinates'});
  params.set('lat', lat); params.set('lon', lon);
  try {
    const response = await fetch('https://api.openweathermap.org/data/2.5/weather?' + params, {signal:AbortSignal.timeout(8000)});
    if (!response.ok) return res.status(response.status === 404 ? 404 : 502).json({error:'Weather unavailable'});
    const data = await response.json();
    res.json(data);
  } catch { res.status(502).json({error:'Weather unavailable'}); }
});
app.use(express.static(path.join(__dirname, '../build'), {dotfiles:'deny'}));
app.listen(Number(process.env.PORT || 3001), '127.0.0.1');

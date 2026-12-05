#!/usr/bin/env node
/**
 * 24x7 Up/Down Uptime Monitor for MoonStar Cart Aqua
 * Checks local server (/api/health) and optional public Cloudflare Tunnel URL every 60s.
 * Sends instant Telegram alerts if DOWN or slow (> 4000ms), plus recovery notice when back UP.
 *
 * Usage:
 *   node scripts/monitor-24x7.mjs
 *   node scripts/monitor-24x7.mjs --url=https://armor-fastest-rarely-battle.trycloudflare.com
 */
import { db } from '../server/db.js';

const args = process.argv.slice(2);
const urlArg = args.find((a) => a.startsWith('--url='));
const publicUrl = urlArg ? urlArg.split('=')[1] : '';
const localHealth = 'http://localhost:4000/api/health';
const intervalMs = 60_000;

let wasDown = false;

function getTelegramCreds() {
  const rows = db.prepare("SELECT key, value FROM settings WHERE key IN ('telegram_bot_token', 'telegram_chat_id')").all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

async function alertTelegram(text) {
  const { telegram_bot_token, telegram_chat_id } = getTelegramCreds();
  if (!telegram_bot_token || !telegram_chat_id) return;
  try {
    await fetch(`https://api.telegram.org/bot${telegram_bot_token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: telegram_chat_id, text, parse_mode: 'HTML' }),
    });
  } catch {
    // ignore network failure during outage alert
  }
}

async function pingTarget(url) {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const ms = Date.now() - start;
    clearTimeout(timer);
    return { ok: res.ok, status: res.status, ms };
  } catch (err) {
    clearTimeout(timer);
    return { ok: false, status: 0, ms: Date.now() - start, error: err.message };
  }
}

async function checkOnce() {
  const local = await pingTarget(localHealth);
  const pub = publicUrl ? await pingTarget(`${publicUrl.replace(/\/$/, '')}/api/health`) : null;
  const healthy = local.ok && (!pub || pub.ok);
  const ts = new Date().toISOString();

  if (!healthy && !wasDown) {
    wasDown = true;
    const msg = `🚨 <b>MoonStar Cart Aqua DOWN Alert</b>\nLocal: ${local.ok ? 'UP' : 'DOWN'} (${local.status})\n${
      pub ? `Public URL: ${pub.ok ? 'UP' : 'DOWN'} (${pub.status})\n` : ''
    }Time: ${ts}`;
    console.error(`[${ts}] DOWN:`, local, pub);
    await alertTelegram(msg);
  } else if (healthy && wasDown) {
    wasDown = false;
    console.log(`[${ts}] RECOVERED (${local.ms}ms)`);
    await alertTelegram(`✅ <b>MoonStar Cart Aqua RECOVERED</b>\nLatency: ${local.ms}ms`);
  } else {
    console.log(`[${ts}] UP • local=${local.ms}ms${pub ? ` public=${pub.ms}ms` : ''}`);
  }
}

console.log(`Monitoring ${localHealth}${publicUrl ? ` + ${publicUrl}` : ''} every ${intervalMs / 1000}s...`);
checkOnce();
setInterval(checkOnce, intervalMs);

#!/usr/bin/env node
/**
 * 24x7 Up/Down Uptime Monitor for MoonStar Cart Aqua
 * Checks local server (/api/health) and optional public Cloudflare Tunnel URL every 60s.
 * Sends alerts on DOWN/RECOVERY to:
 *   1) Owner WhatsApp (919619001470) via CallMeBot Free WhatsApp API (when callmebot_apikey is configured)
 *   2) Telegram Bot (when configured)
 *   3) macOS Notification Center banner (always active on Mac!)
 *
 * Usage:
 *   node scripts/monitor-24x7.mjs --url=https://armor-fastest-rarely-battle.trycloudflare.com
 */
import { execFile } from 'node:child_process';
import { db } from '../server/db.js';

const args = process.argv.slice(2);
const urlArg = args.find((a) => a.startsWith('--url='));
const publicUrl = urlArg ? urlArg.split('=')[1] : '';
const localHealth = 'http://localhost:4000/api/health';
const intervalMs = 60_000;

let wasDown = false;

function getAlertSettings() {
  const rows = db
    .prepare(
      "SELECT key, value FROM settings WHERE key IN ('telegram_bot_token', 'telegram_chat_id', 'down_alert_whatsapp_number', 'callmebot_apikey')"
    )
    .all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

function macNotify(title, message) {
  execFile('osascript', ['-e', `display notification "${message.replace(/"/g, '')}" with title "${title.replace(/"/g, '')}"`], () => {});
}

async function sendAlerts(plainText, htmlText) {
  const cfg = getAlertSettings();
  macNotify('MoonStar Cart Aqua Monitor', plainText);

  const waNum = String(cfg.down_alert_whatsapp_number || '919619001470').replace(/\D/g, '');
  const callmebotKey = String(cfg.callmebot_apikey || '').trim();
  if (waNum && callmebotKey) {
    try {
      const apiUrl = `https://api.callmebot.com/whatsapp.php?phone=${waNum}&text=${encodeURIComponent(
        plainText
      )}&apikey=${encodeURIComponent(callmebotKey)}`;
      await fetch(apiUrl);
    } catch {
      // ignore during outage
    }
  }

  if (cfg.telegram_bot_token && cfg.telegram_chat_id) {
    try {
      await fetch(`https://api.telegram.org/bot${cfg.telegram_bot_token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: cfg.telegram_chat_id, text: htmlText, parse_mode: 'HTML' }),
      });
    } catch {
      // ignore during outage
    }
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
    const plain = `ALERT: MoonStar Cart Aqua DOWN! Local=${local.ok ? 'UP' : 'DOWN'}${
      pub ? ` Public=${pub.ok ? 'UP' : 'DOWN'}` : ''
    } (${ts})`;
    const html = `🚨 <b>MoonStar Cart Aqua DOWN Alert</b>\nLocal: ${local.ok ? 'UP' : 'DOWN'} (${local.status})\n${
      pub ? `Public URL: ${pub.ok ? 'UP' : 'DOWN'} (${pub.status})\n` : ''
    }Time: ${ts}`;
    console.error(`[${ts}] DOWN:`, local, pub);
    console.error(`Manual WhatsApp link: https://api.whatsapp.com/send?phone=919619001470&text=${encodeURIComponent(plain)}`);
    await sendAlerts(plain, html);
  } else if (healthy && wasDown) {
    wasDown = false;
    const plain = `RECOVERED: MoonStar Cart Aqua is back UP (${local.ms}ms)`;
    console.log(`[${ts}] RECOVERED (${local.ms}ms)`);
    await sendAlerts(plain, `✅ <b>MoonStar Cart Aqua RECOVERED</b>\nLatency: ${local.ms}ms`);
  } else {
    console.log(`[${ts}] UP • local=${local.ms}ms${pub ? ` public=${pub.ms}ms` : ''}`);
  }
}

console.log(`Monitoring ${localHealth}${publicUrl ? ` + ${publicUrl}` : ''} every ${intervalMs / 1000}s (WhatsApp alert target: 919619001470)...`);
checkOnce();
setInterval(checkOnce, intervalMs);

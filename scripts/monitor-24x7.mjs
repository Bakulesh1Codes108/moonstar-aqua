#!/usr/bin/env node
/**
 * 24x7 Up/Down Uptime Monitor + 2-Way Telegram Command Listener for MoonStar Cart Aqua
 * Checks local server (/api/health) and optional public Cloudflare Tunnel URL every 60s.
 * Supports Telegram Bot commands from owner chat:
 *   /start | /activate -> Link & activate Telegram chat ID automatically
 *   /status            -> Live uptime, memory & pause status
 *   /testdown          -> Trigger a simulated false-alarm DOWN message immediately
 *   /downonly          -> Mute order/OTP pings so Telegram ONLY sends DOWN/UP alerts
 *   /allalerts         -> Re-enable all order & alert pings on Telegram
 *   /pause | /resume   -> Toggle "Orders Are Paused" store notice from Telegram
 *
 * Usage:
 *   node scripts/monitor-24x7.mjs --url=https://armor-fastest-rarely-battle.trycloudflare.com
 *   node scripts/monitor-24x7.mjs --test-down
 */
import { execFile } from 'node:child_process';
import { db } from '../server/db.js';

const args = process.argv.slice(2);
const urlArg = args.find((a) => a.startsWith('--url='));
const testDownMode = args.includes('--test-down');
const publicUrl = urlArg ? urlArg.split('=')[1] : '';
const localHealth = 'http://localhost:4000/api/health';
const intervalMs = 60_000;

let wasDown = false;
let lastUpdateOffset = 0;

function getSettingsMap() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(
    key,
    String(value)
  );
}

function macNotify(title, message) {
  execFile('osascript', ['-e', `display notification "${message.replace(/"/g, '')}" with title "${title.replace(/"/g, '')}"`], () => {});
}

async function sendAlerts(plainText, htmlText, overrideChatId = null) {
  const cfg = getSettingsMap();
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
      // ignore
    }
  }

  const targetChat = overrideChatId || cfg.telegram_chat_id;
  if (cfg.telegram_bot_token && targetChat) {
    try {
      await fetch(`https://api.telegram.org/bot${cfg.telegram_bot_token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: targetChat, text: htmlText, parse_mode: 'HTML' }),
      });
    } catch {
      // ignore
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

async function triggerSimulatedDown(targetChatId = null) {
  const ts = new Date().toISOString();
  const plain = `[FALSE ALARM TEST] MoonStar Cart Aqua appears DOWN! Local=502 | Public=TIMEOUT (${ts}). Reply /status to recheck.`;
  const html = `🚨 <b>[FALSE ALARM TEST] MoonStar Cart Aqua DOWN Alert</b>\nLocal: SIMULATED TIMEOUT\nPublic URL: SIMULATED 502\nTime: ${ts}\n\nCommands: /status • /downonly • /allalerts • /pause • /resume`;
  await sendAlerts(plain, html, targetChatId);
  return { plain, html };
}

async function pollTelegramCommands() {
  const cfg = getSettingsMap();
  const token = String(cfg.telegram_bot_token || '').trim();
  if (!token) return;

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/getUpdates?limit=15&offset=${lastUpdateOffset}`
    );
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.result)) return;

    for (const upd of data.result) {
      lastUpdateOffset = Math.max(lastUpdateOffset, Number(upd.update_id) + 1);
      const msg = upd.message || upd.edited_message;
      if (!msg?.text || !msg?.chat?.id) continue;

      const chatId = String(msg.chat.id);
      const rawText = msg.text.trim();
      const text = rawText.toLowerCase();

      if (text.startsWith('/start auth_') || text.startsWith('auth_')) {
        const authToken = rawText.replace(/^\/start\s+/i, '').replace(/^auth_/i, '').trim();
        const tgUsername = msg.from?.username ? `@${msg.from.username}` : '';
        const tgName = [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ') || tgUsername || `Telegram-${chatId}`;
        db.prepare(`
          UPDATE telegram_auth_sessions
          SET status = 'VERIFIED', telegram_id = ?, telegram_username = ?, name = COALESCE(NULLIF(name, ''), ?)
          WHERE token = ? AND expires_at > ?
        `).run(chatId, tgUsername, tgName, authToken, Date.now());
        await sendAlerts(
          'MoonStar Cart Aqua Telegram login verified!',
          `✅ <b>Verified for MoonStar Cart Aqua!</b>\nHi <b>${tgName}</b>, return to the store page and click <b>Check Verification / Continue</b>.`,
          chatId
        );
      } else if (text.startsWith('/start') || text.startsWith('/activate')) {
        if (!cfg.telegram_chat_id || String(cfg.telegram_chat_id) === chatId) {
          setSetting('telegram_chat_id', chatId);
          await sendAlerts(
            'Telegram Bot linked to MoonStar Cart Aqua!',
            `✅ <b>MoonStar Cart Aqua Activated!</b>\nYour Chat ID (<code>${chatId}</code>) is connected.\n\nSend:\n• <code>/downonly</code> — ONLY UP/DOWN alerts\n• <code>/testdown</code> — Send false-alarm DOWN test\n• <code>/status</code> — Live site health\n• <code>/pause</code> / <code>/resume</code> — Toggle orders`,
            chatId
          );
        } else {
          await sendAlerts(
            'Welcome to MoonStar Cart Aqua!',
            '🪷 <b>MoonStar Cart Aqua Bot</b>\nUse the <b>Verify with Telegram</b> button on the website to verify your customer account.',
            chatId
          );
        }
      } else if (cfg.telegram_chat_id && chatId !== String(cfg.telegram_chat_id)) {
        continue;
      } else if (text.startsWith('/testdown')) {
        await triggerSimulatedDown(chatId);
      } else if (text.startsWith('/downonly')) {
        setSetting('telegram_down_only', 'true');
        await sendAlerts(
          'Telegram switched to DOWN/UP ALERTS ONLY.',
          '🚨 <b>DOWN / UP Alerts ONLY Enabled</b>\nOrder &amp; OTP notifications are muted on Telegram; you will ONLY see critical DOWN/UP alerts here.',
          chatId
        );
      } else if (text.startsWith('/allalerts')) {
        setSetting('telegram_down_only', 'false');
        await sendAlerts(
          'All Telegram alerts re-enabled.',
          '📦 <b>All Store Alerts Re-Enabled</b>\nOrders, OTPs, and UP/DOWN alerts will all notify here.',
          chatId
        );
      } else if (text.startsWith('/pause')) {
        setSetting('store_paused', 'true');
        await sendAlerts('Store orders PAUSED via Telegram.', '⏸️ <b>Store Orders PAUSED</b> via Telegram command.', chatId);
      } else if (text.startsWith('/resume') || text.startsWith('/active')) {
        setSetting('store_paused', 'false');
        await sendAlerts('Store orders RESUMED via Telegram.', '▶️ <b>Store Orders RESUMED</b> live via Telegram command.', chatId);
      } else if (text.startsWith('/status')) {
        const local = await pingTarget(localHealth);
        const pub = publicUrl ? await pingTarget(`${publicUrl.replace(/\/$/, '')}/api/health`) : null;
        const freshCfg = getSettingsMap();
        await sendAlerts(
          `Status: Local=${local.ok ? 'UP' : 'DOWN'} Public=${pub ? (pub.ok ? 'UP' : 'DOWN') : 'N/A'}`,
          `🪷 <b>MoonStar Cart Aqua Health</b>\nLocal: ${local.ok ? `✅ UP (${local.ms}ms)` : '🚨 DOWN'}\n${
            pub ? `Public URL: ${pub.ok ? `✅ UP (${pub.ms}ms)` : '🚨 DOWN'}\n` : ''
          }Orders: ${freshCfg.store_paused === 'true' ? '⏸️ Paused' : '🟢 Live'}\nTelegram Mode: ${
            freshCfg.telegram_down_only === 'true' ? '🚨 Down/Up Only' : '📦 All Alerts'
          }`,
          chatId
        );
      }
    }
  } catch {
    // retry next poll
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

if (testDownMode) {
  triggerSimulatedDown().then((res) => {
    console.log('Simulated DOWN alert dispatched:\n', res.plain);
    process.exit(0);
  });
} else {
  console.log(
    `Monitoring ${localHealth}${publicUrl ? ` + ${publicUrl}` : ''} every ${intervalMs / 1000}s + Telegram commands every 6s...`
  );
  checkOnce();
  setInterval(checkOnce, intervalMs);
  setInterval(pollTelegramCommands, 6000);
}

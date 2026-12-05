// Cloud Functions for Blossom.
// A database trigger: each new feedback or issue report is posted to a staff Discord channel.
//
// Setup (once):
//   npm install -g firebase-tools
//   firebase login
//   firebase init functions   (choose the store-3d8a7 project)
//   firebase functions:secrets:set DISCORD_WEBHOOK   (paste your Discord webhook URL)
//   firebase deploy --only functions,database
//
// Note: Cloud Functions require the Blaze (pay-as-you-go) plan, which has a free tier.

const { onValueCreated } = require('firebase-functions/v2/database');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');

admin.initializeApp();

const DISCORD_WEBHOOK = defineSecret('DISCORD_WEBHOOK');

async function postToDiscord(webhookUrl, content) {
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: content.slice(0, 1900) })
  });
  if (!res.ok) throw new Error('Discord webhook failed: ' + res.status);
}

function when(time) {
  return time ? new Date(time).toLocaleString('en-US', { timeZone: 'Asia/Manila' }) : 'unknown time';
}

exports.onFeedbackCreated = onValueCreated(
  { ref: '/feedback/{id}', secrets: [DISCORD_WEBHOOK] },
  async (event) => {
    const d = event.data.val() || {};
    const label = d.kind === 'issue' ? 'ISSUE' : 'FEEDBACK';
    const photoNote = d.photo ? '\n(Screenshot attached in the app database.)' : '';
    await postToDiscord(
      DISCORD_WEBHOOK.value(),
      `**[${label}] ${d.title || 'Untitled'}** (${when(d.time)})\n${d.text || ''}${photoNote}`
    );
  }
);

// plugins/viewonce.js - ESM Version
import { fileURLToPath } from 'url';
import { cmd } from '../command.js';
import config from '../config.js';
import { generateWAMessageFromContent } from 'baileys';
import { loadViewOnce } from '../lib/index.js';

const __filename = fileURLToPath(import.meta.url);

const positiveKeywords = ["❤️", "nice", "oh", "good", "cute", "🌝", "🥵", "💋", "👍", "🌚", "😘", "❤", "😍", "🔥", "👀", "ok", "🙂", "nice", "wow", "😩", "super"];

// ==================== HELPERS ====================
function unwrapViewOnce(message) {
    let cur = message, viewOnce = false;
    for (let i = 0; i < 8 && cur; i++) {
        const vo = cur.viewOnceMessage || cur.viewOnceMessageV2 || cur.viewOnceMessageV2Extension;
        if (vo?.message) { viewOnce = true; cur = vo.message; continue; }
        const wrap = cur.ephemeralMessage || cur.documentWithCaptionMessage;
        if (wrap?.message) { cur = wrap.message; continue; }
        break;
    }
    const type = cur?.imageMessage ? 'imageMessage'
               : cur?.videoMessage ? 'videoMessage'
               : cur?.audioMessage ? 'audioMessage'
               : null;
    const media = type ? cur[type] : null;
    if (media && media.viewOnce === true) viewOnce = true;
    return { cur, type, media, viewOnce };
}

async function resolveMedia(client, m) {
    let { type, media } = unwrapViewOnce(m.quoted?.message || m.quoted || {});
    const isStub = !media || (!media.mediaKey && !media.directPath && !media.url);
    if (!isStub) return { type, media };

    const stanzaId = m.quoted?.id
        || m.message?.extendedTextMessage?.contextInfo?.stanzaId
        || m.quoted?.key?.id;
    if (!stanzaId) return { type: null, media: null };

    const stored = await loadViewOnce(stanzaId).catch(() => null);
    const payload = stored?.message?.message || stored?.message;
    if (!payload) return { type: null, media: null };

    const u = unwrapViewOnce(payload);
    return { type: u.type, media: u.media };
}

async function relayReveal(client, message, dest, type, media, senderJid, isKeyword = false) {
    const replayNode = { ...media };
    delete replayNode.viewOnce;

    const BOT_NAME = config.BOT_NAME || "SIGMA-MD";
    const footer = `> *Powered by ${BOT_NAME}*`;

    if ((type === 'imageMessage' || type === 'videoMessage') && !isKeyword) {
        replayNode.caption = footer;
    }

    const content = { [type]: replayNode };
    const waMsg = await generateWAMessageFromContent(
        dest,
        content,
        { userJid: client.user.id, quoted: message }
    );
    
    await client.relayMessage(dest, waMsg.message, { messageId: waMsg.key.id });

    if (isKeyword) {
        const fakeMek = {
            key: {
                remoteJid: dest,
                fromMe: true,
                id: waMsg.key.id,
            },
            message: waMsg.message,
        };

        const textMsg = await generateWAMessageFromContent(
            dest,
            { extendedTextMessage: { text: footer } },
            { userJid: client.user.id, quoted: fakeMek }
        );

        await client.relayMessage(dest, textMsg.message, { messageId: textMsg.key.id });
    }
}

// ==================== KEYWORD BODY LISTENER ====================
cmd({ 'on': "body" }, async (client, message, m, { from, body, isCreator }) => {
    try {
        if (!isCreator) return;
        const text = (body || '').trim().toLowerCase();
        if (!positiveKeywords.includes(text)) return;
        if (!m.quoted?.viewOnce) return;

        const dest = client.user?.id ? client.user.id.split(':')[0] + '@s.whatsapp.net' : null;
        if (!dest) return;

        const { type, media } = await resolveMedia(client, m);
        if (!type || !media) return;

        const senderJid = m.quoted?.sender || m.quoted?.key?.participant || m.quoted?.key?.remoteJid;
        await relayReveal(client, message, dest, type, media, senderJid, true);
    } catch (error) {}
});

// ==================== .vv (Same Chat) ====================
cmd({
    pattern: "vv",
    alias: ["viewonce", 'retrive'],
    react: '🐳',
    desc: "Owner Only - retrieve quoted message back to user",
    category: "owner",
    filename: __filename
}, async (client, message, m, { from, isCreator, reply }) => {
    try {
        if (!isCreator) return;
        if (!m.quoted) return reply("*🍁 Please reply to a view once message!*");

        const { type, media } = await resolveMedia(client, m);
        if (!type || !media) return reply("*❌ Only image, video, and audio view once messages are supported!*");

        const senderJid = m.quoted?.sender || m.quoted?.key?.participant || m.quoted?.key?.remoteJid;
        await relayReveal(client, message, from, type, media, senderJid, false);
    } catch (error) {}
});

// ==================== .vv2 (Bot Inbox) ====================
cmd({
    pattern: "vv2",
    desc: "Owner Only - retrieve quoted message to bot's inbox",
    category: "owner",
    filename: __filename
}, async (client, message, m, { from, isCreator, reply }) => {
    try {
        if (!isCreator) return;
        if (!m.quoted) return reply("*🍁 Please reply to a view once message!*");

        const dest = client.user?.id ? client.user.id.split(':')[0] + '@s.whatsapp.net' : null;
        if (!dest) return;

        const { type, media } = await resolveMedia(client, m);
        if (!type || !media) return reply("*❌ Only image, video, and audio view once messages are supported!*");

        const senderJid = m.quoted?.sender || m.quoted?.key?.participant || m.quoted?.key?.remoteJid;
        await relayReveal(client, message, dest, type, media, senderJid, false);
    } catch (error) {}
});

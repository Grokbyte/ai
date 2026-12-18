// plugins/forward.js - ESM Version
import { fileURLToPath } from 'url';
import { cmd } from '../command.js';
import { generateWAMessageFromContent } from 'baileys';
import { getChannelJid } from '../lib/functions.js';

const __filename = fileURLToPath(import.meta.url);

async function resolveGroupInvite(client, link) {
    try {
        const code = link.match(/chat\.whatsapp\.com\/([\w-]+)/i)?.[1];
        if (!code) return null;
        const info = await client.groupGetInviteInfo(code);
        return info?.id || null;
    } catch {
        return null;
    }
}

async function resolveAnyJid(client, input) {
    if (!input) return null;
    const trimmed = input.trim();

    if (/whatsapp\.com\/channel\//i.test(trimmed)) {
        const m = trimmed.match(/whatsapp\.com\/channel\/([\w-]+)/i);
        if (!m) return null;
        return await getChannelJid(client, m[1]);
    }

    if (/chat\.whatsapp\.com\//i.test(trimmed)) {
        return await resolveGroupInvite(client, trimmed);
    }

    if (trimmed.includes('@')) {
        const numbers = trimmed.match(/\d+/g);
        if (!numbers || numbers.length === 0) return null;
        if (trimmed.endsWith('@g.us')) return `${numbers.join('')}@g.us`;
        if (trimmed.endsWith('@s.whatsapp.net')) return `${numbers.join('')}@s.whatsapp.net`;
        if (trimmed.endsWith('@newsletter')) return `${numbers.join('')}@newsletter`;
        return null;
    }

    if (/^\d+$/.test(trimmed)) {
        return `${trimmed}@s.whatsapp.net`;
    }

    return null;
}

cmd({
    pattern: "forward",
    alias: ["frd", "fwd"],
    desc: "Forward messages to groups/channels/users",
    category: "owner",
    filename: __filename
}, async (client, message, match, { isCreator, reply, from }) => {
    try {
        if (!isCreator) return await reply("*📛 Owner Only Command*");
        if (!message.quoted) return await reply("*🍁 Please reply to a message to forward*");

        let jidInput = "";
        if (typeof match === "string") {
            jidInput = match.trim();
        } else if (Array.isArray(match)) {
            jidInput = match.join(" ").trim();
        } else if (match && typeof match === "object") {
            jidInput = match.text || "";
        }

        if (!jidInput) {
            return await reply(
                "*🍁 Usage:* `.forward jid1,jid2,...`\n" +
                "*Examples:*\n" +
                "• `.forward 120363411055156472@g.us`\n" +
                "• `.forward 923427582273` (auto → @s.whatsapp.net)\n" +
                "• `.forward https://whatsapp.com/channel/xxxxxxxxx`\n" +
                "• `.forward https://chat.whatsapp.com/xxxxxxxxx`\n" +
                "Reply to a message first!"
            );
        }

        const rawInputs = jidInput.split(',').map(j => j.trim()).filter(j => j);

        const resolvedJids = [];
        for (const input of rawInputs) {
            const jid = await resolveAnyJid(client, input);
            if (jid) resolvedJids.push(jid);
        }

        if (resolvedJids.length === 0) {
            return await reply("❌ No valid JIDs found");
        }

        const uniqueJids = [...new Set(resolvedJids)].slice(0, 50);

        const quotedContent = message.msg?.contextInfo?.quotedMessage;
        if (!quotedContent) {
            return await reply("❌ Could not extract quoted message content");
        }

        const messageContent = { ...quotedContent };

        let successCount = 0;
        const failedJids = [];

        for (const [index, jid] of uniqueJids.entries()) {
            try {
                const forwardData = generateWAMessageFromContent(
                    jid,
                    messageContent,
                    { userJid: client.user.id }
                );

                await client.relayMessage(jid, forwardData.message, {
                    messageId: forwardData.key.id
                });

                successCount++;

                if (index < uniqueJids.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }

            } catch (error) {
                failedJids.push({
                    jid: jid.includes('@g.us') ? jid.replace('@g.us', '') :
                         jid.includes('@s.whatsapp.net') ? jid.replace('@s.whatsapp.net', '') :
                         jid.replace('@newsletter', ''),
                    error: error.message.substring(0, 30)
                });
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
        }

        let report = `✅ *Forward Complete*\n\n` +
                     `📤 Success: ${successCount}/${uniqueJids.length}\n`;

        const contentType = Object.keys(quotedContent)[0] || 'unknown';
        report += `📦 Content Type: ${contentType.replace('Message', '')}\n`;

        const groupCount = uniqueJids.filter(jid => jid.endsWith('@g.us')).length;
        const personalCount = uniqueJids.filter(jid => jid.endsWith('@s.whatsapp.net')).length;
        const newsletterCount = uniqueJids.filter(jid => jid.endsWith('@newsletter')).length;
        report += `👥 Groups: ${groupCount}\n`;
        report += `👤 Personal: ${personalCount}\n`;
        report += `📰 Newsletters: ${newsletterCount}\n`;

        if (failedJids.length > 0) {
            report += `\n❌ Failed (${failedJids.length}):\n`;
            failedJids.slice(0, 3).forEach(f => {
                report += `• ${f.jid}: ${f.error}\n`;
            });
            if (failedJids.length > 3) report += `... +${failedJids.length - 3} more`;
        }

        if (rawInputs.length > uniqueJids.length) {
            report += `\n⚠️ Removed ${rawInputs.length - uniqueJids.length} invalid/duplicate`;
        }

        await reply(report);

    } catch (error) {
        await reply(`💢 Error: ${error.message.substring(0, 100)}`);
    }
});

// plugins/group.js - ESM Version
import { fileURLToPath } from 'url';
import config from '../config.js';
import { cmd } from '../command.js';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);

// ==================== SEND MEDIA STATUS TO ALL GROUPS ====================
async function sendMediaStatusToAllGroups(conn, mediaBuffer, mimeType, caption, onProgress) {
    const groups = await conn.groupFetchAllParticipating();
    const groupIds = Object.keys(groups);
    const total = groupIds.length;
    
    if (!total) throw new Error("No groups found");
    
    let success = 0;
    let failed = 0;
    
    for (let i = 0; i < groupIds.length; i++) {
        try {
            let messageContent = {};
            
            if (mimeType.startsWith('image/')) {
                messageContent = { image: mediaBuffer, caption: caption || "", mimetype: mimeType };
            } else if (mimeType.startsWith('video/')) {
                messageContent = { video: mediaBuffer, caption: caption || "", mimetype: mimeType };
            } else if (mimeType.startsWith('audio/')) {
                messageContent = { audio: mediaBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true };
            } else {
                throw new Error('Unsupported media type');
            }
            
            // ⭐ NEW API — groupStatus: true
            await conn.sendMessage(groupIds[i], messageContent, { groupStatus: true });
            success++;
            
            if (onProgress && (i + 1) % 10 === 0) {
                onProgress(i + 1, total, success, failed);
            }
            
            await new Promise(resolve => setTimeout(resolve, 800));
            
        } catch (err) {
            failed++;
            console.error(`Failed to send to ${groupIds[i]}:`, err.message);
        }
    }
    
    return { total, success, failed };
}

// ==================== SEND TEXT STATUS TO ALL GROUPS ====================
async function sendTextStatusToAllGroups(conn, text, onProgress) {
    const groups = await conn.groupFetchAllParticipating();
    const groupIds = Object.keys(groups);
    const total = groupIds.length;
    
    if (!total) throw new Error("No groups found");
    
    let success = 0;
    let failed = 0;
    
    for (let i = 0; i < groupIds.length; i++) {
        try {
            // ⭐ NEW API — groupStatus: true
            await conn.sendMessage(groupIds[i], {
                text: text,
                backgroundColor: '#1d6ef5',
                font: 1
            }, { groupStatus: true });
            success++;
            
            if (onProgress && (i + 1) % 10 === 0) {
                onProgress(i + 1, total, success, failed);
            }
            
            await new Promise(resolve => setTimeout(resolve, 800));
            
        } catch (err) {
            failed++;
            console.error(`Failed to send to ${groupIds[i]}:`, err.message);
        }
    }
    
    return { total, success, failed };
}

// ==================== GROUPSTATUS COMMAND (single group) ====================
cmd({
    pattern: "gcstatus2",
    desc: "Post group status with media or text (mentions all members)",
    category: "group",
    react: "📢",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, isCreator, isGroup }) => {
    if (!isCreator) return reply("❌ This command is only for owners!");
    if (!isGroup) return reply("❌ This command can only be used in groups!");
    
    try {
        const quotedMsg = m.quoted;
        const mimeType = quotedMsg ? (quotedMsg.msg || quotedMsg).mimetype || '' : '';
        const caption = text?.trim() || "";
        
        if (!quotedMsg && !caption) {
            return reply(`⚠️ Reply to media or provide text!\n\nExamples:\n• .gcstatus Hello everyone\n• Reply to an image with: .gcstatus`);
        }
        
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        
        let messageContent = {};
        
        if (quotedMsg) {
            const mediaBuffer = await quotedMsg.download();
            if (!mediaBuffer) throw new Error("Failed to download media");
            
            if (mimeType.startsWith('image/')) {
                messageContent = { image: mediaBuffer, caption: caption || "", mimetype: mimeType };
            } else if (mimeType.startsWith('video/')) {
                messageContent = { video: mediaBuffer, caption: caption || "", mimetype: mimeType };
            } else if (mimeType.startsWith('audio/')) {
                const isPTT = quotedMsg.message?.audioMessage?.ptt || false;
                messageContent = { audio: mediaBuffer, mimetype: isPTT ? 'audio/ogg; codecs=opus' : 'audio/mp4', ptt: isPTT };
            } else {
                return reply("❌ Unsupported media type! Please reply to an image, video, or audio file.");
            }
        } else if (caption) {
            messageContent = { text: caption, backgroundColor: '#1d6ef5', font: 1 };
        }
        
        // ⭐ NEW API — groupStatus: true
        await conn.sendMessage(from, messageContent, { groupStatus: true, quoted: mek });
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });

    } catch (error) {
        console.error("Group Status Error:", error);
        reply(`❌ Error: ${error.message}`);
        await conn.sendMessage(from, { react: { text: "❌", key: mek.key } });
    }
});

// ==================== GROUPSTATUS COMMAND (all groups) ====================
cmd({
    pattern: "gcstatus",
    alias: ["statusgc", "swgc"],
    desc: "Text or Media → ALL groups (Text: pure status | Media: status)",
    category: "group",
    react: "📢",
    filename: __filename
}, async (conn, mek, m, { from, text, reply, isCreator }) => {
    if (!isCreator) return reply("❌ Only for owners!");
    
    try {
        const quotedMsg = m.quoted;
        const mimeType = quotedMsg ? (quotedMsg.msg || quotedMsg).mimetype || '' : '';
        const caption = text?.trim() || "";
        
        // ==================== CASE 1: MEDIA ====================
        if (quotedMsg && mimeType) {
            if (!mimeType.startsWith('image/') && !mimeType.startsWith('video/') && !mimeType.startsWith('audio/')) {
                return reply("❌ Unsupported! Reply to image, video, or audio.");
            }
            
            await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
            
            const mediaBuffer = await quotedMsg.download();
            if (!mediaBuffer) throw new Error("Failed to download media");
            
            const groups = await conn.groupFetchAllParticipating();
            const totalGroups = Object.keys(groups).length;
            
            if (!totalGroups) return reply("❌ You are not in any groups!");
            
            await reply(`🚀 Sending ${mimeType.split('/')[0].toUpperCase()} status to ${totalGroups} groups...`);
            
            let lastProgress = "";
            
            const result = await sendMediaStatusToAllGroups(conn, mediaBuffer, mimeType, caption, (current, total, success, failed) => {
                const progressMsg = `📊 ${current}/${total} | ✅ ${success} | ❌ ${failed}`;
                if (progressMsg !== lastProgress) {
                    reply(progressMsg).catch(() => {});
                    lastProgress = progressMsg;
                }
            });
            
            await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
            await reply(`🎉 Media Status Broadcast Complete!\n📊 Total: ${result.total}\n✅ Success: ${result.success}\n❌ Failed: ${result.failed}`);
            return;
        }
        
        // ==================== CASE 2: TEXT ONLY ====================
        const statusText = caption;
        
        if (!statusText) {
            return reply(`⚠️ Provide text or reply to media!\n\nExamples:\n• .gcstatus Hello everyone (text to ALL groups)\n• Reply to image/video with .gcstatus (media to ALL groups)`);
        }
        
        await conn.sendMessage(from, { react: { text: "⏳", key: mek.key } });
        
        const groups = await conn.groupFetchAllParticipating();
        const totalGroups = Object.keys(groups).length;
        
        if (!totalGroups) return reply("❌ You are not in any groups!");
        
        await reply(`🚀 Broadcasting "${statusText}" to ${totalGroups} groups...`);
        
        let lastProgress = "";
        
        const result = await sendTextStatusToAllGroups(conn, statusText, (current, total, success, failed) => {
            const progressMsg = `📊 ${current}/${total} | ✅ ${success} | ❌ ${failed}`;
            if (progressMsg !== lastProgress) {
                reply(progressMsg).catch(() => {});
                lastProgress = progressMsg;
            }
        });
        
        await conn.sendMessage(from, { react: { text: "✅", key: mek.key } });
        await reply(`🎉 Text Status Broadcast Complete!\n📊 Total: ${result.total}\n✅ Success: ${result.success}\n❌ Failed: ${result.failed}`);
        
    } catch (error) {
        console.error("Error:", error);
        await reply(`❌ Error: ${error.message}`);
        await conn.sendMessage(from, { react: { text: "❌", key: mek.key } }).catch(() => {});
    }
});
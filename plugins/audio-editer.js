import { fileURLToPath } from 'url';
import { cmd } from '../command.js';
import { converter } from '../lib/index.js';

const __filename = fileURLToPath(import.meta.url);

// ==================== HELPER ====================

async function handleAudioEffect(client, message, from, effectFn, label = 'audio') {
    if (!message.quoted || !['audioMessage', 'videoMessage'].includes(message.quoted.mtype)) {
        return await client.sendMessage(from, {
            text: "*🔊 Reply to an audio/video message*"
        }, { quoted: message });
    }

    await client.sendMessage(from, { react: { text: '⏳', key: message.key } });

    try {
        const buffer = await message.quoted.download();
        const ext = message.quoted.mtype === 'videoMessage' ? 'mp4' : 'mp3';
        const audio = await effectFn(buffer, ext);

        await client.sendMessage(from, {
            audio: audio,
            mimetype: 'audio/mpeg'
        }, { quoted: message });
        await client.sendMessage(from, { react: { text: '✅', key: message.key } });
    } catch (e) {
        console.error(`[${label}] Error:`, e);
        await client.sendMessage(from, {
            text: "❌ Failed to process audio"
        }, { quoted: message });
        await client.sendMessage(from, { react: { text: '❌', key: message.key } });
    }
}

// ==================== COMMANDS ====================

// BASS EFFECT
cmd({
    pattern: 'bass',
    alias: ['bassboost'],
    desc: 'Add heavy bass boost to audio',
    category: 'audio',
    react: '🔊',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.bass(buf, ext), 'bass');
});

// DEEP EFFECT
cmd({
    pattern: 'deep',
    desc: 'Make audio sound deeper',
    category: 'audio',
    react: '🗣️',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.deep(buf, ext), 'deep');
});

// SMOOTH EFFECT
cmd({
    pattern: 'smooth',
    desc: 'Smooth out audio',
    category: 'audio',
    react: '🌀',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.smooth(buf, ext), 'smooth');
});

// FAT EFFECT
cmd({
    pattern: 'fat',
    desc: 'Make audio sound fat/bassy',
    category: 'audio',
    react: '🍔',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.fat(buf, ext), 'fat');
});

// TUPAI EFFECT
cmd({
    pattern: 'tupai',
    desc: 'Special tupai effect',
    category: 'audio',
    react: '🐿️',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.tupai(buf, ext), 'tupai');
});

// BLOWN EFFECT
cmd({
    pattern: 'blown',
    desc: 'Make audio sound blown out',
    category: 'audio',
    react: '💥',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.blown(buf, ext), 'blown');
});

// RADIO EFFECT
cmd({
    pattern: 'radio',
    desc: 'Make audio sound like old radio',
    category: 'audio',
    react: '📻',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.radio(buf, ext), 'radio');
});

// ROBOT EFFECT
cmd({
    pattern: 'robot',
    desc: 'Make audio sound robotic',
    category: 'audio',
    react: '🤖',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.robot(buf, ext), 'robot');
});

// CHIPMUNK EFFECT
cmd({
    pattern: 'chipmunk',
    desc: 'Make audio sound high-pitched like chipmunk',
    category: 'audio',
    react: '🐿️',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.chipmunk(buf, ext), 'chipmunk');
});

// NIGHTCORE EFFECT
cmd({
    pattern: 'nightcore',
    alias: ['nc'],
    desc: 'Apply nightcore effect (fast + high pitch)',
    category: 'audio',
    react: '🎶',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.nightcore(buf, ext), 'nightcore');
});

// EARRAPE EFFECT
cmd({
    pattern: 'earrape',
    alias: ['maxvolume'],
    desc: 'Max volume (use with caution)',
    category: 'audio',
    react: '📢',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.earrape(buf, ext), 'earrape');
});

// REVERSE EFFECT
cmd({
    pattern: 'reverse',
    desc: 'Reverse audio playback',
    category: 'audio',
    react: '⏪',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.reverse(buf, ext), 'reverse');
});

// SLOW EFFECT
cmd({
    pattern: 'slow',
    desc: 'Slow down audio',
    category: 'audio',
    react: '🐌',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.slow(buf, ext), 'slow');
});

// FAST EFFECT
cmd({
    pattern: 'fast',
    desc: 'Speed up audio',
    category: 'audio',
    react: '⚡',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.fast(buf, ext), 'fast');
});

// BABY EFFECT
cmd({
    pattern: 'baby',
    desc: 'Make audio sound like a baby',
    category: 'audio',
    react: '👶',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.baby(buf, ext), 'baby');
});

// DEMON EFFECT
cmd({
    pattern: 'demon',
    desc: 'Make audio sound demonic',
    category: 'audio',
    react: '👹',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.demon(buf, ext), 'demon');
});

// TO AUDIO (extract audio from video / normalize)
cmd({
    pattern: 'toaudio',
    alias: ['extractaudio'],
    desc: 'Convert video/audio to clean MP3 audio',
    category: 'audio',
    react: '🎵',
    filename: __filename
}, async (client, match, message, { from }) => {
    await handleAudioEffect(client, message, from, (buf, ext) => converter.toAudio(buf, ext), 'toaudio');
});

// TO PTT (voice note)
cmd({
    pattern: 'toptt',
    alias: ['tovn', 'voicenote'],
    desc: 'Convert audio/video to voice note (PTT)',
    category: 'audio',
    react: '🎙️',
    filename: __filename
}, async (client, match, message, { from }) => {
    if (!message.quoted || !['audioMessage', 'videoMessage'].includes(message.quoted.mtype)) {
        return await client.sendMessage(from, {
            text: "*🔊 Reply to an audio/video message*"
        }, { quoted: message });
    }

    await client.sendMessage(from, { react: { text: '⏳', key: message.key } });

    try {
        const buffer = await message.quoted.download();
        const ext = message.quoted.mtype === 'videoMessage' ? 'mp4' : 'mp3';
        const ptt = await converter.toPTT(buffer, ext);

        await client.sendMessage(from, {
            audio: ptt,
            mimetype: 'audio/ogg; codecs=opus',
            ptt: true
        }, { quoted: message });
        await client.sendMessage(from, { react: { text: '✅', key: message.key } });
    } catch (e) {
        console.error('[toptt] Error:', e);
        await client.sendMessage(from, {
            text: "❌ Failed to process audio"
        }, { quoted: message });
        await client.sendMessage(from, { react: { text: '❌', key: message.key } });
    }
});

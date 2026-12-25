require('dotenv').config();
const B = require('baileys'), fs = require('fs'), path = require('path'), http = require('http'), pino = require('pino');
const { execFile } = require('child_process'), ffmpeg = require('ffmpeg-static'), ytdl = require('yt-dlp-exec'), webp = require('node-webpmux');
const NAME = 'HEX-GATE', DATA = process.env.DATA_DIR || './data', MAX = Number(process.env.MAX_SESSIONS) || 10;
const OWNERS = (process.env.OWNERS || '224662675862,224663109041,224621963059').split(',');
const IMAGES = ['https://i.ibb.co/rRSscWP7/file-00000000f6b09210b58b01f96731046e.png','https://i.ibb.co/Y4pVmvxK/file-00000000dfe89246a9c5edb5d5196314.png','https://i.ibb.co/216GcWbC/file-000000009f30921090af0ad42418fc40.png'];
fs.mkdirSync(DATA + '/sessions', { recursive: true });
let db = { groups: {}, warns: {}, bans: {}, mode: 'public', img: 0 };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DATA + '/db.json')) }; } catch {}
const save = () => fs.writeFileSync(DATA + '/db.json', JSON.stringify(db));
const sessions = new Map(), cache = new Map(), spam = new Map();

const MENU = {
 '𝗚𝗘𝗡𝗘𝗥𝗔𝗟': { alive:'bot en ligne', ping:'vitesse du bot', pair:'appairer le bot', owner:'propriétaire', help:'aide sur une commande' },
 '𝗔𝗗𝗠𝗜𝗡': { ban:'bannir un membre', unban:'débannir un membre', kick:'expulser un membre', kickall:'expulser tous', mute:'réduire au silence', unmute:'réactiver la parole', delete:'supprimer un msg', tagall:'mentionner tous', annonce:'faire une annonce', stats:'stats du groupe', private:'mode privé', public:'mode public', welcome:'bienvenue', goodbye:'départ', antilink:'anti-liens', antispam:'anti-spam', antimedia:'bloquer médias', antidelete:'anti-suppression', antistatus:'anti-statuts' },
 '𝗢𝗨𝗧𝗜𝗟𝗦': { tts:'texte en voix', traduire:'traduire un texte', fancy:'texte stylisé', google:'recherche Google', sondage:'créer un sondage', waouh:'msg vu une seule fois', getpp:'photo de profil', status:'télécharger un statut' },
 '𝗦𝗧𝗜𝗖𝗞𝗘𝗥𝗦': { sticker:'créer un sticker', take:'modifier un sticker', toimage:'sticker → image', stickersearch:'chercher stickers', image:'générer une image' },
 '𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗': { song:'télécharger musique', video:'télécharger vidéo', facebook:'télécharger FB', lyrics:'paroles de musique' }
};
const ADMIN = Object.keys(MENU['𝗔𝗗𝗠𝗜𝗡']), ALL = Object.values(MENU).flatMap(Object.keys);
const HELP = {"unban": ["unban 224XXXXXXXXX", "Autorise un membre banni à revenir. Admin."], "status": ["status", "Réponds à un statut : le bot te l'envoie en privé."], "alive": ["alive", "Vérifie que le bot est en ligne."], "ping": ["ping", "Mesure la vitesse du bot."], "pair": ["pair 224XXXXXXXXX", "Génère un code pour connecter un numéro. Propriétaire."], "owner": ["owner", "Affiche les créateurs et le propriétaire."], "help": ["help tagall", "Explique une commande. Seul, affiche le menu."], "ban": ["ban @membre", "Expulse un membre et l'empêche de rester s'il revient. Admin."], "kick": ["kick @membre", "Expulse un membre (ou réponds à son message). Admin."], "kickall": ["kickall confirme", "Expulse tous les non-admins. Irréversible. Admin."], "mute": ["mute", "Seuls les admins peuvent écrire. Admin."], "unmute": ["unmute", "Tout le monde peut écrire. Admin."], "delete": ["delete", "Réponds au message à supprimer. Admin."], "tagall": ["tagall Réunion à 20h", "Mentionne tous les membres avec ton message. Admin."], "annonce": ["annonce Réunion à 20h", "Envoie une annonce qui notifie tout le groupe. Admin."], "stats": ["stats", "Membres, admins et protections actives. Admin."], "private": ["private", "Seuls les propriétaires peuvent utiliser le bot."], "public": ["public", "Tout le monde peut utiliser le bot. Propriétaire."], "welcome": ["welcome on / off", "Souhaite la bienvenue aux nouveaux. Admin."], "goodbye": ["goodbye on / off", "Dit au revoir aux partants. Admin."], "antilink": ["antilink on / off", "Supprime les liens des membres. Admin."], "antispam": ["antispam on / off", "Supprime les messages envoyés trop vite. Admin."], "antimedia": ["antimedia on / off", "Supprime les médias des membres. Admin."], "antidelete": ["antidelete on / off", "Republie les messages supprimés. Admin."], "antistatus": ["antistatus on / off", "Supprime les statuts : expulsion au 3e. Admin."], "tts": ["tts Bonjour", "Transforme un texte en audio."], "traduire": ["traduire en bonjour", "Traduit un texte. Le 1er mot est la langue (en, fr, ar...)."], "fancy": ["fancy Salut", "Écrit ton texte en style gras."], "google": ["google Guinée", "Donne le lien de recherche Google."], "waouh": ["waouh", "Réponds à TON message à vue unique (ou écris humm) : le bot te l'envoie en privé."], "getpp": ["getpp @membre", "Affiche la photo de profil."], "sticker": ["sticker", "Réponds à une image ou vidéo courte."], "take": ["take MonNom", "Réponds à un sticker pour changer son nom."], "toimage": ["toimage", "Réponds à un sticker fixe."], "stickersearch": ["stickersearch chat", "Cherche 3 stickers."], "image": ["image un lion futuriste", "Génère une image."], "song": ["song titre", "Télécharge une musique (titre ou lien YouTube)."], "video": ["video titre", "Télécharge une vidéo (titre ou lien YouTube)."], "facebook": ["facebook lien", "Télécharge une vidéo Facebook."], "lyrics": ["lyrics titre artiste", "Donne un lien vers les paroles."], "sondage": ["sondage Question | Oui | Non", "Crée un sondage."]};
const TOGGLES = ['welcome','goodbye','antilink','antispam','antimedia','antidelete','antistatus'];

const box = (title, body) => `╔═⚜️ *HEX-GATE* ⚜️═⊷\n┇⚜️ *${title.toUpperCase()}*\n┇\n` + String(body).split('\n').map(l => `┇◆┋ ${l}`).join('\n') + '\n╚═══════════════⊷';

function menuText() {
  const now = new Date(), tz = { timeZone: 'Africa/Conakry' };
  const T = '❍══ ⃟ ⃟ ⃟   𝐇𝐄𝐗-𝐆𝐀𝐓𝐄   ⃟ ⃟ ⃟══⊷';
  let s = `╔═${T}\n● \n┇◆╔════════════════⊷\n`;
  for (const [k, v] of [['👑 ᴏᴡɴᴇʀ','SALGADO'],['📄 ᴛᴏᴛᴀʟ ᴄᴏᴍᴍᴀɴᴅs',ALL.length],['🚀 ʙᴏᴛ ɴᴀᴍᴇ',NAME],['📢 ᴍᴏᴅᴇ',db.mode],['🤖 ᴅᴇᴠᴇʟᴏᴘᴇʀ','IB-SACKO & SALGADO'],['📅 ᴅᴀᴛᴇ',now.toLocaleDateString('fr-FR',tz)],['⏰ ʜᴇᴜʀᴇ',now.toLocaleTimeString('fr-FR',tz)]]) s += `┇◆┋● *${k}:* ${v}\n`;
  s += '┇◆╚═════════════════⊷\n╚═══════════════════⍟\n';
  for (const [cat, cmds] of Object.entries(MENU)) {
    s += `╔────────────⚜️\n┋│      『${cat}』\n╚────────────⚜️\n`;
    for (const [c, d] of Object.entries(cmds)) s += `┇◆┋● ${c}\n┇◆┋      ↳ ${d}\n`;
    s += '┇◆╚═══════════════⊷\n';
  }
  return s + '╚═' + T;
}

const run = (args) => new Promise((ok, ko) => execFile(ffmpeg, ['-y', ...args], { timeout: 60000 }, e => e ? ko(e) : ok()));
const tmp = ext => path.join(DATA, `t${Date.now()}${Math.random().toString(36).slice(2,6)}.${ext}`);
async function convert(buf, inExt, outExt, opts = []) {
  const i = tmp(inExt), o = tmp(outExt);
  try { fs.writeFileSync(i, buf); await run(['-i', i, ...opts, o]); return fs.readFileSync(o); }
  finally { for (const f of [i, o]) fs.rmSync(f, { force: true }); }
}
async function stamp(buf, pack) {
  const img = new webp.Image(); await img.load(buf);
  const json = Buffer.from(JSON.stringify({ 'sticker-pack-id': NAME, 'sticker-pack-name': pack, 'sticker-pack-publisher': 'CENTRAL-HEX' }));
  const head = Buffer.from([0x49,0x49,0x2a,0,8,0,0,0,1,0,0x41,0x57,7,0,0,0,0,0,0x16,0,0,0]);
  head.writeUIntLE(json.length, 14, 4); img.exif = Buffer.concat([head, json]);
  return img.save(null);
}
const getBuf = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return Buffer.from(await r.arrayBuffer()); };
const unwrap = m => m?.ephemeralMessage?.message || m?.viewOnceMessage?.message || m?.viewOnceMessageV2?.message || m?.viewOnceMessageV2Extension?.message || m || {};
const media = m => { for (const t of ['image','video','sticker','audio','document']) if (m?.[t + 'Message']) return [t, m[t + 'Message']]; return []; };
async function download([type, node]) { const chunks = []; for await (const c of await B.downloadContentFromMessage(node, type)) chunks.push(c); return Buffer.concat(chunks); }
const num = j => (j || '').split('@')[0].split(':')[0];

async function handleAntiStatus(sock, msg, from, sender, exempt) {
  if (!db.groups[from]?.antistatus || exempt) return false;
  let isStatus = Object.keys(msg.message || {}).some(k => /status/i.test(k));
  const m = msg.message;
  const ctx = m?.extendedTextMessage?.contextInfo || m?.imageMessage?.contextInfo || m?.videoMessage?.contextInfo;
  if (ctx?.isGroupStatus) isStatus = true;
  if (!isStatus) return false;
  await sock.sendMessage(from, { delete: { remoteJid: from, fromMe: false, id: msg.key.id, participant: sender } }).catch(() => {});
  const key = `status_${from}_${sender}`, n = (db.warns[key] || 0) + 1;
  db.warns[key] = n; save();
  const t = n === 1 ? '🚫 *STATUT INTERDIT*\nStatut supprimé. ⚠️ *Avertissement 1/3*' : n === 2 ? '⚠️ *DERNIER AVERTISSEMENT*\n☢️ *Avertissement 2/3*' : '⛔ *EXPULSION* après 3 statuts.';
  await sock.sendMessage(from, { text: box('antistatus', `${t}\n@${num(sender)}\n🇬🇳`), mentions: [sender] });
  if (n >= 3) { await sock.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {}); delete db.warns[key]; save(); }
  return true;
}

async function handle(sock, msg) {
  const from = msg.key.remoteJid;
  if (!msg.message || !from || from === 'status@broadcast') return;
  const isGroup = from.endsWith('@g.us'), sender = msg.key.fromMe ? B.jidNormalizedUser(sock.user.id) : msg.key.participant || from;
  const ids = msg.key.fromMe ? [sender] : [sender, msg.key.participantPn, msg.key.senderPn].filter(Boolean);
  const isBoss = ids.some(j => OWNERS.includes(num(j)));
  const isOwner = msg.key.fromMe || ids.some(j => OWNERS.includes(num(j)));
  const m = unwrap(msg.message), text = (m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || '').trim();
  const send = (content, q = true) => sock.sendMessage(from, content, q ? { quoted: msg } : {});
  const say = t => send({ text: box(cmd || 'info', t) });

  const rev = m.protocolMessage;
  if (rev?.type === 0) {
    const old = cache.get(from + rev.key.id);
    if (old && db.groups[from]?.antidelete) await sock.sendMessage(from, { forward: old }).catch(() => {});
    return;
  }
  cache.set(from + msg.key.id, msg); if (cache.size > 1000) cache.delete(cache.keys().next().value);

  let meta, isAdmin = false, botAdmin = false;
  if (isGroup) {
    meta = await sock.groupMetadata(from).catch(() => null);
    const find = list => meta?.participants.find(p => [p.id, p.jid, p.lid, p.phoneNumber].some(x => x && list.map(num).includes(num(x))));
    isAdmin = !!find(ids)?.admin;
    botAdmin = !!find([sock.user.id, sock.user.lid].filter(Boolean))?.admin;
  }
  const set = db.groups[from] || {};
  if (isGroup && !msg.key.fromMe) {
    const exempt = isAdmin || isOwner, del = () => sock.sendMessage(from, { delete: msg.key }).catch(() => {});
    if (!exempt && db.bans[from]?.some(e => ids.some(j => e.split(',').includes(num(j))))) return sock.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {});
    if (await handleAntiStatus(sock, msg, from, sender, exempt)) return;
    if (!exempt && set.antilink && /(https?:\/\/|chat\.whatsapp\.com|www\.)\S+/i.test(text)) return del();
    if (!exempt && set.antimedia && media(m)[0]) return del();
    if (!exempt && set.antispam) {
      const k = from + sender, now = Date.now(), list = (spam.get(k) || []).filter(t => now - t < 10000);
      list.push(now); spam.set(k, list); if (list.length > 6) return del();
    }
  }

  const [first = '', ...rest] = text.split(/\s+/); let cmd = first.toLowerCase(); const arg = rest.join(' ');
  if (cmd === 'menu') cmd = 'help';
  if (cmd === 'wouah' || cmd === 'humm') cmd = 'waouh';
  if (!ALL.includes(cmd) || (db.mode === 'private' && !isOwner)) return;
  if (ADMIN.includes(cmd)) {
    if (['private','public'].includes(cmd)) { if (!isBoss) return say('Réservé au propriétaire.'); }
    else if (!isGroup) return say('Commande de groupe uniquement.');
    else if (!isAdmin && !isOwner) return say('Réservé aux admins.');
    else if (['ban','kick','kickall','mute','unmute','delete','antilink','antispam','antimedia','antistatus'].includes(cmd) && !botAdmin) return say('Mets-moi admin du groupe d’abord.');
  }
  const ctx = m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo || {};
  const quoted = ctx.quotedMessage, q = unwrap(quoted), target = ctx.mentionedJid?.[0] || ctx.participant;
  const members = meta?.participants.map(p => p.id) || [];
  const dm = () => B.jidNormalizedUser(msg.key.fromMe ? sender : msg.key.participantPn || msg.key.senderPn || sender);
  const source = () => media(q)[0] ? media(q) : media(m);

  if (TOGGLES.includes(cmd)) {
    if (!['on','off'].includes(arg)) return say(`Écris : ${cmd} on  ou  ${cmd} off`);
    (db.groups[from] ||= {})[cmd] = arg === 'on'; save();
    return say(`${cmd} : ${arg === 'on' ? '✅ activé' : '❌ désactivé'}${cmd === 'antidelete' && arg === 'on' ? '\nLes messages supprimés seront republiés.' : ''}`);
  }
  if (cmd === 'help' && first.toLowerCase() === 'help' && arg) {
    const name = arg.toLowerCase(), h = Object.hasOwn(HELP, name) && HELP[name];
    return say(h ? `⚜️ Commande : ${name}\n⚜️ Rôle : ${h[1]}\n⚜️ Utilisation : ${h[0]}` : 'Commande inconnue. Écris : menu');
  }
  switch (cmd) {
    case 'help': db.img = (db.img + 1) % IMAGES.length; save();
      return send({ image: { url: IMAGES[db.img] }, caption: menuText() });
    case 'alive': return say(`✅ ${NAME} est en ligne depuis ${Math.floor(process.uptime() / 60)} min.`);
    case 'ping': { const t = Date.now(); const sent = await send({ text: box('ping', '⚜️ Mesure...') }); const ms = Date.now() - t;
      return sock.sendMessage(from, { text: box('ping', `🏓 Pong !\n⚜️ Vitesse : ${ms} ms\n⚜️ État : ${ms < 500 ? 'rapide' : ms < 1500 ? 'moyen' : 'lent'}`), edit: sent.key }); }
    case 'owner': return say(`*${NAME}*\n\nLE BOT A ÉTÉ CRÉÉ PAR\n*IB-SACKO* & *SALGADO*\nContact : 224621963059 / 224663109041\n\nPROPRIÉTAIRE\n*SALGADO*\nContact : 224662675862 / 224663109041\n\nDANS LE SYSTÈME\n*CENTRAL-HEX*`);
    case 'pair': { if (!isBoss) return say('Réservé au propriétaire.');
      const phone = arg.replace(/\D/g, ''); if (phone.length < 10) return say('Exemple : pair 224XXXXXXXXX');
      const code = await pair(phone); return say(code ? `Code pour +${phone} : *${code}*` : 'Ce numéro est déjà connecté.'); }
    case 'ban': case 'kick': { if (!target) return say('Mentionne ou réponds à un membre.');
      if (OWNERS.includes(num(target))) return say('Impossible sur un propriétaire.');
      if (cmd === 'ban') { const p = meta.participants.find(p => [p.id, p.jid, p.lid, p.phoneNumber].some(x => x && num(x) === num(target))) || {};
        (db.bans[from] ||= []).push([...new Set([target, p.id, p.jid, p.lid, p.phoneNumber].filter(Boolean).map(num))].join(',')); save(); }
      await sock.groupParticipantsUpdate(from, [target], 'remove'); return say(cmd === 'ban' ? '🚫 Membre banni.' : '👢 Membre expulsé.'); }
    case 'unban': { const n = arg.replace(/\D/g, '') || num(target), list = db.bans[from] || [];
      db.bans[from] = list.filter(e => !e.split(',').includes(n)); save();
      return say(db.bans[from].length < list.length ? '✅ Membre débanni.' : 'Ce numéro n’est pas banni. Exemple : unban 224XXXXXXXXX'); }
    case 'kickall': { if (arg !== 'confirme') return say('⚠️ Action irréversible. Écris : kickall confirme');
      const list = meta.participants.filter(p => !p.admin && !OWNERS.includes(num(p.phoneNumber || p.jid || p.id))).map(p => p.id);
      for (let i = 0; i < list.length; i += 5) { await sock.groupParticipantsUpdate(from, list.slice(i, i + 5), 'remove'); await B.delay(1500); }
      return say(`${list.length} membres expulsés.`); }
    case 'mute': case 'unmute': await sock.groupSettingUpdate(from, cmd === 'mute' ? 'announcement' : 'not_announcement'); return say(cmd === 'mute' ? '🔇 Groupe fermé.' : '🔊 Groupe ouvert.');
    case 'delete': if (!quoted) return say('Réponds au message à supprimer.');
      return sock.sendMessage(from, { delete: { remoteJid: from, id: ctx.stanzaId, participant: ctx.participant, fromMe: false } });
    case 'tagall': return send({ text: box('tagall', `📢 ${arg}\n` + members.map(j => '@' + num(j)).join('\n')), mentions: members });
    case 'annonce': return arg ? send({ text: box('annonce', arg), mentions: members }, false) : say('Exemple : annonce Réunion à 20h');
    case 'stats': return say(`👥 Membres : ${members.length}\n⭐ Admins : ${meta.participants.filter(p => p.admin).length}\n` + TOGGLES.map(t => `${set[t] ? '✅' : '❌'} ${t}`).join('\n'));
    case 'private': case 'public': db.mode = cmd; save(); return say('Mode : ' + cmd);
    case 'tts': if (!arg) return say('Exemple : tts Bonjour');
      return send({ audio: await getBuf('https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=fr&q=' + encodeURIComponent(arg.slice(0, 200))), mimetype: 'audio/mpeg' });
    case 'traduire': { const [lang, ...w] = rest; if (!w.length) return say('Exemple : traduire en bonjour');
      const r = JSON.parse(await getBuf(`https://api.mymemory.translated.net/get?langpair=${encodeURIComponent('autodetect|' + lang)}&q=${encodeURIComponent(w.join(' '))}`)); return say(r.responseData.translatedText); }
    case 'fancy': return say(arg ? [...arg].map(c => /[a-z]/.test(c) ? String.fromCodePoint(0x1d5ee + c.charCodeAt(0) - 97) : /[A-Z]/.test(c) ? String.fromCodePoint(0x1d5d4 + c.charCodeAt(0) - 65) : c).join('') : 'Exemple : fancy Salut');
    case 'google': return say(arg ? 'https://www.google.com/search?q=' + encodeURIComponent(arg) : 'Exemple : google Guinée');
    case 'lyrics': return say(arg ? '🎵 Paroles : https://genius.com/search?q=' + encodeURIComponent(arg) : 'Exemple : lyrics titre artiste');
    case 'sondage': { const [name, ...values] = arg.split('|').map(x => x.trim()).filter(Boolean);
      return values.length > 1 ? send({ poll: { name, values: values.slice(0, 12), selectableCount: 1 } }) : say('Exemple : sondage Question | Oui | Non'); }
    case 'waouh': { const found = media(q);
      if (!found[0] || !(found[1].viewOnce || quoted.viewOnceMessage || quoted.viewOnceMessageV2)) return first.toLowerCase() === 'humm' ? undefined : say('Réponds à ton message à vue unique.');
      if (!ids.map(num).includes(num(ctx.participant || from))) return first.toLowerCase() === 'humm' ? undefined : say('Seul l’auteur du message peut le rouvrir.');
      return sock.sendMessage(dm(), { [found[0]]: await download(found), caption: box('waouh', '👀 Waouh !') }); }
    case 'status': {
      if (ctx.remoteJid !== 'status@broadcast' || !quoted) return say('Réponds à un statut en écrivant : status');
      const found = media(q);
      if (!found[0]) return sock.sendMessage(dm(), { text: box('status', q.extendedTextMessage?.text || q.conversation || 'Statut non pris en charge.') });
      const content = { [found[0]]: await download(found) };
      if (found[0] === 'audio') content.mimetype = found[1].mimetype;
      else content.caption = box('status', found[1].caption || '✅ Statut téléchargé');
      return sock.sendMessage(dm(), content); }
    case 'getpp': { const url = await sock.profilePictureUrl(target || sender, 'image').catch(() => null); return url ? send({ image: { url }, caption: box('getpp', '📸 Photo de profil') }) : say('Photo privée ou absente.'); }
    case 'sticker': { const s = source(); if (!['image','video'].includes(s[0])) return say('Envoie ou réponds à une image ou vidéo.');
      const out = await convert(await download(s), s[0] === 'image' ? 'jpg' : 'mp4', 'webp', ['-t','6','-vf','fps=12,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:-1:-1:color=0x00000000,format=rgba','-loop','0','-an']);
      return send({ sticker: await stamp(out, NAME) }); }
    case 'take': { const s = media(q); return s[0] === 'sticker' ? send({ sticker: await stamp(await download(s), arg || NAME) }) : say('Réponds à un sticker : take MonNom'); }
    case 'toimage': { const s = media(q); if (s[0] !== 'sticker' || s[1].isAnimated) return say('Réponds à un sticker fixe.');
      return send({ image: await convert(await download(s), 'webp', 'png'), caption: box('toimage', '✅ Image prête') }); }
    case 'stickersearch': { if (!process.env.GIPHY_KEY) return say('Ajoute GIPHY_KEY dans .env'); if (!arg) return say('Exemple : stickersearch chat');
      const r = JSON.parse(await getBuf(`https://api.giphy.com/v1/stickers/search?limit=3&rating=g&api_key=${process.env.GIPHY_KEY}&q=${encodeURIComponent(arg)}`));
      for (const g of r.data) await send({ sticker: await stamp(await getBuf(g.images.fixed_width.webp), NAME) }, false); return; }
    case 'image': return arg ? send({ image: await getBuf('https://image.pollinations.ai/prompt/' + encodeURIComponent(arg)), caption: box('image', arg) }) : say('Exemple : image un lion futuriste');
    case 'song': case 'video': case 'facebook': {
      if (!arg) return say(`Exemple : ${cmd} ${cmd === 'facebook' ? 'lien' : 'titre'}`);
      let url = 'ytsearch1:' + arg;
      if (/^https?:\/\//i.test(arg)) { const h = new URL(arg).hostname; if (!/(^|\.)(youtube\.com|youtu\.be|facebook\.com|fb\.watch)$/.test(h)) return say('Lien YouTube ou Facebook uniquement.'); url = arg; }
      else if (cmd === 'facebook') return say('Envoie un lien Facebook.');
      const base = tmp('dl'), out = base + (cmd === 'song' ? '.m4a' : '.mp4');
      await say('⏳ Téléchargement...');
      try { await ytdl(url, { output: out, format: cmd === 'song' ? 'bestaudio[ext=m4a]' : 'best[ext=mp4][height<=480]/best[ext=mp4]', maxFilesize: '50M', noPlaylist: true, ffmpegLocation: ffmpeg });
        await send(cmd === 'song' ? { audio: { url: out }, mimetype: 'audio/mp4' } : { video: { url: out }, caption: box(cmd, '✅ Vidéo prête') }); }
      finally { fs.rmSync(out, { force: true }); }
    }
  }
}

async function start(phone) {
  const dir = `${DATA}/sessions/${phone}`;
  const { state, saveCreds } = await B.useMultiFileAuthState(dir);
  const { version } = await B.fetchLatestBaileysVersion();
  const sock = B.default({ version, auth: state, browser: B.Browsers.macOS('Safari'), logger: pino({ level: 'silent' }) });
  const s = { sock, state, connected: false }; sessions.set(phone, s);
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') { s.connected = true; console.log('Connecté', phone); }
    if (connection !== 'close') return;
    s.connected = false;
    if (!sessions.has(phone)) return;
    if (lastDisconnect?.error?.output?.statusCode === 401) { sessions.delete(phone); fs.rmSync(dir, { recursive: true, force: true }); }
    else setTimeout(() => start(phone).catch(console.error), 5000);
  });
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) await handle(sock, msg).catch(async e => { console.error(e.message); await sock.sendMessage(msg.key.remoteJid, { text: box('erreur', '⚠️ La commande a échoué.') }).catch(() => {}); });
  });
  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    const set = db.groups[id] || {};
    for (const p of participants) {
      const j = p.id || p;
      const t = action === 'add' && set.welcome ? '👋 Bienvenue' : action === 'remove' && set.goodbye ? '👋 Au revoir' : null;
      if (t) await sock.sendMessage(id, { text: box(action === 'add' ? 'welcome' : 'goodbye', `${t} @${num(j)} !`), mentions: [j] }).catch(() => {});
    }
  });
  return s;
}
async function pair(phone) {
  const s = sessions.get(phone) || await start(phone);
  if (s.state.creds.registered) return null;
  await B.delay(3000);
  const code = await s.sock.requestPairingCode(phone);
  setTimeout(() => { const c = sessions.get(phone); if (c && !c.connected && !c.state.creds.registered) { sessions.delete(phone); c.sock.end(); fs.rmSync(`${DATA}/sessions/${phone}`, { recursive: true, force: true }); } }, 180000);
  return code.match(/.{1,4}/g).join('-');
}

let tries = 0; setInterval(() => tries = 0, 600000);
http.createServer((req, res) => {
  const json = (c, o) => { res.writeHead(c, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.url === '/health') return json(200, { ok: true, connected: [...sessions.values()].filter(s => s.connected).length });
  if (req.url === '/pair' && req.method === 'POST') {
    let body = ''; req.on('data', c => { body += c; if (body.length > 1000) req.destroy(); });
    return req.on('end', async () => {
      try {
        const { phone = '' } = JSON.parse(body);
        const p = String(phone).replace(/\D/g, ''); if (p.length < 10 || p.length > 15) return json(400, { error: 'Numéro invalide.' });
        if (++tries > 20) return json(429, { error: 'Trop de demandes. Attends 10 minutes.' });
        if (!sessions.has(p) && sessions.size >= MAX) return json(503, { error: 'Le serveur est complet.' });
        const code = await pair(p); json(200, code ? { code } : { error: 'Ce numéro est déjà connecté.' });
      } catch { json(500, { error: 'Impossible de générer le code. Réessaie.' }); }
    });
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(fs.readFileSync(path.join(__dirname, 'public/index.html')));
}).listen(process.env.PORT || 3000);

for (const phone of fs.readdirSync(DATA + '/sessions')) if (fs.existsSync(`${DATA}/sessions/${phone}/creds.json`)) start(phone).catch(console.error);
process.on('unhandledRejection', e => console.error(e?.message));

# HEX-GATE
Un bot WhatsApp crée pas ibrahima sory sacko pour CENTRAL HEX 
# HEX-GATE (CENTRAL-HEX)
Créé par IB-SACKO & SALGADO. Inspiré de la base ChapeauNoir V2 de Mcamara.

1. `npm install` (Node 20+)
2. Copie `.env.example` en `.env`
3. `npm start`, puis ouvre http://localhost:3000

24/7 : héberge sur un VPS avec `pm2 start index.js`, ou sur un hébergeur avec disque persistant (DATA_DIR).

## Déploiement
Mets d'abord le dossier sur un dépôt GitHub PRIVÉ (sans .env ni data).

**Render (bot)** : New > Blueprint > choisis le dépôt.

**Railway (bot)** : New Project > Deploy from GitHub. Ajoute un Volume monté sur /data,
puis les variables DATA_DIR=/data et MAX_SESSIONS=10. Génère un domaine dans Networking.

**Netlify ou Vercel (page web seulement)** : remplace TON-BOT.onrender.com par l'adresse du bot
dans public/netlify.toml ou public/vercel.json, puis importe le dépôt avec `public` comme dossier racine.

Lance le bot sur UN SEUL hébergeur à la fois pour un même numéro.

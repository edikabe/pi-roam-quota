# Codex Quota

[English](README.md) · [Feuille de route](ROADMAP.md)

Pour Pi Roam 1.12. Seuls les propriétaires de Pi ayant accès en lecture à la session ouverte voient la jauge. Le pied de barre déplié de Coding suit la conversation principale, pas les sous-agents. Sans session ou fournisseur compatible, la jauge disparaît.

La jauge affiche le **quota de l’abonnement**, pas les crédits API. Les deux fournisseurs intégrés exigent OAuth et le droit d’utilisation. Pas de jauge avec une clé API ou un autre fournisseur.

Pour **OpenAI** et **OpenAI Codex** avec connexion ChatGPT, le client `@openai/codex` fourni lance [App Server](https://developers.openai.com/codex/app-server/) via stdio sur le serveur Pi. Pas d’installation globale. La jauge utilise le compte Codex local de cette machine, **qui peut différer de celui de la session**. L’infobulle le précise. Les propriétaires ayant accès à la session peuvent voir ce quota local. Installe les dépendances npm facultatives de ta plateforme et connecte-toi localement à Codex avec ChatGPT (depuis le projet : `./node_modules/.bin/codex login`). Aucune conversation ni demande de génération n’est envoyée. Les onglets partagent un cache temporaire en mémoire.

Actualisée toutes les cinq minutes pendant l’affichage, la jauge indique le quota restant (84 % · 7j), passe à l’orange à 25 % puis au rouge à 10 %. La durée désigne la période (5h ou 7j), pas un compte à rebours. Survole la jauge pour voir les réinitialisations. Un tiret signifie indisponible. Le placement dépend des marqueurs DOM du pied de barre de Coding.

Développement : `npm ci`, `npm test`, `npm run check`, `npm run test:page` (Chrome, fournisseur simulé).

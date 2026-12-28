# Codex Quota

[English](README.md) · [Historique](CHANGELOG.md) · [Feuille de route](https://github.com/edikabe/pi-roam-quota/blob/main/ROADMAP.md)

**Consulte ton quota Codex restant dans la barre latérale de Coding.** La jauge affiche les périodes de 5 heures et de 7 jours disponibles. Clique dessus pour choisir les fournisseurs et la fréquence des relevés.

## Installation

Dans Pi Roam 1.12 ou version ultérieure (1.x), ouvre **Plugins → Ajouter un plugin** et colle :

```text
git:github.com/edikabe/pi-roam-quota
```

Connecte-toi à Codex avec ChatGPT sur la machine qui héberge Pi Roam. **La jauge affiche le quota du compte Codex local de cette machine**, qui peut différer du compte de ta session. Utilise le même compte pour que les chiffres correspondent. Le plugin ne consulte pas les crédits API.

## Utiliser la jauge

Ouvre une session utilisant **OpenAI** ou **OpenAI Codex** avec OAuth et le droit d’utilisation. Seuls les propriétaires de Pi ayant accès en lecture à la session voient la jauge. Elle suit la conversation principale. Elle reste masquée si la barre est repliée, hors session, avec une clé API ou avec un fournisseur non pris en charge.

- **84 % · 7j** signifie qu’il reste 84 % du quota hebdomadaire, pas que la réinitialisation aura lieu dans sept jours. Survole la jauge pour voir les réinitialisations et l’heure du dernier relevé. Elle passe à l’orange à 25 % puis au rouge à 10 %.
- Clique sur la jauge ou ouvre **Tes préférences → Codex Quota**. Les deux fournisseurs sont activés par défaut. Choisis un intervalle de 1 à 30 minutes (5 par défaut). Désactiver un fournisseur masque sa jauge et arrête ses relevés sans le déconnecter.
- Un tiret signifie qu’aucun relevé valide n’est disponible. Vérifie la connexion Codex locale et la dépendance npm native de ta plateforme. Depuis le projet de développement, utilise `./node_modules/.bin/codex login` pour te connecter.

## Données et développement

Le client `@openai/codex` fourni lance [Codex App Server](https://developers.openai.com/codex/app-server/) via stdio. Aucune installation globale n’est nécessaire. Le plugin demande l’état du compte et les quotas, sans solliciter le modèle. Il n’envoie pas la conversation et ne demande pas le jeton OAuth de Pi. Les onglets partagent un cache temporaire en mémoire. Le placement dépend des marqueurs DOM du pied de barre de Coding.

Exécute `npm ci` avec les dépendances facultatives, `npm test`, `npm run check` et `npm run test:page` (Chrome, fournisseurs simulés).

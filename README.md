# Dépenses Tracker — site

Site vitrine de **Dépenses Tracker**, une application Android de suivi des dépenses en dirhams marocains (MAD), qui fonctionne entièrement hors ligne.

🌐 **Site** : https://mobenlamine.github.io/depenses-tracker-site/
🔒 **Politique de confidentialité** : https://mobenlamine.github.io/depenses-tracker-site/confidentialite.html

---

## À propos de l'application

Dépenses Tracker t'aide à savoir où part ton argent, sans compte, sans serveur et sans publicité.

- **Suivi en MAD** : dépenses, revenus, budgets, factures à venir, dettes et objectifs.
- **Scan de tickets** : le texte est lu sur l'appareil, avec ML Kit.
- **Assistant** : il répond avec tes vrais chiffres, sans rien envoyer dehors (Premium+).
- **Treize couleurs, trois thèmes, quatre papiers** : le site utilise les mêmes que l'app.
- **Copies** : chiffrées dans un dossier, ou vers ton propre Google Drive.

Application disponible sur Android, sur Google Play : https://play.google.com/store/apps/details?id=com.mobenlamine.depensestracker

## Confidentialité

Tes données restent sur ton téléphone. L'application ne crée pas de compte et n'envoie aucune donnée à un serveur, à l'exception de la sauvegarde Google Drive, qui reste optionnelle et vers ton propre espace Drive. Le détail est dans la [politique de confidentialité](https://mobenlamine.github.io/depenses-tracker-site/confidentialite.html).

## Le site

Le site est un site statique : HTML, CSS et JavaScript, sans étape de build ni dépendance à installer.

```
.
├── index.html          # page d'accueil
├── confidentialite.html # politique de confidentialité (français et arabe)
├── ecrans/             # écrans de l'app 6.0.0, chargés à la demande
├── assets/
│   ├── site.css        # mise en page, couleurs par défaut
│   ├── site.js         # téléphone, couleurs, démonstrations
│   ├── ecrans.css      # styles des écrans de l'app (généré)
│   ├── themes.json     # 13 couleurs × clair, sombre, noir pur (généré)
│   └── fonts/, images
├── robots.txt
└── sitemap.xml
```

Les téléphones de la page montrent les vrais écrans de l'app 6.0.0, capturés avec des données inventées. La couleur choisie est gardée dans le navigateur du visiteur, rien n'est envoyé.

La phrase « Premium+ à vie » disparaît seule le 1er janvier 2027, comme dans l'app.

### Lancer en local

```bash
git clone https://github.com/MoBENLAMINE/depenses-tracker-site.git
cd depenses-tracker-site
python3 -m http.server 8000
```

Ouvre ensuite http://localhost:8000 dans ton navigateur.

### Publication

Le site est publié avec **GitHub Pages**, depuis la branche `main`, à la racine du dépôt. Chaque `push` sur `main` met le site à jour en quelques minutes.

## Marques

Google Play et le logo Google Play sont des marques de Google LLC.

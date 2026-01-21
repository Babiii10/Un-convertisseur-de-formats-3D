# 🔄 Convertisseur de Formats 3D

Un convertisseur de formats 3D professionnel et moderne, entièrement fonctionnel dans le navigateur.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

## 🚀 Fonctionnalités

### ✨ Conversion de Formats
- **STL** (Stereolithography) → OBJ, GLB, GLTF
- **OBJ** (Wavefront Object) → STL, GLB, GLTF
- **GLB** (Binary glTF) → STL, OBJ, GLTF
- **GLTF** (GL Transmission Format) → STL, OBJ, GLB
- **FBX** (Autodesk) → Support en cours

### 🎨 Prévisualisation 3D Interactive
- Visualisation en temps réel avec Three.js
- Rotation interactive du modèle
- Éclairage professionnel multi-sources
- Grille de référence
- Auto-centrage et mise à l'échelle

### 💎 Système de Monétisation
- **5 conversions gratuites** pour tous les utilisateurs
- **Plan Premium** à $9/mois :
  - Conversions illimitées
  - Tous les formats supportés
  - Conversion par lot
  - Fichiers jusqu'à 500MB
  - Support prioritaire
  - Sans publicité

### 🎯 Caractéristiques Techniques
- 100% client-side (aucun serveur requis)
- Traitement instantané dans le navigateur
- Sécurisé : vos fichiers ne quittent jamais votre ordinateur
- Interface moderne et responsive
- Drag & drop intuitif

## 📦 Installation

### Méthode 1 : Simple (Recommandée)

1. Clonez le repository :
```bash
git clone https://github.com/votre-username/convertisseur-3d.git
cd convertisseur-3d
```

2. Ouvrez `index.html` dans votre navigateur :
```bash
# Sur Mac
open index.html

# Sur Linux
xdg-open index.html

# Sur Windows
start index.html
```

C'est tout ! Aucune installation de dépendances nécessaire.

### Méthode 2 : Serveur Local

Si vous préférez utiliser un serveur local :

```bash
# Avec Python 3
python -m http.server 8000

# Avec Node.js
npx http-server

# Avec PHP
php -S localhost:8000
```

Puis ouvrez `http://localhost:8000` dans votre navigateur.

## 🎮 Utilisation

### 1. Charger un Fichier 3D

Deux méthodes :
- **Glisser-déposer** : Faites glisser votre fichier 3D directement sur la zone de téléchargement
- **Sélection manuelle** : Cliquez sur "Sélectionner un fichier"

### 2. Prévisualiser

Le modèle 3D s'affiche automatiquement :
- **Clic gauche + glisser** : Rotation du modèle
- **Bouton "Réinitialiser"** : Retour à la vue initiale

### 3. Choisir le Format de Sortie

Sélectionnez le format souhaité parmi :
- STL (pour impression 3D)
- OBJ (universel, avec matériaux)
- GLB (optimisé pour le web)
- GLTF (format ouvert)

### 4. Convertir et Télécharger

Cliquez sur "Convertir maintenant" et le fichier converti se télécharge automatiquement.

## 💰 Monétisation

### Intégration Stripe (Recommandé)

1. Créez un compte sur [Stripe](https://stripe.com)

2. Ajoutez Stripe.js dans `index.html` :
```html
<script src="https://js.stripe.com/v3/"></script>
```

3. Modifiez `converter.js` pour intégrer le paiement :
```javascript
const stripe = Stripe('votre_cle_publique_stripe');

document.querySelector('.btn-subscribe').addEventListener('click', async () => {
    const { error } = await stripe.redirectToCheckout({
        lineItems: [{ price: 'price_xxxxx', quantity: 1 }],
        mode: 'subscription',
        successUrl: 'https://votresite.com/success',
        cancelUrl: 'https://votresite.com/cancel',
    });
});
```

### Alternative : PayPal

Intégrez les boutons PayPal pour les paiements récurrents :
```html
<script src="https://www.paypal.com/sdk/js?client-id=VOTRE_CLIENT_ID&vault=true"></script>
```

## 🛠️ Technologies Utilisées

- **Three.js** (r152) - Rendu 3D WebGL
- **HTML5** - Structure
- **CSS3** - Design moderne avec gradients et animations
- **JavaScript** (Vanilla) - Logique et conversion
- **LocalStorage** - Gestion des conversions

## 📁 Structure du Projet

```
convertisseur-3d/
├── index.html          # Page principale
├── styles.css          # Styles et design
├── converter.js        # Logique de conversion
└── README.md          # Documentation
```

## 🔧 Personnalisation

### Changer les Couleurs

Modifiez les variables CSS dans `styles.css` :
```css
:root {
    --primary: #6366f1;      /* Couleur principale */
    --secondary: #8b5cf6;    /* Couleur secondaire */
    --success: #10b981;      /* Vert succès */
}
```

### Modifier le Nombre de Conversions Gratuites

Dans `converter.js` :
```javascript
let conversionsLeft = parseInt(localStorage.getItem('conversionsLeft') || '10'); // 10 au lieu de 5
```

### Changer le Prix

Dans `index.html` :
```html
<span class="amount">19</span> <!-- $19 au lieu de $9 -->
```

## 🚀 Déploiement

### Netlify (Gratuit)

1. Créez un compte sur [Netlify](https://netlify.com)
2. Glissez-déposez votre dossier sur Netlify
3. Votre site est en ligne !

### Vercel (Gratuit)

```bash
npm i -g vercel
vercel
```

### GitHub Pages (Gratuit)

1. Poussez votre code sur GitHub
2. Allez dans Settings → Pages
3. Sélectionnez la branche `main`
4. Votre site est accessible à `https://username.github.io/repo-name`

## 📈 Optimisations Possibles

### Performance
- [ ] Implémenter le chargement lazy des modèles lourds
- [ ] Ajouter un système de cache côté client
- [ ] Optimiser les parsers pour les gros fichiers

### Fonctionnalités
- [ ] Support du format FBX complet
- [ ] Conversion par lot (plusieurs fichiers)
- [ ] Préservation des textures et matériaux
- [ ] Export avec compression
- [ ] API REST pour intégrations

### Business
- [ ] Analytics (Google Analytics, Plausible)
- [ ] A/B testing des prix
- [ ] Programme d'affiliation
- [ ] Offres d'entreprise (B2B)

## 🎯 Modèle de Revenus

### Estimations Réalistes

Avec **1000 visiteurs/mois** :
- Taux de conversion gratuit → payant : 2-5%
- 20-50 abonnés à $9/mois
- **Revenu mensuel : $180 - $450**

Avec **10,000 visiteurs/mois** :
- 200-500 abonnés
- **Revenu mensuel : $1,800 - $4,500**

### Stratégies de Croissance

1. **SEO** : Optimiser pour "convert STL to OBJ", "3D file converter"
2. **Content Marketing** : Tutoriels YouTube, articles de blog
3. **Reddit/Forums** : Communautés d'impression 3D, game dev
4. **Ads** : Google Ads ciblées sur les mots-clés de conversion 3D
5. **Partenariats** : Sites d'impression 3D, marketplaces de modèles

## 🔒 Sécurité

- ✅ Traitement 100% client-side
- ✅ Aucune donnée envoyée à un serveur
- ✅ Pas de tracking utilisateur (peut être ajouté selon besoins)
- ✅ Code source auditable

## 📝 Licence

MIT License - Libre d'utilisation commerciale

## 🤝 Contribution

Les contributions sont les bienvenues !

1. Forkez le projet
2. Créez une branche (`git checkout -b feature/AmazingFeature`)
3. Committez vos changements (`git commit -m 'Add AmazingFeature'`)
4. Poussez vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrez une Pull Request

## 📧 Support

- **Email** : support@3dconverter.com
- **Documentation** : https://docs.3dconverter.com
- **Issues** : https://github.com/username/repo/issues

## 🌟 Crédits

- Three.js : https://threejs.org
- Inspiration : prosmart.io
- Icônes : Heroicons

## 🎉 Exemples de Succès

Des outils similaires comme **prosmart.io** génèrent plusieurs millions de dollars par an avec des outils simples mais utiles.

### Avantages Compétitifs

1. **Interface plus moderne** que les concurrents
2. **Prévisualisation 3D interactive** (rare chez les concurrents)
3. **100% gratuit pour commencer** (pas de carte bancaire)
4. **Open source** (possibilité de self-host)

---

**Fait avec ❤️ pour la communauté 3D**

*Transformez des fichiers 3D en quelques clics !*

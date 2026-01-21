# 🚀 Guide de Démarrage Rapide

Lancez votre convertisseur 3D en moins de 5 minutes !

## ⚡ Démarrage Immédiat

### Option 1 : Ouvrir directement (Plus simple)

```bash
# 1. Clonez le repo
git clone https://github.com/Babiii10/Un-convertisseur-de-formats-3D.git
cd Un-convertisseur-de-formats-3D

# 2. Ouvrez index.html dans votre navigateur
open index.html  # Mac
xdg-open index.html  # Linux
start index.html  # Windows
```

C'est tout ! Le site fonctionne immédiatement. ✨

### Option 2 : Avec un serveur local

```bash
# Avec Python (déjà installé sur Mac/Linux)
python3 -m http.server 8000

# Avec Node.js
npx http-server -p 8000

# Avec PHP
php -S localhost:8000
```

Puis ouvrez : `http://localhost:8000`

## 🎮 Test Rapide

### 1. Créer un fichier STL de test

Créez `test-cube.stl` avec ce contenu :

```stl
solid cube
  facet normal 0 0 1
    outer loop
      vertex 0 0 1
      vertex 1 0 1
      vertex 1 1 1
    endloop
  endfacet
  facet normal 0 0 1
    outer loop
      vertex 0 0 1
      vertex 1 1 1
      vertex 0 1 1
    endloop
  endfacet
endsolid cube
```

### 2. Testez la conversion

1. Ouvrez l'application
2. Glissez-déposez `test-cube.stl`
3. Visualisez le cube en 3D
4. Sélectionnez "OBJ" comme format de sortie
5. Cliquez "Convertir maintenant"
6. Le fichier `test-cube.obj` se télécharge !

## 💰 Activer la Monétisation (5 minutes)

### Stripe (Recommandé)

1. **Créez un compte Stripe** : https://dashboard.stripe.com/register

2. **Créez un produit** :
   - Allez sur : Products → Create product
   - Name: "3D Converter Premium"
   - Price: $9.00 USD
   - Billing period: Monthly
   - Cliquez "Save product"

3. **Récupérez vos clés** :
   - Developers → API keys
   - Copiez la "Publishable key" (pk_test_...)

4. **Intégrez dans le code** :

Ajoutez dans `index.html` (avant `</head>`) :
```html
<script src="https://js.stripe.com/v3/"></script>
```

Modifiez dans `converter.js` (ligne ~650) :
```javascript
// Remplacez cette section
document.querySelectorAll('.btn-subscribe').forEach(btn => {
    btn.addEventListener('click', async () => {
        // NOUVEAU CODE ICI
        const stripe = Stripe('pk_test_VOTRE_CLE_PUBLIQUE');

        const { error } = await stripe.redirectToCheckout({
            lineItems: [
                { price: 'price_VOTRE_PRICE_ID', quantity: 1 }
            ],
            mode: 'subscription',
            successUrl: window.location.origin + '?success=true',
            cancelUrl: window.location.origin + '?canceled=true',
        });

        if (error) {
            alert('Erreur : ' + error.message);
        }
    });
});
```

5. **Testez** :
   - Utilisez la carte de test : `4242 4242 4242 4242`
   - Date : N'importe quelle date future
   - CVC : N'importe quel 3 chiffres

## 🌐 Déploiement (2 minutes)

### Netlify (Gratuit, Plus Simple)

1. **Via l'interface web** :
   - Allez sur https://app.netlify.com/drop
   - Glissez-déposez votre dossier
   - Votre site est en ligne ! 🎉

2. **Via Git** :
   ```bash
   # 1. Push sur GitHub
   git remote add origin https://github.com/votre-username/convertisseur-3d.git
   git push -u origin main

   # 2. Sur Netlify
   # - New site from Git
   # - Sélectionnez votre repo
   # - Deploy!
   ```

### Vercel (Alternative)

```bash
npm i -g vercel
vercel
# Suivez les instructions
```

### GitHub Pages (Alternative)

```bash
# 1. Push sur GitHub
git push

# 2. Settings → Pages → Source: main branch
# Votre site : https://username.github.io/repo-name
```

## 📊 Ajoutez Analytics (2 minutes)

### Google Analytics

1. Créez une propriété sur https://analytics.google.com

2. Ajoutez dans `index.html` (avant `</head>`) :
```html
<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXXXX');
</script>
```

3. Remplacez `G-XXXXXXXXXX` par votre ID

### Plausible (Alternative respectueuse de la vie privée)

```html
<script defer data-domain="votredomaine.com" src="https://plausible.io/js/script.js"></script>
```

## 🎨 Personnalisation Rapide

### Changer les couleurs

Dans `styles.css` (ligne 9-15) :
```css
:root {
    --primary: #6366f1;      /* Violet → Changez en #3b82f6 pour Bleu */
    --secondary: #8b5cf6;    /* Violet clair */
    --success: #10b981;      /* Vert */
}
```

### Changer le logo

Remplacez le SVG dans `index.html` (ligne 12-16) par votre logo.

### Modifier le nombre de conversions gratuites

Dans `converter.js` (ligne 4) :
```javascript
let conversionsLeft = parseInt(localStorage.getItem('conversionsLeft') || '10'); // 10 au lieu de 5
```

### Changer le prix

Dans `index.html` (ligne 189) :
```html
<span class="amount">19</span> <!-- $19 au lieu de $9 -->
```

## 🐛 Dépannage

### Le modèle 3D ne s'affiche pas
- Vérifiez la console (F12)
- Assurez-vous que Three.js est chargé
- Testez avec un fichier STL simple

### La conversion ne fonctionne pas
- Vérifiez le format du fichier d'entrée
- Certains formats complexes peuvent échouer
- Consultez la console pour les erreurs

### Le paiement Stripe ne marche pas
- Vérifiez que vous utilisez la bonne clé (pk_test_ en dev)
- Vérifiez le Price ID
- Testez avec la carte 4242 4242 4242 4242

### Le site ne se charge pas en local
- Utilisez un serveur HTTP (pas en `file://`)
- Vérifiez que les fichiers sont bien dans le même dossier

## 📚 Prochaines Étapes

1. ✅ **Testez l'application** : Convertissez des fichiers
2. 🎨 **Personnalisez** : Couleurs, logo, textes
3. 💳 **Configurez Stripe** : Monétisation
4. 🚀 **Déployez** : Netlify/Vercel
5. 📈 **Ajoutez Analytics** : Google Analytics
6. 🎯 **SEO** : Optimisez les titres et descriptions
7. 📢 **Partagez** : Reddit, Twitter, forums

## 🆘 Besoin d'Aide ?

- 📖 **Documentation complète** : Voir `README.md`
- 💰 **Guide de monétisation** : Voir `MONETIZATION.md`
- 🐛 **Bugs** : Ouvrez une issue sur GitHub
- 💬 **Questions** : Discussions GitHub

## 🎉 Checklist de Lancement

- [ ] Site fonctionne en local
- [ ] Conversions testées (STL→OBJ, OBJ→STL)
- [ ] Stripe configuré et testé
- [ ] Site déployé en production
- [ ] Analytics installé
- [ ] Logo/branding personnalisé
- [ ] SEO optimisé (meta tags)
- [ ] Premier partage sur Reddit/Twitter

**Temps estimé total : 30 minutes** ⏱️

Bon lancement ! 🚀

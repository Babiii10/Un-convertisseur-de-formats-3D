# 💳 Configuration Stripe - Guide Complet

Ce guide vous explique comment configurer les paiements Stripe pour votre convertisseur 3D.

## 🚀 Configuration en 5 Minutes

### Étape 1 : Créer un compte Stripe

1. Allez sur https://dashboard.stripe.com/register
2. Créez votre compte (gratuit)
3. Vérifiez votre email

### Étape 2 : Créer un produit d'abonnement

1. Dans le Dashboard Stripe, allez sur **Products** → **Add product**

2. Remplissez les informations :
   - **Name** : `3D Converter Premium`
   - **Description** : `Conversions illimitées et fonctionnalités avancées`
   - **Pricing model** : `Standard pricing`
   - **Price** : `9.00 USD`
   - **Billing period** : `Monthly`

3. Cliquez sur **Save product**

4. **Copiez le Price ID** : Vous verrez quelque chose comme `price_1234567890abcdef`

### Étape 3 : Récupérer vos clés API

1. Allez sur **Developers** → **API keys**

2. Vous verrez deux clés :
   - **Publishable key** (pk_test_...) - Utilisée dans le frontend
   - **Secret key** (sk_test_...) - JAMAIS dans le frontend !

3. **Copiez la Publishable key**

### Étape 4 : Configurer l'application

Ouvrez le fichier `converter.js` et modifiez ces lignes (lignes 13-14) :

```javascript
// AVANT
const STRIPE_PUBLIC_KEY = 'pk_test_YOUR_KEY_HERE';
const STRIPE_PRICE_ID = 'price_YOUR_PRICE_ID';

// APRÈS (avec vos vraies clés)
const STRIPE_PUBLIC_KEY = 'pk_test_51Abc...votre_cle';
const STRIPE_PRICE_ID = 'price_1Xyz...votre_price_id';
```

### Étape 5 : Tester

1. Ouvrez votre application
2. Cliquez sur "Passer à Premium"
3. Cliquez sur "S'abonner maintenant"
4. Vous devriez être redirigé vers Stripe Checkout

**Carte de test** :
- Numéro : `4242 4242 4242 4242`
- Date : N'importe quelle date future (ex: 12/34)
- CVC : N'importe quel 3 chiffres (ex: 123)
- ZIP : N'importe quel code postal

## 📋 Checklist de Configuration

- [ ] Compte Stripe créé
- [ ] Produit Premium créé
- [ ] Price ID copié
- [ ] Publishable key copiée
- [ ] `converter.js` mis à jour avec vos clés
- [ ] Test de paiement réussi avec carte de test
- [ ] Vérification dans Dashboard Stripe

## 🔒 Mode Test vs Production

### Mode Test (Développement)

- Utilisez les clés commençant par `pk_test_` et `sk_test_`
- Les paiements ne sont pas réels
- Utilisez les cartes de test Stripe
- Idéal pour développement et démo

### Mode Production (En ligne)

1. **Activez votre compte Stripe** :
   - Allez sur Dashboard → **Activate your account**
   - Remplissez les informations légales et bancaires

2. **Utilisez les clés de production** :
   - Publishable key : `pk_live_...`
   - Secret key : `sk_live_...`

3. **Mettez à jour `converter.js`** :
   ```javascript
   const STRIPE_PUBLIC_KEY = 'pk_live_...'; // Clé LIVE
   ```

4. **Testez avec une vraie carte** (petite somme d'abord)

## 🎨 Personnalisation de Checkout

### Changer l'apparence

Dans votre Dashboard Stripe :
1. **Settings** → **Branding**
2. Ajoutez votre logo
3. Changez les couleurs
4. Prévisualisez

### Modifier les URLs de retour

Dans `converter.js` (lignes 1043-1044) :

```javascript
successUrl: window.location.origin + '?session_id={CHECKOUT_SESSION_ID}&success=true',
cancelUrl: window.location.origin + '?canceled=true',
```

Vous pouvez changer pour :
```javascript
successUrl: 'https://votresite.com/success',
cancelUrl: 'https://votresite.com/pricing',
```

## 💰 Tarification Alternative

### Option 1 : Prix différents

Créez plusieurs produits dans Stripe :

```javascript
const PRICES = {
    monthly: 'price_monthly_id',
    yearly: 'price_yearly_id',
    lifetime: 'price_lifetime_id'
};
```

### Option 2 : Paiement unique

Au lieu de `mode: 'subscription'` :

```javascript
const { error } = await stripe.redirectToCheckout({
    lineItems: [{ price: 'price_onetime', quantity: 1 }],
    mode: 'payment', // Au lieu de 'subscription'
    successUrl: '...',
    cancelUrl: '...'
});
```

### Option 3 : Plusieurs niveaux

```javascript
const PLANS = {
    basic: { name: 'Basic', price: 'price_basic', amount: 5 },
    pro: { name: 'Pro', price: 'price_pro', amount: 9 },
    enterprise: { name: 'Enterprise', price: 'price_enterprise', amount: 29 }
};
```

## 🔔 Webhooks (Avancé)

Pour gérer les événements (abonnement annulé, paiement échoué, etc.), configurez des webhooks :

### 1. Créer un endpoint webhook

Créez un fichier `webhook.php` ou utilisez un service backend :

```javascript
// Exemple avec Node.js/Express
app.post('/webhook', express.raw({type: 'application/json'}), (req, res) => {
    const sig = req.headers['stripe-signature'];
    const webhookSecret = 'whsec_...';

    try {
        const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);

        switch (event.type) {
            case 'customer.subscription.deleted':
                // Révoquer l'accès premium
                break;
            case 'invoice.payment_succeeded':
                // Renouveler l'accès premium
                break;
        }

        res.json({received: true});
    } catch (err) {
        res.status(400).send(`Webhook Error: ${err.message}`);
    }
});
```

### 2. Configurer dans Stripe

1. **Developers** → **Webhooks**
2. **Add endpoint**
3. URL : `https://votresite.com/webhook`
4. Événements : `customer.subscription.*`, `invoice.*`

## 📊 Tracking des Conversions

Pour voir vos revenus :

1. **Dashboard** → **Payments**
2. **Reports** → **Revenue**
3. Exportez les données

## 🛡️ Sécurité

### ⚠️ Important

- ✅ **Utilisez HTTPS** : Obligatoire pour les paiements
- ✅ **Jamais la Secret Key dans le frontend**
- ✅ **Validez côté serveur** pour production sérieuse
- ✅ **Configurez les webhooks** pour gérer les événements
- ✅ **Testez en mode test d'abord**

### Limitations de l'approche actuelle

Cette implémentation est **client-side only** :
- ✅ Parfait pour MVP et prototypes
- ✅ Fonctionne pour démos et petits projets
- ⚠️ Utilisateurs peuvent contourner la limite (LocalStorage)
- ⚠️ Pas de base de données utilisateurs
- ⚠️ Pas de gestion d'abonnement automatique

### Pour une application production

Ajoutez un backend :

```
Frontend (Client) → Stripe Checkout → Backend → Database
                                       ↓
                                   Webhooks
```

**Services backend recommandés** :
- Firebase + Cloud Functions
- Vercel + Serverless Functions
- Netlify Functions
- Backend custom (Node.js, Python, etc.)

## 🎯 Cartes de Test Stripe

| Carte | Numéro | Résultat |
|---|---|---|
| Succès | 4242 4242 4242 4242 | Paiement réussi |
| Déclinée | 4000 0000 0000 0002 | Carte déclinée |
| Fonds insuffisants | 4000 0000 0000 9995 | Fonds insuffisants |
| 3D Secure | 4000 0027 6000 3184 | Requiert authentification |

Toutes les dates futures et CVC fonctionnent.

## 💡 Conseils

1. **Commencez en mode test** : Ne passez pas en production avant d'avoir bien testé
2. **Surveillez le dashboard** : Vérifiez régulièrement vos paiements
3. **Configurez les emails** : Stripe envoie des reçus automatiquement
4. **Activez les webhooks** : Pour gérer les annulations et échecs
5. **Gardez vos clés secrètes** : Ne les commitez jamais dans Git

## 🆘 Problèmes Courants

### "Stripe is not defined"

Solution : Vérifiez que le script Stripe.js est chargé dans `index.html` :
```html
<script src="https://js.stripe.com/v3/"></script>
```

### "Invalid API key"

Solution : Vérifiez que vous avez copié la **Publishable key** (pk_test_...) et non la Secret key

### "No such price"

Solution : Vérifiez que le Price ID est correct et correspond à votre compte Stripe

### Le paiement fonctionne mais le premium n'est pas activé

Solution : Le code gère ça avec le paramètre URL `?success=true`. Vérifiez les lignes 1059-1069 de `converter.js`

## 📚 Ressources

- **Documentation Stripe** : https://stripe.com/docs
- **Dashboard Stripe** : https://dashboard.stripe.com
- **Cartes de test** : https://stripe.com/docs/testing
- **Checkout documentation** : https://stripe.com/docs/payments/checkout

## 🎉 C'est fait !

Votre système de paiement est configuré !

**Prochaines étapes** :
1. Testez avec une carte de test
2. Vérifiez dans votre Dashboard Stripe
3. Déployez votre application
4. Passez en mode production quand prêt

---

**Besoin d'aide ?** Consultez la [documentation Stripe](https://stripe.com/docs) ou contactez leur support (excellent !).

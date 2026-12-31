# Novaryx

Site vitrine principal de Novaryx : un portail qui présente l'écosystème et ses différentes branches.

## Pages
- Accueil : `index.html`
- Écosystème : `ecosysteme.html`
- Vision : `vision.html`
- Contact : `contact.html`

## Stack
- HTML sémantique
- CSS natif et responsive
- JavaScript natif, sans dépendance front-end
- Fonction serveur Vercel pour le formulaire de contact
- Aucun stockage de message dans une base de données

## Formulaire de contact

Le formulaire transmet les demandes par e-mail via l'API Resend. Le destinataire configuré est l'adresse de réception choisie par l'équipe. Aucun secret ni identifiant d'API ne doit être commité dans Git.

Variables d'environnement à configurer dans Vercel :
- `RESEND_API_KEY` : clé API Resend, à conserver exclusivement côté serveur.
- `CONTACT_FROM_EMAIL` : adresse expéditrice autorisée/vérifiée dans Resend.
- `CONTACT_TO_EMAIL` : adresse de réception.

Le formulaire renvoie une erreur explicite tant que ces variables ne sont pas configurées. Pour activer l'envoi, vérifier le domaine expéditeur dans Resend, créer la clé API, puis ajouter les variables dans les paramètres du projet Vercel. Ne jamais transmettre de clé secrète dans une conversation ou dans le dépôt.

Protections incluses : validation serveur, limitation de taille, liste de sujets autorisés, contrôle d'origine, champ honeypot, limitation de fréquence en mémoire (best-effort, non persistante entre instances serverless). Cette dernière ne remplace pas une protection anti-abus distribuée.

Les messages sont transmis directement par e-mail et ne sont pas conservés par l'application. Les journaux d'exécution de la plateforme peuvent toutefois contenir des métadonnées techniques ; ne pas journaliser le contenu des messages.

## Branches
- **Aurevia** : https://novaryx-aurevia.vercel.app/

## Développement local
Utiliser la CLI Vercel pour exécuter les fonctions API localement ; ouvrir directement les fichiers HTML ne permet pas de tester l'envoi.

## Déploiement
Hébergement Vercel. La fonction `/api/contact.js` est déployée côté serveur.

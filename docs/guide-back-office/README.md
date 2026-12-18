# Guide d'utilisation du back-office

Ce dossier contient le guide remis aux personnes qui utilisent le back-office
(`Guide-utilisation-back-office.pdf`) et tout ce qu'il faut pour le mettre à
jour : les textes, les captures d'écran et les scripts qui assemblent le PDF.

## Contenu du dossier

| Élément | Rôle |
| --- | --- |
| `Guide-utilisation-back-office.pdf` | Le guide à diffuser |
| `contenu/*.html` | Les textes du guide, un fichier par partie |
| `contenu/variables.json` | Titre, adresse du back-office, date de mise à jour |
| `contenu/guide.css` | Mise en page du PDF |
| `captures/` | Captures d'écran brutes et position des éléments annotés (`captures.json`) |
| `outils/` | Scripts de capture et d'assemblage |
| `build/` | Fichiers intermédiaires, régénérés à chaque assemblage (non versionnés) |

## Modifier un texte

C'est le cas le plus courant, et il ne demande pas de refaire les captures.

1. Modifiez le fichier concerné dans `contenu/`.
2. Si besoin, mettez à jour la date dans `contenu/variables.json`.
3. Réassemblez le PDF :

```bash
node docs/guide-back-office/outils/20-construire.mjs
```

Les numéros de page des renvois (`<ref vers="…"/>`) et le sommaire sont
recalculés automatiquement. Le script s'arrête en listant les erreurs de
contenu : capture ou repère introuvable, zone hors de l'image, renvoi vers un
titre inexistant…

### Prérequis de l'assemblage

- Node 22 ou plus (testé avec Node 24) et les dépendances du projet
  (`yarn install`), pour `sharp`.
- Google Chrome installé sur le poste.
- `playwright-core`, qui pilote Chrome. Il n'est pas dans les dépendances du
  projet : installez-le à part et indiquez son emplacement.

```bash
npm install --prefix ~/guide-outils playwright-core
```

```bash
export PLAYWRIGHT_FROM=~/guide-outils
```

## Balises du contenu

Les fichiers de `contenu/` sont du HTML simple, complété par quelques balises :

```html
<capture nom="fiches-liste" largeur="90" zone="0,0,1280,420"
         legende="Vue de la liste des fiches pratiques">
	<cadre sur="creer"/>
	<fleche vers="creer" depuis="droite"/>
	<pastille sur="recherche" n="1"/>
</capture>

<astuce>Texte mis en avant, avec l'ampoule.</astuce>

Voir <ref vers="identifiant-du-titre"/>.
```

- `nom` : le fichier de `captures/`, sans extension.
- `largeur` : en pourcentage de la largeur du texte.
- `zone` : la partie de la capture à afficher, `x,y,largeur,hauteur` en pixels
  de la fenêtre capturée.
- `sur` / `vers` : un repère enregistré avec la capture (voir `captures.json`),
  plusieurs repères réunis par `+`, ou des coordonnées `x,y,largeur,hauteur`.

Quelques classes complètent ces balises : `<ul class="reperes">` pour la légende
numérotée d'une capture, `<ol class="etapes">` pour un pas-à-pas et
`<table class="aide">` pour le tableau « Que faire si… ? ».

Toutes les options sont décrites en tête de `outils/20-construire.mjs`.

## Refaire les captures

À faire quand l'interface du back-office change. Les captures sont prises sur
une instance locale remplie de données de démonstration, jamais sur la
production.

> **Attention :** `yarn seed:dev` efface la base désignée par
> `POSTGRESQL_ADDON_URI`. Utilisez uniquement une base locale créée pour
> l'occasion.

1. Lancez une base PostgreSQL locale avec pgvector, par exemple :

   ```bash
   docker run -d --name mda-guide-pg -e POSTGRES_USER=user -e POSTGRES_PASSWORD=<mot-de-passe-local> -e POSTGRES_DB=guide -p 127.0.0.1:5436:5432 pgvector/pgvector:pg17
   ```

2. Créez un `.env` local à partir de `.env.example`, avec notamment :

   ```ini
   POSTGRESQL_ADDON_URI=postgresql://user:<mot-de-passe-local>@127.0.0.1:5436/guide
   ALBERT_API_URL=http://127.0.0.1:4010
   ALBERT_API_KEY=cle-fictive
   BASIC_AUTH_DISABLED=true
   NEXT_PUBLIC_SITE_URL=http://localhost:3210
   NEXT_PUBLIC_NEWSLETTER_ENABLED=true
   NEXT_PUBLIC_CHATBOT_ENABLED=false
   SMTP_HOST=localhost
   SMTP_PORT=1025
   CONTACT_PROS_CRA_RECIPIENT=contact@maisondelautisme.test
   GRAVITY_FORMS_API_URL=http://127.0.0.1:4011
   GRAVITY_FORMS_CONSUMER_KEY=cle-fictive
   GRAVITY_FORMS_CONSUMER_SECRET=secret-fictif
   GRAVITY_FORMS_FORM_ID=2
   ```

   Laissez les variables `S3_*` vides : les médias sont alors enregistrés
   localement, dans `medias/`.

3. Démarrez les services fictifs, chacun dans son terminal : l'API Albert
   (elle fournit le texte de la version simplifiée, sans clé réelle), puis la
   messagerie et l'API Gravity Forms des formulaires de contact (aucun envoi
   réel) :

   ```bash
   node docs/guide-back-office/outils/02-albert-fictif.mjs
   ```

   ```bash
   node docs/guide-back-office/outils/03-contact-fictif.mjs
   ```

4. Remplissez la base, puis construisez et servez le site sur le port 3210 :

   ```bash
   yarn seed:dev
   ```

   ```bash
   yarn build && yarn start -p 3210
   ```

5. Ajoutez les données de démonstration du guide (médiathèque rangée, fiche
   « vitrine », brouillon, demandes de contact, comptes d'exemple…). Le script
   peut être relancé :

   ```bash
   node docs/guide-back-office/outils/01-donnees-demo.mjs
   ```

6. Prenez les captures. Les captures de l'éditeur modifient la fiche
   « vitrine » : remettez-la en état avant de poursuivre.

   ```bash
   for s in 10-intro 11-mediatheque 12-fiches 13-editeur; do node docs/guide-back-office/outils/$s.mjs; done
   ```

   ```bash
   GUIDE_FORCE=1 node docs/guide-back-office/outils/01-donnees-demo.mjs
   ```

   ```bash
   for s in 14-formations 15-contenus 16-statiques 17-complements; do node docs/guide-back-office/outils/$s.mjs; done
   ```

7. Réassemblez le PDF :

   ```bash
   node docs/guide-back-office/outils/20-construire.mjs
   ```

Pour ne refaire qu'un écran, passez le début de son nom au script qui le
produit (scripts 11 à 17) :

```bash
node docs/guide-back-office/outils/15-contenus.mjs page-edition
```

| Script | Écrans capturés |
| --- | --- |
| `10-intro.mjs` | Connexion, tableaux de bord par rôle |
| `11-mediatheque.mjs` | Médiathèque : liste, dossiers, ajout et modification d'un média |
| `12-fiches.mjs` | Fiches pratiques : liste, création, publication, aperçu, versions, version simplifiée |
| `13-editeur.mjs` | Éditeur de contenu : barre d'outils, menus, blocs et leur rendu sur le site |
| `14-formations.mjs` | Formations : liste, édition, import, modalités de sélection, rôle « Pôle formations » |
| `15-contenus.mjs` | Pages et rubriques, actualités, parcours, générateur de contenu simplifié |
| `16-statiques.mjs` | Glossaire, cartographie, taxonomies, menu, footer, demandes des formulaires, rubrique « Autre » |
| `17-complements.mjs` | Verrou d'édition, onglet SEO, sous-menu du menu principal, page de présentation des formations, export, page « Compte », accueil du site… |

Après une nouvelle capture, vérifiez dans le PDF les figures concernées : si
l'écran a changé de taille, la `zone` et les coordonnées saisies à la main
sont à ajuster. Les annotations posées sur un repère nommé suivent
l'interface d'elles-mêmes.

## Réglages

| Variable d'environnement | Effet | Valeur par défaut |
| --- | --- | --- |
| `GUIDE_BASE_URL` | Adresse de l'instance à capturer | `http://localhost:3210` |
| `PLAYWRIGHT_FROM` | Dossier où `playwright-core` est installé | dépendances du projet |
| `GUIDE_DPI` | Résolution des images du PDF | `200` |
| `GUIDE_QUALITE` | Qualité JPEG des images du PDF | `82` |
| `GUIDE_FORCE` | Remet la fiche « vitrine » à zéro (`01-donnees-demo.mjs`) | non défini |
| `GUIDE_DEMO_PASSWORD` | Mot de passe des comptes de démonstration | voir `outils/comptes.mjs` |

Les comptes de `outils/comptes.mjs` n'existent que dans la base locale de
démonstration. Ne les réutilisez jamais ailleurs.

# PLUME — Cahier des charges final (version 1.0)

## 1. Vision et périmètre
Plume est une bibliothèque numérique et un espace de lecture/édition multilingue à ambition internationale. La première collection, **Héritages d’Afrique**, met en valeur les patrimoines documentaires africains. La plateforme couvrira à terme littérature, philosophie et pensée, sciences, histoire, arts, langues et traditions documentées.

## 2. Décisions éditoriales actées
- **Traditions orales :** uniquement des collectes historiques documentées pour la première collection. Toute collecte contemporaine ou contribution communautaire nécessitera un processus distinct de consentement et d’autorisation.
- **Deux traitements éditoriaux :** (A) transcription fidèle de l’édition source, avec graphies et particularités conservées ; (B) version modernisée, clairement signalée, sans remplacer ni masquer la version fidèle. Toute modernisation doit être traçable et attribuée à l’équipe éditoriale.
- **Sources :** bibliothèques numériques, archives physiques numérisées et partenariats avec institutions, bibliothèques, universités et détenteurs de fonds.
- **Orientation :** Afrique d’abord, multilingue, tous formats documentaires pertinents.
- **Droits :** pour la phase initiale, écarter les œuvres encore protégées et les licences ouvertes/contractuelles. Priorité aux œuvres dont le statut de domaine public est établi dans les territoires ciblés, sous réserve des formalités applicables.

## 3. Règle juridique et publication
Aucun document ne passe en production sur la seule base d’une mention « gratuit », « accessible » ou « domaine public » d’un site tiers. Le contrôle porte séparément sur : œuvre originale, auteur(s), traducteur(s), édition, préface/appareil critique, illustrations, photographie/scan, enregistrement et base de données/source. Le statut est documenté par territoire.

En RDC, l’ordonnance-loi n° 86-033 du 5 avril 1986 prévoit une durée générale de protection patrimoniale de la vie de l’auteur + 50 années civiles (art. 74), mais ses articles 81–82 prévoient aussi une administration de l’exploitation du domaine public, une autorisation/déclaration préalable et une redevance. **Le lancement en RDC doit donc être précédé d’une clarification juridique écrite sur l’organisme compétent, les formalités et les redevances.** Respect des droits moraux et de la paternité dans tous les cas.

## 4. Parcours de traitement d’une œuvre
1. Repérage et fiche de provenance.
2. Identification de l’auteur, des narrateurs/contributeurs connus, du traducteur et des responsables éditoriaux.
3. Collecte de la source primaire : scan complet, page de titre, colophon, préface, planches et métadonnées.
4. Analyse des droits par élément et par territoire ; archivage des preuves et de la date de contrôle.
5. OCR / transcription, correction avec comparaison à l’original, conservation des variantes.
6. Création de deux rendus si possible : fidèle et modernisé, chaque intervention étant documentée.
7. Contextualisation historique et culturelle, notamment des biais coloniaux, catégories obsolètes et conditions de collecte.
8. Relecture linguistique, éditoriale et juridique.
9. Publication après validation explicite ; réexamen périodique et procédure de retrait/signalement.

## 5. Métadonnées minimales
Identifiant stable ; titre original et titre d’affichage ; auteur(s) ; narrateur(s)/collecteur(s) si pertinents ; traducteur(s) ; date de création/publication ; langue(s) ; région/communauté ; genre/format ; édition exacte ; bibliothèque/fonds ; URL et identifiant de source ; scan maître ; transcription ; version modernisée ; notes éditoriales ; statut des droits ; territoires ; preuves ; vérificateur ; date de vérification ; historique des modifications.

## 6. Workflow des droits
Statuts : `pending`, `verified`, `restricted`, `rejected`.
- `pending` : visible uniquement dans l’espace éditorial, jamais dans le catalogue public.
- `verified` : publication autorisée pour les territoires explicitement listés, après vérification des formalités.
- `restricted` : accès bloqué ou limité selon les territoires/éléments.
- `rejected` : ne pas intégrer.

Le statut `verified` doit exiger au minimum la validation de l’édition, de la traduction (si présente), des illustrations (si présentes), des territoires, des preuves, du responsable et de la date. Aucun statut global implicite.

## 7. Première collection — lots de travail
Objectif de constitution : 30 dossiers, sans présumer qu’ils sont tous publiables.
- 10 récits, contes, fables et traditions documentées ;
- 5 littérature, poésie ou théâtre ;
- 5 histoire, géographie et sociétés ;
- 4 pensée, philosophie et traditions intellectuelles ;
- 3 langues et linguistique ;
- 3 sciences, techniques et arts.

Le registre initial comporte des candidats de repérage uniquement. Aucun texte intégral n’est inclus tant que la source exacte et les droits ne sont pas validés.

## 8. Fonctionnalités produit
### Lecteur
Recherche par titre, auteur, langue, région, période, genre et collection ; lecture web responsive ; table des matières ; affichage original/fidèle/modernisé ; notes de provenance ; téléchargement uniquement si les droits et formats l’autorisent ; accessibilité clavier et lecteurs d’écran.

### Administration éditoriale
Import de métadonnées ; dépôt des scans maîtres ; suivi OCR/correction ; gestion des versions ; registre de droits et preuves ; validation à plusieurs niveaux ; journal d’audit ; gestion des demandes de retrait ; rôles séparés (catalogueur, éditeur, juriste/valideur, administrateur).

### Espace créateur
Distinguer les œuvres originales déposées par les utilisateurs du fonds patrimonial de Plume. Déclaration de titularité/autorisation, provenance et licence obligatoire pour les contributions futures. Ne pas permettre au champ libre « domaine public » de servir de preuve.

## 9. Architecture technique cible
- Frontend responsive ; API serveur ; base relationnelle pour les métadonnées et workflow ; stockage objet pour scans et fichiers ; index de recherche multilingue ; pipeline OCR ; journal d’audit et sauvegardes.
- Le prototype fourni est un site statique : `localStorage`, comptes de démonstration et catalogue local. Il ne constitue pas une plateforme de production, ne fournit ni authentification sécurisée ni contrôle d’accès serveur, ni paiements réels.
- Étape suivante recommandée : API + base persistante, authentification et rôles, stockage privé des sources maîtres, puis moteur de recherche et pipeline OCR.

## 10. Critères d’acceptation de la première version
- Un candidat `pending` n’apparaît jamais dans le catalogue public.
- Toute œuvre publiée possède source et édition exactes, attribution, langues, région, statut et territoires validés.
- Le lecteur distingue la transcription fidèle de la version modernisée.
- Les modifications éditoriales sont traçables.
- Les contenus sous droits incertains sont bloqués par défaut.
- Les pages fonctionnent sur mobile et ordinateur ; textes accessibles et navigation claire.
- La conformité RDC et les pays cibles est documentée avant activation commerciale.

## 11. Hors périmètre initial
Œuvres protégées ; œuvres sous licence Creative Commons ou autres licences ouvertes (à réexaminer ultérieurement) ; collectes orales contemporaines sans consentement ; traductions ou adaptations récentes non autorisées ; reproduction de scans dont les conditions d’utilisation ne sont pas établies ; paiement/monétisation avant validation des droits et de l’infrastructure.

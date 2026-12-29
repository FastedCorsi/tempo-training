# Tempo

Carnet d’entraînement en français pour navigateur, avec export Excel et échanges de sauvegardes chiffrées.

La page d’accueil est publique. Le contenu du carnet est chiffré avant publication. Le navigateur déchiffre les données avec Web Crypto et enregistre localement les modifications chiffrées. Un fichier d’accès permet à son détenteur de lire le carnet, y compris les versions chiffrées déjà récupérées.

## Utilisation

- Ouvrir la page en HTTPS et saisir le code personnel ou sélectionner le fichier d’accès privé.
- Dans le programme, ouvrir une séance et choisir **Démarrer la séance**. Les charges et les répétitions précises sont proposées pour chaque série prévue. Ajuster les écarts et compléter les fourchettes. La croix permet d’ignorer une série. Cocher l’exercice pour confirmer les valeurs proposées. Après un verrouillage, choisir **Reprendre**.
- Choisir **Terminer la séance** pour préparer le bilan. Vérifier la durée et la série repère, puis renseigner son ressenti. Les temps en secondes restent dans le détail des séries. Enregistrer pour ajouter une seule ligne au suivi, avec le détail dans le commentaire.
- Utiliser Échanges pour transférer les modifications au format chiffré `.tempo`. Les fiches modifiées des deux côtés nécessitent un choix à l’import.
- Pour transmettre une seule séance, choisir **Suivi → Partager le bilan**. Le fichier `.tempo` contient uniquement le bilan sélectionné. Le texte à copier ou partager est lisible en clair et inclut le ressenti. Vérifier son contenu et le destinataire. Ce partage ne marque pas le bilan comme envoyé à Sheets.
- Utiliser Excel pour télécharger la version actualisée ou le classeur initial. Les fichiers `.xlsx` sont en clair.
- Dans **Diète**, ouvrir le classeur privé du coach avec un compte Google autorisé ou télécharger sa version Excel séparément. Importer cette copie pour consulter les onglets visibles dans Tempo. Le lecteur affiche les valeurs enregistrées dans le classeur sans recalculer les formules. Pour les formats et les annotations d’origine, ouvrir le classeur. La copie locale de la diète est chiffrée à part dans ce navigateur pour le rôle connecté. Elle reste hors des sauvegardes d’entraînement `.tempo`. Réimporter le fichier pour l’actualiser.
- Exporter une sauvegarde avant d’effacer le stockage du navigateur. Le cadenas verrouille le carnet.

Ne jamais déposer ici de code privé, de fichier d’accès, de classeur ou de données lisibles.

## Connexion Google facultative

Dans **Suivi → Connecter Google**, l’autorisation temporaire utilise Google Identity Services et la portée `drive.file`. Le code Tempo reste nécessaire. La mise en service nécessite un client OAuth Web, Google Drive API, Google Sheets API, Google Picker API et une clé de navigateur limitée à Picker et à l’origine du site. Aucun secret client ne doit être saisi. Le bouton de configuration est disponible si le carnet ne contient pas encore ces paramètres.

- **Sauvegarde personnelle** enregistre dans Drive une nouvelle copie chiffrée des modifications à la demande ou à chaque bilan enregistré pendant la connexion. Le fichier se restaure après vérification des changements. Les vingt dernières copies sont proposées. Les autres restent accessibles depuis Drive. Garder son code séparément.
- **Suivi partagé** nécessite de choisir le classeur prévu et d’avoir le droit de le modifier. Les douze cellules du bilan sont lisibles par les personnes autorisées à consulter ce classeur. Les brouillons et les autres onglets restent hors de cet envoi. Un bilan peut être transmis manuellement ou lors de son enregistrement si cette option est activée. Une suppression locale ne supprime aucune ligne distante.
- Tempo contrôle les en-têtes et la version de la ligne, puis relit le résultat. Des métadonnées Google Sheets identifient la ligne sans nouvelle colonne. Éviter les modifications simultanées d’une même ligne pendant un envoi. Après un incident, vérifier l’état dans **Suivi** avant de réessayer.
- Le verrouillage arrête les transferts de la session et efface le jeton en mémoire. Un envoi déjà reçu par Google peut aboutir. Pour retirer l’autorisation au projet, utiliser la gestion des applications du compte Google. Les saisies locales ne sont pas envoyées en arrière-plan après fermeture du site.

## Ressources

Les photographies de salle et d’haltérophilie proviennent d’[Unsplash](https://unsplash.com/license) ([couverture](https://images.unsplash.com/photo-1517836357463-d25dfeac3438), [séance](https://images.unsplash.com/photo-1517838277536-f5f99be501cd)). Les polices Anton et Inter sont distribuées sous SIL Open Font License. La compression du classeur utilise fflate 0.8.2 sous licence MIT. Les licences correspondantes se trouvent dans `assets`.

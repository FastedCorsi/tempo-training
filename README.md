# Tempo

Carnet d’entraînement en français pour navigateur, avec export Excel et échanges de sauvegardes chiffrées.

La page d’accueil est publique. Le carnet chiffré nécessite un compte Google autorisé et un fichier Drive privé. Le site conserve les modifications chiffrées dans le navigateur.

## Utilisation

- Choisir **Se connecter avec Google**. À la première ouverture, Google peut demander de sélectionner le fichier « Tempo · Accès privé ». Ne jamais publier ce fichier.
- Sur un appareil personnel, la mémorisation est activée par défaut. L’adresse Google est conservée en clair dans ce navigateur pour présélectionner le compte. L’onglet reste ouvert sans limite d’inactivité. Sur un appareil partagé, décocher cette option avant la connexion. Le cadenas verrouille le carnet. **Oublier ce compte** ou **Se déconnecter** efface l’adresse mémorisée.
- Après fermeture ou rechargement, toucher le bouton Google pour confirmer l’accès. Si l’autorisation Drive expire en cours de séance, choisir **Reconnexion Google** pour la renouveler sans fermer le carnet. Les envois automatiques doivent être réactivés à chaque connexion.
- La rotation de Tempo reprend les trois séances du programme dans l’ordre. Le dimanche répète la séance du lundi, avec un bilan indépendant. Le lundi suivant commence par la deuxième séance de la semaine précédente. L’accueil indique la progression de la semaine en cours. Le programme conserve les semaines passées et avance automatiquement de façon à afficher trois semaines d’avance. Une modification de date ou une suppression manuelle reste prioritaire.
- Le calendrier est calculé dans Tempo à partir du programme importé. Les dates calculées figurent dans l’export Excel actualisé. Le fichier d’origine est conservé. La rotation ne modifie aucune cellule du classeur partagé et ne récupère pas ses futures modifications.
- Dans le programme, ouvrir une séance et choisir **Démarrer la séance**. Les charges et répétitions fixes sont proposées par série, y compris les deux phases « top set » et « back-off » lorsque les colonnes concordent. Pour une fourchette, toucher le résultat réalisé ou le saisir. La croix permet d’ignorer une série. Cocher l’exercice pour confirmer les valeurs proposées. Après un verrouillage, choisir **Reprendre**. Dans une ancienne saisie, **Compléter les champs vides avec le prévu** récupère les valeurs fixes en conservant les saisies.
- Entre deux séries, toucher la durée souhaitée pour lancer le repos. Pour une fourchette, Tempo propose les deux bornes et le milieu. Si la consigne est absente ou ambiguë, saisir une durée en secondes. Le bouton haut-parleur active un signal avec un bref essai. Garder Tempo au premier plan pour l’entendre. Le décompte est recalculé au retour sur la page. Mettre le repos en pause ou l’arrêter ne modifie ni la durée totale de la séance ni les champs du coach.
- Choisir **Terminer la séance** pour préparer le bilan. Vérifier la durée et la série repère, puis renseigner son ressenti. Les temps en secondes restent dans le détail des séries. Enregistrer pour ajouter une seule ligne au suivi, avec le détail dans le commentaire.
- Utiliser Échanges pour transférer les modifications au format chiffré `.tempo`. Les fiches modifiées des deux côtés nécessitent un choix à l’import.
- **Enregistrer et envoyer** enregistre le bilan puis ouvre son aperçu. Depuis **Suivi**, utiliser **Envoyer au coach** sur une séance ou **Envoyer** pour en cocher plusieurs. Vérifier le ressenti et les séries, puis choisir le destinataire dans le menu de partage du téléphone. On peut aussi copier le texte ou télécharger un classeur Excel limité aux 12 colonnes des bilans choisis. Le texte et le classeur sont en clair. Le format chiffré `.tempo` reste disponible pour un bilan individuel. Ces partages ne modifient pas Google Sheets.
- **Stats** affiche les séances réalisées sur la période choisie. Pour les charges et les répétitions, chaque point représente le maximum renseigné pour un exercice dans une séance. La courbe utilise la série repère et les séries reconnues dans le commentaire au format de Tempo. Les secondes sont exclues des répétitions. Toucher la courbe ou utiliser les flèches pour retrouver une séance et partager son bilan.
- Utiliser Excel pour télécharger la version actualisée ou le classeur initial. Les fichiers `.xlsx` sont en clair.
- Dans **Diète**, charger le classeur privé du coach depuis Google ou importer une copie Excel. Le lecteur affiche les valeurs enregistrées dans le classeur sans recalculer les formules. Pour les formats et les annotations d’origine, ouvrir le classeur. La copie locale de la diète est chiffrée à part dans ce navigateur pour le rôle connecté. Elle reste hors des sauvegardes d’entraînement `.tempo`.
- Exporter une sauvegarde avant d’effacer le stockage du navigateur. Le cadenas verrouille le carnet.

Ne jamais déposer ici de code privé, de fichier d’accès, de classeur ou de données lisibles.

## Accès avec Google

Le navigateur obtient une autorisation temporaire via Google Identity Services et la portée `drive.file`. Google Drive vérifie les droits sur le fichier d’accès privé. Tempo vérifie aussi l’identifiant du compte pour ouvrir le carnet dans le rôle prévu. Les anciens codes ne sont plus acceptés. Les anciennes copies déjà obtenues restent lisibles avec les anciens accès.

Les modifications présentes dans le même navigateur sont reprises lors de la première connexion et conservées dans leur format d’origine en plus de la nouvelle copie. Les sauvegardes chiffrées des deux versions peuvent être importées dans Échanges.

- **Sauvegarde personnelle** enregistre dans Drive une nouvelle copie chiffrée des modifications à la demande ou à chaque bilan enregistré pendant la connexion. Le fichier se restaure après vérification des changements. Les vingt dernières copies sont proposées. Les autres restent accessibles depuis Drive. Conserver le fichier d’accès privé dans Drive.
- Le même compte permet de récupérer la diète en lecture seule et d’envoyer un bilan au classeur du coach. Google peut demander de choisir chaque fichier à sa première utilisation. Le bouton **Charger depuis Google** ou **Actualiser depuis Google** conserve une copie locale de la diète.
- **Suivi partagé** nécessite de choisir le classeur prévu et d’avoir le droit de le modifier. Les douze cellules du bilan sont lisibles par les personnes autorisées à consulter ce classeur. Les brouillons et les autres onglets restent hors de cet envoi. Un bilan peut être transmis manuellement ou lors de son enregistrement si cette option est activée. Une suppression locale ne supprime aucune ligne distante.
- Tempo contrôle les en-têtes et la version de la ligne, puis relit le résultat. Des métadonnées Google Sheets identifient la ligne sans nouvelle colonne. Éviter les modifications simultanées d’une même ligne pendant un envoi. Après un incident, vérifier l’état dans **Suivi** avant de réessayer.
- Le verrouillage arrête les transferts de la session et efface le jeton en mémoire. Un envoi déjà reçu par Google peut aboutir. Pour retirer l’autorisation au projet, utiliser la gestion des applications du compte Google. Les saisies locales ne sont pas envoyées en arrière-plan après fermeture du site.

## Ressources

L’icône du bouton Google provient des [ressources officielles Google Identity](https://developers.google.com/identity/branding-guidelines).

Les photographies de salle et d’haltérophilie proviennent d’[Unsplash](https://unsplash.com/license) ([couverture](https://images.unsplash.com/photo-1517836357463-d25dfeac3438), [séance](https://images.unsplash.com/photo-1517838277536-f5f99be501cd)). Les polices Anton et Inter sont distribuées sous SIL Open Font License. La compression du classeur utilise fflate 0.8.2 sous licence MIT. Les licences correspondantes se trouvent dans `assets`.

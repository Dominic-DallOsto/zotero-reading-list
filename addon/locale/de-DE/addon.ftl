### Localization for Zotero Reading List Addon
### Language: de-DE

##  General Addon Texts
#   Addon Title
addon-title = Zotero Reading List

#   Column Title
read-status = Lesestatus

#   Preferences Title
prefs-title = Reading List

##  Context Menu
read-status-menu-name = 
    .label= Lesestatus
read-status-name-placeholder =
    .label={$title}
read-status-none =
    .label=Keiner

##  Custom Reading Statuses
#   Shortcut Placeholder
pref-keyboard-shortcut-capture-placeholder = Zum Festlegen Tastenkombination drücken

#   Error/ Warning Messages
duplicate-status-names-title = Doppelte Namen für benutzerdefinierte Lesestatus
duplicate-status-names-description = Zwei oder mehr benutzerdefinierte Lesestatus haben denselben Namen. Dies wird nicht unterstützt. Bitte stellen Sie sicher, dass alle Namen Ihrer benutzerdefinierten Lesestatus eindeutig sind.
invalid-status-names-title = Ungültige Zeichen in benutzerdefinierten Lesestatus
invalid-status-names-description = Benutzerdefinierte Lesestatus und Symbole dürfen keines der folgenden Zeichen enthalten: : ; or |. Bitte entfernen Sie diese Zeichen.
duplicate-keyboard-shortcuts-title = Doppelte Tastenkombinationen
duplicate-keyboard-shortcuts-description = Für zwei oder mehr Status wird dieselbe Tastenkombination verwendet. Dies wird nicht unterstützt. Bitte stellen Sie sicher, dass alle Tastenkombinationen eindeutig sind.

##  Automatically Label New Items
autolabelnewitems-disabled = Deaktiviert

##  Tag and Read Status Synchronisation
#   Dialog Messages
enable-tag-synchronisation-title = Zotero-Tags an Lesestatus anpassen?
enable-tag-synchronisation-prompt = Sie haben gerade die Synchronisierung von Zotero-Tags und Lesestatus aktiviert. Möchten Sie die Zotero-Tags aller Einträge an Ihren Lesestatus anpassen?
tags-to-readstatus-message-progress = { $numItems ->
        [one] Lesestatus für { $numItems } Eintrag in der Bibliothek wird anhand der Zotero-Tags aktualisiert
       *[other] Lesestatus für { $numItems } Einträge in der Bibliothek wird anhand der Zotero-Tags aktualisiert
    }
readstatus-to-tags-message-progress = { $numItems ->
        [one] Zotero-Tags für { $numItems } Eintrag in der Bibliothek werden anhand des Lesestatus aktualisiert
       *[other] Zotero-Tags für { $numItems } Einträge in der Bibliothek werden anhand des Lesestatus aktualisiert
    }
tags-to-readstatus-message-done = { $numItems ->
        [one] Lesestatus für { $numItems } Eintrag in der Bibliothek wurde anhand der Zotero-Tags aktualisiert
       *[other] Lesestatus für { $numItems } Einträge in der Bibliothek wurde anhand der Zotero-Tags aktualisiert
    }
readstatus-to-tags-message-done = { $numItems ->
        [one] Zotero-Tags für { $numItems } Eintrag in der Bibliothek wurden anhand des Lesestatus aktualisiert
       *[other] Zotero-Tags für { $numItems } Einträge in der Bibliothek wurden anhand des Lesestatus aktualisiert
    }
    
#   Error/ Warning Messages
tags-to-readstatus-message-error = Fehler beim Aktualisieren des Lesestatus anhand der Zotero-Tags
readstatus-to-tags-message-error = Fehler beim Aktualisieren der Zotero-Tags anhand des Lesestatus
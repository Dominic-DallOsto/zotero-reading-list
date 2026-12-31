### Localization for Zotero Reading List Addon
### Language: en-US

##  General Addon Texts
#   Addon Title
addon-title = Zotero Reading List

#   Column Title
read-status = Read Status

#   Preferences Title
prefs-title = Reading List

##  Context Menu
read-status-menu-name = 
    .label= Read Status
read-status-name-placeholder =
    .label={$title}
read-status-none =
    .label=None

##  Custom Reading Statuses
#   Shortcut Placeholder
pref-keyboard-shortcut-capture-placeholder = Press key(s) to set

#   Error/ Warning Messages
duplicate-status-names-title = Duplicate Custom Reading Statuses
duplicate-status-names-description = Two or more custom reading status names are the same. This isn't supported. Please ensure all of your custom reading status names are unique.
invalid-status-names-title = Custom Reading Statuses Contains Invalid Characters
invalid-status-names-description = Custom reading statuses and icons cannot contain the characters : ; or |. Please remove these characters.
duplicate-keyboard-shortcuts-title = Duplicate Keyboard Shortcuts
duplicate-keyboard-shortcuts-description = Two or more statuses are using the same keyboard shortcut. This isn't supported. Please ensure all of your keyboard shortcuts are unique.

##  Automatically Label New Items
autolabelnewitems-disabled = Disabled

##  Tag and Read Status Synchronisation
#   Dialog Messages
enable-tag-synchronisation-title = Update tags to match read statuses?
enable-tag-synchronisation-prompt = You just enabled tag and read status synchronisation. Do you want to update all items' tags to match their read statuses?
tags-to-readstatus-message-progress = { $numItems ->
        [one] Updating item read statuses to match tags for { $numItems } item in library
       *[other] Updating item read statuses to match tags for { $numItems } items in library
    }
readstatus-to-tags-message-progress = { $numItems ->
        [one] Updating item tags to match read statuses for { $numItems } item in library
       *[other] Updating item tags to match read statuses for { $numItems } items in library
    }
tags-to-readstatus-message-done = { $numItems ->
        [one] Updated item read statuses to match tags for { $numItems } item in library
       *[other] Updated item read statuses to match tags for { $numItems } items in library
    }
readstatus-to-tags-message-done = { $numItems ->
        [one] Updated item tags to match read statuses for { $numItems } item in library
       *[other] Updated item tags to match read statuses for { $numItems } items in library
    }

#   Error/ Warning Messages
tags-to-readstatus-message-error = Error updating read statuses to match tags
readstatus-to-tags-message-error = Error updating tags to match read statuses
import { config } from "../../package.json";
import { getLocaleID, getString } from "../utils/locale";
import { patch as $patch$, unpatch as $unpatch$ } from "../utils/patcher";
import {
	getPref,
	setPref,
	clearPref,
	initialiseDefaultPref,
	getPrefGlobalName,
} from "../utils/prefs";
import {
	getItemExtraProperty,
	setItemExtraProperty,
	clearItemExtraProperty,
	removeFieldValueFromExtraData,
} from "../utils/extraField";
const READ_STATUS_COLUMN_ID = "readstatus";
const READ_STATUS_EXTRA_FIELD = "Read_Status";
const READ_DATE_EXTRA_FIELD = "Read_Status_Date";

const TAG_TYPE_AUTOMATIC = 1;

export const DEFAULT_STATUS_NAMES = [
	"New",
	"To Read",
	"In Progress",
	"Read",
	"Not Reading",
];
export const DEFAULT_STATUS_ICONS = ["⭐", "📙", "📖", "📗", "📕"];

export const DEFAULT_STATUS_CHANGE_FROM = ["New", "To Read"];
export const DEFAULT_STATUS_CHANGE_TO = ["In Progress", "In Progress"];

export const SHOW_ICONS_PREF = "show-icons"; // deprecated
export const READ_STATUS_FORMAT_PREF = "read-status-format";
export const READ_STATUS_FORMAT_HEADER_SHOW_ICON =
	"readstatuscolumn-format-header-showicon";
export const LABEL_NEW_ITEMS_PREF = "label-new-items";
export const LABEL_NEW_ITEMS_PREF_DISABLED = "|none|";
export const LABEL_ITEMS_WHEN_OPENING_FILE_PREF =
	"label-items-when-opening-file";
export const ENABLE_KEYBOARD_SHORTCUTS_PREF = "enable-keyboard-shortcuts";
export const STATUS_NAME_AND_ICON_LIST_PREF = "statuses-and-icons-list";
export const STATUS_CHANGE_ON_OPEN_ITEM_LIST_PREF =
	"status-change-on-open-item-list";
export const KEYBOARD_SHORTCUTS_PREF = "keyboard-shortcuts";
export const CLEAR_STATUS_KEYBOARD_SHORTCUT_PREF =
	"clear-status-keyboard-shortcut";

export const MODIFIER_MASK_ALT = 1;
export const MODIFIER_MASK_CTRL = 2;
export const MODIFIER_MASK_SHIFT = 4;
export const MODIFIER_MASK_META = 8;
export const SET_READ_STATUS_TAGS_PREF = "set-read-status-tags";
export const TAG_SYNCHRONISATION = "tag-synchronisation";
export const TAG_SYNCHRONISATION_PREF = "tag-synchronisation";
export const TAG_SYNCHRONISATION_FORMAT_PREF = "tag-synchronisation-format";

enum ReadStatusFormat {
	ShowBoth = 0,
	ShowText = 1,
	ShowIcon = 2,
}

enum TagSynchronisationFormat {
	ShowEmoji = 0,
	NoEmoji = 1,
}

/**
 * Return selected regular items
 */
function getSelectedItems() {
	return (
		Zotero.getActiveZoteroPane()
			?.getSelectedItems()
			.filter((item) => item.isRegularItem()) || []
	);
}

export const FORBIDDEN_PREF_STRING_CHARACTERS = new Set(":;|");

export function prefStringToList(prefString: string) {
	const [statusString, iconString] = prefString.split("|");
	return [statusString.split(";"), iconString.split(";")];
}

export function listToPrefString(stringList: string[], iconList: string[]) {
	return stringList.join(";") + "|" + iconList.join(";");
}

/**
 * Parse a stored keyboard shortcut entry ("{modifierMask}:{code}") into its
 * modifier mask and keyboard event `code`. Returns `undefined` for malformed
 * entries.
 */
export function parseShortcutEntry(
	entry: string,
): { mask: number; code: string } | undefined {
	const [maskString, code] = entry.split(":");
	const mask = Number(maskString);
	if (Number.isInteger(mask) && mask >= 0 && code && code.length > 0) {
		return { mask, code };
	}
	return undefined;
}

/**
 * Convert a `;`-separated list of keyboard shortcut entries (one per status,
 * in the same order as the status list) into a list of parsed shortcuts.
 * Malformed entries are skipped.
 */
export function shortcutToList(
	prefString: string,
): Array<{ mask: number; code: string }> {
	const shortcuts: Array<{ mask: number; code: string }> = [];
	for (const entry of prefString.split(";")) {
		if (!entry) {
			continue;
		}
		const parsed = parseShortcutEntry(entry);
		if (parsed) {
			shortcuts.push(parsed);
		}
	}
	return shortcuts;
}

/**
 * Convert a list of parsed shortcuts back into a `;`-separated list of
 * "{modifierMask}:{code}" entries.
 */
export function listToShortcuts(
	shortcuts: Array<{ mask: number; code: string }>,
): string {
	return shortcuts
		.map((shortcut) => `${shortcut.mask}:${shortcut.code}`)
		.join(";");
}

/**
 * Build the modifier bitmask (see `MODIFIER_MASK_*` constants) from a
 * keyboard event's modifier state.
 */
export function parseModifierMask(
	altKey: boolean,
	ctrlKey: boolean,
	shiftKey: boolean,
	metaKey: boolean,
): number {
	let mask = 0;
	if (altKey) {
		mask |= MODIFIER_MASK_ALT;
	}
	if (ctrlKey) {
		mask |= MODIFIER_MASK_CTRL;
	}
	if (shiftKey) {
		mask |= MODIFIER_MASK_SHIFT;
	}
	if (metaKey) {
		mask |= MODIFIER_MASK_META;
	}
	return mask;
}

/**
 * Convert a keyboard event `code` (e.g. "Digit1", "KeyA", "Numpad2") into a
 * short display name (e.g. "1", "A", "2").
 */
export function formatKeyCode(code: string): string {
	if (code.startsWith("Digit")) {
		return code.replace("Digit", "");
	} else if (code.startsWith("Numpad")) {
		return code.replace("Numpad", "");
	} else if (code.startsWith("Key")) {
		return code.replace("Key", "");
	}
	return code;
}

/**
 * Format a keyboard shortcut (modifier mask + keyboard event `code`) into a
 * human-readable string, e.g. "Alt+1" or "Ctrl+Shift+A".
 */
export function formatShortcut(mask: number, code: string): string {
	const parts: string[] = [];
	if (mask & MODIFIER_MASK_CTRL) {
		parts.push("Ctrl");
	}
	if (mask & MODIFIER_MASK_SHIFT) {
		parts.push("Shift");
	}
	if (mask & MODIFIER_MASK_ALT) {
		parts.push("Alt");
	}
	if (mask & MODIFIER_MASK_META) {
		parts.push("Meta");
	}
	parts.push(formatKeyCode(code));
	return parts.join("+");
}

/**
 * Whether a keyboard event's `code` should be considered a match for the given
 * stored `code`. `Digit{n}` and `Numpad{n}` are treated as equivalent so that
 * keyboards with a number pad keep working (see #9 #53).
 */
export function shortcutCodeMatches(
	storedCode: string,
	eventCode: string,
): boolean {
	return (
		storedCode === eventCode ||
		formatKeyCode(storedCode) == formatKeyCode(eventCode)
	);
}

/**
 * Default keyboard shortcuts for the given number of statuses: Alt+1, Alt+2,
 * ... Alt+9, then Alt+A, Alt+B, ... (Alt+0 is reserved for clearing the read
 * status).
 */
export function defaultShortcutsForStatusCount(statusCount: number): string {
	const shortcuts: Array<{ mask: number; code: string }> = [];
	for (let i = 0; i < statusCount; i++) {
		let code: string;
		if (i < 9) {
			code = `${i + 1}`;
		} else {
			code = `${String.fromCharCode(65 + (i - 9))}`;
		}
		shortcuts.push({ mask: MODIFIER_MASK_ALT, code });
	}
	return listToShortcuts(shortcuts);
}

export default class ZoteroReadingList {
	itemAddedListenerID?: string;
	fileOpenedListenerID?: string;
	itemTreeReadStatusColumnId?: string | false;
	preferenceUpdateObservers?: symbol[];
	statusNames: string[];
	statusIcons: string[];
	rightClickMenuID?: string | false;

	constructor() {
		this.initialiseDefaultPreferences();
		[this.statusNames, this.statusIcons] = prefStringToList(
			getPref(STATUS_NAME_AND_ICON_LIST_PREF)! as string,
		);

		// Use Fluent for localization
		// As mentioned in https://groups.google.com/g/zotero-dev/c/wirqnj_EQUQ/m/ud3k0SpMAAAJ
		// As seen in https://github.com/zotero/make-it-red/blob/5a7ee1be2f147a327220c1e5a4129d6c6169999c/src-2.0/make-it-red.js#L33
		// eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
		window.MozXULElement.insertFTLIfNeeded("zotero-reading-list-addon.ftl");

		this.addReadStatusColumn();
		this.addPreferencesMenu();
		this.addRightClickMenuPopup();

		if (getPref(LABEL_NEW_ITEMS_PREF) != LABEL_NEW_ITEMS_PREF_DISABLED) {
			this.addNewItemLabeller();
		}
		if (getPref(LABEL_ITEMS_WHEN_OPENING_FILE_PREF)) {
			this.addFileOpenedListener();
		}

		this.addPreferenceUpdateObservers();
		this.removeReadStatusFromExports();
	}

	public loadWindow(win: Window) {
		if (getPref(ENABLE_KEYBOARD_SHORTCUTS_PREF)) {
			ztoolkit.log("adding keyboard shortcuts");
			this.addKeyboardShortcutListener(win);
		}
	}

	public unloadWindow(win: Window) {
		// somehow, this removes keyboard shortcuts from all windows
		// this.removeKeyboardShortcutListener(win);
	}

	public unload() {
		this.removeReadStatusColumn();
		this.removePreferenceMenu();
		this.removeRightClickMenu();
		this.removeKeyboardShortcutListenersFromAllWindows();
		this.removeNewItemLabeller();
		this.removeFileOpenedListener();
		this.removePreferenceUpdateObservers();
		this.unpatchExportFunction();
	}

	initialiseDefaultPreferences() {
		// for migrating from old format pref (show icon or not) to new format pref (show both, text, or icon)
		// show icon -> show both
		// don't show icon -> show text
		// otherwise, default is show both
		const oldReadStatusColumnFormatPref_showIcons =
			getPref(SHOW_ICONS_PREF);
		if (
			typeof oldReadStatusColumnFormatPref_showIcons == "boolean" &&
			!oldReadStatusColumnFormatPref_showIcons
		) {
			initialiseDefaultPref(
				READ_STATUS_FORMAT_PREF,
				ReadStatusFormat.ShowText,
			);
		} else {
			initialiseDefaultPref(
				READ_STATUS_FORMAT_PREF,
				ReadStatusFormat.ShowBoth,
			);
		}
		initialiseDefaultPref(READ_STATUS_FORMAT_HEADER_SHOW_ICON, false);
		initialiseDefaultPref(ENABLE_KEYBOARD_SHORTCUTS_PREF, true);
		initialiseDefaultPref(LABEL_ITEMS_WHEN_OPENING_FILE_PREF, false);
		initialiseDefaultPref(
			STATUS_NAME_AND_ICON_LIST_PREF,
			listToPrefString(DEFAULT_STATUS_NAMES, DEFAULT_STATUS_ICONS),
		);
		initialiseDefaultPref(
			KEYBOARD_SHORTCUTS_PREF,
			defaultShortcutsForStatusCount(DEFAULT_STATUS_NAMES.length),
		);
		initialiseDefaultPref(
			CLEAR_STATUS_KEYBOARD_SHORTCUT_PREF,
			`${MODIFIER_MASK_ALT}:0`,
		);
		initialiseDefaultPref(
			STATUS_CHANGE_ON_OPEN_ITEM_LIST_PREF,
			listToPrefString(
				DEFAULT_STATUS_CHANGE_FROM,
				DEFAULT_STATUS_CHANGE_TO,
			),
		);
		// for migrating from old label new items pref (true or false) to new format pref (disabled or choose read status to use)
		// true -> automatically label as first read status
		// false -> disabled
		const oldLabelNewItemsPref = getPref(LABEL_NEW_ITEMS_PREF);
		if (typeof oldLabelNewItemsPref == "boolean") {
			// need to clear then set Pref when changing type from bool to string
			clearPref(LABEL_NEW_ITEMS_PREF);
			if (oldLabelNewItemsPref) {
				setPref(
					LABEL_NEW_ITEMS_PREF,
					prefStringToList(
						getPref(STATUS_NAME_AND_ICON_LIST_PREF)! as string,
					)[0][0],
				);
			} else {
				setPref(LABEL_NEW_ITEMS_PREF, LABEL_NEW_ITEMS_PREF_DISABLED);
			}
		} else {
			initialiseDefaultPref(
				LABEL_NEW_ITEMS_PREF,
				LABEL_NEW_ITEMS_PREF_DISABLED,
			);
		}
		initialiseDefaultPref(TAG_SYNCHRONISATION_PREF, false);
		initialiseDefaultPref(
			TAG_SYNCHRONISATION_FORMAT_PREF,
			TagSynchronisationFormat.ShowEmoji,
		);
	}

	addPreferenceUpdateObservers() {
		this.preferenceUpdateObservers = [
			Zotero.Prefs.registerObserver(
				getPrefGlobalName(ENABLE_KEYBOARD_SHORTCUTS_PREF),
				(value: boolean) => {
					if (value) {
						this.addKeyboardShortcutListenersToAllWindows();
					} else {
						this.removeKeyboardShortcutListenersFromAllWindows();
					}
				},
				true,
			),
			Zotero.Prefs.registerObserver(
				getPrefGlobalName(LABEL_NEW_ITEMS_PREF),
				(value: string) => {
					if (value == LABEL_NEW_ITEMS_PREF_DISABLED) {
						this.removeNewItemLabeller();
					} else if (typeof this.itemAddedListenerID == "undefined") {
						this.addNewItemLabeller();
					}
				},
				true,
			),
			Zotero.Prefs.registerObserver(
				getPrefGlobalName(LABEL_ITEMS_WHEN_OPENING_FILE_PREF),
				(value: boolean) => {
					if (value) {
						this.addFileOpenedListener();
					} else {
						this.removeFileOpenedListener();
					}
				},
				true,
			),
			// refresh read status column on format change
			Zotero.Prefs.registerObserver(
				getPrefGlobalName(READ_STATUS_FORMAT_PREF),
				(value: boolean) => {
					this.removeReadStatusColumn();
					this.removeRightClickMenu();
					this.addReadStatusColumn();
					this.addRightClickMenuPopup();
				},
				true,
			),
			Zotero.Prefs.registerObserver(
				getPrefGlobalName(READ_STATUS_FORMAT_HEADER_SHOW_ICON),
				(value: boolean) => {
					this.removeReadStatusColumn();
					this.addReadStatusColumn();
				},
				true,
			),
			Zotero.Prefs.registerObserver(
				getPrefGlobalName(STATUS_NAME_AND_ICON_LIST_PREF),
				(value: string) => {
					[this.statusNames, this.statusIcons] =
						prefStringToList(value);
					this.removeRightClickMenu();
					this.addRightClickMenuPopup();
					this.removeKeyboardShortcutListenersFromAllWindows();
					this.addKeyboardShortcutListenersToAllWindows();
					this.removeReadStatusColumn();
					this.addReadStatusColumn();
				},
				true,
			),
		];
	}

	removePreferenceUpdateObservers() {
		if (this.preferenceUpdateObservers) {
			for (const preferenceUpdateObserverSymbol of this
				.preferenceUpdateObservers) {
				Zotero.Prefs.unregisterObserver(preferenceUpdateObserverSymbol);
			}
			this.preferenceUpdateObservers = undefined;
		}
	}

	addReadStatusColumn() {
		const formatStatusName = (statusName: string) =>
			this.formatStatusName(statusName);
		this.itemTreeReadStatusColumnId = Zotero.ItemTreeManager.registerColumn(
			{
				dataKey: `${config.addonID.replaceAll("-", "_").replaceAll("@", "_at_").replaceAll(".", "_")}_${READ_STATUS_COLUMN_ID}`,
				label: getString("read-status"),
				// If we just want to show the icon, overwrite the label with htmlLabel (#40)
				htmlLabel: getPref(READ_STATUS_FORMAT_HEADER_SHOW_ICON)
					? `<span class="icon icon-css icon-16" style="background: url(chrome://${config.addonRef}/content/icons/favicon.png) content-box no-repeat center/contain;" />`
					: undefined,
				pluginID: "", //config.addonID,
				dataProvider: (item: Zotero.Item, dataKey: string) => {
					if (item.isRegularItem()) {
						// convert read status name to index so this column is sorted in the same order as the read statuses in the settings
						// we prefix with :index: because we know that : can't be used in read status names
						// whereas read statuses could just be numbers (if the user wanted) which would confuse us when converting back
						const index = this.getItemReadStatusIndex(item);
						if (typeof index != "undefined") {
							return `:index:${index}`;
						}
						return this.getItemReadStatus(item) || "";
					}
					return "";
				},
				// if we put the icon in the dataprovider, it only gets updated when the read status changes
				// putting the icon in the render function updates when the row is clicked or column is sorted
				renderCell: (
					index: number,
					data: string,
					column: { className: string },
					isFirstColumn: boolean,
					doc: Document,
				) => {
					// if data starts with :index: - convert it to a read status
					let readStatus: string;
					if (data.startsWith(":index:")) {
						const readStatusIndex = parseInt(
							data.replaceAll(":index:", ""),
						);
						readStatus = this.statusNames[readStatusIndex];
					} else {
						readStatus = data;
					}

					const text = doc.createElementNS(
						"http://www.w3.org/1999/xhtml",
						"span",
					);
					text.className = "cell-text";
					text.innerText = formatStatusName(readStatus);

					const cell = doc.createElementNS(
						"http://www.w3.org/1999/xhtml",
						"span",
					);
					cell.className = `cell ${column.className}`;
					cell.append(text);

					return cell;
				},
				zoteroPersist: ["width", "hidden", "sortDirection"],
			},
		);
	}

	/**
	 * Format name of status to include icon if enabled.
	 * @param {string} statusName - The name of the status.
	 * @returns {String} Name of the status, possibly prefixed with the corresponding icon.
	 */
	formatStatusName(statusName: string): string {
		switch (getPref(READ_STATUS_FORMAT_PREF) as ReadStatusFormat) {
			case ReadStatusFormat.ShowBoth: {
				const statusIndex = this.statusNames.indexOf(statusName);
				return statusIndex > -1
					? `${this.statusIcons[statusIndex]} ${statusName}`
					: statusName;
			}
			case ReadStatusFormat.ShowText: {
				return statusName;
			}
			case ReadStatusFormat.ShowIcon: {
				const statusIndex = this.statusNames.indexOf(statusName);
				return statusIndex > -1
					? `${this.statusIcons[statusIndex]}`
					: statusName;
			}
		}
	}

	/**
	 * Format tag to include icon if enabled.
	 * @param {string} statusName - The name of the status.
	 * @returns {String} Name of the status, possibly prefixed with the corresponding icon.
	 */
	formatTag(statusName: string): string {
		switch (
			getPref(TAG_SYNCHRONISATION_FORMAT_PREF) as TagSynchronisationFormat
		) {
			case TagSynchronisationFormat.ShowEmoji: {
				const statusIndex = this.statusNames.indexOf(statusName);
				return statusIndex > -1
					? `${this.statusIcons[statusIndex]} ${statusName}`
					: statusName;
			}
			case TagSynchronisationFormat.NoEmoji: {
				return statusName;
			}
		}
	}

	removeReadStatusColumn() {
		if (this.itemTreeReadStatusColumnId) {
			Zotero.ItemTreeManager.unregisterColumn(
				this.itemTreeReadStatusColumnId,
			);
			this.itemTreeReadStatusColumnId = undefined;
		}
	}

	addPreferencesMenu() {
		const prefOptions = {
			id: config.addonID,
			pluginID: config.addonID,
			src: rootURI + "chrome/content/preferences.xhtml",
			label: getString("prefs-title"),
			image: `chrome://${config.addonRef}/content/icons/favicon.png`,
			defaultXUL: true,
		};
		void Zotero.PreferencePanes.register(prefOptions).catch((e) => {
			ztoolkit.log(`Failed to register preferences pane: ${e}`);
		});
	}

	removePreferenceMenu() {
		Zotero.PreferencePanes.unregister(config.addonID);
	}

	addRightClickMenuPopup() {
		this.rightClickMenuID = Zotero.MenuManager.registerMenu({
			menuID: "zotero-reading-list-right-click-item-menu",
			pluginID: config.addonID,
			target: "main/library/item",
			menus: [
				{
					menuType: "submenu",
					l10nID: getLocaleID("read-status-menu-name"),
					l10nArgs: { title: "Read Status" },
					icon: `chrome://${config.addonRef}/content/icons/favicon.png`,
					onShowing(event, context) {
						const numSelectedItems = context.items?.length || 0;
						context.setVisible(numSelectedItems > 0);
					},
					menus: [
						{
							// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
							menuType: "menuitem" as any,
							l10nID: getLocaleID("read-status-none"),
							onCommand: (
								event: Event,
								context: _ZoteroTypes.MenuManager.LibraryMenuContext,
							) =>
								void this.clearItemsReadStatus(
									context.items || [],
								),
						},
					].concat(
						this.statusNames.map((statusName: string) => {
							return {
								menuType: "menuitem",
								l10nID: getLocaleID(
									"read-status-name-placeholder",
								),
								l10nArgs: {
									title: this.formatStatusName(statusName),
								},
								onCommand: (
									event: Event,
									context: _ZoteroTypes.MenuManager.LibraryMenuContext,
								) =>
									void this.setItemsReadStatus(
										context.items || [],
										statusName,
									),
							};
						}),
					),
				},
			],
		});
	}

	removeRightClickMenu() {
		if (this.rightClickMenuID) {
			Zotero.MenuManager.unregisterMenu(this.rightClickMenuID);
		}
	}

	addNewItemLabeller() {
		const addItemHandler = (
			action: _ZoteroTypes.Notifier.Event,
			type: _ZoteroTypes.Notifier.Type,
			ids: string[] | number[],
			extraData: _ZoteroTypes.anyObj,
		) => {
			if (action == "add") {
				const items = Zotero.Items.get(ids).filter((item) =>
					item.isRegularItem(),
				);

				this.setItemsReadStatus(
					items,
					getPref(LABEL_NEW_ITEMS_PREF)! as string,
				);
			}
		};

		this.itemAddedListenerID = Zotero.Notifier.registerObserver(
			{
				notify(...args) {
					// eslint-disable-next-line prefer-spread
					addItemHandler.apply(null, args);
				},
			},
			["item"],
			"zotero-reading-list",
			1,
		);
	}

	removeNewItemLabeller() {
		if (this.itemAddedListenerID) {
			Zotero.Notifier.unregisterObserver(this.itemAddedListenerID);
			this.itemAddedListenerID = undefined;
		}
	}

	addFileOpenedListener() {
		const fileOpenHandler = (
			action: string,
			type: string,
			ids: string[] | number[],
			extraData: any,
		) => {
			if (action == "open") {
				const items = Zotero.Items.getTopLevel(
					Zotero.Items.get(ids as number[]),
				);

				const [statusFrom, statusTo] = prefStringToList(
					getPref(STATUS_CHANGE_ON_OPEN_ITEM_LIST_PREF) as string,
				);

				for (const item of items) {
					const itemReadStatusIndex = statusFrom.indexOf(
						this.getItemReadStatus(item) || "",
					);
					if (itemReadStatusIndex > -1) {
						this.setItemReadStatus(
							item,
							statusTo[itemReadStatusIndex],
						);
					}
				}
			}
		};

		this.fileOpenedListenerID = Zotero.Notifier.registerObserver(
			{
				notify(...args) {
					// eslint-disable-next-line prefer-spread
					fileOpenHandler.apply(null, args);
				},
			},
			["file"],
			"zotero-reading-list",
			1,
		);
	}

	removeFileOpenedListener() {
		if (this.fileOpenedListenerID) {
			Zotero.Notifier.unregisterObserver(this.fileOpenedListenerID);
			this.fileOpenedListenerID = undefined;
		}
	}

	keyboardEventHandler = (keyboardEvent: KeyboardEvent) => {
		// Check that the event isn't being fired while typing in a text input,
		// so that shortcuts don't fire while the user is typing in the search
		// box, a field editor, or the preferences pane.
		const eventTarget = keyboardEvent.target as HTMLElement | null;
		if (
			eventTarget &&
			(eventTarget.isContentEditable ||
				eventTarget.closest("input, textarea, select, option"))
		) {
			return;
		}

		// Shortcuts are stored as a list of "{modifierMask}:{code}" entries,
		// one per status (in the same order as the status list), plus a separate
		// entry for clearing the read status.
		// Need to use keyboard event `code` instead of `key` to support different
		// keyboard layouts, as well as fix problems with Mac #9 #53
		const eventMask = parseModifierMask(
			keyboardEvent.altKey,
			keyboardEvent.ctrlKey,
			keyboardEvent.shiftKey,
			keyboardEvent.metaKey,
		);
		const matchShortcut = (shortcut: { mask: number; code: string }) =>
			shortcut.mask === eventMask &&
			shortcutCodeMatches(shortcut.code, keyboardEvent.code);

		const statusShortcuts = shortcutToList(
			(getPref(KEYBOARD_SHORTCUTS_PREF) as string) ?? "",
		);
		for (
			let statusIndex = 0;
			statusIndex < this.statusNames.length;
			statusIndex++
		) {
			const shortcut = statusShortcuts[statusIndex];
			if (shortcut && matchShortcut(shortcut)) {
				void this.setSelectedItemsReadStatus(
					this.statusNames[statusIndex],
				);
				keyboardEvent.stopPropagation();
				return;
			}
		}
		const clearShortcut = parseShortcutEntry(
			(getPref(CLEAR_STATUS_KEYBOARD_SHORTCUT_PREF) as string) ?? "",
		);
		if (clearShortcut && matchShortcut(clearShortcut)) {
			void this.clearSelectedItemsReadStatus();
			keyboardEvent.stopPropagation();
		}
	};

	addKeyboardShortcutListenersToAllWindows() {
		for (const win of Zotero.getMainWindows()) {
			this.addKeyboardShortcutListener(win);
		}
	}

	addKeyboardShortcutListener(win: Window) {
		// disable Zotero's column sorting (also uses Alt+Num shortcut keys) #30
		win.document
			.getElementById("sortSubmenuKeys")
			?.setAttribute("disabled", "true");
		// different approach compared to Zutilo https://github.com/wshanks/Zutilo/issues/71#issuecomment-360986808
		win.document.addEventListener("keydown", this.keyboardEventHandler);
	}

	removeKeyboardShortcutListenersFromAllWindows() {
		for (const win of Zotero.getMainWindows()) {
			this.removeKeyboardShortcutListener(win);
		}
	}

	removeKeyboardShortcutListener(win: Window) {
		win.document.removeEventListener("keydown", this.keyboardEventHandler);
		// reenable Zotero's column sorting
		win.document
			.getElementById("sortSubmenuKeys")
			?.setAttribute("disabled", "false");
	}

	removeReadStatusFromExports() {
		// need to specify that `this` is an Object (ie. it's Zotero.Utilities.Internal) for TS to be happy
		$patch$(
			Zotero.Utilities.Internal,
			"itemToExportFormat",
			// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
			(original: Function) =>
				function Zotero_Utilities_Internal_itemToExportFormat(
					this: object,
					zoteroItem: Zotero.Item,
					_legacy: any,
					_skipChildItems: any,
				) {
					// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, prefer-rest-params
					const serializedItem = original.apply(this, arguments);
					// eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
					if (serializedItem.extra) {
						// eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
						let extraText = serializedItem.extra as string;
						extraText = removeFieldValueFromExtraData(
							extraText,
							READ_STATUS_EXTRA_FIELD,
						);
						extraText = removeFieldValueFromExtraData(
							extraText,
							READ_DATE_EXTRA_FIELD,
						);
						// eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
						serializedItem.extra = extraText;
					}
					// eslint-disable-next-line @typescript-eslint/no-unsafe-return
					return serializedItem;
				},
		);
	}

	unpatchExportFunction() {
		$unpatch$(Zotero.Utilities.Internal, "itemToExportFormat");
	}

	getItemReadStatus(item: Zotero.Item) {
		const statusField = getItemExtraProperty(item, READ_STATUS_EXTRA_FIELD);
		return statusField.length == 1 ? statusField[0] : undefined;
	}

	getItemReadStatusIndex(item: Zotero.Item) {
		const readStatus = this.getItemReadStatus(item);
		if (typeof readStatus != "undefined") {
			const readStatusIndex = this.statusNames.indexOf(readStatus);
			return readStatusIndex >= 0 ? readStatusIndex : undefined;
		}
		return undefined;
	}

	setItemReadStatus(
		item: Zotero.Item,
		statusName: string,
		save: boolean = true,
	) {
		setItemExtraProperty(item, READ_STATUS_EXTRA_FIELD, statusName);
		setItemExtraProperty(
			item,
			READ_DATE_EXTRA_FIELD,
			new Date(Date.now()).toISOString(),
		);
		if (getPref(TAG_SYNCHRONISATION_PREF)) {
			this.setItemReadStatusTag(item, statusName, false);
		}
		if (save) {
			void item.saveTx();
		}
	}

	setItemReadStatusTag(
		item: Zotero.Item,
		statusName: string,
		save: boolean = true,
	) {
		this.clearItemReadStatusTags(item);
		item.addTag(this.formatTag(statusName), TAG_TYPE_AUTOMATIC);
		if (save) {
			void item.saveTx();
		}
	}

	setItemsReadStatus(items: Zotero.Item[], statusName: string) {
		for (const item of items) {
			this.setItemReadStatus(item, statusName);
		}
	}

	setSelectedItemsReadStatus(statusName: string) {
		this.setItemsReadStatus(getSelectedItems(), statusName);
	}

	clearItemReadStatus(item: Zotero.Item) {
		if (!item.isRegularItem()) {
			return;
		}
		clearItemExtraProperty(item, READ_STATUS_EXTRA_FIELD);
		clearItemExtraProperty(item, READ_DATE_EXTRA_FIELD);
		if (getPref(TAG_SYNCHRONISATION_PREF)) {
			this.clearItemReadStatusTags(item);
		}
		void item.saveTx();
	}

	clearItemsReadStatus(items: Zotero.Item[]) {
		for (const item of items) {
			this.clearItemReadStatus(item);
		}
	}

	clearSelectedItemsReadStatus() {
		const items = getSelectedItems();
		for (const item of items) {
			this.clearItemReadStatus(item);
		}
	}

	clearItemReadStatusTags(item: Zotero.Item) {
		item.getTags()
			.map((tag) => tag.tag)
			.filter((tag) => {
				// get first read status that is included in this tag (in case the tag has an emoji)
				// todo: need to ensure one read status isn't a substring of another
				for (const statusName of this.statusNames) {
					if (tag.includes(statusName)) {
						return true;
					}
				}
				return false;
			})
			.forEach((tag) => item.removeTag(tag));
	}

	getItemReadStatusTags(item: Zotero.Item) {
		return item
			.getTags()
			.map((tag) => tag.tag)
			.map((tag) => {
				// get first read status that is included in this tag (in case the tag has an emoji)
				// todo: need to ensure one read status isn't a substring of another
				for (const statusName of this.statusNames) {
					if (tag.includes(statusName)) {
						return statusName;
					}
				}
				return false;
			})
			.filter((value) => typeof value === "string");
	}

	createProgressPopup() {
		const progressWindow = new Zotero.ProgressWindow();
		progressWindow.changeHeadline(getString("addon-title"));
		return progressWindow;
	}

	// update all items' read statuses to match their tags, or clear their read status if they have no tags
	async updateAllItemsReadStatusesToMatchTags() {
		const progressWindow = this.createProgressPopup();
		const allItems = (
			await Zotero.Items.getAll(Zotero.Libraries.userLibraryID)
		).filter((item) => item.isRegularItem());
		const progress = new progressWindow.ItemProgress(
			"",
			getString("tags-to-readstatus-message-progress", {
				args: { numItems: allItems.length },
			}),
		);
		progress.setProgress(0);
		progressWindow.show();
		try {
			await Zotero.DB.executeTransaction(() => {
				for (const item of allItems) {
					const readStatusTags = this.getItemReadStatusTags(item);
					const currentReadStatus = this.getItemReadStatus(item);
					const newReadStatus =
						readStatusTags.length == 1
							? readStatusTags[0]
							: undefined;
					if (newReadStatus && currentReadStatus != newReadStatus) {
						this.setItemReadStatus(item, newReadStatus);
					} else if (
						newReadStatus == undefined &&
						currentReadStatus
					) {
						this.clearItemReadStatus(item);
					}
				}
				progress.setText(
					getString("tags-to-readstatus-message-done", {
						args: { numItems: allItems.length },
					}),
				);
				progress.setProgress(100);
			});
		} catch (e) {
			ztoolkit.log("Error updating read statuses to match tags");
			progress.setText(getString("tags-to-readstatus-message-error"));
			progress.setError();
		}
		progressWindow.startCloseTimer(3000);
	}

	// update all items' tags to match their read statuses, or clear them if they have no read status
	async updateAllItemsTagsToMatchReadStatuses() {
		const progressWindow = this.createProgressPopup();
		const allItems = (
			await Zotero.Items.getAll(Zotero.Libraries.userLibraryID)
		).filter((item) => item.isRegularItem());
		const progress = new progressWindow.ItemProgress(
			"",
			getString("readstatus-to-tags-message-progress", {
				args: { numItems: allItems.length },
			}),
		);
		try {
			progress.setProgress(0);
			progressWindow.show();

			await Zotero.DB.executeTransaction(() => {
				for (const item of allItems) {
					const itemReadStatus = this.getItemReadStatus(item);
					this.clearItemReadStatusTags(item);
					if (itemReadStatus) {
						this.setItemReadStatusTag(item, itemReadStatus);
					}
				}
				progress.setText(
					getString("readstatus-to-tags-message-done", {
						args: { numItems: allItems.length },
					}),
				);
				progress.setProgress(100);
			});
		} catch (e) {
			ztoolkit.log("Error updating read tags to match read statuses");
			progress.setText(getString("readstatus-to-tags-message-error"));
			progress.setError();
		}
		progressWindow.startCloseTimer(3000);
	}
}

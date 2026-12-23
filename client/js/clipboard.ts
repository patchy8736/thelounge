function appendCopyHack(chat: HTMLDivElement, fragment: DocumentFragment): HTMLDivElement {
	const div = document.createElement("div");

	div.id = "js-copy-hack";
	div.appendChild(fragment);
	chat.appendChild(div);

	return div;
}

export default function (chat: HTMLDivElement) {
	// Disable in Firefox as it already copies flex text correctly
	// Check if InstallTrigger exists as a property on window (Firefox-specific)
	if ("InstallTrigger" in window) {
		return;
	}

	const selection = window.getSelection();

	if (!selection) {
		return;
	}

	// If selection does not span multiple elements, do nothing
	if (selection.anchorNode === selection.focusNode) {
		return;
	}

	const range = selection.getRangeAt(0);
	const documentFragment = range.cloneContents();
	const div = appendCopyHack(chat, documentFragment);

	selection.selectAllChildren(div);

	window.setTimeout(() => {
		chat.removeChild(div);
		selection.removeAllRanges();
		selection.addRange(range);
	}, 0);
}

// Plain text matching the manual copy path, including hidden only-copy
// markers and multi-message line breaks from the copy hack.
export function getFormattedSelectionText(chat: HTMLDivElement): string {
	const selection = window.getSelection();

	if (!selection) {
		return "";
	}

	const text = selection.toString();

	if (
		!text ||
		"InstallTrigger" in window ||
		selection.rangeCount === 0 ||
		selection.anchorNode === selection.focusNode
	) {
		return text;
	}

	const range = selection.getRangeAt(0);
	const div = appendCopyHack(chat, range.cloneContents());
	const hackedText = div.innerText;

	chat.removeChild(div);

	return hackedText || text;
}

function legacyCopy(text: string): void {
	const selection = window.getSelection();
	const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
	const textarea = document.createElement("textarea");

	try {
		textarea.value = text;
		textarea.setAttribute("readonly", "");
		textarea.style.position = "fixed";
		textarea.style.top = "0";
		textarea.style.left = "-9999px";
		document.body.appendChild(textarea);
		textarea.select();
		document.execCommand("copy");
	} catch {
		// Silent failure: blocked clipboard access must leave no visible trace
	} finally {
		textarea.remove();

		if (selection && range) {
			try {
				selection.removeAllRanges();
				selection.addRange(range);
			} catch {
				// Selection may no longer be available
			}
		}
	}
}

export async function copyText(text: string): Promise<void> {
	if (window.isSecureContext && navigator.clipboard?.writeText) {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			// Silent failure: keep the selection and show no error UI
		}

		return;
	}

	legacyCopy(text);
}

export type CopyOnSelectEvent = {
	type: string;
	button: number;
	detail?: number;
};

export type CopyOnSelectRegion = {
	contains(node: Node | null): boolean;
};

export type CopyOnSelectSelection = {
	text: string;
	anchorNode: Node | null;
	focusNode: Node | null;
};

export type CopyOnSelectInput = {
	event: CopyOnSelectEvent;
	// True only when the gesture began with a primary-button mousedown.
	mouseInitiated: boolean;
	selection: CopyOnSelectSelection | null;
	allowedRegions: readonly CopyOnSelectRegion[];
};

function isElement(node: Node | null): node is Element {
	return node !== null && node.nodeType === 1;
}

function isEditableNode(node: Node | null): boolean {
	let element: Element | null = isElement(node) ? node : (node?.parentElement ?? null);

	while (element) {
		if (
			element.tagName === "INPUT" ||
			element.tagName === "TEXTAREA" ||
			element.tagName === "SELECT"
		) {
			return true;
		}

		if ("isContentEditable" in element && element.isContentEditable) {
			return true;
		}

		const contenteditable = element.getAttribute("contenteditable");

		if (contenteditable !== null && contenteditable.toLowerCase() !== "false") {
			return true;
		}

		element = element.parentElement;
	}

	return false;
}

function isSelectionInAllowedRegion(
	selection: CopyOnSelectSelection,
	allowedRegions: readonly CopyOnSelectRegion[]
): boolean {
	if (!selection.anchorNode || !selection.focusNode) {
		return false;
	}

	if (isEditableNode(selection.anchorNode) || isEditableNode(selection.focusNode)) {
		return false;
	}

	return allowedRegions.some(
		(region) => region.contains(selection.anchorNode) && region.contains(selection.focusNode)
	);
}

export function getCopyOnSelectText(input: CopyOnSelectInput): string | null {
	if (
		!input.mouseInitiated ||
		input.event.type !== "mouseup" ||
		input.event.button !== 0 ||
		(input.event.detail ?? 1) < 1
	) {
		return null;
	}

	const {selection} = input;

	if (!selection || selection.text.length === 0) {
		return null;
	}

	if (!isSelectionInAllowedRegion(selection, input.allowedRegions)) {
		return null;
	}

	return selection.text;
}

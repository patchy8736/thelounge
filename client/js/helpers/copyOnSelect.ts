export type CopyOnSelectFormat = "plain" | "formatted";

export type CopyOnSelectRegion = {
	contains(node: Node | null): boolean;
	format: CopyOnSelectFormat;
};

export type CopyOnSelectSelection = {
	text: string;
	anchorNode: Node | null;
	focusNode: Node | null;
};

export type CopyOnSelectInput = {
	selection: CopyOnSelectSelection | null;
	allowedRegions: readonly CopyOnSelectRegion[];
};

export type CopyOnSelectResult = {
	text: string;
	format: CopyOnSelectFormat;
};

function isElement(node: Node | null): node is Element {
	return node !== null && typeof Element !== "undefined" && node instanceof Element;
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

function findMatchingRegion(
	selection: CopyOnSelectSelection,
	allowedRegions: readonly CopyOnSelectRegion[]
): CopyOnSelectRegion | null {
	if (!selection.anchorNode || !selection.focusNode) {
		return null;
	}

	if (isEditableNode(selection.anchorNode) || isEditableNode(selection.focusNode)) {
		return null;
	}

	return (
		allowedRegions.find(
			(region) =>
				region.contains(selection.anchorNode) && region.contains(selection.focusNode)
		) ?? null
	);
}

export function getCopyOnSelectSelection(input: CopyOnSelectInput): CopyOnSelectResult | null {
	const {selection} = input;

	if (!selection || selection.text.length === 0) {
		return null;
	}

	const region = findMatchingRegion(selection, input.allowedRegions);

	if (!region) {
		return null;
	}

	return {text: selection.text, format: region.format};
}

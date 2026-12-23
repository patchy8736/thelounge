import {expect} from "chai";
import {CopyOnSelectFormat, getCopyOnSelectSelection} from "../../client/js/helpers/copyOnSelect";

type FakeNodeOptions = {
	nodeType?: number;
	tagName?: string;
	isContentEditable?: boolean;
	parentElement?: FakeNode | null;
	attributes?: Record<string, string>;
};

type FakeNode = {
	nodeType: number;
	tagName?: string;
	isContentEditable?: boolean;
	parentElement: FakeNode | null;
	getAttribute(name: string): string | null;
};

function fakeNode(options: FakeNodeOptions = {}): Node {
	const node: FakeNode = {
		nodeType: options.nodeType ?? 3,
		parentElement: options.parentElement ?? null,
		getAttribute: (name) => options.attributes?.[name] ?? null,
	};

	if (options.tagName !== undefined) {
		node.tagName = options.tagName;
	}

	if (options.isContentEditable !== undefined) {
		node.isContentEditable = options.isContentEditable;
	}

	return node as unknown as Node;
}

function regionContaining(format: CopyOnSelectFormat, ...nodes: Node[]) {
	return {
		format,
		contains(node: Node | null): boolean {
			return node !== null && nodes.includes(node);
		},
	};
}

describe("Copy on select eligibility and copy text", () => {
	it("copies a non-empty mouse selection in the formatted message list", () => {
		const messageList = fakeNode({nodeType: 1, tagName: "DIV"});
		const anchor = fakeNode({parentElement: messageList});
		const focus = fakeNode({parentElement: messageList});

		const result = getCopyOnSelectSelection({
			selection: {text: "<alice> hello", anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining("formatted", anchor, focus)],
		});

		expect(result).to.deep.equal({text: "<alice> hello", format: "formatted"});
	});

	it("does not copy an empty selection", () => {
		const anchor = fakeNode();
		const focus = fakeNode();

		const result = getCopyOnSelectSelection({
			selection: {text: "", anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining("formatted", anchor, focus)],
		});

		expect(result).to.equal(null);
	});

	it("copies a selection wholly contained in the displayed channel topic as plain text", () => {
		const topic = fakeNode({nodeType: 1, tagName: "SPAN"});
		const anchor = fakeNode({parentElement: topic});
		const focus = fakeNode({parentElement: topic});

		const result = getCopyOnSelectSelection({
			selection: {text: "topic text", anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining("plain", anchor, focus)],
		});

		expect(result).to.deep.equal({text: "topic text", format: "plain"});
	});

	it("preserves multi-message and hidden copy marker text unchanged", () => {
		const messageList = fakeNode({nodeType: 1, tagName: "DIV"});
		const anchor = fakeNode({parentElement: messageList});
		const focus = fakeNode({parentElement: messageList});
		const selectionText = "*** alice waves\n<alice> hello there\n<bob> hi";

		const result = getCopyOnSelectSelection({
			selection: {text: selectionText, anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining("formatted", anchor, focus)],
		});

		expect(result).to.deep.equal({text: selectionText, format: "formatted"});
	});

	it("does not copy selections in inputs or editable fields", () => {
		const messageList = fakeNode({nodeType: 1, tagName: "DIV"});
		const textarea = fakeNode({
			nodeType: 1,
			tagName: "TEXTAREA",
			parentElement: messageList,
		});
		const anchor = fakeNode({parentElement: textarea});
		const focus = fakeNode({parentElement: textarea});

		const result = getCopyOnSelectSelection({
			selection: {text: "input text", anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining("formatted", anchor, focus)],
		});

		expect(result).to.equal(null);
	});

	it("does not copy selections in sidebar, userlist, settings, or other chrome", () => {
		const anchor = fakeNode();
		const focus = fakeNode();

		const result = getCopyOnSelectSelection({
			selection: {text: "chrome text", anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining("formatted")],
		});

		expect(result).to.equal(null);
	});

	it("does not copy selections not wholly contained in one allowed region", () => {
		const listAnchor = fakeNode();
		const topicFocus = fakeNode();
		const outside = fakeNode();

		expect(
			getCopyOnSelectSelection({
				selection: {
					text: "cross region",
					anchorNode: listAnchor,
					focusNode: topicFocus,
				},
				allowedRegions: [
					regionContaining("formatted", listAnchor),
					regionContaining("plain", topicFocus),
				],
			})
		).to.equal(null);

		expect(
			getCopyOnSelectSelection({
				selection: {text: "dangling end", anchorNode: listAnchor, focusNode: outside},
				allowedRegions: [regionContaining("formatted", listAnchor)],
			})
		).to.equal(null);
	});
});

import {expect} from "chai";
import {getCopyOnSelectText} from "../../client/js/helpers/copyOnSelect";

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

function regionContaining(...nodes: Node[]) {
	return {
		contains(node: Node | null): boolean {
			return node !== null && nodes.includes(node);
		},
	};
}

const mouseup = {type: "mouseup", button: 0, detail: 1};

describe("Copy on select eligibility and copy text", () => {
	it("copies a non-empty primary-button mouse selection in the message list", () => {
		const messageList = fakeNode({nodeType: 1, tagName: "DIV"});
		const anchor = fakeNode({parentElement: messageList});
		const focus = fakeNode({parentElement: messageList});

		const text = getCopyOnSelectText({
			event: mouseup,
			mouseInitiated: true,
			selection: {text: "<alice> hello", anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining(anchor, focus)],
		});

		expect(text).to.equal("<alice> hello");
	});

	it("does not copy an empty selection", () => {
		const anchor = fakeNode();
		const focus = fakeNode();

		const text = getCopyOnSelectText({
			event: mouseup,
			mouseInitiated: true,
			selection: {text: "", anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining(anchor, focus)],
		});

		expect(text).to.equal(null);
	});

	it("copies a selection wholly contained in the displayed channel topic", () => {
		const topic = fakeNode({nodeType: 1, tagName: "SPAN"});
		const anchor = fakeNode({parentElement: topic});
		const focus = fakeNode({parentElement: topic});

		const text = getCopyOnSelectText({
			event: mouseup,
			mouseInitiated: true,
			selection: {text: "topic text", anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining(anchor, focus)],
		});

		expect(text).to.equal("topic text");
	});

	it("preserves multi-message and hidden copy marker text unchanged", () => {
		const messageList = fakeNode({nodeType: 1, tagName: "DIV"});
		const anchor = fakeNode({parentElement: messageList});
		const focus = fakeNode({parentElement: messageList});
		const selectionText = "*** alice waves\n<alice> hello there\n<bob> hi";

		const text = getCopyOnSelectText({
			event: mouseup,
			mouseInitiated: true,
			selection: {text: selectionText, anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining(anchor, focus)],
		});

		expect(text).to.equal(selectionText);
	});

	it("accepts double-click and triple-click mouse selections", () => {
		const anchor = fakeNode();
		const focus = fakeNode();

		for (const detail of [2, 3]) {
			const text = getCopyOnSelectText({
				event: {type: "mouseup", button: 0, detail},
				mouseInitiated: true,
				selection: {text: "word", anchorNode: anchor, focusNode: focus},
				allowedRegions: [regionContaining(anchor, focus)],
			});

			expect(text).to.equal("word");
		}
	});

	it("does not copy keyboard-created selections", () => {
		const anchor = fakeNode();
		const focus = fakeNode();
		const region = regionContaining(anchor, focus);

		expect(
			getCopyOnSelectText({
				event: {type: "keyup", button: 0, detail: 1},
				mouseInitiated: false,
				selection: {text: "selected", anchorNode: anchor, focusNode: focus},
				allowedRegions: [region],
			})
		).to.equal(null);

		expect(
			getCopyOnSelectText({
				event: mouseup,
				mouseInitiated: false,
				selection: {text: "selected", anchorNode: anchor, focusNode: focus},
				allowedRegions: [region],
			})
		).to.equal(null);
	});

	it("does not copy right-click interactions", () => {
		const anchor = fakeNode();
		const focus = fakeNode();

		const text = getCopyOnSelectText({
			event: {type: "mouseup", button: 2, detail: 1},
			mouseInitiated: true,
			selection: {text: "selected", anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining(anchor, focus)],
		});

		expect(text).to.equal(null);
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

		const text = getCopyOnSelectText({
			event: mouseup,
			mouseInitiated: true,
			selection: {text: "input text", anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining(anchor, focus)],
		});

		expect(text).to.equal(null);
	});

	it("does not copy selections in sidebar, userlist, settings, or other chrome", () => {
		const anchor = fakeNode();
		const focus = fakeNode();

		const text = getCopyOnSelectText({
			event: mouseup,
			mouseInitiated: true,
			selection: {text: "chrome text", anchorNode: anchor, focusNode: focus},
			allowedRegions: [regionContaining()],
		});

		expect(text).to.equal(null);
	});

	it("does not copy selections not wholly contained in one allowed region", () => {
		const listAnchor = fakeNode();
		const topicFocus = fakeNode();
		const outside = fakeNode();

		expect(
			getCopyOnSelectText({
				event: mouseup,
				mouseInitiated: true,
				selection: {
					text: "cross region",
					anchorNode: listAnchor,
					focusNode: topicFocus,
				},
				allowedRegions: [regionContaining(listAnchor), regionContaining(topicFocus)],
			})
		).to.equal(null);

		expect(
			getCopyOnSelectText({
				event: mouseup,
				mouseInitiated: true,
				selection: {text: "dangling end", anchorNode: listAnchor, focusNode: outside},
				allowedRegions: [regionContaining(listAnchor)],
			})
		).to.equal(null);
	});
});

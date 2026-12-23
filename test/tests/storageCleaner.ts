import {expect} from "chai";
import sinon from "sinon";
import Config from "../../server/config.js";
import Client from "../../server/client.js";
import type ClientManager from "../../server/clientManager.js";
import Chan, {type Channel} from "../../server/models/chan.js";
import Msg from "../../server/models/msg.js";
import Network from "../../server/models/network.js";
import SqliteMessageStorage from "../../server/plugins/messageStorage/sqlite.js";
import {
	StorageCleaner,
	createStorageCleaner,
	type CustomRetentionPolicyNetwork,
} from "../../server/storageCleaner.js";
import {MessageType} from "../../shared/types/msg.js";
import {ChanType} from "../../shared/types/chan.js";

function dateAddDays(date: Date, days: number) {
	const ret = new Date(date.valueOf());
	ret.setDate(date.getDate() + days);
	return ret;
}

describe("StorageCleaner enforcement", function () {
	let store: SqliteMessageStorage;
	let originalStoragePolicy: typeof Config.values.storagePolicy;

	beforeEach(async function () {
		originalStoragePolicy = {...Config.values.storagePolicy};
		store = new SqliteMessageStorage("testUser");
		await store._enable(":memory:");
		store.initDone.resolve();
	});

	afterEach(async function () {
		Config.values.storagePolicy = originalStoragePolicy;
		await store.close();
	});

	async function addMessage(
		networkUuid: string,
		channelName: string,
		daysAgo: number,
		text: string,
		type = MessageType.MESSAGE
	) {
		await store.index(
			{uuid: networkUuid} as Network,
			{name: channelName} as Channel,
			new Msg({
				time: dateAddDays(new Date(), -daysAgo),
				text,
				type,
			})
		);
	}

	async function messageTexts(networkUuid: string, channelName: string) {
		let id = 0;
		const messages = await store.getMessages(
			{uuid: networkUuid} as Network,
			{name: channelName} as Channel,
			() => id++
		);
		return messages.map((m) => m.text);
	}

	it("deletes old messages with the global policy only", async function () {
		Config.values.storagePolicy = {
			enabled: true,
			maxAgeDays: 2,
			deletionPolicy: "everything",
		};
		await addMessage("net1", "#chan", 3, "old");
		await addMessage("net1", "#chan", 1, "new");

		const cleaner = new StorageCleaner(store, []);
		const deleted = await cleaner.runDeletesNoLimit();

		expect(deleted).to.equal(1);
		expect(await messageTexts("net1", "#chan")).to.deep.equal(["new"]);
	});

	it("applies a custom policy override to its target only", async function () {
		Config.values.storagePolicy = {
			enabled: true,
			maxAgeDays: 30,
			deletionPolicy: "everything",
		};
		const networks = [
			{
				uuid: "net1",
				customRetentionPolicies: {
					"#custom": {
						enabled: true,
						maxAgeDays: 1,
						deletionPolicy: "everything" as const,
					},
				},
			},
		];
		await addMessage("net1", "#custom", 5, "custom-old");
		await addMessage("net1", "#other", 5, "other-old");

		const cleaner = new StorageCleaner(store, networks);
		const deleted = await cleaner.runDeletesNoLimit();

		expect(deleted).to.equal(1);
		expect(await messageTexts("net1", "#custom")).to.deep.equal([]);
		expect(await messageTexts("net1", "#other")).to.deep.equal(["other-old"]);
	});

	it("exempts targets with a disabled custom policy from global cleanup", async function () {
		Config.values.storagePolicy = {
			enabled: true,
			maxAgeDays: 1,
			deletionPolicy: "everything",
		};
		const networks = [
			{
				uuid: "net1",
				customRetentionPolicies: {
					"#keep": {
						enabled: false,
						maxAgeDays: 1,
						deletionPolicy: "everything" as const,
					},
				},
			},
		];
		await addMessage("net1", "#keep", 5, "kept");
		await addMessage("net1", "#clean", 5, "cleaned");

		const cleaner = new StorageCleaner(store, networks);
		const deleted = await cleaner.runDeletesNoLimit();

		expect(deleted).to.equal(1);
		expect(await messageTexts("net1", "#keep")).to.deep.equal(["kept"]);
		expect(await messageTexts("net1", "#clean")).to.deep.equal([]);
	});

	it("keeps global cleanup away from enabled overrides", async function () {
		Config.values.storagePolicy = {
			enabled: true,
			maxAgeDays: 1,
			deletionPolicy: "everything",
		};
		const networks = [
			{
				uuid: "net1",
				customRetentionPolicies: {
					"#kept": {
						enabled: true,
						maxAgeDays: 30,
						deletionPolicy: "everything" as const,
					},
				},
			},
		];
		await addMessage("net1", "#kept", 5, "kept");
		await addMessage("net1", "#clean", 5, "cleaned");

		const cleaner = new StorageCleaner(store, networks);
		const deleted = await cleaner.runDeletesNoLimit();

		expect(deleted).to.equal(1);
		expect(await messageTexts("net1", "#kept")).to.deep.equal(["kept"]);
		expect(await messageTexts("net1", "#clean")).to.deep.equal([]);
	});

	it("runs enabled custom policies while the global policy is disabled", async function () {
		Config.values.storagePolicy = {
			enabled: false,
			maxAgeDays: 1,
			deletionPolicy: "everything",
		};
		const networks = [
			{
				uuid: "net1",
				customRetentionPolicies: {
					"#custom": {
						enabled: true,
						maxAgeDays: 1,
						deletionPolicy: "everything" as const,
					},
				},
			},
		];
		await addMessage("net1", "#custom", 5, "old");
		await addMessage("net1", "#other", 5, "other-old");

		const cleaner = new StorageCleaner(store, networks);
		const deleted = await cleaner.runDeletesNoLimit();

		expect(deleted).to.equal(1);
		expect(await messageTexts("net1", "#custom")).to.deep.equal([]);
		expect(await messageTexts("net1", "#other")).to.deep.equal(["other-old"]);
	});

	it("supports statusOnly and everything custom deletion policies", async function () {
		Config.values.storagePolicy = {
			enabled: false,
			maxAgeDays: 1,
			deletionPolicy: "statusOnly",
		};
		const networks = [
			{
				uuid: "net1",
				customRetentionPolicies: {
					"#status": {
						enabled: true,
						maxAgeDays: 1,
						deletionPolicy: "statusOnly" as const,
					},
					"#all": {
						enabled: true,
						maxAgeDays: 1,
						deletionPolicy: "everything" as const,
					},
				},
			},
		];
		await addMessage("net1", "#status", 5, "kept-message", MessageType.MESSAGE);
		await addMessage("net1", "#status", 5, "removed-status", MessageType.JOIN);
		await addMessage("net1", "#all", 5, "removed-message", MessageType.MESSAGE);
		await addMessage("net1", "#all", 5, "removed-status", MessageType.JOIN);

		const cleaner = new StorageCleaner(store, networks);
		const deleted = await cleaner.runDeletesNoLimit();

		expect(deleted).to.equal(3);
		expect(await messageTexts("net1", "#status")).to.deep.equal(["kept-message"]);
		expect(await messageTexts("net1", "#all")).to.deep.equal([]);
	});

	it("deletes messages exactly at the max age boundary", async function () {
		const day = 24 * 60 * 60 * 1000;
		const now = 1_700_000_000_000;
		const clock = sinon.stub(Date, "now").returns(now);

		try {
			Config.values.storagePolicy = {
				enabled: true,
				maxAgeDays: 2,
				deletionPolicy: "everything",
			};
			await store.index(
				{uuid: "net1"} as Network,
				{name: "#chan"} as Channel,
				new Msg({time: new Date(now - 2 * day), text: "at-boundary"})
			);
			await store.index(
				{uuid: "net1"} as Network,
				{name: "#chan"} as Channel,
				new Msg({time: new Date(now - 2 * day + 1), text: "newer"})
			);

			const cleaner = new StorageCleaner(store, []);
			const deleted = await cleaner.runDeletesNoLimit();

			expect(deleted).to.equal(1);
			expect(await messageTexts("net1", "#chan")).to.deep.equal(["newer"]);
		} finally {
			clock.restore();
		}
	});

	it("keeps same-named channels independent across networks", async function () {
		Config.values.storagePolicy = {
			enabled: true,
			maxAgeDays: 1,
			deletionPolicy: "everything",
		};
		const networks = [
			{
				uuid: "net1",
				customRetentionPolicies: {
					"#shared": {
						enabled: true,
						maxAgeDays: 30,
						deletionPolicy: "everything" as const,
					},
				},
			},
			{uuid: "net2"},
		];
		await addMessage("net1", "#shared", 5, "net1-old");
		await addMessage("net2", "#shared", 5, "net2-old");

		const cleaner = new StorageCleaner(store, networks);
		const deleted = await cleaner.runDeletesNoLimit();

		expect(deleted).to.equal(1);
		expect(await messageTexts("net1", "#shared")).to.deep.equal(["net1-old"]);
		expect(await messageTexts("net2", "#shared")).to.deep.equal([]);
	});

	it("matches custom policy channel names case-insensitively", async function () {
		Config.values.storagePolicy = {
			enabled: false,
			maxAgeDays: 30,
			deletionPolicy: "everything",
		};
		const networks = [
			{
				uuid: "net1",
				customRetentionPolicies: {
					"#MiXeD": {
						enabled: true,
						maxAgeDays: 1,
						deletionPolicy: "everything" as const,
					},
				},
			},
		];
		await addMessage("net1", "#mixed", 5, "old");

		const cleaner = new StorageCleaner(store, networks);
		const deleted = await cleaner.runDeletesNoLimit();

		expect(deleted).to.equal(1);
		expect(await messageTexts("net1", "#mixed")).to.deep.equal([]);
	});

	it("resolves custom policies from networks loaded after cleaner construction", async function () {
		Config.values.storagePolicy = {
			enabled: true,
			maxAgeDays: 1,
			deletionPolicy: "everything",
		};
		const networks: CustomRetentionPolicyNetwork[] = [];
		await addMessage("net1", "#override", 5, "kept");
		await addMessage("net1", "#other", 5, "cleaned");

		const cleaner = new StorageCleaner(store, () => networks);
		networks.push({
			uuid: "net1",
			customRetentionPolicies: {
				"#override": {
					enabled: false,
					maxAgeDays: 1,
					deletionPolicy: "everything",
				},
			},
		});
		const deleted = await cleaner.runDeletesNoLimit();

		expect(deleted).to.equal(1);
		expect(await messageTexts("net1", "#override")).to.deep.equal(["kept"]);
		expect(await messageTexts("net1", "#other")).to.deep.equal([]);
	});

	it("fails fast on an invalid global deletion policy", function () {
		Config.values.storagePolicy = {
			enabled: true,
			maxAgeDays: 1,
			deletionPolicy: "invalid" as never,
		};

		expect(() => new StorageCleaner(store, [])).to.throw(/Invalid deletion policy "invalid"/);
	});

	it("wakes asynchronously for the next pass after a policy change", async function () {
		Config.values.storagePolicy = {
			enabled: false,
			maxAgeDays: 1,
			deletionPolicy: "everything",
		};
		const network = {uuid: "net1", customRetentionPolicies: {}};
		await addMessage("net1", "#chan", 5, "old");

		const cleaner = new StorageCleaner(store, [network]);

		try {
			cleaner.start();
			network.customRetentionPolicies["#chan"] = {
				enabled: true,
				maxAgeDays: 1,
				deletionPolicy: "everything",
			};
			cleaner.wake();

			expect(await messageTexts("net1", "#chan")).to.deep.equal(["old"]);

			const deadline = Date.now() + 2000;

			while ((await messageTexts("net1", "#chan")).length > 0 && Date.now() < deadline) {
				await new Promise((resolve) => setTimeout(resolve, 10));
			}

			expect(await messageTexts("net1", "#chan")).to.deep.equal([]);
		} finally {
			cleaner.stop();
		}
	});

	it("leaves the custom policy intact when clearing history", async function () {
		const customPolicy = {
			enabled: true,
			maxAgeDays: 30,
			deletionPolicy: "everything" as const,
		};
		const network = new Network({
			uuid: "net1",
			customRetentionPolicies: {"#chan": customPolicy},
		});
		const chan = new Chan({name: "#chan", type: ChanType.CHANNEL});
		chan.id = 42;
		network.channels.push(chan);
		await addMessage("net1", "#chan", 1, "old");

		const manager = {
			clients: [],
			sockets: {in: () => ({emit() {}})},
		} as unknown as ClientManager;
		const client = new Client(manager, "test", {
			log: false,
			password: "",
			sessions: {},
			clientSettings: {},
		});
		client.networks = [network];
		client.messageStorage = [store];

		expect(await messageTexts("net1", "#chan")).to.deep.equal(["old"]);
		client.clearHistory({target: chan.id});

		await new Promise((resolve) => setTimeout(resolve, 10));

		expect(await messageTexts("net1", "#chan")).to.deep.equal([]);
		expect(network.getCustomRetentionPolicy("#chan")).to.deep.equal(customPolicy);
	});
});

describe("CLI storage clean policy resolution", function () {
	let store: SqliteMessageStorage;
	let originalStoragePolicy: typeof Config.values.storagePolicy;

	beforeEach(async function () {
		originalStoragePolicy = {...Config.values.storagePolicy};
		store = new SqliteMessageStorage("testUser");
		await store._enable(":memory:");
		store.initDone.resolve();
	});

	afterEach(async function () {
		Config.values.storagePolicy = originalStoragePolicy;
		await store.close();
	});

	async function addMessage(
		networkUuid: string,
		channelName: string,
		daysAgo: number,
		text: string
	) {
		await store.index(
			{uuid: networkUuid} as Network,
			{name: channelName} as Channel,
			new Msg({
				time: dateAddDays(new Date(), -daysAgo),
				text,
				type: MessageType.MESSAGE,
			})
		);
	}

	async function messageTexts(networkUuid: string, channelName: string) {
		let id = 0;
		const messages = await store.getMessages(
			{uuid: networkUuid} as Network,
			{name: channelName} as Channel,
			() => id++
		);
		return messages.map((m) => m.text);
	}

	it("runs enabled custom policies from user config while global policy is disabled", async function () {
		Config.values.storagePolicy = {
			enabled: false,
			maxAgeDays: 1,
			deletionPolicy: "everything",
		};
		const userConfig = {
			networks: [
				{
					uuid: "net1",
					customRetentionPolicies: {
						"#custom": {
							enabled: true,
							maxAgeDays: 1,
							deletionPolicy: "everything" as const,
						},
					},
				},
			],
		};
		await addMessage("net1", "#custom", 5, "old");
		await addMessage("net1", "#other", 5, "other-old");

		const cleaner = createStorageCleaner(store, userConfig);
		const deleted = await cleaner.runDeletesNoLimit();

		expect(deleted).to.equal(1);
		expect(await messageTexts("net1", "#custom")).to.deep.equal([]);
		expect(await messageTexts("net1", "#other")).to.deep.equal(["other-old"]);
	});

	it("raises the disabled error when global and all custom policies are disabled", async function () {
		Config.values.storagePolicy = {
			enabled: false,
			maxAgeDays: 1,
			deletionPolicy: "everything",
		};
		const configs = [
			false,
			{networks: []},
			{
				networks: [
					{
						uuid: "net1",
						customRetentionPolicies: {
							"#keep": {
								enabled: false,
								maxAgeDays: 1,
								deletionPolicy: "everything" as const,
							},
						},
					},
				],
			},
		];

		for (const userConfig of configs) {
			const error = await createStorageCleaner(store, userConfig)
				.runDeletesNoLimit()
				.then(
					() => null,
					(err: unknown) => err
				);

			expect(error).to.be.instanceOf(Error);
			expect((error as Error).message).to.equal("storage policy is disabled");
		}
	});
});

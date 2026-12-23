import SqliteMessageStorage from "./plugins/messageStorage/sqlite.js";
import Config from "./config.js";
import {DeletionRequest, DeletionTarget} from "./plugins/messageStorage/types.js";
import log from "./log.js";
import {MessageType} from "../shared/types/msg.js";
import type {StoragePolicy} from "../shared/types/storage.js";
import {normalizeRetentionKey} from "../shared/retention.js";

const status_types = [
	MessageType.AWAY,
	MessageType.BACK,
	MessageType.INVITE,
	MessageType.JOIN,
	MessageType.KICK,
	MessageType.MODE,
	MessageType.MODE_CHANNEL,
	MessageType.MODE_USER,
	MessageType.NICK,
	MessageType.PART,
	MessageType.QUIT,
	MessageType.CTCP, // not technically a status, but generally those are only of interest temporarily
	MessageType.CTCP_REQUEST,
	MessageType.CHGHOST,
	MessageType.TOPIC,
	MessageType.TOPIC_SET_BY,
];

export type CustomRetentionPolicyNetwork = {
	uuid: string;
	customRetentionPolicies?: Record<string, StoragePolicy>;
};

export type StorageCleanerNetworks =
	readonly CustomRetentionPolicyNetwork[] | (() => readonly CustomRetentionPolicyNetwork[]);

type CustomTarget = DeletionTarget & {
	policy: StoragePolicy;
};

export class StorageCleaner {
	db: SqliteMessageStorage;
	limit: number;
	ticker?: ReturnType<typeof setTimeout>;
	errCount: number;
	isStopped: boolean;
	private readonly getNetworks: () => readonly CustomRetentionPolicyNetwork[];
	private isRunning = false;
	private wakePending = false;

	constructor(db: SqliteMessageStorage, networks: StorageCleanerNetworks = []) {
		this.errCount = 0;
		this.isStopped = true;
		this.db = db;
		this.limit = 200;
		this.getNetworks = typeof networks === "function" ? networks : () => networks;
		assertValidStoragePolicy(Config.values.storagePolicy);
	}

	private getCustomTargets(): CustomTarget[] {
		const targets = new Map<string, CustomTarget>();

		for (const network of this.getNetworks()) {
			const policies = network.customRetentionPolicies;

			if (!policies) {
				continue;
			}

			for (const [rawChannel, policy] of Object.entries(policies)) {
				const channel = normalizeRetentionKey(rawChannel);

				if (!channel || !policy) {
					continue;
				}

				targets.set(`${network.uuid}\0${channel}`, {
					network: network.uuid,
					channel,
					policy,
				});
			}
		}

		return [...targets.values()];
	}

	hasEnabledPolicy(): boolean {
		if (Config.values.storagePolicy.enabled) {
			return true;
		}

		return this.getCustomTargets().some(({policy}) => policy.enabled);
	}

	private genDeletionRequests(limit: number): DeletionRequest[] {
		const globalPolicy = Config.values.storagePolicy;
		const targets = this.getCustomTargets();
		const requests: DeletionRequest[] = [];

		if (globalPolicy.enabled) {
			requests.push({
				limit,
				messageTypes: getMessageTypes(globalPolicy),
				olderThanDays: globalPolicy.maxAgeDays,
				excludeTargets: targets.map(({network, channel}) => ({network, channel})),
			});
		}

		for (const {network, channel, policy} of targets) {
			if (!policy.enabled) {
				continue;
			}

			requests.push({
				limit,
				messageTypes: getMessageTypes(policy),
				olderThanDays: policy.maxAgeDays,
				target: {network, channel},
			});
		}

		return requests;
	}

	async runDeletesNoLimit(): Promise<number> {
		const requests = this.genDeletionRequests(-1);

		if (requests.length === 0) {
			throw new Error("storage policy is disabled");
		}

		let num_deleted = 0;

		for (const req of requests) {
			num_deleted += await this.db.deleteMessages(req);
		}

		return num_deleted;
	}

	private async runDeletes() {
		if (this.isStopped) {
			return;
		}

		if (!this.db.isEnabled) {
			// TODO: remove this once the server is intelligent enough to wait for init
			this.schedule(30 * 1000);
			return;
		}

		const requests = this.genDeletionRequests(this.limit);

		if (requests.length === 0) {
			this.stop();
			return;
		}

		if (this.isRunning) {
			this.wakePending = true;
			return;
		}

		this.isRunning = true;
		let delay = 5 * 60 * 1000;

		try {
			let hitLimit = false;

			try {
				for (const req of requests) {
					const deleted = await this.db.deleteMessages(req);

					if (req.limit > 0 && deleted >= req.limit) {
						hitLimit = true;
					}
				}

				this.errCount = 0; // reset when it works
			} catch (err: unknown) {
				this.errCount++;
				log.error("can't clean messages", err instanceof Error ? err.message : String(err));

				if (this.errCount === 2) {
					log.error("Cleaning failed too many times, will not retry");
					this.stop();
					return;
				}
			}

			if (hitLimit) {
				delay = 5000; // give others a chance to execute queries
			}
		} finally {
			this.isRunning = false;
		}

		// need to recheck here as the field may have changed since the await
		if (this.isStopped) {
			return;
		}

		if (this.wakePending) {
			this.wakePending = false;
			delay = 0;
		}

		this.schedule(delay);
	}

	private schedule(ms: number) {
		if (this.ticker) {
			clearTimeout(this.ticker);
		}

		this.ticker = setTimeout(() => {
			this.ticker = undefined;
			this.runDeletes().catch((err) => {
				log.error("storageCleaner: unexpected failure");
				throw err;
			});
		}, ms);
	}

	private ensureRunning(wakeIfRunning: boolean): void {
		if (!this.hasEnabledPolicy()) {
			if (wakeIfRunning) {
				this.stop();
			}

			return;
		}

		this.isStopped = false;

		if (wakeIfRunning && this.isRunning) {
			this.wakePending = true;
			return;
		}

		this.schedule(0);
	}

	start() {
		this.ensureRunning(false);
	}

	wake() {
		this.ensureRunning(true);
	}

	stop() {
		this.isStopped = true;
		this.wakePending = false;

		if (!this.ticker) {
			return;
		}

		clearTimeout(this.ticker);
		this.ticker = undefined;
	}
}

export type StorageCleanerUserConfig = {
	networks?: readonly CustomRetentionPolicyNetwork[];
};

export function createStorageCleaner(
	db: SqliteMessageStorage,
	userConfig?: StorageCleanerUserConfig | false | null
): StorageCleaner {
	return new StorageCleaner(db, userConfig ? userConfig.networks || [] : []);
}

function assertValidStoragePolicy(policy: StoragePolicy): void {
	// Fail fast on an invalid global deletionPolicy instead of waiting for the first cleanup pass.
	getMessageTypes(policy);
}

function getMessageTypes(policy: StoragePolicy): MessageType[] | null {
	switch (policy.deletionPolicy) {
		case "statusOnly":
			return status_types;
		case "everything":
			return null;
		default:
			// exhaustive switch guard, blows up when user specifies a invalid policy enum
			return assertNoBadPolicy(policy.deletionPolicy);
	}
}

function assertNoBadPolicy(deletionPolicy: string): never {
	throw new Error(
		`Invalid deletion policy "${deletionPolicy}" in the \`storagePolicy\` object, fix your config.`
	);
}

import {StoragePolicy} from "../../shared/types/storage.js";

export function validateStoragePolicy(value: unknown): StoragePolicy | null {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		return null;
	}

	const {enabled, maxAgeDays, deletionPolicy} = value as Record<string, unknown>;

	if (typeof enabled !== "boolean") {
		return null;
	}

	if (typeof maxAgeDays !== "number" || !Number.isInteger(maxAgeDays) || maxAgeDays < 1) {
		return null;
	}

	if (deletionPolicy !== "statusOnly" && deletionPolicy !== "everything") {
		return null;
	}

	return {enabled, maxAgeDays, deletionPolicy};
}

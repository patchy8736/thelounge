import {expect} from "chai";
import {validateStoragePolicy} from "../../server/utils/storagePolicy.js";
import {normalizeRetentionKey} from "../../shared/retention.js";

describe("Storage policy validation", function () {
	it("accepts valid statusOnly and everything policies", function () {
		expect(
			validateStoragePolicy({
				enabled: true,
				maxAgeDays: 7,
				deletionPolicy: "statusOnly",
			})
		).to.deep.equal({
			enabled: true,
			maxAgeDays: 7,
			deletionPolicy: "statusOnly",
		});

		expect(
			validateStoragePolicy({
				enabled: false,
				maxAgeDays: 1,
				deletionPolicy: "everything",
			})
		).to.deep.equal({
			enabled: false,
			maxAgeDays: 1,
			deletionPolicy: "everything",
		});
	});

	it("strips unknown properties", function () {
		expect(
			validateStoragePolicy({
				enabled: true,
				maxAgeDays: 30,
				deletionPolicy: "everything",
				extra: "ignored",
			})
		).to.deep.equal({
			enabled: true,
			maxAgeDays: 30,
			deletionPolicy: "everything",
		});
	});

	it("rejects non-objects", function () {
		expect(validateStoragePolicy(null)).to.equal(null);
		expect(validateStoragePolicy(undefined)).to.equal(null);
		expect(validateStoragePolicy("policy")).to.equal(null);
		expect(validateStoragePolicy([])).to.equal(null);
		expect(validateStoragePolicy({enabled: true, maxAgeDays: 7})).to.equal(null);
	});

	it("rejects a non-boolean enabled flag", function () {
		expect(
			validateStoragePolicy({
				enabled: "true",
				maxAgeDays: 7,
				deletionPolicy: "statusOnly",
			})
		).to.equal(null);
		expect(
			validateStoragePolicy({
				maxAgeDays: 7,
				deletionPolicy: "statusOnly",
			})
		).to.equal(null);
	});

	it("rejects non-positive and non-integer maxAgeDays", function () {
		for (const maxAgeDays of [0, -1, 1.5, "7", NaN, Infinity, null]) {
			expect(
				validateStoragePolicy({
					enabled: true,
					maxAgeDays,
					deletionPolicy: "statusOnly",
				}),
				`maxAgeDays=${String(maxAgeDays)}`
			).to.equal(null);
		}
	});

	it("normalizes retention target keys consistently", function () {
		expect(normalizeRetentionKey("  #MiXeD  ")).to.equal("#mixed");
		expect(normalizeRetentionKey("Alice")).to.equal("alice");
	});

	it("rejects unknown deletion policies", function () {
		expect(
			validateStoragePolicy({
				enabled: true,
				maxAgeDays: 7,
				deletionPolicy: "none",
			})
		).to.equal(null);
		expect(
			validateStoragePolicy({
				enabled: true,
				maxAgeDays: 7,
			})
		).to.equal(null);
	});
});

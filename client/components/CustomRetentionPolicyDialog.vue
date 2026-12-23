<template>
	<div id="custom-retention-policy-overlay" :class="{opened: !!target}">
		<div
			v-if="target"
			id="custom-retention-policy-dialog"
			role="dialog"
			aria-modal="true"
			aria-labelledby="custom-retention-policy-title"
		>
			<div class="dialog-header">
				<span id="custom-retention-policy-title" class="dialog-title"
					>Custom retention policy</span
				>
				<span class="dialog-subtitle"
					>{{ target.channel.name }} — {{ target.network.name }}</span
				>
			</div>

			<div class="dialog-body">
				<p class="policy-description">
					A custom retention policy replaces the global Storage policy for this target.
					While an override exists, changes to the global Storage policy do not affect
					this target.
				</p>

				<label class="option-row">
					<input v-model="enabled" type="checkbox" class="checkbox" />
					<span class="option-content">
						<span class="option-title">Enable cleanup</span>
						<span class="option-description"
							>When turned off, this target is exempt from all cleanup.</span
						>
					</span>
				</label>

				<fieldset class="policy-fields" :disabled="!enabled">
					<div class="field-row">
						<label for="custom-retention-max-age" class="input-label"
							>Maximum age (days)</label
						>
						<input
							id="custom-retention-max-age"
							v-model="maxAgeDays"
							class="text-input"
							type="number"
							min="1"
							step="1"
							:disabled="!enabled"
						/>
						<p v-if="!isValidMaxAge" class="validation-error">
							Enter a positive whole number of days.
						</p>
					</div>

					<div class="field-row">
						<span class="input-label">Messages to delete</span>
						<label class="radio-row">
							<input
								v-model="deletionPolicy"
								type="radio"
								value="statusOnly"
								:disabled="!enabled"
							/>
							<span class="option-content">
								<span class="option-title">Status messages only</span>
								<span class="option-description"
									>Delete only status messages (away, back, join, part, mode,
									ctcp, etc.) and keep messages from users.</span
								>
							</span>
						</label>
						<label class="radio-row">
							<input
								v-model="deletionPolicy"
								type="radio"
								value="everything"
								:disabled="!enabled"
							/>
							<span class="option-content">
								<span class="option-title">Everything</span>
								<span class="option-description"
									>Delete all messages, including messages from users.</span
								>
							</span>
						</label>
					</div>
				</fieldset>

				<div class="warning-banner">
					Saving may delete existing messages for this target during the next cleanup
					pass.
				</div>
				<p v-if="!hasOverride" class="info-banner">
					Saving stores an explicit override, even when its values match the global
					Storage policy.
				</p>
			</div>

			<div class="dialog-footer">
				<button
					v-if="hasOverride"
					class="btn btn-secondary"
					type="button"
					@click="useGlobalPolicy"
				>
					Use global policy
				</button>
				<span class="footer-spacer"></span>
				<button class="btn btn-cancel" type="button" @click="close">Cancel</button>
				<button
					class="btn btn-primary"
					type="button"
					:disabled="!isValidMaxAge"
					@click="save"
				>
					Save
				</button>
			</div>
		</div>
	</div>
</template>

<style>
#custom-retention-policy-overlay {
	position: fixed;
	inset: 0;
	z-index: 9999;
	background: var(--overlay-bg-color);
	display: flex;
	align-items: center;
	justify-content: center;
	visibility: hidden;
	opacity: 0;
	transition:
		opacity 0.2s,
		visibility 0.2s;
}

#custom-retention-policy-overlay.opened {
	visibility: visible;
	opacity: 1;
}

#custom-retention-policy-dialog {
	background: var(--body-bg-color);
	color: var(--body-color);
	margin: 10px;
	border-radius: 8px;
	max-width: 520px;
	width: 100%;
	box-shadow: 0 8px 32px rgb(0 0 0 / 40%);
	overflow: hidden;
}

#custom-retention-policy-dialog .dialog-header {
	display: flex;
	flex-direction: column;
	gap: 4px;
	padding: 16px 20px;
	border-bottom: 1px solid rgb(128 128 128 / 20%);
}

#custom-retention-policy-dialog .dialog-title {
	font-size: 18px;
	font-weight: 600;
}

#custom-retention-policy-dialog .dialog-subtitle {
	font-size: 13px;
	opacity: 0.7;
}

#custom-retention-policy-dialog .dialog-body {
	padding: 16px 20px;
	max-height: 65vh;
	overflow-y: auto;
}

#custom-retention-policy-dialog .policy-description {
	margin: 0 0 14px;
	font-size: 13px;
	opacity: 0.8;
}

#custom-retention-policy-dialog .option-row,
#custom-retention-policy-dialog .radio-row {
	display: flex;
	align-items: flex-start;
	gap: 12px;
	padding: 10px;
	border-radius: 6px;
	cursor: pointer;
}

#custom-retention-policy-dialog .option-row:hover,
#custom-retention-policy-dialog .radio-row:hover {
	background: rgb(128 128 128 / 10%);
}

#custom-retention-policy-dialog .checkbox,
#custom-retention-policy-dialog .radio-row input {
	width: 18px;
	height: 18px;
	margin: 2px 0 0;
	cursor: pointer;
	accent-color: var(--button-color);
}

#custom-retention-policy-dialog .option-content {
	display: flex;
	flex-direction: column;
	gap: 2px;
}

#custom-retention-policy-dialog .option-title {
	font-size: 14px;
	font-weight: 500;
}

#custom-retention-policy-dialog .option-description {
	font-size: 12px;
	opacity: 0.65;
}

#custom-retention-policy-dialog .policy-fields {
	border: 0;
	margin: 0;
	padding: 0;
}

#custom-retention-policy-dialog .policy-fields:disabled {
	opacity: 0.55;
}

#custom-retention-policy-dialog .field-row {
	margin: 0 0 12px;
}

#custom-retention-policy-dialog .input-label {
	display: block;
	font-size: 12px;
	font-weight: 600;
	margin-bottom: 6px;
}

#custom-retention-policy-dialog .text-input {
	width: 100%;
	padding: 8px 10px;
	font-size: 14px;
	border: 1px solid rgb(128 128 128 / 35%);
	border-radius: 6px;
	background: var(--body-bg-color);
	color: var(--body-color);
}

#custom-retention-policy-dialog .text-input:focus {
	outline: none;
	border-color: var(--button-color);
	box-shadow: 0 0 0 3px rgb(68 138 255 / 20%);
}

#custom-retention-policy-dialog .validation-error {
	margin: 6px 0 0;
	font-size: 12px;
	color: var(--error-color, #e06c75);
}

#custom-retention-policy-dialog .warning-banner,
#custom-retention-policy-dialog .info-banner {
	padding: 10px 12px;
	border-radius: 6px;
	font-size: 12px;
	margin-top: 12px;
}

#custom-retention-policy-dialog .warning-banner {
	background: rgb(224 108 117 / 15%);
}

#custom-retention-policy-dialog .info-banner {
	background: rgb(59 130 246 / 15%);
}

#custom-retention-policy-dialog .dialog-footer {
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 16px 20px;
	background: rgb(128 128 128 / 8%);
}

#custom-retention-policy-dialog .footer-spacer {
	flex: 1;
}

#custom-retention-policy-dialog .dialog-footer .btn {
	padding: 8px 16px;
	border-radius: 6px;
	font-size: 14px;
	font-weight: 500;
	cursor: pointer;
}

#custom-retention-policy-dialog .dialog-footer .btn:disabled {
	opacity: 0.5;
	cursor: not-allowed;
}

#custom-retention-policy-dialog .dialog-footer .btn-cancel {
	background: transparent;
	border: 1px solid rgb(128 128 128 / 40%);
	color: inherit;
}

#custom-retention-policy-dialog .dialog-footer .btn-secondary {
	background: transparent;
	border: 1px solid rgb(128 128 128 / 40%);
	color: inherit;
}

#custom-retention-policy-dialog .dialog-footer .btn-primary {
	background: var(--button-color);
	border: none;
	color: white;
}
</style>

<script lang="ts">
import eventbus from "../js/eventbus";
import socket from "../js/socket";
import {useStore} from "../js/store";
import type {ClientChan, ClientNetwork} from "../js/types";
import type {StoragePolicy} from "../../shared/types/storage";
import {normalizeRetentionKey} from "../../shared/retention";
import {computed, defineComponent, onMounted, onUnmounted, ref} from "vue";

type RetentionPolicyDialogTarget = {
	channel: ClientChan;
	network: ClientNetwork;
};

export default defineComponent({
	name: "CustomRetentionPolicyDialog",
	setup() {
		const store = useStore();
		const target = ref<RetentionPolicyDialogTarget | null>(null);
		const enabled = ref(false);
		const maxAgeDays = ref<string | number>(7);
		const deletionPolicy = ref<StoragePolicy["deletionPolicy"]>("statusOnly");

		const parsedMaxAgeDays = computed(() => Number(String(maxAgeDays.value).trim()));
		const isValidMaxAge = computed(
			() =>
				/^\d+$/.test(String(maxAgeDays.value).trim()) &&
				Number.isSafeInteger(parsedMaxAgeDays.value) &&
				parsedMaxAgeDays.value >= 1
		);

		const hasOverride = computed(() => {
			if (!target.value) {
				return false;
			}

			const policies = target.value.network.customRetentionPolicies || {};
			return Object.prototype.hasOwnProperty.call(
				policies,
				normalizeRetentionKey(target.value.channel.name)
			);
		});

		const open = (incoming: RetentionPolicyDialogTarget) => {
			target.value = incoming;

			const policies = incoming.network.customRetentionPolicies || {};
			const existing = policies[normalizeRetentionKey(incoming.channel.name)];
			const globalPolicy: StoragePolicy = store.state.serverConfiguration?.storagePolicy ?? {
				enabled: false,
				maxAgeDays: 7,
				deletionPolicy: "statusOnly",
			};
			const policy = existing ?? globalPolicy;

			enabled.value = policy.enabled;
			maxAgeDays.value = policy.maxAgeDays;
			deletionPolicy.value = policy.deletionPolicy;
		};

		const close = () => {
			target.value = null;
		};

		const save = () => {
			if (!target.value || !isValidMaxAge.value) {
				return;
			}

			socket.emit("policy:set", {
				target: target.value.channel.id,
				policy: {
					enabled: enabled.value,
					maxAgeDays: parsedMaxAgeDays.value,
					deletionPolicy: deletionPolicy.value,
				},
			});
			close();
		};

		const useGlobalPolicy = () => {
			if (!target.value) {
				return;
			}

			socket.emit("policy:set", {
				target: target.value.channel.id,
				policy: null,
			});
			close();
		};

		onMounted(() => {
			eventbus.on("custom-retention-policy", <(...evt: unknown[]) => void>open);
			eventbus.on("escapekey", close);
		});

		onUnmounted(() => {
			eventbus.off("custom-retention-policy", <(...evt: unknown[]) => void>open);
			eventbus.off("escapekey", close);
		});

		return {
			target,
			enabled,
			maxAgeDays,
			deletionPolicy,
			isValidMaxAge,
			hasOverride,
			close,
			save,
			useGlobalPolicy,
		};
	},
});
</script>

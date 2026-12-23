import socket from "../socket";
import {store} from "../store";
import {normalizeRetentionKey} from "../../../shared/retention";

socket.on("policy:changed", (response) => {
	const {target, network: networkUuid, channel, policy} = response;
	const network =
		store.getters.findChannel(target)?.network ?? store.getters.findNetwork(networkUuid);

	if (!network) {
		return;
	}

	const key = normalizeRetentionKey(channel);
	const policies = {...(network.customRetentionPolicies || {})};

	if (policy === null) {
		delete policies[key];
	} else {
		policies[key] = policy;
	}

	network.customRetentionPolicies = policies;
});

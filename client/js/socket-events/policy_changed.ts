import socket from "../socket";
import {store} from "../store";

socket.on("policy:changed", (response) => {
	const {target, policy} = response;
	const netChan = store.getters.findChannel(target);

	if (!netChan) {
		return;
	}

	const key = netChan.channel.name.toLowerCase();
	const policies = {...(netChan.network.customRetentionPolicies || {})};

	if (policy === null) {
		delete policies[key];
	} else {
		policies[key] = policy;
	}

	netChan.network.customRetentionPolicies = policies;
});

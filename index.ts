import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

// chord -> model spec ("provider/id", bare id, or role alias like "@slow"); optional ":level" thinking suffix
type Bindings = Record<string, string>;

const CONFIG_PATH = process.env.OMP_MODEL_HOTKEYS ?? join(homedir(), ".omp", "agent", "model-hotkeys.json");
const DEFAULTS: Bindings = { "alt+1": "@smol", "alt+2": "@task", "alt+3": "@slow" };

function loadBindings(): Bindings {
	try {
		return JSON.parse(readFileSync(CONFIG_PATH, "utf8")) as Bindings;
	} catch (err) {
		if ((err as NodeJS.ErrnoException).code === "ENOENT") return DEFAULTS;
		throw new Error(`model-hotkeys: bad ${CONFIG_PATH}: ${(err as Error).message}`);
	}
}

export default function modelHotkeys(pi: ExtensionAPI) {
	for (const [chord, spec] of Object.entries(loadBindings())) {
		pi.registerShortcut(chord, {
			description: `Switch model: ${spec}`,
			handler: async ctx => {
				const model = ctx.models.resolve(spec);
				if (!model) return ctx.ui.notify(`model-hotkeys: no model matches "${spec}"`, "warning");
				const ok = await pi.setModel(model);
				ctx.ui.notify(ok ? `Model: ${model.id}` : `model-hotkeys: no credentials for ${model.id}`, ok ? "info" : "warning");
			},
		});
	}
}

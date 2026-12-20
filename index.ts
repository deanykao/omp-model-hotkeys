import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { lookup } from "@oh-my-pi/pi-coding-agent/config/registry";

// A binding is a model spec ("provider/id", bare id, or role alias like "@slow") or an object.
// `thinking`: off|minimal|low|medium|high|xhigh|max|auto. `advisor`: "on", "off", or an advisor model spec (turns it on).
// Omitted fields leave the current state alone. Advisor changes are session-only (runtime override).
type Binding = string | { model?: string; thinking?: string; advisor?: string };
type Bindings = Record<string, Binding>;

const THINKING = ["off", "minimal", "low", "medium", "high", "xhigh", "max", "auto"];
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
	let pin: { hadRuntimeLayer: boolean; prev: string | undefined } | undefined;
	const scope = pi.pi.settings;

	const setAdvisor = (value: string, notify: (msg: string, level: "info" | "warning") => void) => {
		const enabled = lookup("advisor.enabled");
		if (!enabled) return notify("model-hotkeys: advisor.enabled setting not found", "warning");
		const roles = lookup("modelRoles");
		if (value !== "off" && !roles) return notify("model-hotkeys: modelRoles setting not found", "warning");
		const current = () => ({ ...(roles!.get(scope) as Record<string, string>) });
		if (value === "on") {
			// Undo only our own pin: drop the layer if we created it, else restore just the advisor key.
			if (pin) {
				if (!pin.hadRuntimeLayer) roles!.clearOverride(scope);
				else {
					const { advisor: _pinned, ...rest } = current();
					roles!.override(scope, pin.prev === undefined ? rest : { ...rest, advisor: pin.prev });
				}
				pin = undefined;
			}
		} else if (value !== "off") {
			pin ??= { hadRuntimeLayer: roles!.provenance(scope) === "runtime", prev: current().advisor };
			roles!.override(scope, { ...current(), advisor: value });
		}
		enabled.override(scope, value !== "off");
		const model = value === "off" ? "" : ` (${current().advisor ?? "fallback: slow role"})`;
		notify(`Advisor: ${value === "off" ? "off" : "on"}${model}`, "info");
	};

	for (const [chord, binding] of Object.entries(loadBindings())) {
		const { model: spec, thinking, advisor } = typeof binding === "string" ? { model: binding } : binding;
		if (thinking && !THINKING.includes(thinking)) throw new Error(`model-hotkeys: ${chord}: unknown thinking level "${thinking}"`);
		pi.registerShortcut(chord, {
			description: `Switch: ${[spec, thinking && `thinking=${thinking}`, advisor && `advisor=${advisor}`].filter(Boolean).join(" ")}`,
			handler: async ctx => {
				const warn = (msg: string) => ctx.ui.notify(`model-hotkeys: ${msg}`, "warning");
				if (spec) {
					const model = ctx.models.resolve(spec);
					if (!model) return warn(`no model matches "${spec}"`);
					if (!(await pi.setModel(model))) return warn(`no credentials for ${model.id}`);
					ctx.ui.notify(`Model: ${model.id}`, "info");
				}
				if (thinking) {
					pi.setThinkingLevel(thinking as Parameters<typeof pi.setThinkingLevel>[0]);
					ctx.ui.notify(`Thinking: ${thinking}`, "info");
				}
				if (advisor) setAdvisor(advisor, (msg, level) => ctx.ui.notify(msg, level));
			},
		});
	}
}

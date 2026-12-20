# omp-model-hotkeys

[omp](https://github.com/can1357/oh-my-pi) extension that binds chords to models.

## Install

```sh
mkdir -p ~/.omp/agent/extensions && git clone https://github.com/deanykao/omp-model-hotkeys ~/.omp/agent/extensions/model-hotkeys
```

Restart omp (shortcuts bind before `session_start`).

## Configure

Create `~/.omp/agent/model-hotkeys.json` (override path with `OMP_MODEL_HOTKEYS`); see `model-hotkeys.example.json`.
Keys are chords. A value is a model spec (`provider/id`, bare id, or a role alias like `@slow`) or an object:

- `model`: model spec
- `thinking`: `off|minimal|low|medium|high|xhigh|max|auto`
- `advisor`: `"on"` (your configured advisor model), `"off"`, or an advisor model spec (pins that model and turns it on)

Omitted fields leave the current state alone. Advisor changes are session-only runtime overrides; nothing is written to `config.yml`.
Without a file, defaults are `alt+1`=`@smol`, `alt+2`=`@task`, `alt+3`=`@slow`.

Notes:
- Reserved chords (`ctrl+p`, `alt+m`, `shift+tab`, ...) are ignored by omp.
- macOS terminals must send Option as Meta for `alt+<key>` to work.
- Check conflicts with `/hotkeys`.

# omp-model-hotkeys

[omp](https://github.com/can1357/oh-my-pi) extension that binds chords to models.

## Install

```sh
mkdir -p ~/.omp/agent/extensions && git clone https://github.com/deanykao/omp-model-hotkeys ~/.omp/agent/extensions/model-hotkeys
```

Restart omp (shortcuts bind before `session_start`).

## Configure

Create `~/.omp/agent/model-hotkeys.json` (override path with `OMP_MODEL_HOTKEYS`); see `model-hotkeys.example.json`.
Keys are chords, values are a model spec: `provider/id`, bare id, or a role alias like `@slow`.
Without a file, defaults are `alt+1`=`@smol`, `alt+2`=`@task`, `alt+3`=`@slow`.

Notes:
- Reserved chords (`ctrl+p`, `alt+m`, `shift+tab`, ...) are ignored by omp.
- macOS terminals must send Option as Meta for `alt+<key>` to work.
- Check conflicts with `/hotkeys`.

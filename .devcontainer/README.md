# QlockThreeW32 development container

The container pins the development tools used by this repository:

- Debian 12 / Node.js 22
- Python 3.11
- PlatformIO Core 6.1.19
- Claude Code 2.1.246
- uv 0.12.5
- build123d 0.11.1 (in its own venv, see below)

The repository is bind-mounted at `/workspace`. PlatformIO, npm, and Claude
state use separate named volumes, so package downloads and authentication
survive container recreation. The container has no Docker socket, no devices,
no added capabilities, is not privileged, and runs as UID/GID 1001.

## Commands

From the repository root:

```bash
./scripts/dev-container.sh up       # build and start
./scripts/dev-container.sh shell    # interactive shell
./scripts/dev-container.sh build    # npm + firmware + LittleFS
./scripts/dev-container.sh claude   # interactive Claude Code
./scripts/dev-container.sh down     # stop; keep caches
```

Claude authentication is intentionally separate from the host credential
store. Run `./scripts/dev-container.sh claude`, complete `claude auth login`
once, and the login is retained in the `claude-state` volume.

The Vite UI is bound to host loopback port 5173. The mock API remains on port
8080 inside the container but is published as `127.0.0.1:18080`, because port
8080 on this server is already used by another service.

## build123d (hardware/Qlock250mm/3dprint/body.py)

`body.py` is the build123d port of `body.scad` and needs the OCP/OCCT
bindings behind it, which are large and have their own dependency tree. They
live in a dedicated venv baked into the image, `$BUILD123D_VENV`
(`/home/developer/.venv-build123d`), separate from the plain `python3` the
other scripts under `scripts/` use - a change to one cannot affect the other.

```bash
./scripts/dev-container.sh shell
$BUILD123D_VENV/bin/python hardware/Qlock250mm/3dprint/body.py
```

or in one line from the host:

```bash
./scripts/dev-container.sh exec bash -lc '$BUILD123D_VENV/bin/python hardware/Qlock250mm/3dprint/body.py'
```

That writes every printed part (the body per letter panel, the lid, the grid)
to `hardware/Qlock250mm/3dprint/step/` as STEP files.

`python body.py show` renders the whole clock instead - body, grid, board and
lid stacked and coloured, the build123d equivalent of body.scad's
`assembly()` module - through the **OCP CAD Viewer** extension
(`bernhard-42.ocp-cad-viewer`, already in `devcontainer.json`). It opens a
panel inside VS Code itself, so no extra port needs forwarding: open the
repository with **Dev Containers: Reopen in Container**, open a terminal
there, and run `$BUILD123D_VENV/bin/python hardware/Qlock250mm/3dprint/body.py
show`. The panel connects the first time a script calls `show()`. This needs
`step/board.step` to already exist - the PCB assembly, exported from KiCad,
not something this repository generates.

Real Arial is not installed - the image carries `fonts-liberation` instead.
Debian's own fontconfig metric-alias rules
(`/etc/fonts/conf.d/30-metric-aliases.conf`) map the `font="Arial"` in
`body.py` onto Liberation Sans, a metric-compatible substitute, the same
practical trade the original `body.scad` render has to make on any machine
without a licensed copy of Arial installed.

## VS Code

Open the repository and choose **Dev Containers: Reopen in Container**. The
configuration is in `devcontainer.json` and installs the PlatformIO and Svelte
extensions.

## ESP32 USB access

No USB device is exposed by default. Builds and filesystem image creation work
without it. Flashing will be added as a deliberate, device-specific Compose
override after the ESP32 is physically attached and its stable `/dev/serial/by-id/`
path and group ownership are known. Do not use `privileged: true`.

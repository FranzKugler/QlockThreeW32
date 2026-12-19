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
no added capabilities, and is not privileged. It runs as `developer`, whose
UID/GID come from `DEV_UID`/`DEV_GID` (default 1000, the host user who starts
it), plus the shared group described below.

## Shared group: two users, one checkout

The checkout is worked on by two host users, `franz` and `hermes`, from their
own containers. Neither owns the other's files, so write access goes through
the group **`qlockthreew32-dev` (GID 2000)**, of which both are members:

- every directory is setgid to that group (`2775`), so new files inherit it;
- a default ACL grants the group `rwX`, so new files are group-writable
  whatever `umask` the tool that wrote them had;
- the image creates the group under the same GID (`SHARED_GID`, default 2000)
  and adds `developer` to it as a **supplementary** group. The primary group
  stays the user's own.

Without that last part, the container does not know GID 2000 at all: `stat`
shows it as `UNKNOWN`, the other user's files fall back to their "other"
permissions (`r--`), and `npm run build` fails with `EACCES` on
`node_modules/.vite-temp`. Check with `id` inside the container - `2000` must
be listed.

Host setup, once, and again if files ever end up outside the group:

```bash
sudo chgrp -R qlockthreew32-dev <repo>
sudo chmod -R g+rwX <repo>
sudo find <repo> -type d -exec chmod g+s {} +
sudo setfacl -R -m g:qlockthreew32-dev:rwX <repo>
sudo setfacl -R -d -m g:qlockthreew32-dev:rwX <repo>
```

Changing the group needs a rebuild of the image
(`docker compose -f .devcontainer/compose.yaml build`, or **Dev Containers:
Rebuild Container**); restarting the old one keeps the old membership.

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

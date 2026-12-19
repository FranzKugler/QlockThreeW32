# syntax=docker/dockerfile:1.7
FROM node:22-bookworm@sha256:8a34c4ab3ea2c5cd194f07e317b2a8f09461d3c8b05c4e34c8ccd56d56024c4d

# One uid for everybody who works in this container - franz and hermes both.
# Group rights do not cover everything: PlatformIO restores a framework file
# with shutil.copy2 on every build, which sets its times and mode, and only
# the owner may do that. Matches the default in compose.yaml; see README.md.
ARG DEV_UID=1000
ARG DEV_GID=1000
# The group franz and hermes share on the host. The repository's directories
# are setgid to it and its files group-writable, so membership is all a
# container user needs to edit what the other one wrote - see README.md.
ARG SHARED_GID=2000
ARG PLATFORMIO_VERSION=6.1.19
ARG UV_VERSION=0.12.5
ARG CLAUDE_CODE_VERSION=2.1.246
ARG BUILD123D_VERSION=0.11.1
ARG OCP_VSCODE_VERSION=4.0.1

ENV DEBIAN_FRONTEND=noninteractive \
    PLATFORMIO_CORE_DIR=/home/developer/.platformio \
    npm_config_cache=/home/developer/.npm \
    BUILD123D_VENV=/home/developer/.venv-build123d \
    PATH=/home/developer/.local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

# libgl1 is not for rendering - it satisfies libGL.so.1, which the OCP/OCCT
# bindings behind build123d (see below) dlopen unconditionally even for
# headless STEP export; without it "import build123d" fails immediately.
# fontconfig + fonts-liberation give OCCT's font manager a font database to
# search: it looks fonts up by family name through fontconfig, and Debian's
# own metric-alias rules (/etc/fonts/conf.d/30-metric-aliases.conf) map
# "Arial" - what body.py asks for, matching the original body.scad text() -
# onto Liberation Sans, a metric-compatible substitute. Without a font
# package installed, fontconfig has nothing to fall back to at all.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       bash-completion ca-certificates curl git jq openssh-client \
       python3 python3-venv tini udev \
       fontconfig fonts-liberation libgl1 \
    && rm -rf /var/lib/apt/lists/* \
    && getent group "${DEV_GID}" >/dev/null || groupadd --gid "${DEV_GID}" developer \
    && if getent passwd "${DEV_UID}" >/dev/null; then \
         old_user="$(getent passwd "${DEV_UID}" | cut -d: -f1)"; \
         usermod --login developer --home /home/developer --move-home --shell /bin/bash --gid "${DEV_GID}" "$old_user"; \
       else \
         useradd --uid "${DEV_UID}" --gid "${DEV_GID}" --create-home --shell /bin/bash developer; \
       fi \
    && { getent group "${SHARED_GID}" >/dev/null || groupadd --gid "${SHARED_GID}" qlockthreew32-dev; } \
    && usermod -aG "$(getent group "${SHARED_GID}" | cut -d: -f1)" developer

# uv provides an isolated, pinned PlatformIO installation without touching the
# system Python. Claude Code is pinned as well so rebuilding the image does not
# silently change either agent or toolchain behavior.
RUN curl -LsSf "https://astral.sh/uv/${UV_VERSION}/install.sh" -o /tmp/install-uv.sh \
    && sh /tmp/install-uv.sh \
    && install -m 0755 /root/.local/bin/uv /usr/local/bin/uv \
    && install -m 0755 /root/.local/bin/uvx /usr/local/bin/uvx \
    && rm -rf /root/.local /tmp/install-uv.sh \
    && npm install -g --allow-scripts=@anthropic-ai/claude-code "@anthropic-ai/claude-code@${CLAUDE_CODE_VERSION}" \
    && mkdir -p /home/developer/.platformio /home/developer/.npm /home/developer/.claude /home/developer/.ssh /workspace \
    && chown -R developer:"${DEV_GID}" /home/developer /workspace

USER developer
WORKDIR /workspace

RUN uv tool install "platformio==${PLATFORMIO_VERSION}" \
    && git config --global --add safe.directory /workspace

# body.py (hardware/Qlock250mm/3dprint/) needs build123d, which pulls in the
# OCP/OCCT bindings - a large, C++-heavy wheel with its own dependency tree
# (numpy, scipy, fontTools, ...). Pinned and kept in its own venv rather than
# alongside the interpreter used by the other Python scripts under scripts/,
# so a change here can't affect those, and vice versa. ocp_vscode is the
# client half of the "OCP CAD Viewer" VS Code extension (see
# devcontainer.json): body.py's show_assembly() calls it to render the
# assembly in an editor panel instead of exporting STEP files.
RUN uv venv "${BUILD123D_VENV}" --python 3.11 \
    && uv pip install --python "${BUILD123D_VENV}/bin/python" \
       "build123d==${BUILD123D_VERSION}" "ocp_vscode==${OCP_VSCODE_VERSION}"

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["sleep", "infinity"]
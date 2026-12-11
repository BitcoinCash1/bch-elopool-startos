# ── Build CashStratum ───────────────────────────────────────────────
# Built on the runtime image's Debian release, so the binary links against the
# same glibc, OpenSSL and ZeroMQ it runs with.
FROM debian:bookworm AS build

RUN apt-get update && \
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    build-essential autoconf automake libtool pkg-config \
    libssl-dev libzmq3-dev \
    ca-certificates git openssh-client python3 && \
    rm -rf /var/lib/apt/lists/*

ARG CASHSTRATUM_REF=v1.10.1
ARG CASHSTRATUM_COMMIT=a4c08c85620da8180e00aafc907dca7a46aacadb
# The one of github.com/skaisser's SSH signing keys that signs CashStratum's tags.
ARG CASHSTRATUM_SIGNING_KEY="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAILkQFBOHCWwbjA3XalQoFml3zndzyQlXT4qfNpxmG1rQ"
RUN git -c advice.detachedHead=false clone --depth 1 --branch "${CASHSTRATUM_REF}" \
    https://github.com/cashstratum/cashstratum.git /build/cashstratum \
 && cd /build/cashstratum \
 && git checkout -q "${CASHSTRATUM_COMMIT}" \
 && test "$(git rev-parse HEAD)" = "${CASHSTRATUM_COMMIT}" \
 && printf 'skaisser@gmail.com namespaces="git" %s\n' "${CASHSTRATUM_SIGNING_KEY}" >/tmp/allowed_signers \
 && git -c gpg.ssh.allowedSignersFile=/tmp/allowed_signers verify-tag "${CASHSTRATUM_REF}"

COPY patches/ /build/patches/
WORKDIR /build/cashstratum

# The fee split's arithmetic is tested before it is compiled into the pool.
RUN gcc -std=c11 -Wall -Wextra -Werror -O2 -I/build/patches \
      -o /tmp/test_feesplit /build/patches/test_feesplit.c \
 && /tmp/test_feesplit

# Every patch either fails the build or is asserted afterwards: a replacement
# whose anchor stops matching a future upstream is otherwise silent.
RUN python3 /build/patches/apply.py /build/patches

# Stratum V2 stays off, as in upstream's own release builds: the secp256k1 tree
# vendored in the v1.9.0 tag lacks the autotools macros its configure needs.
# At most 8 jobs: the build host may be running other work, such as a test VM.
RUN jobs=$(nproc); [ "$jobs" -gt 8 ] && jobs=8; \
    ./autogen.sh && ./configure --disable-sv2 && make -j"$jobs" \
 && make -C test check -j"$jobs"

# ── Runtime ─────────────────────────────────────────────────────────
FROM node:22.23.4-bookworm-slim

ENV NODE_ENV=production

RUN apt-get update && \
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    nginx libssl3 libzmq5 curl jq && \
    rm -rf /var/lib/apt/lists/*

COPY --from=build /build/cashstratum/src/ckpool /usr/local/bin/
COPY --from=build /build/cashstratum/src/ckpmsg /usr/local/bin/

# WebUI static files
COPY webui/ /var/www/html/

# nginx config
COPY assets/nginx.conf /etc/nginx/sites-available/default

# Stats API helper
COPY assets/stats-api.sh /usr/local/bin/stats-api.sh
RUN chmod +x /usr/local/bin/stats-api.sh

# Delete-worker API handler
COPY assets/delete-worker.js /usr/local/bin/delete-worker.js

# Pool/solo daemon entrypoint
COPY assets/pool-entrypoint.sh /usr/local/bin/pool-entrypoint.sh
RUN chmod +x /usr/local/bin/pool-entrypoint.sh

# Entrypoint for the UI daemon (stats updater + nginx)
COPY assets/ui-entrypoint.sh /usr/local/bin/ui-entrypoint.sh
RUN chmod +x /usr/local/bin/ui-entrypoint.sh

RUN mkdir -p /data/pool /data/solo /var/www/html/api

EXPOSE 80 3333 4567

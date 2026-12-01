# SPDX-License-Identifier: GPL-2.0-or-later
# Copyright (C) 2026 unsteam contributors
FROM debian:bookworm-slim AS software-gl
# The Frame has a hardware Mesa driver. Xwayland in the VM needs swrast.
RUN apt-get update && apt-get install -y --no-install-recommends libgl1-mesa-dri libglx-mesa0 && \
    cd /usr/lib/aarch64-linux-gnu && mkdir /steam-gl && \
    cp -L dri/swrast_dri.so libGLX_mesa.so.0 libglapi.so.0 libLLVM-15.so.1 libz3.so.4 libedit.so.2 /steam-gl/

FROM alpine:3.23.8@sha256:469c9ea410b9215eaee7976ba6c0639039b444be8e5d638f7abbada189971eb2 AS games
RUN apk add --no-cache btrfs-progs erofs-utils python3 bash coreutils tar gcc musl-dev linux-headers curl
WORKDIR /opt/game-build
COPY src/glimmer.c .
RUN gcc -march=armv8-a -O2 -static -s -o glimmer glimmer.c
RUN curl -fLsS --retry 3 -o 2048.tar.gz https://codeload.github.com/mevdschee/2048.c/tar.gz/90343eb209e84fa9687d596f5d5eecfdf7d4df51 && \
    echo 'bffbf75f65d977827120065e54937d38007fc97828391303c41550a82738eabc  2048.tar.gz' | sha256sum -c - && \
    tar -xf 2048.tar.gz --strip-components=1 && gcc -march=armv8-a -O2 -static -s -o 2048 2048.c
# Use the same Wayland relay and X11 bridge as the page's Debian guest.
COPY distro/debian/pins.sh distro/debian/tools/rpmfile.py ./
RUN apk add --no-cache zstd && . ./pins.sh && \
    curl -fLsS --retry 3 -o relay.tar.gz "$WLANDR_URL" && echo "$WLANDR_SHA256  relay.tar.gz" | sha256sum -c - && \
    tar -xOf relay.tar.gz wlandr > wlandr && \
    curl -fLsS --retry 3 -o satellite.rpm "$XWS_URL" && echo "$XWS_SHA256  satellite.rpm" | sha256sum -c - && \
    python3 rpmfile.py satellite.rpm ./usr/bin/xwayland-satellite > xwayland-satellite
# Steam Frame uses padded Zstd inline extents, supported by btrfs restore 7.3.
RUN apk add --no-cache --repository https://dl-cdn.alpinelinux.org/alpine/v3.25/main btrfs-progs=7.3-r0
FROM games
COPY --from=software-gl /steam-gl /opt/game-build/steam-gl
COPY steamos/assemble.sh steamos/partition.py steamos/session-init steamos/session-power steamos/inittab ./
ENTRYPOINT ["/opt/game-build/assemble.sh"]

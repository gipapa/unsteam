#!/bin/bash
# SPDX-License-Identifier: GPL-2.0-or-later
# Copyright (C) 2026 unsteam contributors
# Runs inside a disposable Linux container. Stage on its case-sensitive disk.
set -euo pipefail
mkdir /stage
echo "Reading rootfs-A from the recovery image"
python3 partition.py /input /tmp/root.img
# The destination uses EROFS. Btrfs per-file compression hints
# cannot be set on the staging filesystem. Surface every other restore error.
echo "Restoring SteamOS files"
btrfs restore -mSx /tmp/root.img /stage 2>&1 | awk '
    /^ERROR: setting extended attribute btrfs\.compression on file .*: Not supported$/ { next }
    { print > "/dev/stderr" }
    /^ERROR:/ { bad=1 }
    END { exit bad }
'
rm /tmp/root.img
chroot /stage /bin/sh -ec '. /etc/os-release; test "$ID" = steamos'

# Resolve distro symlinks such as /home and /usr/local inside the target.
mkdir -p /stage/tmp
tar -cf - 2048 glimmer LICENSE session-init session-power inittab wlandr xwayland-satellite | chroot /stage /bin/sh -ec '
    set -e
    cd /tmp
    work=$(mktemp -d)
    cd "$work"
    tar -xf -
    install -d /usr/local/bin /usr/local/sbin /usr/share/licenses/2048.c /data /dev /run /proc /sys
    useradd -m -s /bin/bash -G audio,video,input,render user
    echo "user ALL=(ALL) NOPASSWD: ALL" > /etc/sudoers.d/kw-user
    chmod 0440 /etc/sudoers.d/kw-user
    install -m 755 2048 /usr/local/bin/
    install -m 755 glimmer /usr/bin/
    install -d /usr/lib/kw
    install -m 755 wlandr xwayland-satellite /usr/lib/kw/
    install -m 644 LICENSE /usr/share/licenses/2048.c/LICENSE
    install -m 755 session-init /usr/local/sbin/kw-init
    install -m 644 inittab /etc/inittab
    for cmd in poweroff reboot halt; do
        install -m 755 session-power "/usr/local/sbin/$cmd"
    done
    cd /
    rm -r "$work"
'
# Seed Valve's supplied client in the read-only lower layer. Steam writes its
# settings to the overlay without unpacking 2.4 GiB into the browser's disk.
cp -a steam-gl /stage/usr/lib/kw/
chroot /stage /bin/sh -ec '
    cd "$(getent passwd user | cut -d: -f6)"
    install -d -o user -g user .local .local/share .local/share/Steam
    tar --zstd -xf /usr/lib/steam/steam.tar.zst -C .local/share/Steam
    test -x .local/share/Steam/steamrtarm64/steam
    chown -R user:user .local/share/Steam
'
echo steamos > /stage/usr/lib/kw-distro
# The image id identifies both the upstream filesystem and the local game layer.
id="steamos-${1:0:16}-$(sha256sum 2048 glimmer wlandr xwayland-satellite session-init session-power inittab steam-gl/* "$0" | sha256sum | cut -c1-12)"
echo "$id" > /stage/usr/lib/kw-image
# The wasm kernel supplies the boot chain, device drivers and firmware.
# Its EROFS LZ4 decoder can require a vmap that arch/wasm cannot provide.
echo "Building the SteamOS EROFS image"
mkfs.erofs --quiet -L kwroot --exclude-path=boot --exclude-path=usr/lib/modules \
    --exclude-path=usr/lib/firmware /output/image.erofs /stage
fsck.erofs /output/image.erofs

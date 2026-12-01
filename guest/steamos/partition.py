#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-2.0-or-later
# Copyright (C) 2026 unsteam contributors
"""Copy only the Steam Frame's rootfs-A partition from a recovery disk."""
import bz2
import contextlib
import struct
import sys
import zipfile
import zlib


def exact(stream, count):
    data = stream.read(count)
    if len(data) != count:
        raise ValueError("truncated recovery image")
    return data


def copy_root(stream, output):
    header = exact(stream, 1024)[512:]
    if header[:8] != b"EFI PART":
        raise ValueError("expected a GPT recovery disk with 512-byte sectors")
    entries_lba, count, size, checksum = struct.unpack_from("<QIII", header, 72)
    if not (2 <= entries_lba <= 2048 and 0 < count <= 1024 and 128 <= size <= 4096):
        raise ValueError("invalid GPT partition table")
    stream.seek(entries_lba * 512)
    table = exact(stream, count * size)
    if zlib.crc32(table) != checksum:
        raise ValueError("bad GPT partition table checksum")
    for i in range(0, len(table), size):
        entry = table[i:i + size]
        name = entry[56:128].decode("utf-16-le").rstrip("\0")
        if name.lower() == "rootfs-a" and any(entry[:16]):
            first, last = struct.unpack_from("<QQ", entry, 32)
            if first * 512 < stream.tell() or last < first:
                raise ValueError("invalid rootfs-A range")
            stream.seek(first * 512)
            left = (last - first + 1) * 512
            with open(output, "wb") as partition:
                while left:
                    chunk = exact(stream, min(left, 4 << 20))
                    partition.write(chunk)
                    left -= len(chunk)
            return
    raise ValueError("no rootfs-A partition in recovery disk")


def main(path, output):
    with contextlib.ExitStack() as stack:
        if zipfile.is_zipfile(path):
            archive = stack.enter_context(zipfile.ZipFile(path))
            disks = [item for item in archive.infolist() if item.filename.endswith(".img")]
            if len(disks) != 1:
                raise ValueError("expected one .img in the recovery ZIP (use the disk image, not QDL)")
            stream = stack.enter_context(archive.open(disks[0]))
        else:
            stream = stack.enter_context(open(path, "rb"))
            if stream.peek(3)[:3] == b"BZh":
                stream = stack.enter_context(bz2.BZ2File(stream))
        copy_root(stream, output)


if __name__ == "__main__":
    main(*sys.argv[1:])

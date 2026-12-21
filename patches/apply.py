#!/usr/bin/env python3
"""Patch CashStratum for single-line logging. Run from the CashStratum source root.

The dashboard and the health checks read the pool's log line by line, so a
message must not be able to start a forged stamped line.

Every replacement below asserts its expected hit count, so an upstream bump that
moves one of these lines fails the image build instead of shipping a pool with
unmarked log lines.
"""

import sys

# (why, file, find, replace, expected hit count)
PATCHES = [
    (
        'log messages must occupy one physical line; retire when upstream '
        'normalizes embedded line breaks in logmsg',
        'src/ckpool.c',
        '\tget_timestamp(stamp);\n\tif (loglevel <= LOG_ERR',
        '\t/* Each message occupies one physical log line. */\n'
        '\tfor (char *p = buf; *p; p++) {\n'
        "\t\tif (*p == '\\n' || *p == '\\r')\n"
        "\t\t\t*p = ' ';\n"
        '\t}\n'
        '\tget_timestamp(stamp);\n\tif (loglevel <= LOG_ERR',
        1,
    ),
    (
        'continuation chunks of a split message are marked so miner text cannot '
        'start a stamped line; retire with the logmsg patch',
        'src/libckpool.h',
        '\t\tlogmsg(__lvl, "%s", tmp42);\\',
        '\t\tlogmsg(__lvl, OFFSET ? "+%s" : "%s", tmp42);\\',
        1,
    ),
    (
        'ckpmsg socket replies must retain their payload without continuation '
        'markers; retire when upstream emits replies without diagnostic chunking',
        'src/ckpmsg.c',
        '\t\tLOGMSGSIZ(65536, LOG_NOTICE, "%s Received response: %s", stamp, buf2);',
        '\t\t/* Preserve socket reply payloads for machine consumers. */\n'
        '\t\tlogmsg(LOG_NOTICE, "%s Received response: %s", stamp, buf2);',
        1,
    ),
]


def main() -> int:
    for why, path, find, replace, expected in PATCHES:
        with open(path) as f:
            src = f.read()

        found = src.count(find)
        if found != expected:
            print(
                f'ERROR: {path}: expected {expected} occurrence(s) of the anchor '
                f'for "{why}", found {found}. Upstream moved — reanchor this patch.',
                file=sys.stderr,
            )
            return 1

        with open(path, 'w') as f:
            f.write(src.replace(find, replace))

        print(f'patched {path} ({found}x): {why}')

    return 0


if __name__ == '__main__':
    sys.exit(main())

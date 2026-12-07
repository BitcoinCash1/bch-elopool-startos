#!/usr/bin/env python3
"""Patch CashStratum for this package. Run from the CashStratum source root.

Two groups of patches:

- Single-line logging. The dashboard and the health checks read the pool's log
  line by line, so a message must not be able to start a forged stamped line.
- A second pool fee recipient. CashStratum pays its whole `poolfee` to one
  `pooladdress`; the package adds `pooladdress2`, which receives `poolfee2_bp`
  basis points of that fee. The miner's output and the total fee are unchanged.
  The arithmetic lives in feesplit.h, which test_feesplit.c covers; the build
  runs that test before compiling the pool.

Every replacement asserts its expected hit count, so an upstream bump that moves
one of these lines fails the image build instead of shipping a pool that pays
the wrong outputs.
"""

import shutil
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

    (
        'second fee recipient: configuration fields',
        'src/ckpool.h',
        '\tbool poolfee_strict; // An invalid pooladdress with poolfee set is fatal at startup\n',
        '\tbool poolfee_strict; // An invalid pooladdress with poolfee set is fatal at startup\n'
        '\tchar *pooladdress2; // Package patch: second fee recipient\n'
        '\tint poolfee2_bp; // Package patch: basis points of the fee paid to pooladdress2\n'
        '\tbool pool2script; // Package patch: pooladdress2 is a script address\n'
        '\tbool pool2valid; // Package patch: pooladdress2 is valid\n',
        1,
    ),
    (
        'second fee recipient: read pooladdress2 and poolfee2_bp from the conf',
        'src/ckpool.c',
        '\tyyjson_obj_get_bool(&ckpool.poolfee_strict, json_conf, "poolfee_strict");\n',
        '\tyyjson_obj_get_bool(&ckpool.poolfee_strict, json_conf, "poolfee_strict");\n'
        '\tyyjson_obj_get_string(&ckpool.pooladdress2, json_conf, "pooladdress2");\n'
        '\tyyjson_obj_get_int(&ckpool.poolfee2_bp, json_conf, "poolfee2_bp");\n'
        '\tif (ckpool.poolfee2_bp < 0 || ckpool.poolfee2_bp > 10000) {\n'
        '\t\tLOGWARNING("poolfee2_bp %d out of range, clamping to 0..10000", ckpool.poolfee2_bp);\n'
        '\t\tckpool.poolfee2_bp = ckpool.poolfee2_bp < 0 ? 0 : 10000;\n'
        '\t}\n',
        1,
    ),
    (
        'second fee recipient: include the split arithmetic',
        'src/stratifier.c',
        '#include "stratifier.h"\n',
        '#include "stratifier.h"\n#include "feesplit.h"\n',
        1,
    ),
    (
        'second fee recipient: its payout script',
        'src/stratifier.c',
        '\tchar pooltxnbin[48];\n\tint pooltxnlen;\n',
        '\tchar pooltxnbin[48];\n\tint pooltxnlen;\n'
        '\tchar pool2txnbin[48];\n\tint pool2txnlen;\n',
        1,
    ),
    (
        'second fee recipient: per-workbase shares',
        'src/stratifier.c',
        '\tbool poolfee_dust = false;\n',
        '\tbool poolfee_dust = false;\n\tuint64_t fee1_64 = 0, fee2_64 = 0;\n',
        1,
    ),
    (
        'second fee recipient: split the fee and count its outputs',
        'src/stratifier.c',
        '\t\t\tg64 -= d64; // To guarantee integers add up to the original coinbasevalue\n'
        '\t\t\twb->coinb2bin[wb->coinb2len++] = 2 + wb->insert_witness;\n',
        '\t\t\tg64 -= d64; // To guarantee integers add up to the original coinbasevalue\n'
        '\t\t\tfeesplit(d64, ckpool.pool2valid ? ckpool.poolfee2_bp : 0, &fee1_64, &fee2_64);\n'
        '\t\t\twb->coinb2bin[wb->coinb2len++] = 1 + (fee1_64 > 0) + (fee2_64 > 0) + wb->insert_witness;\n',
        1,
    ),
    (
        'second fee recipient: write one fee output per non-zero share',
        'src/stratifier.c',
        '\t\tu64 = htole64(d64);\n'
        '\t\tmemcpy(wb->coinb3bin, &u64, sizeof(uint64_t));\n'
        '\t\twb->coinb3len += sizeof(uint64_t); //8\n'
        '\n'
        '\t\twb->coinb3bin[wb->coinb3len++] = sdata->pooltxnlen;\n'
        '\t\tmemcpy(wb->coinb3bin + wb->coinb3len, sdata->pooltxnbin, sdata->pooltxnlen);\n'
        '\t\twb->coinb3len += sdata->pooltxnlen;\n',
        '\t\tif (fee1_64) {\n'
        '\t\t\tu64 = htole64(fee1_64);\n'
        '\t\t\tmemcpy(wb->coinb3bin + wb->coinb3len, &u64, sizeof(uint64_t));\n'
        '\t\t\twb->coinb3len += sizeof(uint64_t); //8\n'
        '\t\t\twb->coinb3bin[wb->coinb3len++] = sdata->pooltxnlen;\n'
        '\t\t\tmemcpy(wb->coinb3bin + wb->coinb3len, sdata->pooltxnbin, sdata->pooltxnlen);\n'
        '\t\t\twb->coinb3len += sdata->pooltxnlen;\n'
        '\t\t}\n'
        '\t\tif (fee2_64) {\n'
        '\t\t\tu64 = htole64(fee2_64);\n'
        '\t\t\tmemcpy(wb->coinb3bin + wb->coinb3len, &u64, sizeof(uint64_t));\n'
        '\t\t\twb->coinb3len += sizeof(uint64_t); //8\n'
        '\t\t\twb->coinb3bin[wb->coinb3len++] = sdata->pool2txnlen;\n'
        '\t\t\tmemcpy(wb->coinb3bin + wb->coinb3len, sdata->pool2txnbin, sdata->pool2txnlen);\n'
        '\t\t\twb->coinb3len += sdata->pool2txnlen;\n'
        '\t\t}\n',
        1,
    ),
    (
        'second fee recipient: validate pooladdress2 at startup like pooladdress',
        'src/stratifier.c',
        '\t\t\tLOGEMERG("Fatal: poolfee %.1f is set but pooladdress is missing, refusing to start "\n'
        '\t\t\t\t "(set \\"poolfee_strict\\": false to run without the fee instead)",\n'
        '\t\t\t\t ckpool.poolfee);\n'
        '\t\t\tgoto out;\n'
        '\t\t}\n',
        '\t\t\tLOGEMERG("Fatal: poolfee %.1f is set but pooladdress is missing, refusing to start "\n'
        '\t\t\t\t "(set \\"poolfee_strict\\": false to run without the fee instead)",\n'
        '\t\t\t\t ckpool.poolfee);\n'
        '\t\t\tgoto out;\n'
        '\t\t}\n'
        '\n'
        '\t\t/* Package patch: the second fee recipient, validated the same way. */\n'
        '\t\tif (ckpool.poolvalid && ckpool.pooladdress2 && ckpool.poolfee2_bp > 0) {\n'
        '\t\t\tif (generator_checkaddr(ckpool.pooladdress2, &ckpool.pool2script, &poolsegwit_unused)) {\n'
        '\t\t\t\tsdata->pool2txnlen = address_to_txn(sdata->pool2txnbin, ckpool.pooladdress2,\n'
        '\t\t\t\t\t\t\t\t    ckpool.pool2script, poolsegwit_unused);\n'
        '\t\t\t\tif (unlikely(sdata->pool2txnlen < 1)) {\n'
        '\t\t\t\t\tLOGEMERG("Fatal: pooladdress2 produced an empty payout script");\n'
        '\t\t\t\t\tgoto out;\n'
        '\t\t\t\t}\n'
        '\t\t\t\tckpool.pool2valid = true;\n'
        '\t\t\t\tLOGNOTICE("Second pool fee address valid %s (%d of 10000 of the fee)",\n'
        '\t\t\t\t\t  ckpool.pooladdress2, ckpool.poolfee2_bp);\n'
        '\t\t\t} else if (ckpool.poolfee_strict) {\n'
        '\t\t\t\tLOGEMERG("Fatal: second pool fee address %s is invalid, refusing to start",\n'
        '\t\t\t\t\t ckpool.pooladdress2);\n'
        '\t\t\t\tgoto out;\n'
        '\t\t\t} else {\n'
        '\t\t\t\tLOGWARNING("Second pool fee address %s is invalid, paying the whole fee to %s",\n'
        '\t\t\t\t\t   ckpool.pooladdress2, ckpool.pooladdress);\n'
        '\t\t\t}\n'
        '\t\t}\n',
        1,
    ),
]

PATCH_DIR = sys.argv[1] if len(sys.argv) > 1 else '/build/patches'


def main() -> int:
    shutil.copy(f'{PATCH_DIR}/feesplit.h', 'src/feesplit.h')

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

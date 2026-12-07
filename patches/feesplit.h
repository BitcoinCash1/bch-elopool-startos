/*
 * Split a pool fee between two recipients.
 *
 * Added by the bch-elopool StartOS package; not part of upstream CashStratum.
 * CashStratum pays its whole `poolfee` to one `pooladdress`. The package adds
 * a second recipient, `pooladdress2`, which receives `poolfee2_bp` basis
 * points of that fee. The miner's own output and the total fee are unchanged:
 * the split only divides the fee output in two.
 */
#ifndef FEESPLIT_H
#define FEESPLIT_H

#include <stdint.h>

/* Same threshold generate_coinbase() applies to the single fee output. */
#define FEESPLIT_DUST 546

/*
 * total:     the whole fee in satoshis; generate_coinbase() only calls this
 *            once it has found the fee to be at least FEESPLIT_DUST.
 * share2_bp: basis points (0..10000) of the fee paid to the second recipient.
 *
 * On return *fee1 + *fee2 == total, and each is either 0 or at least
 * FEESPLIT_DUST: when either share would be dust, the whole fee goes to the
 * larger share rather than emitting a non-standard output or dropping it.
 */
static inline void feesplit(uint64_t total, int share2_bp, uint64_t *fee1,
			    uint64_t *fee2)
{
	uint64_t f2;

	if (share2_bp <= 0) {
		*fee1 = total;
		*fee2 = 0;
		return;
	}
	if (share2_bp >= 10000) {
		*fee1 = 0;
		*fee2 = total;
		return;
	}
	/* floor(total * share2_bp / 10000) without overflowing 64 bits. */
	f2 = total / 10000 * (uint64_t)share2_bp +
	     total % 10000 * (uint64_t)share2_bp / 10000;
	/* A fee too small to split goes whole to the larger share. */
	if (f2 < FEESPLIT_DUST || total - f2 < FEESPLIT_DUST)
		f2 = f2 >= total - f2 ? total : 0;
	*fee1 = total - f2;
	*fee2 = f2;
}

#endif /* FEESPLIT_H */

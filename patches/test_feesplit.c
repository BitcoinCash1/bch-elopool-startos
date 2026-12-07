/*
 * Tests for feesplit.h. Built and run in the image build, so a failure here
 * fails the build. Each threshold is tested on both sides, one satoshi apart.
 */
#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>

#include "feesplit.h"

static int failures;

static void expect(const char *name, uint64_t total, int bp, uint64_t want1,
		   uint64_t want2)
{
	uint64_t f1 = 0xdead, f2 = 0xbeef;

	feesplit(total, bp, &f1, &f2);
	if (f1 != want1 || f2 != want2 || f1 + f2 != total ||
	    (f1 && f1 < FEESPLIT_DUST) || (f2 && f2 < FEESPLIT_DUST)) {
		fprintf(stderr,
			"FAIL %s: total=%" PRIu64 " bp=%d got %" PRIu64 "/%" PRIu64
			" want %" PRIu64 "/%" PRIu64 "\n",
			name, total, bp, f1, f2, want1, want2);
		failures++;
	}
}

int main(void)
{
	uint64_t t;
	int bp;

	/* 2% of a 3.125 BCH block, split 80/20. */
	expect("mainnet 2% of 3.125 BCH", 6250000, 2000, 5000000, 1250000);
	/* 2% of a 6.25 BCH block. */
	expect("2% of 6.25 BCH", 12500000, 2000, 10000000, 2500000);
	/* A remainder is floored for the second recipient. */
	expect("floor goes to first", 10001, 2000, 8001, 2000);

	/* No second recipient. */
	expect("bp 0", 6250000, 0, 6250000, 0);
	expect("bp negative", 6250000, -1, 6250000, 0);
	/* Everything to the second recipient. */
	expect("bp 10000", 6250000, 10000, 0, 6250000);
	expect("bp above 10000", 6250000, 10001, 0, 6250000);

	/* Second share exactly at dust: kept. 2730 * 20% = 546. */
	expect("share2 == dust", 2730, 2000, 2184, 546);
	/* One satoshi less: 2729 * 20% = 545.8 -> 545 < dust, folded into fee1. */
	expect("share2 == dust - 1", 2729, 2000, 2729, 0);
	/* First share exactly at dust: 2726 - floor(2726 * 80%) = 2726 - 2180 = 546. */
	expect("share1 == dust", 2726, 8000, 546, 2180);
	/* One satoshi less: 2725 - 2180 = 545 < dust, folded into fee2. */
	expect("share1 == dust - 1", 2725, 8000, 0, 2725);

	/* Smallest fee generate_coinbase() passes in, both ways. */
	expect("total == dust, bp 2000", 546, 2000, 546, 0);
	expect("total == dust, bp 8000", 546, 8000, 0, 546);

	/* Large values do not overflow: 21M BCH in satoshis. */
	expect("max supply", 2100000000000000ULL, 2000, 1680000000000000ULL,
	       420000000000000ULL);

	/* Invariants over a sweep. */
	for (t = FEESPLIT_DUST; t < 20000; t += 7)
		for (bp = -5; bp <= 10005; bp += 97) {
			uint64_t f1, f2;

			feesplit(t, bp, &f1, &f2);
			if (f1 + f2 != t || (f1 && f1 < FEESPLIT_DUST) ||
			    (f2 && f2 < FEESPLIT_DUST)) {
				fprintf(stderr,
					"FAIL sweep: total=%" PRIu64 " bp=%d got %" PRIu64
					"/%" PRIu64 "\n",
					t, bp, f1, f2);
				failures++;
			}
		}

	if (failures) {
		fprintf(stderr, "feesplit: %d failure(s)\n", failures);
		return EXIT_FAILURE;
	}
	printf("feesplit: all tests passed\n");
	return EXIT_SUCCESS;
}

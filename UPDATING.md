# Updating the upstream version

This package builds [CashStratum](https://github.com/cashstratum/cashstratum) from source in its own `Dockerfile`.

## Determining the upstream version

The fork cuts git tags but not always GitHub releases, and its `configure.ac` still carries Con Kolivas' `0.9.9`, so the tags are the version:

```sh
git ls-remote --tags https://github.com/cashstratum/cashstratum.git 'refs/tags/v*'
```

The current pin is the `CASHSTRATUM_REF` build argument in `Dockerfile`.

## Applying the bump

1. Set `CASHSTRATUM_REF` in `Dockerfile` to the new tag, `CASHSTRATUM_COMMIT` to the commit it points to, and `CASHSTRATUM_SIGNING_KEY` to the key that signed it. The build fails unless the tag resolves to that commit and verifies against that key. The fork signs each tag with an SSH key from its author's GitHub account, and not always the same one:

   ```sh
   git ls-remote https://github.com/cashstratum/cashstratum.git 'refs/tags/<tag>^{}'   # the commit
   gh api users/skaisser/ssh_signing_keys --jq '.[].key'                       # candidate keys
   gh api repos/cashstratum/cashstratum/git/tags/<sha of refs/tags/<tag>> --jq .verification.reason   # must be "valid"
   ```

   Find the key that signed it by trying each candidate as the only `allowed_signers` entry for `git verify-tag` in a clone of the tag; exactly one passes.

2. Build the image (`make x86`). The build verifies the tag signature against the pinned key and runs CashStratum's upstream tests (`make -C test check`). The mining health checks match CashStratum's `Invalid bchaddress: <address> !` and `CRITICAL: No bitcoinds active!` log lines; update those patterns if upstream changes the wording.

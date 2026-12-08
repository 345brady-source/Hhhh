#!/usr/bin/env bash
# SLOPLINT19 (plan 19-01). RED: the self-test is written before the comparison.
set -u
if [ "${1:-}" = "--self-test" ]; then
  echo "FAIL the comparison is not built yet"
  echo "SLOPLINT19 SELF-TEST: FAIL"
  exit 1
fi
echo "SLOPLINT19: FAIL (files: 0) - not built"
exit 1

#!/bin/bash
# one detached collection run (<= 110 min in all): optional candidate passes, then collection.
cd "$(dirname "$0")/.." 
[ -f search.done ] || { python3 -I scripts/collect.py search && touch search.done; }
[ -f old.done ] || { python3 -I scripts/collect.py old && touch old.done; }
[ -f search2.done ] || { python3 -I scripts/collect.py search2 && touch search2.done; }
[ -f search3.done ] || { python3 -I scripts/collect.py search3 && touch search3.done; }
[ -f search4.done ] || { python3 -I scripts/collect.py search4 && touch search4.done; }
python3 -I scripts/collect.py run --minutes ${1:-95}

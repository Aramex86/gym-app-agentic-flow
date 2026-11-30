#!/bin/sh
exec node "$(dirname "$0")/factory/scripts/flow.mjs" "$@"

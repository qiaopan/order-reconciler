#!/bin/bash
# Build the report and show it at http://localhost:5080. Add --once to only write the file.
cd "$(dirname "$0")"
exec node src/main.ts "$@"

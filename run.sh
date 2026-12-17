#!/bin/bash
# Build the report and show it at http://localhost:5080. Add --once to only write the file.
cd "$(dirname "$0")"
export DOTNET_NOLOGO=1 DOTNET_CLI_TELEMETRY_OPTOUT=1
ROOT="$PWD"
exec dotnet run --project src -- --root "$ROOT" "$@"

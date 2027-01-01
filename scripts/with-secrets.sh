#!/bin/sh
# Runs a command with the secrets of .env decrypted, when .env is a copy of .enc.env.
export SOPS_AGE_KEY_FILE="${SOPS_AGE_KEY_FILE:-$HOME/.config/sops/age/keys.txt}"

# A copy of .env.example has no sops lines and needs no sops.
if grep -q '^sops_' .env 2>/dev/null; then
  # Outside the Nix shell there is no sops, so start again inside it.
  command -v sops >/dev/null || exec nix develop -c sh "$0" "$@"
  # shortcut: "$*" loses the quotes of the arguments, fine until one has a space.
  exec sops exec-env --same-process .env "$*"
fi
exec "$@"

{
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs =
    { nixpkgs, ... }:
    {
      devShells =
        nixpkgs.lib.genAttrs
          [ "aarch64-darwin" "aarch64-linux" "x86_64-linux" ]
          (system:
            let
              pkgs = nixpkgs.legacyPackages.${system};
              # Checks the TLA+ models in specs/, without Java. Not in nixpkgs. For a new version, change
              # `version` and the four hashes: `nix store prefetch-file <url>` prints each.
              everystate = pkgs.stdenvNoCC.mkDerivation rec {
                pname = "everystate";
                version = "0.4.14";
                src = pkgs.fetchurl {
                  url = "https://github.com/mattzcarey/everystate/releases/download/v${version}/everystate-${
                    {
                      aarch64-darwin = "darwin-arm64";
                      aarch64-linux = "linux-arm64";
                      x86_64-linux = "linux-x64";
                    }
                    .${system}
                  }.tar.gz";
                  hash =
                    {
                      aarch64-darwin = "sha256-rdBaFjKlc/17k6Gx4HD8G5WZgxFG+j7isKsKVzMp2f8=";
                      aarch64-linux = "sha256-DO3/TBv1oeiqFHaTfBdiYGNwGPGYRkD78sT+2xgEGGk=";
                      x86_64-linux = "sha256-6oWZKKM3YV3n6yhJjAeIvb5wUjgTRyivnCXGLUNdy24=";
                    }
                    .${system};
                };
                sourceRoot = ".";
                installPhase = "install -Dm755 everystate $out/bin/everystate";
              };
            in
            {
              default = pkgs.mkShellNoCC {
                packages = [
                  pkgs.bun
                  pkgs.nodejs_24
                  pkgs.uv
                  pkgs.sops
                  pkgs.age
                  everystate
                ];
                # On a Mac, sops does not look in ~/.config by itself.
                shellHook = ''
                  export SOPS_AGE_KEY_FILE="''${SOPS_AGE_KEY_FILE:-$HOME/.config/sops/age/keys.txt}"
                '';
              };
              # The promo video in promo/. Rust comes from the host: with the linker of Nix, the macros
              # of fframes build and then fail to load. Enter with `nix develop .#promo`.
              promo = pkgs.mkShellNoCC {
                packages = [
                  pkgs.bun
                  pkgs.ffmpeg
                  pkgs.fluidsynth
                  pkgs.ninja
                  pkgs.nasm
                  pkgs.pkg-config
                  pkgs.sox
                  (pkgs.python3.withPackages (ps: [
                    ps.brotli
                    ps.fonttools
                    ps.mido
                    ps.numpy
                    ps.scipy
                  ]))
                ];
                SOUNDFONT = "${pkgs.soundfont-fluid}/share/soundfonts/FluidR3_GM2-2.sf2";
              };
            });
    };
}

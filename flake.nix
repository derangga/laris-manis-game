{
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs =
    { nixpkgs, ... }:
    {
      devShells =
        nixpkgs.lib.genAttrs
          [ "aarch64-darwin" "x86_64-darwin" "aarch64-linux" "x86_64-linux" ]
          (system:
            let
              pkgs = nixpkgs.legacyPackages.${system};
            in
            {
              default = pkgs.mkShellNoCC {
                packages = [
                  pkgs.bun
                  pkgs.nodejs_24
                  pkgs.uv
                ];
              };
            });
    };
}

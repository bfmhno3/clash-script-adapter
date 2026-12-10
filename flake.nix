{
  description = "Clash Script Adapter development environment";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { nixpkgs, ... }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" ];
      forEachSystem = nixpkgs.lib.genAttrs systems;
    in {
      devShells = forEachSystem (system:
        let pkgs = import nixpkgs { inherit system; };
        in {
          default = pkgs.mkShell {
            packages = [ pkgs.nodejs_24 pkgs.boa pkgs.quickjs-ng pkgs.git-cliff ];
            shellHook = ''
              echo "Node.js: $(node --version)"
              echo "npm: $(npm --version)"
              echo "Run: npm ci, npm test, npm run build, npm run check"
            '';
          };
        });
    };
}

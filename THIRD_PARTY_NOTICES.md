# Third-party notices and references

CodeBaton is licensed under Apache-2.0. See [LICENSE](LICENSE).

## Design references

- [codex-astra-luna-orchestrator](https://github.com/donvito/codex-astra-luna-orchestrator) (Apache-2.0) informed the role-matrix design and usage-accounting parity checks. Its token usage script was used as an external comparison tool; that script is not shipped in this package.
- [Pilot Shell](https://pilot-shell.com/) informed installation and evidence-reporting behavior. No Pilot implementation or prompts are included.

CodeBaton's implementation and prompts were written for this project. These reference credits do not imply endorsement, affiliation, or verified compatibility with every upstream version.

## Runtime dependencies

The package declares `smol-toml` under the BSD-3-Clause license and `yaml` under the ISC license. npm installs these dependencies separately with their own license files. Development dependencies retain their own licenses. Consult the installed packages and `package-lock.json` for the exact dependency versions and license terms.

Codex and Claude Code are separate products. Their names identify supported configuration formats; their software, model access, subscriptions, and terms are not provided by CodeBaton.

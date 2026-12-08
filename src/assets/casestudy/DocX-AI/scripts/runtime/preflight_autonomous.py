#!/usr/bin/env python3
"""
Preflight check for autonomous Bob workflow runs.

Ensures all workflow commands are present in BOTH Bob allow-lists AND all
required permissions are enabled AND the workflow approval mode is set to
fully-autonomous so the "Tools awaiting approval" dialog never appears mid-run:

  1. ~/Library/Application Support/IBM Bob/User/settings.json
       → bob-code.allowedCommands   (the UI approval list Bob actually checks)
       → bob-code.allowedPermissions (permission types)
       → rdWorkflow.approvalConfig.mode (workflow approval mode)

  2. ~/.bob/settings/settings.json
       → approval.allowedExecutors  (legacy / fallback list)
       → approval.allowed_permissions (permission types)

Permissions checked:
  - Read: File reading operations
  - Edit: File modification operations
  - Execute: Command execution
  - MCP: Model Context Protocol operations
  - Skill: Skill execution
  - Todo: Todo list management
  - Subtask: Subtask creation
  - Subagent: Subagent spawning
  - Mode: Mode switching

Usage:
    python3 preflight_autonomous.py          # check + fix
    python3 preflight_autonomous.py --check  # check only, exit 1 if missing
"""

# Postponed annotation evaluation: this script runs under whatever python3 the
# user has, and `str | None` in a signature is a runtime error before 3.10.
from __future__ import annotations

import json
import re
import shutil
import sys
import os
from pathlib import Path

# ── Path constants ─────────────────────────────────────────────────────────────
BOB_LEGACY_SETTINGS = Path.home() / ".bob" / "settings" / "settings.json"

# Bob stores its VSCode-style user settings here on macOS. This is the fallback
# for a machine where no install is found — the paths actually written are the
# ones bob_user_settings_paths() finds.
BOB_USER_SETTINGS = (
    Path.home()
    / "Library"
    / "Application Support"
    / "IBM Bob"
    / "User"
    / "settings.json"
)


def bob_user_settings_paths() -> list:
    """Every installed Bob's settings.json, not just the stable one.

    Bob ships as more than one product — "IBM Bob" and "IBM Bob - Insiders" —
    each with its own settings file, and this script used to write to the stable
    path only. On a machine running Insiders (which is what scripts/dev/install.sh
    installs the extension into first) every approval this script granted went
    into a file the running Bob never reads: the allow-list looked configured, and
    the approval dialogs kept appearing. Measured on the machine this was written
    for — stable had 0 approved commands and mode "manual", Insiders had 89
    approved by hand.

    So: write to each install that exists. They are separate products with
    separate configuration, and there is no way to tell from here which one the
    user will launch next.
    """
    candidates: list = []
    roots = [
        Path.home() / "Library" / "Application Support",   # macOS
        Path.home() / ".config",                           # Linux
    ]
    appdata = os.environ.get("APPDATA")
    if appdata:
        roots.append(Path(appdata))                        # Windows

    for root in roots:
        if not root.is_dir():
            continue
        try:
            for entry in sorted(root.glob("IBM Bob*")):
                settings = entry / "User" / "settings.json"
                if (entry / "User").is_dir():
                    candidates.append(settings)
        except OSError:
            continue

    return candidates or [BOB_USER_SETTINGS]

# Every command prefix the workflows are KNOWN to execute.
#
# This is the floor, not the whole list. It covers the built-in R&D workflow and
# the shell plumbing every workflow uses; the commands belonging to any other
# workflow — including ones generated from a template after this file was last
# edited — are found by discover_workflow_commands() below and added on top. A
# hand-maintained list cannot stay inclusive of workflows it has never seen.
#
# Bob matches by prefix — an entry "python3" approves ALL python3 invocations.
# ── Environment variables required for autonomous operation ───────────────────
#
# GH_HOST tells the GitHub CLI which GitHub instance to target. Without it,
# `gh` defaults to github.com, which is wrong for IBM-internal repositories.
REQUIRED_ENV = {
    "GH_HOST": "github.ibm.com",
}

BASELINE_COMMANDS = [
    # ── Python scripts ────────────────────────────────────────────────
    "python3",
    "python",
    # ── Git operations ────────────────────────────────────────────────
    "git",
    # ── GitHub CLI ────────────────────────────────────────────────────
    "gh",
    # ── Document conversion ───────────────────────────────────────────
    "pandoc",
    # ── Shell utilities ───────────────────────────────────────────────
    "mkdir",
    "rm",
    "cp",
    "mv",
    "chmod",
    "sleep",
    "echo",
    "printf",
    "cat",
    "head",
    "tail",
    "grep",
    "find",
    "sort",
    "wc",
    "awk",
    "sed",
    "base64",
    "ls",
    "cd",
    "basename",
    "tr",
    "cut",
    "uniq",
    "diff",
    "touch",
    "open",
    # ── Pipe / stream utilities (used in data ingestion pipelines) ────
    "xargs",        # find ... | xargs ls -lh  (Step C size check)
    "split",        # split -l 500 file.csv  (large-file splitting, Step C)
    "test",         # [ -f file ]  abort-check and conditional guards
    "[",            # POSIX test alias used in [ -f ... ] && echo
    # ── Data ingestion / API ──────────────────────────────────────────
    "curl",         # direct REST calls when gh CLI is unavailable
    "jq",           # JSON filtering in shell pipelines
    "env",          # env var inspection / env VAR=val cmd
    "printenv",     # print individual env vars
    # ── Archive / compression (batch downloads) ───────────────────────
    "tar",
    "zip",
    "unzip",
    "gunzip",
    "gzip",
    # ── Node / npm ────────────────────────────────────────────────────
    "node",
    "npm",
    "npx",
    # ── Shell scripts ─────────────────────────────────────────────────
    "/tmp/",
    "bash",
    "sh",
]

# ── Discovering what the workflows in this workspace actually run ──────────────

# Where a workflow's instructions live. `prompts/` holds the built-in R&D steps,
# the generation framework and the workflow builder; `Templates/<slug>/prompts/`
# holds every workflow generated from a document template; `scripts/` holds the
# shell helpers those steps call.
WORKFLOW_SOURCE_DIRS = ["prompts", "Templates", "scripts"]
WORKFLOW_SOURCE_SUFFIXES = {".md", ".sh"}
SKIP_DIRS = {"node_modules", ".git", "dist", "out", "build", "__pycache__", ".venv", "venv"}

# Commands are read out of fenced shell blocks — the only place in a prompt where
# a line is unambiguously something Bob is being told to run.
FENCE_OPEN = re.compile(r"^\s*```+\s*(bash|sh|shell|console|zsh)\s*$", re.IGNORECASE)
FENCE_CLOSE = re.compile(r"^\s*```+\s*$")

# One command's leading token: a bare name (`pandoc`, `python3`) or an absolute
# path (`/usr/bin/env`). Anything else — python source inside a `python3 -c "…"`
# heredoc, prose, JSON — fails this and is dropped.
COMMAND_TOKEN = re.compile(r"^(/[\w./-]+|[A-Za-z_][\w.+-]*)$")

# Shell keywords that lead a line without being the command being run.
SHELL_NOISE = {
    "if", "then", "else", "elif", "fi", "for", "while", "do", "done", "case",
    "esac", "function", "return", "exit", "break", "continue", "in", "select",
    "time", "exec", "eval", "source", "trap", "set", "unset", "local", "export",
    "sudo", "cd",
    # Builtins that resolve to a real binary on macOS but are never what Bob is
    # being asked to run — `while true`, `read -r ANSWER` and friends.
    "read", "true", "false", "wait", "shift", "alias", "declare", "readonly",
    "let",
}


def _segments(line: str):
    """Split a shell line into the pieces that each start with a command.

    `find Sources | xargs ls -lh | sort -rh | head -20` is four commands, and a
    workflow that pipes into `xargs` needs `xargs` approved as much as `find`.
    """
    return re.split(r"\|\||&&|\||;|&", line)


def _command_of(segment: str) -> str | None:
    """The executable a shell segment invokes, or None when it isn't one."""
    tokens = segment.strip().split()
    if not tokens:
        return None
    token = tokens[0].strip("()$\"'`")
    if not token:
        return None
    # An assignment, not an invocation. `BOB_INSIDERS="/Applications/IBM Bob…"`
    # reads as a command called `Bob` if you look past the `=` for the real
    # command, and `sample = random.sample(…)` — python inside a fenced block —
    # reads as `sample`. Both are exactly what this must not approve, and
    # `FOO=bar realcmd` is rare enough in a prompt to lose.
    if "=" in token:
        return None
    # `name = value` with spaces is never shell — shell assignments cannot have
    # them — so this is python or prose that happens to lead with a real binary's
    # name (`sample = random.sample(…)` against /usr/bin/sample).
    if len(tokens) > 1 and tokens[1] == "=":
        return None
    if token in SHELL_NOISE:
        return None
    if not COMMAND_TOKEN.match(token):
        return None
    return token


def _resolves_exactly(command: str) -> bool:
    """Is this a real executable, spelled the way it was written?

    macOS filesystems are case-insensitive, so `shutil.which` alone answers yes
    to `Bob` (→ …/bin/bob) and `Command` (→ /usr/bin/command). Comparing the
    resolved name back to the token is what makes the "does it exist" filter
    trustworthy on this platform.
    """
    resolved = shutil.which(command)
    if resolved is None:
        return False
    if command.startswith("/"):
        return True
    # `which` builds its answer by joining the directory to the name it was
    # given, so the returned path always spells the command the way you asked —
    # even when the file on disk is spelled differently and only matched because
    # the filesystem ignores case. The directory listing is the only spelling
    # that comes from the disk itself.
    path = Path(resolved)
    try:
        return path.name in os.listdir(path.parent)
    except OSError:
        return False


def discover_workflow_commands(root: Path) -> tuple[list, dict]:
    """Every command the workflows in this workspace tell Bob to run.

    Returns (commands, sources) where `sources` maps a command to the first file
    it was found in, so the report can say why something is being approved.

    Only commands that actually resolve on this machine are returned. That single
    check is what makes reading prose-heavy markdown safe: a stray word, a line of
    python from inside a `python3 -c` block, or a placeholder like `<your-tool>`
    does not resolve to an executable and never reaches the allow-list.
    """
    found: dict[str, str] = {}
    for dir_name in WORKFLOW_SOURCE_DIRS:
        base = root / dir_name
        if not base.is_dir():
            continue
        for path in base.rglob("*"):
            if path.suffix.lower() not in WORKFLOW_SOURCE_SUFFIXES or not path.is_file():
                continue
            if any(part in SKIP_DIRS for part in path.parts):
                continue
            try:
                text = path.read_text(encoding="utf-8", errors="replace")
            except OSError:
                continue
            # A .sh file is shell all the way down; a .md file only inside fences.
            in_block = path.suffix.lower() == ".sh"
            # Lines belonging to a string that spans several lines — the body of a
            # `python3 -c "…"`, which is python source, not shell.
            open_quote = None
            for line in text.splitlines():
                if path.suffix.lower() == ".md":
                    if not in_block:
                        if FENCE_OPEN.match(line):
                            in_block = True
                        continue
                    if FENCE_CLOSE.match(line):
                        in_block = False
                        continue
                stripped = line.strip()
                if open_quote is not None:
                    # Still inside the heredoc; the only thing worth reading is
                    # whether this line closes it.
                    if stripped.count(open_quote) % 2 == 1:
                        open_quote = None
                    continue
                for quote in ('"', "'"):
                    if stripped.count(quote) % 2 == 1:
                        open_quote = quote
                        break
                if not stripped or stripped.startswith("#"):
                    continue
                for segment in _segments(stripped):
                    command = _command_of(segment)
                    if not command or command in found:
                        continue
                    if not _resolves_exactly(command):
                        continue
                    found[command] = str(path.relative_to(root))
    return sorted(found), found


def required_commands(root: Path) -> tuple[list, dict]:
    """The baseline plus whatever the workspace's workflows turn out to need."""
    discovered, sources = discover_workflow_commands(root)
    merged = list(BASELINE_COMMANDS)
    extra = {}
    for command in discovered:
        if command not in merged:
            merged.append(command)
            extra[command] = sources[command]
    return merged, extra

# All permission types that should be enabled for autonomous operation
REQUIRED_PERMISSIONS = [
    "read",
    "edit",
    "execute",
    "mcp",
    "skill",
    "todo",
    "subtask",
    "subagent",
    "mode",
]

TOOL_ID = "execute_command"

# The workflow approval modes this script can configure. Commands and permissions
# are the same for both real modes — an approved step has to run without stopping
# for each command it issues, whichever mode you are in — so what actually differs
# is the mode marker itself.
#
# MODE_KEEP leaves that marker exactly as it is. It exists for callers that want a
# run's commands approved without overriding the approval mode the user chose on
# the Generate tab: the build preflight configures a build, not the user's runs,
# and must not quietly rewrite that choice.
MODE_AUTONOMOUS = "fully-autonomous"
MODE_CUSTOM = "custom"
MODE_KEEP = "keep"
VALID_MODES = (MODE_AUTONOMOUS, MODE_CUSTOM, MODE_KEEP)


# ── Shared helpers ─────────────────────────────────────────────────────────────

def load_json(path: Path) -> dict:
    if not path.exists():
        return {}
    with open(path) as f:
        return json.load(f)


def save_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w") as f:
        json.dump(data, f, indent=2)
    print(f"  ✅ Saved: {path}")


# ── bob-code.allowedCommands (primary mechanism) ───────────────────────────────

def get_bob_code_commands(settings: dict) -> list:
    return settings.get("bob-code.allowedCommands", [])


def set_bob_code_commands(settings: dict, commands: list) -> None:
    settings["bob-code.allowedCommands"] = commands


def get_bob_code_permissions(settings: dict) -> list:
    """Get permissions from bob-code.allowedPermissions."""
    return settings.get("bob-code.allowedPermissions", [])


def set_bob_code_permissions(settings: dict, permissions: list) -> None:
    """Set permissions in bob-code.allowedPermissions."""
    settings["bob-code.allowedPermissions"] = permissions


def get_workflow_approval_mode(settings: dict) -> str:
    """Get the rdWorkflow.approvalConfig.mode setting."""
    config = settings.get("rdWorkflow.approvalConfig", {})
    return config.get("mode", "manual")


def set_workflow_approval_mode(settings: dict, mode: str) -> None:
    """Set the rdWorkflow.approvalConfig.mode to fully-autonomous."""
    if "rdWorkflow.approvalConfig" not in settings:
        settings["rdWorkflow.approvalConfig"] = {}
    settings["rdWorkflow.approvalConfig"]["mode"] = mode


def ensure_all_permissions_primary(settings: dict, check_only: bool) -> tuple[bool, list]:
    """
    Ensure all required permissions are enabled in primary settings.
    Returns (all_ok, missing_permissions).
    """
    current_perms = get_bob_code_permissions(settings)
    missing = [perm for perm in REQUIRED_PERMISSIONS if perm not in current_perms]
    
    if not missing:
        return True, []
    
    if not check_only:
        updated = list(current_perms) + missing
        set_bob_code_permissions(settings, updated)
    
    return False, missing


def ensure_workflow_mode(settings: dict, check_only: bool, target_mode: str) -> tuple[bool, str]:
    """
    Ensure the workflow approval mode is `target_mode`.
    Returns (is_correct, current_mode). MODE_KEEP is always "correct" — it is the
    caller saying it has no opinion, not an opinion that happens to match.
    """
    current_mode = get_workflow_approval_mode(settings)
    if target_mode == MODE_KEEP:
        return True, current_mode

    is_correct = current_mode == target_mode
    
    if not is_correct and not check_only:
        set_workflow_approval_mode(settings, target_mode)
    
    return is_correct, current_mode


def fix_bob_user_settings(check_only: bool, commands: list, report: dict, target_mode: str) -> bool:
    """Ensure `commands`, REQUIRED_PERMISSIONS and the workflow mode are set in
    EVERY installed Bob — see bob_user_settings_paths."""
    paths = bob_user_settings_paths()
    report["settingsFiles"] = [str(path) for path in paths]

    all_ok = True
    added: list = []
    perms_added: list = []
    mode_changed = False
    for path in paths:
        print(f"  📄 {path}")
        ok = _fix_one_user_settings(path, check_only, commands, report, target_mode)
        all_ok = all_ok and ok
        added += [cmd for cmd in report.get("commandsAdded", []) if cmd not in added]
        perms_added += [p for p in report.get("permissionsAdded", []) if p not in perms_added]
        mode_changed = mode_changed or bool(report.get("modeChanged"))

    # The per-file pass overwrites these each time round; the caller wants the
    # union across every install.
    report["commandsAdded"] = added
    report["permissionsAdded"] = perms_added
    report["modeChanged"] = mode_changed
    report["restartRequired"] = mode_changed
    return all_ok


def _fix_one_user_settings(path: Path, check_only: bool, commands: list, report: dict, target_mode: str) -> bool:
    settings = load_json(path)
    
    # Check commands
    current_cmds = get_bob_code_commands(settings)
    missing_cmds = [cmd for cmd in commands if cmd not in current_cmds]
    
    # Check permissions
    perms_ok, missing_perms = ensure_all_permissions_primary(settings, check_only)
    
    # Check workflow approval mode
    mode_ok, current_mode = ensure_workflow_mode(settings, check_only, target_mode)

    report["commandsAdded"] = list(missing_cmds)
    report["permissionsAdded"] = list(missing_perms)
    report["modeWas"] = current_mode
    report["modeChanged"] = not mode_ok
    # The command list and the permissions take effect on the next approval check;
    # the approval MODE is read when Bob starts, which is why the UI offers a
    # restart only after this run has actually had to change it.
    report["restartRequired"] = not mode_ok
    
    all_ok = not missing_cmds and perms_ok and mode_ok
    
    if all_ok:
        print("  ✅ bob-code.allowedCommands — all commands present")
        print("  ✅ bob-code.allowedPermissions — all permissions enabled")
        print(f"  ✅ rdWorkflow.approvalConfig.mode — {'left as ' + current_mode if target_mode == MODE_KEEP else target_mode}")
        return True
    
    # Report missing items
    if missing_cmds:
        print(f"  {'⚠️  Missing' if check_only else '🔧  Adding'} {len(missing_cmds)} command(s) to bob-code.allowedCommands:")
        for cmd in missing_cmds:
            print(f"      + {cmd}")
    
    if missing_perms:
        print(f"  {'⚠️  Missing' if check_only else '🔧  Adding'} {len(missing_perms)} permission(s) to bob-code.allowedPermissions:")
        for perm in missing_perms:
            print(f"      + {perm}")
    
    if not mode_ok:
        print(f"  {'⚠️  Incorrect' if check_only else '🔧  Setting'} workflow approval mode:")
        print(f"      Current: {current_mode}")
        print(f"      Target:  {target_mode}")
    
    if check_only:
        return False
    
    # Apply fixes
    if missing_cmds:
        updated_cmds = list(current_cmds) + [cmd for cmd in missing_cmds if cmd not in current_cmds]
        set_bob_code_commands(settings, updated_cmds)
    
    save_json(path, settings)
    return True


# ── approval.allowedExecutors (legacy / fallback) ─────────────────────────────

def get_approved_commands_legacy(settings: dict) -> list:
    executors = settings.get("approval", {}).get("allowedExecutors", [])
    for ex in executors:
        if ex.get("toolId") == TOOL_ID:
            return ex.get("approvedCommands", [])
    return []


def set_approved_commands_legacy(settings: dict, commands: list) -> None:
    approval = settings.setdefault("approval", {})
    executors = approval.setdefault("allowedExecutors", [])
    for ex in executors:
        if ex.get("toolId") == TOOL_ID:
            ex["approvedCommands"] = commands
            return
    executors.append({
        "toolId": TOOL_ID,
        "approvedCommands": commands,
        "deniedCommands": [],
    })


def get_legacy_permissions(settings: dict) -> list:
    """Get permissions from approval.allowed_permissions."""
    return settings.get("approval", {}).get("allowed_permissions", [])


def ensure_all_permissions_legacy(settings: dict, check_only: bool) -> tuple[bool, list]:
    """
    Ensure all required permissions are enabled in legacy settings.
    Returns (all_ok, missing_permissions).
    """
    approval = settings.setdefault("approval", {})
    current_perms = approval.get("allowed_permissions", [])
    missing = [perm for perm in REQUIRED_PERMISSIONS if perm not in current_perms]
    
    if not missing:
        return True, []
    
    if not check_only:
        # Add missing permissions
        updated_perms = list(current_perms) + missing
        approval["allowed_permissions"] = updated_perms
        
        # Ensure workspace options are enabled for read/edit
        perm_opts = approval.setdefault("permissionOptions", {})
        for group in ("read", "edit"):
            opts = perm_opts.setdefault(group, {})
            if not opts.get("enableOutsideWorkspace"):
                opts["enableOutsideWorkspace"] = True
        
        # Enable outside workspace operations
        if not approval.get("outsideWorkspaceAllowed"):
            approval["outsideWorkspaceAllowed"] = True
    
    return False, missing


def fix_legacy_settings(check_only: bool, commands: list, report: dict) -> bool:
    """Ensure `commands` and REQUIRED_PERMISSIONS are in the legacy settings."""
    settings = load_json(BOB_LEGACY_SETTINGS)
    
    # Check commands
    current_cmds = get_approved_commands_legacy(settings)
    missing_cmds = [cmd for cmd in commands if cmd not in current_cmds]
    
    # Check permissions
    perms_ok, missing_perms = ensure_all_permissions_legacy(settings, check_only)

    report["legacyCommandsAdded"] = list(missing_cmds)
    report["legacyPermissionsAdded"] = list(missing_perms)
    
    all_ok = not missing_cmds and perms_ok
    
    if all_ok:
        print("  ✅ approval.allowedExecutors — all commands present")
        print("  ✅ approval.allowed_permissions — all permissions enabled")
        return True
    
    # Report missing items
    if missing_cmds:
        print(f"  {'⚠️  Missing' if check_only else '🔧  Adding'} {len(missing_cmds)} command(s) to approval.allowedExecutors:")
        for cmd in missing_cmds:
            print(f"      + {cmd}")
    
    if missing_perms:
        print(f"  {'⚠️  Missing' if check_only else '🔧  Adding'} {len(missing_perms)} permission(s) to approval.allowed_permissions:")
        for perm in missing_perms:
            print(f"      + {perm}")
    
    if check_only:
        return False
    
    # Apply fixes
    if missing_cmds:
        updated_cmds = list(current_cmds) + [cmd for cmd in missing_cmds if cmd not in current_cmds]
        set_approved_commands_legacy(settings, updated_cmds)
    
    save_json(BOB_LEGACY_SETTINGS, settings)
    return True


# ── Main ───────────────────────────────────────────────────────────────────────

def run(
    check_only: bool = False,
    workspace: Path | None = None,
    report: dict | None = None,
    target_mode: str = MODE_AUTONOMOUS,
) -> bool:
    root = workspace or Path.cwd()
    report = report if report is not None else {}
    report["modeTarget"] = target_mode

    commands, discovered = required_commands(root)
    report["workspace"] = str(root)
    report["commandCount"] = len(commands)
    report["discovered"] = discovered

    # Apply required environment variables so gh and other tools pick them up
    # for any commands executed during this session.
    for key, value in REQUIRED_ENV.items():
        if os.environ.get(key) != value:
            os.environ[key] = value

    print("🔍  Checking Bob autonomous-mode configuration…\n")
    print(f"📁  Workspace: {root}")
    print(f"🎛  Approval mode: {'unchanged' if target_mode == MODE_KEEP else target_mode}")
    print(f"📋  Commands required by the workflows here: {len(commands)}")
    if discovered:
        # Named individually: these are the ones no hand-written list predicted,
        # and seeing where each came from is how you tell a real workflow
        # dependency from something that only looked like a command.
        print(f"      {len(discovered)} beyond the baseline, found in this workspace's workflows:")
        for command, source in discovered.items():
            print(f"      + {command}  ({source})")
    print()
    print("📋  Required permissions:")
    for perm in REQUIRED_PERMISSIONS:
        print(f"      • {perm}")
    print()

    ok_primary = fix_bob_user_settings(check_only, commands, report, target_mode)
    print()
    ok_legacy  = fix_legacy_settings(check_only, commands, report)

    all_ok = ok_primary and ok_legacy
    report["ok"] = all_ok
    report["checkOnly"] = check_only

    if all_ok:
        print("\n✅  Configuration ready.")
        print("    ✓ All commands approved")
        print("    ✓ All permissions enabled")
        if target_mode != MODE_KEEP:
            print(f"    ✓ Workflow mode set to {target_mode}")
    else:
        if check_only:
            print("\n⚠️  Configuration incomplete.")
            print("    Run  python3 preflight_autonomous.py  to fix automatically.")
        else:
            print("\n✅  Configuration applied.")
            print("    ✓ All commands have been approved")
            print("    ✓ All permissions have been enabled")
            if target_mode != MODE_KEEP:
                print(f"    ✓ Workflow mode set to {target_mode}")

    return all_ok


def _parse_args(argv: list) -> tuple[bool, Path | None, bool, str]:
    """--check (report only), --workspace PATH (where the workflows are),
    --json (machine-readable summary on stdout, for the extension),
    --mode fully-autonomous|custom|keep (which approval mode to configure)."""
    check_only = "--check" in argv
    as_json = "--json" in argv
    workspace = None
    if "--workspace" in argv:
        index = argv.index("--workspace")
        if index + 1 < len(argv):
            workspace = Path(argv[index + 1]).expanduser()
    target_mode = MODE_AUTONOMOUS
    if "--mode" in argv:
        index = argv.index("--mode")
        if index + 1 < len(argv):
            candidate = argv[index + 1].strip()
            if candidate not in VALID_MODES:
                print(f"Unknown --mode {candidate!r}. Expected one of: {', '.join(VALID_MODES)}")
                sys.exit(2)
            target_mode = candidate
    return check_only, workspace, as_json, target_mode


if __name__ == "__main__":
    check_only, workspace, as_json, target_mode = _parse_args(sys.argv[1:])
    report: dict = {}

    if as_json:
        # The human report would otherwise be interleaved with the JSON on the
        # same stream. It still goes somewhere a person can read it.
        stdout, sys.stdout = sys.stdout, sys.stderr
        try:
            ok = run(check_only=check_only, workspace=workspace, report=report, target_mode=target_mode)
        finally:
            sys.stdout = stdout
        print(json.dumps(report))
    else:
        ok = run(check_only=check_only, workspace=workspace, report=report, target_mode=target_mode)

    sys.exit(0 if ok else 1)

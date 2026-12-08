#!/usr/bin/env python3
"""
Reset Bob to manual approval mode.

Clears all auto-approved commands and permissions, and sets workflow mode
to manual so every operation requires explicit user approval.

This is the counterpart to preflight_autonomous.py — use it when switching
from automatic to manual mode to ensure a clean slate.

Usage:
    python3 reset_to_manual.py
"""

import json
import sys
from pathlib import Path

# ── Path constants ─────────────────────────────────────────────────────────────
BOB_LEGACY_SETTINGS = Path.home() / ".bob" / "settings" / "settings.json"

# Bob stores its VSCode-style user settings here on macOS
BOB_USER_SETTINGS = (
    Path.home()
    / "Library"
    / "Application Support"
    / "IBM Bob"
    / "User"
    / "settings.json"
)

TOOL_ID = "execute_command"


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


# ── Primary settings (bob-code.*) ──────────────────────────────────────────────

def reset_bob_user_settings() -> bool:
    """Clear all auto-approved commands, permissions, and set workflow mode to manual."""
    settings = load_json(BOB_USER_SETTINGS)
    
    changed = False
    
    # Clear bob-code.allowedCommands
    if "bob-code.allowedCommands" in settings:
        settings["bob-code.allowedCommands"] = []
        print("  🧹 Cleared bob-code.allowedCommands")
        changed = True
    
    # Clear bob-code.allowedPermissions
    if "bob-code.allowedPermissions" in settings:
        settings["bob-code.allowedPermissions"] = []
        print("  🧹 Cleared bob-code.allowedPermissions")
        changed = True
    
    # Set workflow mode to manual
    if "rdWorkflow.approvalConfig" in settings:
        current_mode = settings.get("rdWorkflow.approvalConfig", {}).get("mode", "manual")
        if current_mode != "manual":
            settings["rdWorkflow.approvalConfig"]["mode"] = "manual"
            print(f"  🔧 Changed workflow mode: {current_mode} → manual")
            changed = True
    else:
        # Create the config with manual mode
        settings["rdWorkflow.approvalConfig"] = {"mode": "manual"}
        print("  🔧 Set workflow mode to manual")
        changed = True
    
    if changed:
        save_json(BOB_USER_SETTINGS, settings)
        return True
    else:
        print("  ✅ Primary settings already in manual mode")
        return False


# ── Legacy settings (approval.*) ───────────────────────────────────────────────

def reset_legacy_settings() -> bool:
    """Clear legacy approval settings."""
    settings = load_json(BOB_LEGACY_SETTINGS)
    
    changed = False
    
    if "approval" in settings:
        approval = settings["approval"]
        
        # Clear allowedExecutors
        if "allowedExecutors" in approval:
            for ex in approval["allowedExecutors"]:
                if ex.get("toolId") == TOOL_ID and ex.get("approvedCommands"):
                    ex["approvedCommands"] = []
                    print("  🧹 Cleared approval.allowedExecutors commands")
                    changed = True
        
        # Clear allowed_permissions
        if "allowed_permissions" in approval:
            approval["allowed_permissions"] = []
            print("  🧹 Cleared approval.allowed_permissions")
            changed = True
        
        # Reset permission options
        if "permissionOptions" in approval:
            del approval["permissionOptions"]
            print("  🧹 Cleared approval.permissionOptions")
            changed = True
        
        # Reset outside workspace flag
        if approval.get("outsideWorkspaceAllowed"):
            approval["outsideWorkspaceAllowed"] = False
            print("  🧹 Disabled outsideWorkspaceAllowed")
            changed = True
    
    if changed:
        save_json(BOB_LEGACY_SETTINGS, settings)
        return True
    else:
        print("  ✅ Legacy settings already cleared")
        return False


# ── Main ───────────────────────────────────────────────────────────────────────

def run() -> bool:
    print("🔄  Resetting Bob to manual approval mode…\n")
    
    changed_primary = reset_bob_user_settings()
    print()
    changed_legacy = reset_legacy_settings()
    
    any_changed = changed_primary or changed_legacy
    
    if any_changed:
        print("\n✅  Manual mode configured.")
        print("    ✓ All auto-approved commands cleared")
        print("    ✓ All auto-approved permissions cleared")
        print("    ✓ Workflow mode set to manual")
    else:
        print("\n✅  Already in manual mode — no changes needed.")
    
    return True


if __name__ == "__main__":
    ok = run()
    sys.exit(0 if ok else 1)

"""Generate Realtime Database rules for TECH_DEV52.

Run from the project root: python3 firebase/build_rules.py
The rules preserve the student application's established nodes and access patterns,
then add admin-role and admin-console capabilities.
"""
import json
from pathlib import Path

ADM = "auth != null && root.child('admins').child(auth.uid).val() === true && root.child('adminRoles').child(auth.uid).child('enabled').val() !== false"

def ROLE(*roles):
    checks = " || ".join(
        f"root.child('adminRoles').child(auth.uid).child('role').val() === '{role}'"
        for role in roles
    )
    # Legacy admins without an adminRoles record remain Super Admins.
    return f"({ADM}) && (!root.child('adminRoles').child(auth.uid).exists() || !root.child('adminRoles').child(auth.uid).child('role').exists() || ({checks}))"



ANY_ADMIN = f"({ADM})"
CONTENT = ROLE("super", "admin", "content")
SUPPORT = ROLE("super", "admin", "support")
ADMIN = ROLE("super", "admin")
SUPER = ROLE("super")
NOT_BLOCKED = "root.child('users').child($uid).child('blocked').val() !== true"
ACTIVE_ENROLLMENT = "root.child('enrollments').child(auth.uid).child($courseId).child('status').val() === 'active'"
STUDENT_LESSON_ACCESS = f"({ACTIVE_ENROLLMENT} && root.child('users').child(auth.uid).child('blocked').val() !== true)"

# A student's own profile may be created/updated, but protected authorization
# fields must remain unchanged. Admin/support actions are authorized separately.
USER_SELF_WRITE = "auth != null && auth.uid === $uid && newData.exists()"
USER_ROLE_FIELDS_UNCHANGED = (
    "newData.child('role').val() === data.child('role').val() && "
    "newData.child('isAdmin').val() === data.child('isAdmin').val() && "
    "newData.child('permissions').val() === data.child('permissions').val()"
)
USER_BLOCKED_UNCHANGED = "newData.child('blocked').val() === data.child('blocked').val()"

rules = {
    ".read": False,
    ".write": False,

    # Existing admin marker remains the source of truth. Legacy admins without
    # an adminRoles record continue to work as Super Admins.
    "admins": {
        ".read": SUPER,
        ".write": SUPER,
        "$uid": {".read": "auth != null && auth.uid === $uid"},
    },
    "adminRoles": {
        ".read": SUPER,
        ".write": SUPER,
        "$uid": {
            ".read": "auth != null && auth.uid === $uid",
            "role": {".validate": "newData.val() === 'super' || newData.val() === 'admin' || newData.val() === 'content' || newData.val() === 'support'"},
            "enabled": {".validate": "newData.isBoolean()"},
        },
    },
    "adminLogs": {
        ".read": ADMIN,
        ".indexOn": ["at"],
        "$id": {
            ".write": f"{ANY_ADMIN} && !data.exists() && newData.child('uid').val() === auth.uid",
            ".validate": "newData.hasChildren(['uid', 'action', 'at']) && newData.child('uid').val() === auth.uid && newData.child('action').isString() && newData.child('at').isNumber()",
        },
    },
    "adminReads": {
        "$uid": {
            ".read": f"auth != null && auth.uid === $uid && {ANY_ADMIN}",
            ".write": f"auth != null && auth.uid === $uid && {ANY_ADMIN}",
        },
    },

    # Student schema retained. Profile owners cannot self-edit blocked/role/
    # isAdmin/permissions fields, and cannot delete their own profile via this path.
    "users": {
        ".read": SUPPORT,
        ".indexOn": ["createdAt"],
        "$uid": {
            ".read": "auth != null && auth.uid === $uid",
            ".write": f"({USER_SELF_WRITE}) || ({SUPPORT})",
            ".validate": f"newData.hasChild('email') && (({ADMIN}) || (({SUPPORT}) && ({USER_ROLE_FIELDS_UNCHANGED})) || ((auth != null && auth.uid === $uid) && ({USER_ROLE_FIELDS_UNCHANGED}) && ({USER_BLOCKED_UNCHANGED}))",
        },
    },

    "publicCourses": {".read": True, ".write": CONTENT, ".indexOn": ["slug", "categoryId", "createdAt", "status"]},
    "courses": {".read": CONTENT, ".write": CONTENT},
    "courseDrafts": {".read": CONTENT, ".write": CONTENT},
    "modules": {
        "$courseId": {
            ".read": f"auth != null && ({CONTENT} || {STUDENT_LESSON_ACCESS})",
            ".write": CONTENT,
        },
    },
    "lessons": {
        "$courseId": {
            ".read": f"auth != null && ({CONTENT} || {STUDENT_LESSON_ACCESS})",
            ".write": CONTENT,
        },
    },
    "enrollments": {
        ".read": SUPPORT,
        "$uid": {
            ".read": "auth != null && auth.uid === $uid",
            ".write": SUPPORT,
            "$courseId": {
                ".write": (
                    f"auth != null && ({SUPPORT} || "
                    f"(auth.uid === $uid && !data.exists() && newData.child('status').val() === 'active' && "
                    f"{NOT_BLOCKED} && "
                    f"root.child('publicCourses').child($courseId).child('accessType').val() === 'free'))"
                ),
                ".validate": "!newData.exists() || (newData.hasChildren(['status', 'enrolledAt']) && (newData.child('status').val() === 'active' || newData.child('status').val() === 'pending' || newData.child('status').val() === 'cancelled') && newData.child('enrolledAt').isNumber())",
            },
        },
    },
    "progress": {
        ".read": SUPPORT,
        "$uid": {
            ".read": "auth != null && auth.uid === $uid",
            ".write": SUPPORT,
            "$courseId": {
                ".write": f"({SUPPORT}) || (auth != null && auth.uid === $uid && {NOT_BLOCKED} && root.child('enrollments').child($uid).child($courseId).child('status').val() === 'active')",
            },
        },
    },
    "categories": {".read": True, ".write": CONTENT},
    "announcements": {".read": True, ".write": CONTENT},
    "homepage": {".read": True, ".write": CONTENT},
    "socialLinks": {".read": True, ".write": CONTENT},
    "testimonials": {".read": True, ".write": CONTENT},
    "siteSettings": {".read": True, ".write": ADMIN},
    "contacts": {
        ".read": SUPPORT,
        ".write": SUPPORT,
        "$id": {
            ".write": (
                f"({SUPPORT}) || (!data.exists() && newData.hasChildren(['name','email','message','createdAt']) && "
                "newData.child('name').isString() && newData.child('email').isString() && "
                "newData.child('message').isString() && newData.child('createdAt').isNumber() && "
                "newData.child('message').val().length <= 2000)"
            ),
        },
    },
    # /media is metadata in RTDB; file bytes are governed by separate Storage rules.
    "media": {".read": CONTENT, ".write": CONTENT},
    "coupons": {".read": ADMIN, ".write": ADMIN},
    # Client apps cannot write payment records. A trusted server/gateway must do so.
    "payments": {".read": ADMIN, ".write": False},
    "refunds": {".read": ADMIN, ".write": ADMIN},
}

out = Path(__file__).with_name("database.rules.json")
out.write_text(json.dumps({"rules": rules}, indent=2) + "\n", encoding="utf-8")
print(f"Wrote {out}")

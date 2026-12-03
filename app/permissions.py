
ROLE_PERMISSIONS = {
    "system_admin": {
        "manage_users",
        "manage_drivers",
        "manage_operators",
        "manage_truck_stops",
        "approve_truck_stops",
        "manage_bookings",
        "view_payments",
        "view_audit_logs",
        "view_locations"
    },

    "driver": {
        "manage_own_profile",
        "manage_own_trucks",
        "view_truck_stops",
        "view_facilities",
        "view_parking_availability",
        "create_bookings",
        "view_own_bookings",
        "cancel_own_bookings",
        "make_payments",
        "view_own_notifications",
        "share_own_location"
    },

    "truck_stop_operator": {
        "manage_assigned_truck_stop",
        "manage_parking_spaces",
        "manage_facilities",
        "view_truck_stop_bookings",
        "manage_truck_stop_bookings",
        "view_truck_stop_details"
    }
}


def get_permissions(role_name: str) -> set[str]:
    """Return the permissions assigned to a role."""

    return ROLE_PERMISSIONS.get(role_name, set())


def has_permission(role_name: str, permission: str) -> bool:
    """Check whether a role has a particular permission."""

    return permission in get_permissions(role_name)

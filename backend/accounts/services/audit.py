
from accounts.models import AuditLog, Membership

def get_client_ip(request):
    """
    Get the direct client IP address.
    REMOTE_ADDR is used to avoid trusting arbitrary forwarded headers.
    """
    return request.META.get("REMOTE_ADDR")

def get_actor_role(user, agency=None, client=None):
    """
    Identify the user's role in the relevant agency/workspace.
    """
    memberships = Membership.objects.filter(
        user=user
    ).select_related("role", "agency")

    if agency:
        memberships = memberships.filter(agency=agency)

    if client:
        memberships = memberships.filter(client=client)

    membership = memberships.first()

    if membership and membership.role:
        return membership.role.name.strip()

    return "Unknown"

def create_audit_log(
    request,
    action,
    description,
    target=None,
    client=None,
    agency=None,
    actor_role=None,
    metadata=None,
    actor=None,
):
    """
    Create an audit log entry for a successful user action.

    Required:
        request
        action
        description

    Optional:
        target: affected model instance
        client: related Client instance
        agency: related Agency instance
        actor_role: explicit role if already known
        metadata: additional non-sensitive information
    """

    user = actor or (
    request.user
    if request and request.user.is_authenticated
    else None
    )

    # Resolve agency from client first.
    if not agency and client:
        agency = client.agency

    # Resolve agency from target if available.
    if not agency and target:
        target_agency = getattr(target, "agency", None)
        if target_agency:
            agency = target_agency

        # Some models belong to a client rather than directly to an agency.
        if not agency:
            target_client = getattr(target, "client", None)
            if target_client:
                client = client or target_client
                agency = target_client.agency

    # Resolve agency from the user's membership as a fallback.
    if not agency and user:
        membership = (
            Membership.objects.filter(user=user)
            .select_related("agency")
            .first()
        )
        if membership:
            agency = membership.agency

    if not agency:
        raise ValueError(
            "Cannot create audit log without an associated agency."
        )

    # Identify actor role.
    if not actor_role and user:
        actor_role = get_actor_role(
            user=user,
            agency=agency,
            client=client,
        )

    # Capture target information before any deletion.
    target_type = target.__class__.__name__ if target else "System"
    target_id = str(target.pk) if target and target.pk else ""

    return AuditLog.objects.create(
        agency=agency,
        actor=user,
        actor_role=actor_role or "Unknown",
        client=client,
        action=action,
        target_type=target_type,
        target_id=target_id,
        description=description,
        metadata=metadata or {},
        ip_address=get_client_ip(request) if request else None,
        user_agent=request.META.get("HTTP_USER_AGENT", "") if request else "",
    )
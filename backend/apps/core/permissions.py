from rest_framework.permissions import (
    BasePermission,
    SAFE_METHODS
)


def manager(user):

    return bool(
        user
        and user.is_authenticated
        and (
            user.is_superuser
            or user.role in ('ADMIN', 'MANAGER')
        )
    )


class IsManager(BasePermission):

    def has_permission(self, request, view):

        return manager(request.user)


class ManagerWrite(BasePermission):

    def has_permission(self, request, view):

        return bool(
            request.user.is_authenticated
            and (
                request.method in SAFE_METHODS
                or manager(request.user)
            )
        )
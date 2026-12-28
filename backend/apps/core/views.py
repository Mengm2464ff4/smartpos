from django.db import connection, DatabaseError

from rest_framework.decorators import (
    api_view,
    permission_classes,
)

from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def home(request):
    return Response({
        "name": "SmartPOS",
        "version": "1.0.0",
        "description": "POS & Inventory Management System",
        "status": "Backend is running",
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")

        return Response({
            "status": "success",
            "message": "SmartPOS API is running",
            "database": "connected",
        })

    except DatabaseError:
        return Response({
            "status": "error",
            "database": "unavailable",
        }, status=503)
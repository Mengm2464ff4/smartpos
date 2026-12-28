from django.contrib.auth.hashers import (
    make_password,
    check_password
)

from django.db import IntegrityError, transaction

from smtplib import SMTPException
from .customer_service import connect_pos_customer
from django.db.models import (
    BooleanField,
    Case,
    Value,
    When,
    Prefetch,
    Q,
    F,
    Min,
    Max,
    Window,
    Exists,
    OuterRef,
    IntegerField,
    BigIntegerField,
    Sum, 
    Prefetch,
    Avg,
    Count,
    OuterRef,
    
)

from .email_service import send_password_changed_email

from .password_reset import (
    ResetRateLimit,
    request_password_reset,
    reset_customer_password
)

from .order_notifications import schedule_order_status_email

from collections import Counter

from django.utils import timezone

from apps.sales.models import SaleItem, Refund

from django.db.models.functions import RowNumber

from apps.products.models import ProductImage

from .serializers import (
    PublicCatalogSerializer, SendOTPInput, VerifyOTPInput, ResetPasswordInput, ProfileUpdateInput, ChangePasswordInput, WishlistItemSerializer, WishlistInput, OrderDetailSerializer, 
    SavedAddressSerializer, CouponPreviewInput
            )

from decimal import Decimal

from .coupon_service import resolve_coupon_discount

from django.shortcuts import get_object_or_404

from rest_framework import generics

from rest_framework.exceptions import (
    AuthenticationFailed,
    ValidationError
)

from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated
)

from rest_framework.pagination import PageNumberPagination

from rest_framework.response import Response

from rest_framework.throttling import ScopedRateThrottle

from rest_framework.views import APIView

from apps.core.permissions import IsManager

from apps.products.models import Product, Category

from .authentication import (
    ShopAuthentication,
    issue_session
)

import logging

from .models import (
    ProductReview, ShopAccount, Order, ShopSession, WishlistItem, 
    SavedAddress
)

from .serializers import (
    PublicCategorySerializer,
    PublicProductSerializer,
    PublicProductDetailSerializer,
    RegisterInput,
    LoginInput,
    AccountSerializer,
    OrderInput,
    OrderSerializer,
    StatusInput,
    ProductReviewSerializer,
    ReviewInput,
    SavedAddressSerializer
)
from .services import has_completed_purchase

from .verification import (
    VerificationError,
    request_verification_code,
    verify_email_code,
    consume_registration_token
)

from .services import (
    place_order,
    update_status,
    cancel_order
)

from .reservation_service import annotate_shop_availability

# Public API
class PublicView(APIView):

    authentication_classes = []

    permission_classes = [AllowAny]


# Public product catalog
# Public product catalog
class PublicProducts(generics.ListAPIView):

    authentication_classes = []

    permission_classes = [AllowAny]

    serializer_class = PublicProductSerializer

    queryset = Product.objects.filter(
        is_active=True
    ).select_related(
        'category',
        'style',
        'style__brand'
    ).prefetch_related(
        'gallery',

        Prefetch(
            'style__variants',

            queryset=Product.objects.filter(
                is_active=True
            ).prefetch_related(
                'gallery'
            ).order_by('id'),

            to_attr='photo_variants'
        )
    )

    filterset_fields = [
        'category',
        'style',
        'size',
        'color',
        'style__brand'
    ]

    search_fields = [
        'name',
        'description',
        'category__name',
        'style__name',
        'style__brand__name'
    ]

    ordering_fields = [
        'name',
        'selling_price',
        'created_at'
    ]


# Public product details
class PublicProductDetail(generics.RetrieveAPIView):

    authentication_classes = []

    permission_classes = [AllowAny]

    serializer_class = PublicProductDetailSerializer

    queryset = PublicProducts.queryset

class PublicProductDetail(generics.RetrieveAPIView):

    authentication_classes = []

    permission_classes = [AllowAny]

    serializer_class = PublicProductDetailSerializer

    queryset = PublicProducts.queryset.prefetch_related(
        'gallery'
    )


# Public category list
class PublicCategories(generics.ListAPIView):

    authentication_classes = []

    permission_classes = [AllowAny]

    serializer_class = PublicCategorySerializer

    queryset = Category.objects.filter(
        products__is_active=True
    ).distinct().order_by('name')



# Automatically generate collections from active products
class PublicProductCollections(PublicView):

    def get(self, request):

        categories = Category.objects.filter(
            products__is_active=True
        ).distinct().order_by('name')

        collections = []

        for category in categories:

            # Find an active product with photographs
            product = Product.objects.filter(
                category=category,
                is_active=True
            ).filter(
                Q(image__gt='') |
                Q(gallery__image__gt='')
            ).distinct().select_related(
                'category',
                'style',
                'style__brand'
            ).prefetch_related(
                'gallery'
            ).order_by('id').first()

            image = None

            if product:
                image = PublicProductSerializer(
                    product,
                    context={'request': request}
                ).data['image']

            collections.append({
                'id': category.id,
                'name': category.name,
                'label': category.name.upper(),
                'description': f'Discover our {category.name} collection.',
                'image': image,
                'path': f'/shop?category={category.id}'
            })

        return Response(collections)

# Customer registration
class Register(PublicView):

    throttle_classes = [ScopedRateThrottle]

    throttle_scope = 'login'

    def post(self, request):

        form = RegisterInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )

        data = form.validated_data

        try:

            with transaction.atomic():

                account = ShopAccount.objects.create(
                    name=data['name'],
                    email=data['email'],

                    password_hash=make_password(
                        data['password']
                    )
                )

                connect_pos_customer(account)

                token = issue_session(account)

        except IntegrityError:

            raise ValidationError({
                'email': 'This email is already registered.'
            })

        return Response({

            'account': AccountSerializer(account).data,

            'token': token,

        }, status=201)


# Customer login
class Login(PublicView):

    throttle_classes = [ScopedRateThrottle]

    throttle_scope = 'login'

    def post(self, request):

        form = LoginInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )

        data = form.validated_data

        with transaction.atomic():

            account = ShopAccount.objects.select_for_update().filter(
                email=data['email'].strip().lower(),
                is_active=True
            ).first()

            if not account:

                make_password(data['password'])

                raise AuthenticationFailed(
                    'Invalid email or password.'
                )

            if not check_password(
                data['password'],
                account.password_hash
            ):

                raise AuthenticationFailed(
                    'Invalid email or password.'
                )


            token = issue_session(account)


        return Response({

            'account': AccountSerializer(account).data,

            'token': token

        })
        
# Protected customer API
class CustomerView(APIView):

    authentication_classes = [
        ShopAuthentication
    ]

    permission_classes = [
        IsAuthenticated
    ]


# Current customer information
class Me(CustomerView):

    def get(self, request):

        return Response(
            AccountSerializer(request.user).data
        )


    def patch(self, request):

        form = ProfileUpdateInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )

        account = request.user

        account.name = form.validated_data['name']

        account.save(
            update_fields=['name']
        )

        return Response(
            AccountSerializer(account).data
        )

# Customer logout
class Logout(CustomerView):

    def post(self, request):

        request.auth.delete()

        return Response(status=204)


# Customer online orders
class CustomerOrders(generics.ListAPIView):

    authentication_classes = [
        ShopAuthentication
    ]

    permission_classes = [
        IsAuthenticated
    ]

    serializer_class = OrderSerializer

    filter_backends = []

    def get_queryset(self):

        return Order.objects.filter(
            account=self.request.user
        ).prefetch_related('items')

    def post(self, request):

        form = OrderInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )

        order, created = place_order(
            request.user,
            form.validated_data
        )
        
        if created:
           schedule_order_status_email(order)
           
        return Response(

            OrderSerializer(order).data,

            status=201 if created else 200
        )


# Customer cancel order
class Cancel(CustomerView):

    def post(self, request, pk):

        with transaction.atomic():

            order = get_object_or_404(

                Order.objects.select_for_update(),

                pk=pk,

                account=request.user

            )

            previous_status = order.status


            result = cancel_order(

                request.user,

                pk

            )


            if result.status != previous_status:

                schedule_order_status_email(result)


        return Response(

            OrderSerializer(result).data

        )

# Staff order management
# Staff online order management
class StaffOrders(generics.ListAPIView):

    permission_classes = [
        IsManager
    ]

    serializer_class = OrderSerializer

    queryset = Order.objects.select_related(

        'account',

        'sale__payment',

        'online_payment'

    ).prefetch_related(

        'items'

    ).order_by(

        '-created_at',

        '-id'

    )

    filterset_fields = [
        'status',
        'fulfillment',
        'payment_method',
        'id'
    ]

    search_fields = [
        '=id',
        'name',
        'phone',
        'account__email'
    ]

    ordering_fields = [
        'id',
        'created_at',
        'updated_at',
        'total',
        'status'
    ]

# Staff update order status
class StaffStatus(APIView):

    permission_classes = [
        IsManager
    ]


    def post(self, request, pk):

        form = StatusInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )


        with transaction.atomic():

            order = get_object_or_404(

                Order.objects.select_for_update(),

                pk=pk

            )

            previous_status = order.status


            result = update_status(

                pk,

                form.validated_data['status'],

                request.user

            )


            # Only notify when the status changes

            if result.status != previous_status:

                schedule_order_status_email(result)


        return Response(
            OrderSerializer(result).data
        )
        
# Grouped fashion product catalog
class PublicCatalogProducts(PublicProducts):

    serializer_class = PublicCatalogSerializer

    def filter_queryset(self, queryset):

        queryset = super().filter_queryset(queryset)
        
        queryset = annotate_shop_availability(queryset)

        # Check whether a variant has gallery photographs
        gallery_images = ProductImage.objects.filter(
            product_id=OuterRef('pk'),
            image__gt=''
        )

        queryset = queryset.annotate(
            has_photo=Case(
                When(image__gt='', then=Value(1)),
                When(
                    Exists(gallery_images),
                    then=Value(1)
                ),
                default=Value(0),
                output_field=IntegerField()
            )
        )

        # Group by FashionStyle.
        # Products without styles remain separate.
        groups = [
            F('style_id'),

            Case(
                When(
                    style_id__isnull=True,
                    then=F('pk')
                ),
                default=Value(None),
                output_field=BigIntegerField()
            )
        ]

        queryset = queryset.annotate(

            catalog_price=Window(
                expression=Min('selling_price'),
                partition_by=groups
            ),

            catalog_max_price=Window(
                expression=Max('selling_price'),
                partition_by=groups
            ),

            catalog_newest=Window(
                expression=Max('created_at'),
                partition_by=groups
            ),

            style_rank=Window(
                expression=RowNumber(),
                partition_by=groups,
                order_by=[
                     F('shop_has_available_stock').desc(),
                     F('has_photo').desc(),
                     F('shop_available_quantity').desc(),
                     F('id').asc()
                ]
            )

        ).filter(style_rank=1)

        # Support existing catalog sorting
        ordering = self.request.query_params.get(
            'ordering',
            '-created_at'
        )

        sort_fields = {
            'name': 'name',
            '-name': '-name',
            'selling_price': 'catalog_price',
            '-selling_price': '-catalog_price',
            'created_at': 'catalog_newest',
            '-created_at': '-catalog_newest',
        }

        return queryset.order_by(
            sort_fields.get(ordering, '-catalog_newest'),
            'id'
        )
        
        
def bestseller_key(product_id, style_id):

    if style_id:
        return ('style', style_id)

    return ('product', product_id)


class PublicBestSellers(APIView):

    authentication_classes = []

    permission_classes = [AllowAny]

    def get(self, request):

        totals = Counter()

        # Calculate sold quantities

        sales = SaleItem.objects.filter(
            product__isnull=False
        ).values(
            'product_id',
            'product__style_id'
        ).annotate(
            units=Sum('quantity')
        ).order_by()

        for row in sales:

            key = bestseller_key(
                row['product_id'],
                row['product__style_id']
            )

            totals[key] += row['units']


        # Deduct refunded quantities

        refunds = Refund.objects.filter(
            item__product__isnull=False
        ).values(
            'item__product_id',
            'item__product__style_id'
        ).annotate(
            units=Sum('quantity')
        ).order_by()

        for row in refunds:

            key = bestseller_key(
                row['item__product_id'],
                row['item__product__style_id']
            )

            totals[key] -= row['units']


        # Rank products by net quantities sold

        ranked = [
            key
            for key, units in totals.most_common()
            if units > 0
        ]

        if not ranked:
            return Response([])


        style_ids = [
            key[1]
            for key in ranked
            if key[0] == 'style'
        ]

        product_ids = [
            key[1]
            for key in ranked
            if key[0] == 'product'
        ]


        # Load active products

        products = Product.objects.filter(
            Q(style_id__in=style_ids) |
            Q(style__isnull=True, id__in=product_ids),
            is_active=True
        ).select_related(
            'category',
            'style',
            'style__brand'
        ).prefetch_related(
            'gallery',
            Prefetch(
                'style__variants',
                queryset=Product.objects.filter(
                    is_active=True
                ).prefetch_related('gallery').order_by('id'),
                to_attr='photo_variants'
            )
        ).order_by('id')


        # Select one variant per fashion style

        representatives = {}

        for product in products:

            key = bestseller_key(
                product.id,
                product.style_id
            )

            has_photo = bool(product.image) or any(
                item.image
                for item in product.gallery.all()
            )

            rank = (
                product.stock_quantity > 0,
                has_photo,
                -product.id
            )

            current = representatives.get(key)

            if current is None or rank > current[0]:

                representatives[key] = (
                    rank,
                    product
                )


        # Select the top eight best sellers

        results = [
            representatives[key][1]
            for key in ranked
            if key in representatives
        ][:8]


        serializer = PublicProductSerializer(
            results,
            many=True,
            context={'request': request}
        )

        return Response(serializer.data)
    
class SendOTP(PublicView):

    throttle_classes = [ScopedRateThrottle]

    throttle_scope = 'email_otp_send'

    def post(self, request):

        form = SendOTPInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )

        email = form.validated_data['email']

        try:

            request_verification_code(email)

        except VerificationError as error:

            return Response({
                'detail': str(error)
            }, status=429)

        except (SMTPException, OSError):

            return Response({
                'detail': 'Unable to send verification email. Please try again later.'
            }, status=503)

        return Response({

            'message': 'Verification code sent successfully.',

            'expires_in': 300,

            'resend_after': 60

        })
        
class VerifyOTP(PublicView):

    throttle_classes = [ScopedRateThrottle]

    throttle_scope = 'email_otp_verify'

    def post(self, request):

        form = VerifyOTPInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )

        data = form.validated_data

        token = verify_email_code(
            data['email'],
            data['code']
        )

        if not token:

            return Response({
                'detail': 'Invalid or expired verification code.'
            }, status=400)

        return Response({

            'message': 'Email verified successfully.',

            'registration_token': token,

            'expires_in': 600

        })
        
class Register(PublicView):

    throttle_classes = [ScopedRateThrottle]

    throttle_scope = 'login'

    def post(self, request):

        form = RegisterInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )

        data = form.validated_data

        try:

            with transaction.atomic():

                verified = consume_registration_token(
                    data['email'],
                    data['registration_token']
                )

                if not verified:

                    raise ValidationError({

                        'email': 'Please verify your email before registering.'

                    })

                account = ShopAccount.objects.create(

                    name=data['name'],

                    email=data['email'],

                    password_hash=make_password(
                        data['password']
                    ),

                    email_verified_at=timezone.now()

                )

                connect_pos_customer(account)

                token = issue_session(account)

        except IntegrityError:

            raise ValidationError({

                'email': 'This email is already registered.'

            })

        return Response({

            'message': 'Account created successfully.',

            'account': AccountSerializer(account).data,

            'token': token

        }, status=201)
        
class ForgotPassword(PublicView):

    throttle_classes = [ScopedRateThrottle]

    throttle_scope = 'password_reset_send'

    def post(self, request):

        form = SendOTPInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )

        try:

            request_password_reset(
                form.validated_data['email']
            )

        except ResetRateLimit as error:

            return Response({
                'detail': str(error)
            }, status=429)


        return Response({

            'message': (
                'If your account is eligible, '
                'a password reset code will be sent.'
            ),

            'expires_in': 300,

            'resend_after': 60

        })
        
        
class ResetPassword(PublicView):

    throttle_classes = [ScopedRateThrottle]

    throttle_scope = 'password_reset_confirm'

    def post(self, request):

        form = ResetPasswordInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )

        data = form.validated_data

        success = reset_customer_password(
            data['email'],
            data['code'],
            data['password']
        )

        if not success:

            return Response({

                'detail': (
                    'Invalid or expired reset code.'
                )

            }, status=400)


        return Response({

            'message': 'Password reset successfully.'

        })
        
class ChangePassword(CustomerView):

    throttle_classes = [ScopedRateThrottle]

    throttle_scope = 'password_change'


    def post(self, request):

        form = ChangePasswordInput(
            data=request.data,
            context={
                'account': request.user
            }
        )

        form.is_valid(
            raise_exception=True
        )

        data = form.validated_data


        with transaction.atomic():

            account = ShopAccount.objects.select_for_update().filter(
                pk=request.user.pk,
                is_active=True
            ).first()


            # Require an active customer session

            if not account or not ShopSession.objects.filter(
                pk=getattr(request.auth, 'pk', None),
                account=account
            ).exists():

                raise AuthenticationFailed(
                    'Customer sign-in required.'
                )


            # Check current password

            if not check_password(
                data['current_password'],
                account.password_hash
            ):

                raise ValidationError({

                    'current_password': (
                        'Current password is incorrect.'
                    )

                })


            # Save new password

            account.password_hash = make_password(
                data['new_password']
            )

            account.save(
                update_fields=['password_hash']
            )


            # Invalidate all existing customer sessions

            ShopSession.objects.filter(
                account=account
            ).delete()


        # Send email notification

        if account.email_verified_at:

            try:

                send_password_changed_email(
                    account.email
                )

            except OSError:

                logging.getLogger(__name__).warning(
                    'Password change notification failed.'
                )


        return Response({

            'message': 'Password changed successfully. Please sign in again.'

        })
        
        
class WishlistView(CustomerView):

    def get(self, request):

        items = WishlistItem.objects.filter(
            account=request.user,
            product__is_active=True
        ).select_related(
            'product',
            'product__category',
            'product__style',
            'product__style__brand'
        ).prefetch_related(
            'product__gallery'
        )

        serializer = WishlistItemSerializer(
            items,
            many=True,
            context={'request': request}
        )

        return Response(serializer.data)


    def post(self, request):

        form = WishlistInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )

        product = form.validated_data['product']

        item, created = WishlistItem.objects.get_or_create(
            account=request.user,
            product=product
        )

        serializer = WishlistItemSerializer(
            item,
            context={'request': request}
        )

        return Response(
            serializer.data,
            status=201 if created else 200
        )
        
        
class WishlistRemove(CustomerView):

    def delete(self, request, product_id):

        WishlistItem.objects.filter(
            account=request.user,
            product_id=product_id
        ).delete()

        return Response(status=204)
    
class ReviewPagination(PageNumberPagination):

    page_size = 10
    
class PublicProductReviews(PublicView):

    def get(self, request, product_id):

        product = get_object_or_404(
            Product,
            pk=product_id,
            is_active=True
        )

        reviews = ProductReview.objects.filter(
            product=product,
            is_visible=True
        ).select_related(
            'account'
        )


        # Calculate average rating and statistics
        statistics = reviews.aggregate(

            total=Count('id'),

            average=Avg('rating'),

            five=Count(
                'id',
                filter=Q(rating=5)
            ),

            four=Count(
                'id',
                filter=Q(rating=4)
            ),

            three=Count(
                'id',
                filter=Q(rating=3)
            ),

            two=Count(
                'id',
                filter=Q(rating=2)
            ),

            one=Count(
                'id',
                filter=Q(rating=1)
            )

        )


        # Verify completed purchases
        completed_orders = Order.objects.filter(
            account_id=OuterRef('account_id'),
            status=Order.Status.COMPLETED,
            items__product_id=OuterRef('product_id')
        )

        reviews = reviews.annotate(
            verified_purchase=Exists(completed_orders)
        ).order_by(
            '-created_at',
            '-id'
        )


        # Paginate results
        paginator = ReviewPagination()

        page = paginator.paginate_queryset(
            reviews,
            request,
            view=self
        )

        serializer = ProductReviewSerializer(
            page,
            many=True
        )

        response = paginator.get_paginated_response(
            serializer.data
        )


        # Add rating summary
        response.data['summary'] = {

            'average': round(
                float(statistics['average'] or 0),
                2
            ),

            'count': statistics['total'],

            'distribution': {
                '5': statistics['five'],
                '4': statistics['four'],
                '3': statistics['three'],
                '2': statistics['two'],
                '1': statistics['one']
            }

        }

        return response
    
class CustomerProductReview(CustomerView):

    # Get customer's existing review
    def get(self, request, product_id):

        product = get_object_or_404(
            Product,
            pk=product_id,
            is_active=True
        )

        eligible = has_completed_purchase(
            request.user,
            product.id
        )

        review = ProductReview.objects.filter(
            account=request.user,
            product=product
        ).select_related(
            'account'
        ).first()

        if review:

            review.verified_purchase = eligible

        return Response({

            'can_review': eligible,

            'review': (
                ProductReviewSerializer(review).data
                if review
                else None
            )

        })


    # Create or update review
    def put(self, request, product_id):

        product = get_object_or_404(
            Product,
            pk=product_id,
            is_active=True
        )

        if not has_completed_purchase(
            request.user,
            product.id
        ):

            return Response({

                'detail': (
                    'You must complete a purchase '
                    'of this product before reviewing it.'
                )

            }, status=403)


        form = ReviewInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )


        review, created = ProductReview.objects.update_or_create(

            account=request.user,

            product=product,

            defaults=form.validated_data

        )

        review.verified_purchase = True

        return Response({

            'can_review': True,

            'review': ProductReviewSerializer(
                review
            ).data

        }, status=201 if created else 200)


    # Delete customer's own review
    def delete(self, request, product_id):

        ProductReview.objects.filter(
            account=request.user,
            product_id=product_id
        ).delete()

        return Response(status=204)
    
class CustomerOrderDetail(CustomerView):

    def get(self, request, pk):

        queryset = Order.objects.filter(

            account=request.user

        ).select_related(

            'sale'

        ).prefetch_related(

            'items__product__category',

            'items__product__style__brand',

            'items__product__gallery'

        )


        order = get_object_or_404(

            queryset,

            pk=pk

        )


        serializer = OrderDetailSerializer(

            order,

            context={
                'request': request
            }

        )


        return Response(
            serializer.data
        )
        
class StaffOrderSummary(APIView):

    permission_classes = [
        IsManager
    ]

    def get(self, request):

        counts = {
            value: 0
            for value, label in Order.Status.choices
        }


        statistics = Order.objects.values(
            'status'
        ).annotate(
            total=Count('id')
        ).order_by()


        for item in statistics:

            counts[item['status']] = item['total']


        return Response({

            'total': sum(counts.values()),

            'statuses': counts

        })
        
class StaffOrderDetail(APIView):

    permission_classes = [
        IsManager
    ]

    def get(self, request, pk):

        queryset = Order.objects.select_related(
            'account',
            'sale'
        ).prefetch_related(
            'items__product__category',
            'items__product__style__brand',
            'items__product__gallery'
        )

        order = get_object_or_404(
            queryset,
            pk=pk
        )

        serializer = OrderDetailSerializer(
            order,
            context={'request': request}
        )

        return Response(serializer.data)
    
class CustomerAddressDetail(CustomerView):

    def get(self, request, pk):

        address = get_object_or_404(
            SavedAddress,
            pk=pk,
            account=request.user
        )

        return Response(
            SavedAddressSerializer(address).data
        )


    def patch(self, request, pk):

        with transaction.atomic():

            account = ShopAccount.objects.select_for_update().get(
                pk=request.user.pk
            )

            address = get_object_or_404(
                SavedAddress,
                pk=pk,
                account=account
            )

            serializer = SavedAddressSerializer(
                address,
                data=request.data,
                partial=True
            )

            serializer.is_valid(
                raise_exception=True
            )

            serializer.save()


        return Response(
            serializer.data
        )


    def delete(self, request, pk):

        with transaction.atomic():

            account = ShopAccount.objects.select_for_update().get(
                pk=request.user.pk
            )

            address = get_object_or_404(
                SavedAddress,
                pk=pk,
                account=account
            )

            was_default = address.is_default

            address.delete()


            if was_default:

                replacement = SavedAddress.objects.filter(
                    account=account
                ).order_by(
                    '-updated_at',
                    '-id'
                ).first()


                if replacement:

                    replacement.is_default = True

                    replacement.save(
                        update_fields=[
                            'is_default',
                            'updated_at'
                        ]
                    )


        return Response(status=204)
    
class SetDefaultAddress(CustomerView):

    def post(self, request, pk):

        with transaction.atomic():

            account = ShopAccount.objects.select_for_update().get(
                pk=request.user.pk
            )

            address = get_object_or_404(
                SavedAddress,
                pk=pk,
                account=account
            )


            if not address.is_default:

                SavedAddress.objects.filter(
                    account=account,
                    is_default=True
                ).exclude(
                    pk=address.pk
                ).update(
                    is_default=False
                )


                address.is_default = True

                address.save(
                    update_fields=[
                        'is_default',
                        'updated_at'
                    ]
                )


        return Response(
            SavedAddressSerializer(address).data
        )
class CustomerAddresses(CustomerView):

    def get(self, request):

        addresses = SavedAddress.objects.filter(
            account=request.user
        )

        return Response(
            SavedAddressSerializer(
                addresses,
                many=True
            ).data
        )


    def post(self, request):

        serializer = SavedAddressSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        with transaction.atomic():

            account = ShopAccount.objects.select_for_update().get(
                pk=request.user.pk
            )

            first_address = not SavedAddress.objects.filter(
                account=account
            ).exists()

            serializer.save(
                account=account,
                is_default=first_address
            )

        return Response(
            serializer.data,
            status=201
        )
class SetDefaultAddress(CustomerView):

    def post(self, request, pk):

        with transaction.atomic():

            account = ShopAccount.objects.select_for_update().get(
                pk=request.user.pk
            )

            address = get_object_or_404(
                SavedAddress,
                pk=pk,
                account=account
            )

            if not address.is_default:

                SavedAddress.objects.filter(
                    account=account,
                    is_default=True
                ).exclude(
                    pk=address.pk
                ).update(
                    is_default=False
                )

                address.is_default = True

                address.save(
                    update_fields=[
                        'is_default',
                        'updated_at'
                    ]
                )

        return Response(
            SavedAddressSerializer(address).data
        )
        
class ValidateCoupon(CustomerView):

    def post(self, request):

        form = CouponPreviewInput(
            data=request.data
        )

        form.is_valid(
            raise_exception=True
        )

        data = form.validated_data

        product_ids = [
            item['product']
            for item in data['items']
        ]


        products = {
            product.pk: product

            for product in Product.objects.filter(
                pk__in=product_ids,
                is_active=True
            )
        }


        subtotal = Decimal('0.00')


        for item in data['items']:

            product = products.get(
                item['product']
            )

            if (
                not product
                or product.stock_quantity < item['quantity']
            ):

                raise ValidationError({
                    'items':
                        'One or more products are unavailable.'
                })


            subtotal += (
                product.selling_price
                * item['quantity']
            )


        coupon, discount = resolve_coupon_discount(
            data['coupon_code'],
            subtotal
        )


        total = subtotal - discount


        return Response({

            'coupon_code': coupon.code,

            'description': coupon.description,

            'discount_type': coupon.discount_type,

            'discount_value': str(
                coupon.discount_value
            ),

            'subtotal': f'{subtotal:.2f}',

            'discount': f'{discount:.2f}',

            'total': f'{total:.2f}',

            'message': 'Coupon applied successfully.'

        })
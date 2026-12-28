from dataclasses import fields

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.shortcuts import get_object_or_404

from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import IsManager
from apps.products.models import Product, Category, ProductImage
from apps.payments.models import Payment

from .models import (ShopAccount, Order, OrderItem, WishlistItem, ProductReview, SavedAddress,
                     OnlinePayment,
                    
                     )

from .reservation_service import get_available_quantity

# Find photographs from variants of the same style and color
def get_photo_source(product):

    # Prefer the product's own photographs
    if product.image or any(
        item.image for item in product.gallery.all()
    ):
        return product

    # Products without a style cannot share photographs
    if not product.style_id or not product.color:
        return product

    # Use prefetched variants if available
    variants = getattr(
        product.style,
        'photo_variants',
        None
    )

    if variants is None:
        variants = product.style.variants.filter(
            is_active=True,
            color=product.color
        ).prefetch_related(
            'gallery'
        ).order_by('id')

    # Find photographs belonging to the same color
    for variant in variants:

        if variant.color != product.color:
            continue

        if variant.image or any(
            item.image for item in variant.gallery.all()
        ):
            return variant

    return product


# Product image gallery
class ProductImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = ProductImage

        fields = (
            'id',
            'image',
            'alt_text',
            'display_order',
        )


# Public categories
class PublicCategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = Category

        fields = (
            'id',
            'name',
        )


# Public products
class PublicProductSerializer(serializers.ModelSerializer):

    category_name = serializers.CharField(
        source='category.name',
        read_only=True
    )

    style_name = serializers.CharField(
        source='style.name',
        read_only=True,
        default=None
    )

    brand_name = serializers.CharField(
        source='style.brand.name',
        read_only=True,
        default=None
    )

    image = serializers.SerializerMethodField()

    available = serializers.SerializerMethodField()

    class Meta:
        model = Product

        fields = (
            'id',
            'name',
            'description',
            'category',
            'category_name',
            'style',
            'style_name',
            'brand_name',
            'size',
            'color',
            'selling_price',
            'image',
            'available',
        )

    def get_image(self, obj):

        source = get_photo_source(obj)

        image = source.image

        # Use first gallery image if main image is empty
        if not image:

            first_image = next(
                (
                    item for item in source.gallery.all()
                    if item.image
                ),
                None
            )

            if first_image:
                image = first_image.image

        if not image:
            return None

        request = self.context.get('request')

        if request:
            return request.build_absolute_uri(image.url)

        return image.url

    def get_available(self, obj):

        if not obj.is_active:
            return False
        
        available = getattr(
            obj,
            'shop_available_quantity',
            None
        )

        if available is None:
            available = get_available_quantity(obj)
            
        return available > 0

class PublicCatalogSerializer(PublicProductSerializer):

    catalog_price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True
    )

    catalog_max_price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True
    )

    class Meta(PublicProductSerializer.Meta):

        fields = PublicProductSerializer.Meta.fields + (
            'catalog_price',
            'catalog_max_price',
        )


# Public product details
class PublicProductDetailSerializer(PublicProductSerializer):

    gallery = serializers.SerializerMethodField()

    class Meta(PublicProductSerializer.Meta):

        fields = PublicProductSerializer.Meta.fields + (
            'gallery',
        )

    def get_gallery(self, obj):

        source = get_photo_source(obj)

        return ProductImageSerializer(
            source.gallery.all(),
            many=True,
            context=self.context
        ).data


# Customer account information
class AccountSerializer(serializers.ModelSerializer):

    class Meta:
        model = ShopAccount

        fields = (
            'id',
            'name',
            'email',
        )

    read_only_fields = fields
    
# Customer registration
class RegisterInput(serializers.Serializer):

    name = serializers.CharField(
        max_length=160
    )

    email = serializers.EmailField()

    password = serializers.CharField(
        write_only=True,
        min_length=8,
        max_length=128,
        trim_whitespace=False
    )

    registration_token = serializers.CharField(
    min_length=32,
    max_length=100,
    write_only=True,
    trim_whitespace=False
)

    def validate_email(self, value):

        return value.strip().lower()

    def validate_password(self, value):

        try:
            validate_password(value)

        except DjangoValidationError as error:

            raise serializers.ValidationError(
                error.messages
            )

        return value
    

# Customer login
class LoginInput(serializers.Serializer):

    email = serializers.EmailField()

    password = serializers.CharField(
        write_only=True,
        max_length=128,
        trim_whitespace=False
    )


# Product information for checkout
class OrderLine(serializers.Serializer):

    product = serializers.IntegerField(
        min_value=1
    )

    quantity = serializers.IntegerField(
        min_value=1,
        max_value=100
    )


# Create an online order
class OrderInput(serializers.Serializer):
    
    payment_method = serializers.ChoiceField(
        choices=Order.PaymentMethod.choices,
        required=False
    )
    coupon_code = serializers.CharField(
        max_length=50,
        required=False,
        allow_blank=True,
        trim_whitespace=True
    )

    order_key = serializers.UUIDField()

    name = serializers.CharField(
        max_length=160
    )

    phone = serializers.CharField(
        max_length=30
    )

    address = serializers.CharField(
        max_length=500,
        required=False,
        allow_blank=True,
        default=''
    )

    fulfillment = serializers.ChoiceField(
        choices=Order.Fulfillment.choices
    )

    items = OrderLine(
        many=True,
        allow_empty=False,
        max_length=50
    )

    def validate(self, data):

        if (
            data['fulfillment'] == Order.Fulfillment.DELIVERY
            and not data['address']
        ):
            raise serializers.ValidationError({
                'address': 'Delivery address is required.'
            })

        products = {
            line['product']
            for line in data['items']
        }

        if len(products) != len(data['items']):

            raise serializers.ValidationError({
                'items': 'Duplicate product.'
            })

        return data


# Order item response
class OrderItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = OrderItem

        fields = (
            'product',
            'product_name',
            'quantity',
            'unit_price',
            'total',
        )



# Order response
class OrderSerializer(serializers.ModelSerializer):

    items = OrderItemSerializer(
        many=True,
        read_only=True
    )

    subtotal = serializers.DecimalField(
        max_digits=18,
        decimal_places=2,
        read_only=True
    )

    payment_status = serializers.SerializerMethodField()


    class Meta:

        model = Order

        fields = (
            'id',
            'name',
            'phone',
            'address',
            'fulfillment',
            'payment_method',
            'payment_status',
            'status',
            'subtotal',
            'coupon_code',
            'discount',
            'total',
            'sale',
            'items',
            'created_at',
            'updated_at',
        )

        read_only_fields = (
            'subtotal',
            'coupon_code',
            'discount',
            'payment_method',
            'payment_status',
        )


    def get_payment_status(self, obj):

        # Cash payment
        if obj.payment_method == Order.PaymentMethod.CASH:

            if not obj.sale_id:

                if obj.status == Order.Status.CANCELLED:

                    return 'CANCELLED'

                if obj.status == Order.Status.COMPLETED:

                    return 'REVIEW'

                return 'UNPAID'

            payment = getattr(
                obj.sale,
                'payment',
                None
            )

            if (
                payment is None
                or payment.method != Payment.Method.CASH
                or payment.amount != obj.total
                or payment.received < payment.amount
                or obj.sale.total != obj.total
                or obj.status == Order.Status.CANCELLED
            ):

                return 'REVIEW'

            return 'PAID'


        # KHQR payment
        if obj.payment_method == Order.PaymentMethod.KHQR:

            payment = getattr(
                obj,
                'online_payment',
                None
            )

            if not payment:

                if obj.status == Order.Status.CANCELLED:

                    return 'CANCELLED'

                return 'NOT_STARTED'

            # Validate stored payment information
            if (
                payment.provider != 'PAYWAY'
                or payment.environment != 'SANDBOX'
                or payment.currency != 'USD'
                or payment.amount <= 0
                or payment.amount != obj.total
            ):

                return 'REVIEW'

            # Check recorded verification information
            if payment.status == OnlinePayment.Status.PAID:

                if (
                    not payment.verified_at
                    or not payment.provider_reference
                    or obj.status == Order.Status.CANCELLED
                ):

                    return 'REVIEW'

            valid_statuses = {
                value
                for value, label in OnlinePayment.Status.choices
            }

            if payment.status not in valid_statuses:

                return 'REVIEW'

            return payment.status

        return 'UNKNOWN'
    
# Staff update order status
class StatusInput(serializers.Serializer):

    status = serializers.ChoiceField(
        choices=Order.Status.choices
    )
    
class SendOTPInput(serializers.Serializer):

    email = serializers.EmailField(
        max_length=254
    )

    def validate_email(self, value):
        return value.strip().lower()


class VerifyOTPInput(SendOTPInput):

    code = serializers.RegexField(
        regex=r'^[0-9]{6}$',
        min_length=6,
        max_length=6,
        write_only=True
    )
    
class ResetPasswordInput(VerifyOTPInput):

    password = serializers.CharField(
        min_length=8,
        max_length=128,
        write_only=True,
        trim_whitespace=False
    )

    def validate_password(self, value):

        try:

            validate_password(value)

        except DjangoValidationError as error:

            raise serializers.ValidationError(
                error.messages
            )

        return value
    
class ProfileUpdateInput(serializers.Serializer):

    name = serializers.CharField(
        max_length=160,
        allow_blank=False
    )

    def validate_name(self, value):

        return value.strip()
    
    
class ChangePasswordInput(serializers.Serializer):

    current_password = serializers.CharField(
        max_length=128,
        write_only=True,
        trim_whitespace=False
    )

    new_password = serializers.CharField(
        min_length=8,
        max_length=128,
        write_only=True,
        trim_whitespace=False
    )

    confirm_password = serializers.CharField(
        max_length=128,
        write_only=True,
        trim_whitespace=False
    )


    def validate_new_password(self, value):

        try:

            validate_password(
                value,
                user=self.context.get('account')
            )

        except DjangoValidationError as error:

            raise serializers.ValidationError(
                error.messages
            )

        return value


    def validate(self, data):

        if data['new_password'] != data['confirm_password']:

            raise serializers.ValidationError({

                'confirm_password': 'Passwords do not match.'

            })


        if data['current_password'] == data['new_password']:

            raise serializers.ValidationError({

                'new_password': 'Choose a different password.'

            })


        return data
    
    
# Wishlist response
class WishlistItemSerializer(serializers.ModelSerializer):

    product = PublicProductSerializer(
        read_only=True
    )

    class Meta:

        model = WishlistItem

        fields = (
            'id',
            'product',
            'created_at'
        )


# Add product to wishlist
class WishlistInput(serializers.Serializer):

    product = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(
            is_active=True
        )
    )
    
class ProductReviewSerializer(serializers.ModelSerializer):

    customer_name = serializers.SerializerMethodField()

    verified_purchase = serializers.BooleanField(
        read_only=True,
        default=False
    )

    class Meta:

        model = ProductReview

        fields = (
            'id',
            'product',
            'customer_name',
            'rating',
            'title',
            'comment',
            'verified_purchase',
            'is_visible',
            'created_at',
            'updated_at'
        )

        read_only_fields = fields


    def get_customer_name(self, obj):

        name = obj.account.name.strip()

        return name.split()[0] if name else 'Customer'
    
class ReviewInput(serializers.Serializer):

    rating = serializers.IntegerField(
        min_value=1,
        max_value=5
    )

    title = serializers.CharField(
        max_length=120,
        required=False,
        allow_blank=True,
        default=''
    )

    comment = serializers.CharField(
        min_length=3,
        max_length=1000,
        trim_whitespace=True
    )
    
class OrderDetailItemSerializer(OrderItemSerializer):

    product_details = PublicProductSerializer(
        source='product',
        read_only=True
    )

    class Meta(OrderItemSerializer.Meta):

        fields = OrderItemSerializer.Meta.fields + (
            'product_details',
        )
        
class OrderDetailSerializer(OrderSerializer):

    items = OrderDetailItemSerializer(
        many=True,
        read_only=True
    )

    tracking = serializers.SerializerMethodField()

    payment = serializers.SerializerMethodField()


    class Meta(OrderSerializer.Meta):

        fields = OrderSerializer.Meta.fields + (
            'tracking',
            'payment',
        )


    def get_tracking(self, obj):

        # Cancelled order
        if obj.status == Order.Status.CANCELLED:

            return [
                {
                    'code': 'PENDING',
                    'label': 'Order placed',
                    'state': 'completed',
                    'date': obj.created_at.isoformat()
                },
                {
                    'code': 'CANCELLED',
                    'label': 'Order cancelled',
                    'state': 'cancelled',
                    'date': None
                }
            ]


        # Default order stages
        stages = [
            ('PENDING', 'Order placed'),
            ('CONFIRMED', 'Order confirmed')
        ]


        # Delivery orders have an extra step
        if obj.fulfillment == Order.Fulfillment.DELIVERY:

            stages.append(
                ('OUT_FOR_DELIVERY', 'Out for delivery')
            )


        stages.append(
            ('COMPLETED', 'Order completed')
        )


        current_index = next(
            (
                index
                for index, (code, label) in enumerate(stages)
                if code == obj.status
            ),
            -1
        )


        tracking = []

        for index, (code, label) in enumerate(stages):

            if obj.status == Order.Status.COMPLETED:

                state = 'completed'

            elif index < current_index:

                state = 'completed'

            elif index == current_index:

                state = 'current'

            else:

                state = 'pending'


            tracking.append({
                'code': code,
                'label': label,
                'state': state,

                'date': (
                    obj.created_at.isoformat()
                    if code == 'PENDING'
                    else None
                )
            })


        return tracking


    def get_payment(self, obj):

        if not obj.sale_id:

            return None


        payment = getattr(
            obj.sale,
            'payment',
            None
        )

        if not payment:

            return None


        return {

            'method': payment.method,

            'amount': str(payment.amount),

            'created_at': payment.created_at.isoformat()

        }
        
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

            context={
                'request': request
            }

        )


        return Response(
            serializer.data
        )
        
class SavedAddressSerializer(serializers.ModelSerializer):

    label_display = serializers.CharField(
        source='get_label_display',
        read_only=True
    )


    class Meta:

        model = SavedAddress

        fields = (
            'id',
            'label',
            'label_display',
            'name',
            'phone',
            'address',
            'is_default',
            'created_at',
            'updated_at'
        )

        read_only_fields = (
            'id',
            'is_default',
            'created_at',
            'updated_at'
        )
        
class CouponPreviewInput(serializers.Serializer):

    coupon_code = serializers.CharField(
        max_length=50,
        trim_whitespace=True
    )

    items = OrderLine(
        many=True,
        allow_empty=False,
        max_length=50
    )


    def validate_coupon_code(self, value):

        return value.strip().upper()


    def validate_items(self, items):

        product_ids = [
            item['product']
            for item in items
        ]

        if len(product_ids) != len(set(product_ids)):

            raise serializers.ValidationError(
                'Duplicate products are not allowed.'
            )

        return items
from django.db import models
from apps.products.models import Category


class HeroBanner(models.Model):

    class Palette(models.TextChoices):
        BEIGE = 'BEIGE', 'Warm Beige'
        STONE = 'STONE', 'Soft Stone'
        CREAM = 'CREAM', 'Cream'

    tag = models.CharField(max_length=100, blank=True)
    title = models.CharField(max_length=150)
    subtitle = models.CharField(max_length=150, blank=True)
    description = models.TextField(blank=True)

    image = models.ImageField(upload_to='banners/')

    button = models.CharField(
        max_length=60,
        default='Explore Collection'
    )

    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        null=True,
        blank=True
    )

    palette = models.CharField(
        max_length=10,
        choices=Palette.choices,
        default=Palette.BEIGE
    )

    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['display_order', 'id']

    def __str__(self):
        return self.title


class FashionCollection(models.Model):

    name = models.CharField(max_length=100)
    label = models.CharField(max_length=100, blank=True)
    description = models.TextField(blank=True)

    image = models.ImageField(upload_to='collections/')

    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        null=True,
        blank=True
    )

    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['display_order', 'id']

    def __str__(self):
        return self.name
    
    
class PromotionBanner(models.Model):

    title = models.CharField(max_length=200)

    description = models.TextField(blank=True)

    image = models.ImageField(
        upload_to='promotions/'
    )

    button_text = models.CharField(
        max_length=60,
        default='Shop Now'
    )

    path = models.CharField(
        max_length=250,
        default='/shop'
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        return self.title
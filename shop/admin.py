from django.contrib import admin
from .models import Category, Product, Order, OrderItem


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug')
    search_fields = ('name',)
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'price', 'stock', 'is_active', 'is_featured', 'created_at')
    list_filter = ('category', 'is_active', 'is_featured', 'created_at')
    search_fields = ('name', 'description')
    prepopulated_fields = {'slug': ('name',)}


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ('product', 'quantity', 'price', 'subtotal_display')

    def subtotal_display(self, obj):
        return obj.subtotal
    subtotal_display.short_description = 'Subtotal'


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'full_name',
        'email',
        'phone',
        'status',
        'total',
        'stripe_checkout_session_id',
        'created_at',
    )
    list_filter = ('status', 'created_at', 'city')
    search_fields = (
        'full_name',
        'email',
        'phone',
        'city',
        'postal_code',
        'stripe_checkout_session_id',
        'stripe_payment_intent',
    )
    readonly_fields = (
        'created_at',
        'stripe_checkout_session_id',
        'stripe_payment_intent',
    )
    inlines = [OrderItemInline]
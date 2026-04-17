from django.shortcuts import render
from blog.models import Post
from shop.models import Product, Category
from .models import SiteSettings


def home(request):
    settings_obj = SiteSettings.objects.first()

    # 🔥 featured products (daha düzgün order)
    featured_products = Product.objects.filter(
        is_featured=True,
        is_active=True
    ).order_by('-created_at')[:8]

    # 🔥 latest posts
    latest_posts = Post.objects.filter(
        is_published=True
    ).order_by('-created_at')[:3]

    # 🔥 categories
    categories = Category.objects.all()[:6]

    # 🔥 cart count (əgər context processor işləməsə fallback)
    cart = request.session.get('cart', {})
    cart_count = sum(cart.values())

    return render(request, 'core/home.html', {
        'site_settings': settings_obj,
        'featured_products': featured_products,
        'latest_posts': latest_posts,
        'categories': categories,
        'cart_count': cart_count,  # safety üçün
    })


def about(request):
    settings_obj = SiteSettings.objects.first()

    return render(request, 'core/about.html', {
        'site_settings': settings_obj
    })
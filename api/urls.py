from django.urls import path
from .views import ProductListAPIView, ProductDetailAPIView, BlogListAPIView, RegisterAPIView, MyOrdersAPIView

urlpatterns = [
    path('products/', ProductListAPIView.as_view(), name='api_products'),
    path('products/<slug:slug>/', ProductDetailAPIView.as_view(), name='api_product_detail'),
    path('blog/', BlogListAPIView.as_view(), name='api_blog'),
    path('register/', RegisterAPIView.as_view(), name='api_register'),
    path('my-orders/', MyOrdersAPIView.as_view(), name='api_my_orders'),
]

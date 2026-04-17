import stripe

from django.conf import settings
from django.contrib import messages
from django.core.mail import send_mail
from django.http import HttpResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.csrf import csrf_exempt

from .forms import CheckoutForm
from .models import Category, Order, OrderItem, Product

stripe.api_key = settings.STRIPE_SECRET_KEY


def product_list(request):
    category_slug = request.GET.get('category')
    products = Product.objects.filter(is_active=True).order_by('-created_at')
    categories = Category.objects.all()

    if category_slug:
        products = products.filter(category__slug=category_slug)

    return render(request, 'shop/product_list.html', {
        'products': products,
        'categories': categories,
    })


def product_detail(request, slug):
    product = get_object_or_404(Product, slug=slug, is_active=True)
    return render(request, 'shop/product_detail.html', {'product': product})


def add_to_cart(request, product_id):
    product = get_object_or_404(Product, id=product_id, is_active=True)
    cart = request.session.get('cart', {})
    key = str(product.id)
    cart[key] = cart.get(key, 0) + 1
    request.session['cart'] = cart
    messages.success(request, f'{product.name} added to cart.')
    return redirect('shop:cart')


def remove_from_cart(request, product_id):
    cart = request.session.get('cart', {})
    cart.pop(str(product_id), None)
    request.session['cart'] = cart
    messages.info(request, 'Item removed from cart.')
    return redirect('shop:cart')


def cart_view(request):
    cart = request.session.get('cart', {})
    items = []
    total = 0

    for product_id, quantity in cart.items():
        product = get_object_or_404(Product, id=product_id)
        subtotal = product.price * quantity
        total += subtotal
        items.append({
            'product': product,
            'quantity': quantity,
            'subtotal': subtotal,
        })

    return render(request, 'shop/cart.html', {
        'items': items,
        'total': total,
    })


def checkout_view(request):
    cart = request.session.get('cart', {})
    if not cart:
        messages.warning(request, 'Your cart is empty.')
        return redirect('shop:product_list')

    items = []
    total = 0

    for product_id, quantity in cart.items():
        product = get_object_or_404(Product, id=product_id, is_active=True)
        subtotal = product.price * quantity
        total += subtotal
        items.append({
            'product': product,
            'quantity': quantity,
            'subtotal': subtotal,
        })

    if request.method == 'POST':
        form = CheckoutForm(request.POST)
        if form.is_valid():
            order = form.save(commit=False)

            if request.user.is_authenticated:
                order.user = request.user

            order.status = 'pending'
            order.save()

            line_items = []

            for product_id, quantity in cart.items():
                product = get_object_or_404(Product, id=product_id, is_active=True)

                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=quantity,
                    price=product.price,
                )

                line_items.append({
                    'price_data': {
                        'currency': 'azn',
                        'product_data': {
                            'name': product.name,
                        },
                        'unit_amount': int(product.price * 100),
                    },
                    'quantity': quantity,
                })

            order.update_total()

            checkout_session = stripe.checkout.Session.create(
                payment_method_types=['card'],
                mode='payment',
                line_items=line_items,
                customer_email=order.email,
                metadata={
                    'order_id': str(order.id),
                },
                success_url=f"{settings.SITE_URL}/shop/checkout/success/{order.id}/?session_id={{CHECKOUT_SESSION_ID}}",
                cancel_url=f"{settings.SITE_URL}/shop/checkout/",
            )

            order.stripe_checkout_session_id = checkout_session.id
            order.save(update_fields=['stripe_checkout_session_id'])

            return redirect(checkout_session.url, code=303)
    else:
        initial = {}
        if request.user.is_authenticated:
            initial['full_name'] = request.user.get_full_name() or request.user.username
            initial['email'] = request.user.email
        form = CheckoutForm(initial=initial)

    return render(request, 'shop/checkout.html', {
        'form': form,
        'items': items,
        'total': total,
    })


def checkout_success(request, order_id):
    order = get_object_or_404(Order, pk=order_id)
    return render(request, 'shop/checkout_success.html', {'order': order})


@csrf_exempt
def stripe_webhook(request):
    payload = request.body
    sig_header = request.META.get('HTTP_STRIPE_SIGNATURE')
    endpoint_secret = settings.STRIPE_WEBHOOK_SECRET

    try:
        event = stripe.Webhook.construct_event(
            payload,
            sig_header,
            endpoint_secret
        )
    except ValueError:
        return HttpResponse(status=400)
    except stripe.error.SignatureVerificationError:
        return HttpResponse(status=400)

    if event['type'] == 'checkout.session.completed':
        session = event['data']['object']
        session_id = session.get('id')
        payment_intent = session.get('payment_intent')

        order = Order.objects.filter(stripe_checkout_session_id=session_id).first()

        if order and order.status != 'paid':
            order.status = 'paid'
            order.stripe_payment_intent = payment_intent
            order.save(update_fields=['status', 'stripe_payment_intent'])

            for item in order.items.all():
                if item.product and item.product.stock >= item.quantity:
                    item.product.stock -= item.quantity
                    item.product.save(update_fields=['stock'])

            send_mail(
                subject=f'Order #{order.pk} confirmed',
                message=(
                    f'Thank you {order.full_name}.\n\n'
                    f'Your payment was successful.\n'
                    f'Your order has been confirmed and will be delivered soon.\n\n'
                    f'Order total: {order.total}\n'
                    f'Order ID: {order.pk}'
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[order.email],
                fail_silently=False,
            )

    return HttpResponse(status=200)
from django.core.mail import send_mail
from django.conf import settings


def send_order_confirmation_email(order):
    subject = "Sifarişiniz təsdiqləndi"
    message = f"""
Salam, {order.full_name}.

Sifarişiniz uğurla təsdiqləndi.
Yaxın zamanda məhsul sizə çatdırılacaq.

Sifariş nömrəsi: #{order.id}
Toplam məbləğ: {order.total_price} AZN

Təşəkkür edirik.
"""
    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[order.email],
        fail_silently=False,
    )